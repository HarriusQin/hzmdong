// 一颗小冻 · 16 模块装配：legacy-world / npc-core / pet-meal
Modules.defineModule({
  id: 'legacy-world',
  version: '2.12.8',
  requires: [],
  setup(api) {
    // 01–12 与 17-main 的全局世界、渲染、输入和旧大脑即本模块本体，本阶段原样包住。
  },
});

Modules.defineModule({
  id: 'npc-core',
  version: '0.1.0',
  requires: ['legacy-world'],
  setup(api) {
    api.npc.action('stopActivity', () => stopActivity());
    api.npc.action('wake', () => wake());
    api.npc.action('settle', (k, immediate = false, pt = null) => settle(k, immediate, pt));
  },
});

Modules.defineModule({
  id: 'pet-meal',
  version: '1.0.0',
  requires: ['npc-core'],
  setup(api) {
    // 坐下位置仍是旧版摆放几何（place/support/off/clampBall 等），本阶段直接沿用。
    function mealSpot(k) {
      const p = g[k];
      const sf = p.surface === 'board' ? support('board') : p.surface;
      let x = p.x + (p.x > 250 ? -34 : 34), y = p.y + (p.y > 385 ? -9 : 13);
      if (sf === 'desk' || sf === 'stand') {
        const occupied = placedKeys().some(q => zoneOf(q) === 'chair');
        if (!occupied) [x, y] = place('chair');
        else [x, y] = [293, 277];
      } else if (['board', 'counter', 'top', 'shelf'].includes(sf)) {
        x = 223; y = 264;
      } else if (sf === 'nest') {
        [x, y] = off('bed', 367, 306); if (x < 40) [x, y] = off('bed', 516, 310);
      } else if (sf === 'chair') { x = 293; y = 280; }
      else {
        let [a, b] = clampBall(x, y); x = a; y = b;
        if (y < 242) y = 256;
      }
      return [x, y];
    }

    api.npc.perceptProvider('mealGuards', c => {
      if (c.player.away || c.world.stage !== 'live' || c.world.ill || c.world.heat) return false;
      if (c.self.at === 'listen' && c.world.stage === 'live' && !c.player.away) return false;
      if (c.player.panel) return false;
      if (c.player.dragging) return false;
      if (isDish(c.player.carry) || fromDish(c.player.carry)) return false;
      if (c.time.frame < c.npc.mealAt) return false;
      if (c.world.wet && c.self.at === 'bath') return false;
      if (c.self.at === 'sleep') return false;
      return true;
    });

    api.npc.perceptProvider('servedPlateKeys', c => {
      const list = [];
      for (const d of c.world.dishes) if (d.food && d.where === 'room') list.push(d);
      list.sort((a, b) => a.served - b.served);
      return Object.freeze(list.map(d => d.key));
    });

    api.npc.action('markMealMove', key => { room.mealMove = key; });
    api.npc.action('clearMealMove', () => { room.mealMove = false; });
    api.npc.action('eatFromDish', key => { eatPlate(key); });
    api.npc.action('mealCooldown', ms => { room.mealAt = t + ms; });

    // 无盘可吃但 mealMove 还挂着：清掉标记，不接管本拍（对应旧版 if(!k) 分支）
    api.npc.behavior({
      id: 'meal-stale',
      order: 90,
      when: c => c.p.mealGuards && c.p.servedPlateKeys.length === 0 && !!c.npc.mealMove,
      run: function* (c) {
        c.act.clearMealMove();
        return false;
      },
    });

    // 端上盘子的饭：走到盘边坐下 → 停稳 950ms → 吃掉；途中目标盘变化则重新落座
    api.npc.behavior({
      id: 'meal-on-plate',
      order: 100,
      when: c => c.p.mealGuards && c.p.servedPlateKeys.length > 0,
      run: function* (c) {
        const keys = c.p.servedPlateKeys;
        let key = keys.includes(c.npc.mealMove) ? c.npc.mealMove : keys[0];
        let marked = c.npc.mealMove;
        let hidden = c.self.hidden;
        for (;;) {
          if (key !== marked) {
            c.act.stopActivity();
            c.act.wake();
            c.act.markMealMove(key);
            if (hidden) c.act.settle('door', true);
            c.act.settle('dine', false, mealSpot(key));
            marked = key;
          }
          const r = yield c.act.waitUntil(x => {
            const ks = x.p.servedPlateKeys;
            const k2 = ks.includes(x.npc.mealMove) ? x.npc.mealMove : ks[0];
            if (k2 !== key) return { restart: k2, hidden: x.self.hidden };
            return (!x.self.moving && x.time.frame - x.self.since >= 950) ? { eat: true } : false;
          });
          if (r.eat) {
            c.act.eatFromDish(key);
            c.act.mealCooldown(2000);
            return;
          }
          key = r.restart;
          hidden = r.hidden;
        }
      },
    });
  },
});

Modules.boot();
