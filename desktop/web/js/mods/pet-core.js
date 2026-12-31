// 模块：pet-core — 小冻的结构性守则与每帧系统
// order 与旧 routine() 的结构性分支逐行对应（10 ball → 20 awake → ... → 160 idle-pick）。
Modules.defineModule({
  id: 'pet-core',
  version: '1.1.0',
  requires: ['npc-core'],
  setup(api) {
    api.npc.action('haltMotion', () => { pet.move = null; pet.jump = 0; });

    // 旧：if(!live()||away)return
    api.npc.behavior({
      id: 'awake-guard', order: 20,
      when: c => c.world.stage !== 'live' || c.player.away,
      run: function* () {},
    });

    // 旧：if(drag?.k==='pet'||drag?.moved&&isDecor(drag.k))return
    api.npc.behavior({
      id: 'drag-guard', order: 30,
      when: c => c.player.dragKind === 'pet' || (c.player.dragMoved && isDecor(c.player.dragKind)),
      run: function* () {},
    });

    // 旧：if(ill(g,now)||g.heatAt){pet.move=null;pet.jump=0;return}
    api.npc.behavior({
      id: 'ill-guard', order: 70,
      when: c => c.world.ill || c.world.heat,
      run: function* (c) { c.act.haltMotion(); },
    });

    // 旧：if(panel==='fridge'&&pet.hidden)return
    api.npc.behavior({
      id: 'fridge-hidden-guard', order: 80,
      when: c => c.player.panel === 'fridge' && c.self.hidden,
      run: function* () {},
    });

    // 旧：updateMotion()
    api.npc.system({ id: 'motion', order: 90, run: c => c.act.updateMotion() });

    // 旧：if(approachPlate()||pet.move)return 里的 pet.move 部分
    api.npc.behavior({
      id: 'walk-guard', order: 115,
      when: c => c.self.moving,
      run: function* () {},
    });

    // 旧：if(panel||drag||(carry&&carry!=='glass'&&!g.refuses)||room.wet&&pet.at==='bath')return
    api.npc.behavior({
      id: 'busy-guard', order: 120,
      when: c => !!c.player.panel || c.player.dragging
        || (c.player.carry && c.player.carry !== 'glass' && !c.world.refusing)
        || (c.world.wet && c.self.at === 'bath'),
      run: function* () {},
    });
  },
});
