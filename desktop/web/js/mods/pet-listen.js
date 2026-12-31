// 模块：pet-listen — 坐在椅子上"听课"（旧 routine 的 listening() 分支）
Modules.defineModule({
  id: 'pet-listen',
  version: '1.0.0',
  requires: ['npc-core'],
  setup(api) {
    api.npc.action('finishListen', () => finishListen());

    // 旧：if(listening()){if(t>=pet.nextAct||now>=pet.listenUntil)finishListen();return}
    api.npc.behavior({
      id: 'listen', order: 40,
      when: c => c.self.at === 'listen' && c.world.stage === 'live' && !c.player.away,
      run: function* (c) {
        if (c.time.frame >= c.npc.nextAct || c.time.wall >= c.npc.listenUntil) c.act.finishListen();
      },
    });
  },
});
