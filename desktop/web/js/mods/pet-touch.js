// 模块：pet-touch — 玩家触摸/安置小冻的请求：轻拍、放下、拒绝触碰、拖动起步
Modules.defineModule({
  id: 'pet-touch',
  version: '1.1.0',
  requires: ['npc-core', 'pet-core', 'pet-affect', 'pet-meal', 'pet-listen', 'pet-idle', 'pet-bath', 'kitchen'],
  setup(api) {
    const panFree = () => !g.pan && !g.layout.pan;

    api.npc.action('blinkFor', ms => { pet.blink = t + ms; });
    api.npc.action('fluff', ms => { room.fluff = t + ms; });
    api.npc.action('haltWalk', () => { pet.move = null; pet.at = 'rest'; room.mealMove = false; });
    api.npc.action('leaveListen', () => { pet.at = 'rest'; });

    // 旧 press('pet')：按状态依次：听书→结束；窝里→戳醒；锅热→关火；洗澡→关水；
    // 闹别扭→跑开；生病→冒气；否则开心说话。分支结尾由脚本自己 save（旧版 break 后的 save(g)）。
    api.npc.reflex({
      id: 'tap-pet', on: 'player:tap-pet', order: 10,
      run: function* (c) {
        if (c.self.at === 'listen' && c.world.stage === 'live' && !c.player.away) { c.act.finishListen(); return; }
        if (c.world.stage === 'live' && c.self.at === 'sleep' && !!c.npc.napUntil) {
          c.act.wake(); c.act.blinkFor(125); c.act.fluff(500); c.act.sound('rustle'); c.act.save(); return;
        }
        if (c.world.heat) { c.act.panOff(); c.act.sound('tap'); c.act.save(); return; }
        if (c.world.wet && c.self.at === 'bath') { c.act.wash(false); c.act.sound('tap'); c.act.save(); return; }
        if (c.world.refusing) { c.act.runOff(); c.act.save(); return; }
        if (c.world.ill) { c.act.sound('tap'); c.act.flarePet(-18, 'steam', 2); c.act.save(); return; }
        c.act.wake();
        if (c.self.moving) c.act.haltWalk();
        c.act.emote('happy');
        c.act.say();
        c.act.save();
      },
    });

    // 旧 putDown('pet', x, y)：放下小冻到场景各处（盘边/锅/窝边/浴缸/床/椅子/画本/冰箱…）
    api.npc.reflex({
      id: 'drop-pet', on: 'player:drop-pet', order: 10,
      run: function* (c, d) {
        let { x, y } = d;
        const { over, target } = d;
        if (c.world.stage !== 'live') return;
        if (c.world.refusing && c.self.at === 'sleep' && !!c.npc.napUntil) c.act.wake();
        if (c.world.refusing) { c.act.runOff(); return; }
        if (c.world.heat) c.act.panOff();
        const dish = c.world.dishes.find(v => v.key === over);
        if (dish && dish.food) {
          if (dish.surface === 'desk') c.act.moveHome('chair', ...place('chair'));
          else c.act.moveHome('rest', ...clampBall(x + 30, Math.max(y + 8, 260)));
          c.act.eatFromDish(over);
          return;
        }
        if ((target === 'pan' || target === 'skillet') && panFree()) {
          if (c.self.at === 'listen' && c.world.stage === 'live' && !c.player.away) c.act.leaveListen();
          if (!c.act.bothered()) c.act.onPan();
          return;
        }
        if (rearGap(x, y) && target !== 'pillow' && target !== 'letter') {
          const p = besideNest('pet');
          if (p) c.act.moveHome('rest', p[0], p[1]);
          return;
        }
        const destination =
          ['tub', 'duck', 'shower'].includes(target) ? 'bath' :
          ['bed', 'pillow', 'letter'].includes(target) ? 'sleep' :
          target === 'chair' ? 'listen' :
          target === 'sketch' ? 'draw' :
          target === 'fridge' && !c.world.ill ? 'fridge' :
          ['rug', 'floor', 'porch', 'flowers', 'ball', 'mat'].includes(target) ? 'rest' : '';
        if (destination) {
          if (dist(pet.x, pet.y - 12, x, y) > 8 && c.act.bothered()) return;
          if (destination === 'rest') {
            const pos = moveSpot('pet', x, y, { target });
            if (pos?.[2] === 'floor') { x = pos[0]; y = pos[1]; }
            else if (target === 'floor' || target === 'porch') return;
          }
          c.act.moveHome(destination, x, y);
        } else c.act.sound('tap');
      },
    });

    // 旧 refusedTouch()：闹别扭时触碰→（洗澡中）关水，否则跑开
    api.npc.reflex({
      id: 'refuse-touch', on: 'pet:refuse-touch', order: 10,
      run: function* (c) { if (room.wet && pet.at === 'bath') c.act.wash(false); else c.act.runOff(); },
    });

    // 旧 onMove：开始拖小冻→窝里被拖醒；锅热时先关火（check 可能把拖拽打断）
    api.npc.reflex({
      id: 'drag-pet-start', on: 'player:drag-pet-start', order: 10,
      run: function* (c) {
        if (tuckedIn()) { now = Date.now(); c.act.wake(); }
        if (g.heatAt) { now = Date.now(); check(); if (!drag) return; c.act.panOff(); }
      },
    });
  },
});
