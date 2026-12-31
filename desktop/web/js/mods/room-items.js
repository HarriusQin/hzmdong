// 模块：room-items — 玩家手上的物品与摆放（拿起/放回/放下/装饰/切菜/收纳兜底）
Modules.defineModule({
  id: 'room-items',
  version: '1.0.0',
  requires: ['npc-core', 'pet-affect', 'kitchen', 'dishes'],
  setup(api) {
    // 旧 press 拿起分支（柜里/散落/布与珊瑚/刀）
    api.npc.reflex({
      id: 'pickup', on: 'items:pickup', order: 10,
      run: function* (c, d) {
        carry = d.k;
        c.act.sound(d.kind === 'cloth' ? 'rustle' : 'tap');
      },
    });

    // 旧 press 拿着东西再点同一件：放回原处（盘里的食物点回去只走冷却）
    api.npc.reflex({
      id: 'return-tap', on: 'items:return-tap', order: 10,
      run: function* (c, d) {
        if (fromDish(d.k)) room.mealAt = t + 3000;
        c.act.sound(isDish(d.k) ? 'dish' : 'tap');
      },
    });

    // 旧 putDown(k, x, y, fly, gesture)：全部分支的总入口，按类别转交各领域反射
    api.npc.reflex({
      id: 'player-drop', on: 'player:drop', order: 10,
      run: function* (c, d) {
        const { k, x, y, fly, gesture } = d;
        if (fixedProps.includes(k)) return;
        if (k === 'pillow') {
          const next = pillowTarget(x, y, gesture);
          if (next !== g.pillowInside) { g.pillowInside = next; c.act.sound('rustle'); c.act.save(); }
          return;
        }
        const pair = exchangeAt(k, x, y);
        if (pair) { swapPair(pair); return; }
        if ((k === 'lamp' || k === 'radio') && !stowed('radio') && overPair(k, x, y)) { c.act.sound('tap'); return; }
        if (isDecor(k)) { dropDecor(k, x, y); return; }
        if (pocket(k, x, y)) return;
        const over = hit(x, y), target = hit(x, y, true), lit = live() && !away && !pet.hidden;
        const onPet = lit && !deskAt(x, y, 1) && dist(x, y, pet.x, pet.y - 13) < (k === 'pan' ? 29 : 23);
        if (k === 'ball') { c.stimulus('player:drop-ball', { x, y, fly, gesture, onPet, target }); return; }
        if (k === 'puddle') { c.stimulus('dishes:drop-puddle', { x, y, target }); return; }
        if (k === 'glass') { c.stimulus('dishes:drop-glass', { x, y, onPet, target }); return; }
        if (isDish(k)) { c.stimulus('dishes:drop-dish', { k, x, y, onPet, target }); return; }
        if (k === 'pet') { c.stimulus('player:drop-pet', { x, y, over, target }); return; }
        if (k === 'paper') { c.stimulus('ui:open-paper', { save: false }); return; }
        if (k === 'letter') { c.stimulus('ui:letter-drop', {}); return; }
        if (edible(k)) { c.stimulus('kitchen:drop-food', { k, x, y, onPet, target }); return; }
        if (!loose.includes(k)) return;
        carry = null;
        if (k === 'knife' && !hookHit(x, y, 4) && cutAt(x, y)) return;
        if (manualHome(k, x, y, target)) {
          if (k === 'knife') clearPricks(g);
          dropLayout(k);
          c.act.sound('shut'); c.act.save(); return;
        }
        if (onPet) {
          if (k === 'knife') { c.stimulus('pet:knife-on', {}); return; }
          if (k === 'cloth' || k === 'coral') { c.stimulus('pet:cloth-on', { k }); return; }
          if (k === 'duck') { c.stimulus('pet:duck-on', {}); return; }
          if (fly && ['radio', 'potted'].includes(k)) { c.stimulus('pet:crush', { k }); return; }
        }
        putHere(k, x, y, { target });
        c.act.save(); c.act.sound('tap');
      },
    });
  },
});
