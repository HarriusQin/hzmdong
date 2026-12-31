// 模块：pet-meal — 上菜、吃盘里的饭与端盘行为（旧 serve / eatPlate / pauseServing / approachPlate）
Modules.defineModule({
  id: 'pet-meal',
  version: '1.1.0',
  requires: ['npc-core', 'kitchen'],
  setup(api) {
    function pauseServing(k){
      const source=fromDish(k)
      if(!source)return
      if(room.mealMove===source){Npc.act('stopActivity');pet.move=null;pet.arc=0;pet.at='rest'}
    }
    function serve(k,which){
      const p=g[which]
      if(!dishVisible(which)||p.where==='sink'||!live()||!kind(k)||['water','juice','milk'].includes(kind(k)))return false
      if(p.dirty||p.food)return false
      const food=Npc.act('takeFood',k);if(!food)return false
      p.food=food;p.served=now;room.mealMove=false;room.mealAt=t+3000
      sound('plop');save(g);return true
    }
    function eatPlate(which){
      const p=g[which]
      if(!p||!live()||away||g.heatAt||!p.food||pet.hidden)return
      const food=p.food
      p.food='';p.dirty=true;p.served=0
      if(carry===which)carry=null
      room.mealMove=false;Npc.stimulus('pet:ate',{food,served:true})
    }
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

    api.npc.action('pauseServing', k => { pauseServing(k); });
    api.npc.action('serve', (k, which) => serve(k, which));
    api.npc.action('markMealMove', key => { room.mealMove = key; });
    api.npc.action('clearMealMove', () => { room.mealMove = false; });
    api.npc.action('eatFromDish', key => { eatPlate(key); });
    api.npc.action('mealCooldown', ms => { room.mealAt = t + ms; });

    // 旧 onMove：从盘子上拖起饭菜→暂停正在端盘的小冻
    api.npc.reflex({
      id: 'drag-food', on: 'player:drag-food', order: 10,
      run: function* (c, d) { pauseServing(d.k); },
    });

    // 无盘可吃但 mealMove 还挂着：清掉标记，不接管本拍（对应旧版 if(!k) 分支）
    api.npc.behavior({
      id: 'meal-stale',
      order: 110,
      when: c => c.p.mealGuards && c.p.servedPlateKeys.length === 0 && !!c.npc.mealMove,
      run: function* (c) {
        c.act.clearMealMove();
        return false;
      },
    });

    // 端上盘子的饭：走到盘边坐下 → 停稳 950ms → 吃掉；途中目标盘变化则重新落座
    api.npc.behavior({
      id: 'meal-on-plate',
      order: 111,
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
