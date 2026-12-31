// 模块：pet-sleep — 小睡 / 睡觉 / 到点起（旧 tuckedIn / snuggle / sleeping 分支）
Modules.defineModule({
  id: 'pet-sleep',
  version: '1.0.0',
  requires: ['npc-core'],
  setup(api) {
    api.npc.action('wakeOnTime', () => wakeOnTime());
    api.npc.action('snuggle', () => snuggle());

    // 旧：if(tuckedIn()){wakeOnTime();return}
    api.npc.behavior({
      id: 'nap-tucked', order: 60,
      when: c => c.world.stage === 'live' && c.self.at === 'sleep' && !!c.npc.napUntil,
      run: function* (c) { c.act.wakeOnTime(); },
    });

    // 旧：if(pet.at==='sleep'&&!pet.move){snuggle();return}
    api.npc.behavior({
      id: 'sleep-nest', order: 100,
      when: c => c.self.at === 'sleep' && !c.self.moving,
      run: function* (c) { c.act.snuggle(); },
    });

    // 旧：if(sleeping()){if(pet.at!=='sleep'&&t>=pet.nextAct){stopActivity();settle('sleep')}return}
    api.npc.behavior({
      id: 'bedtime', order: 130,
      when: c => c.world.stage === 'live' && c.world.night
        && c.time.wall >= Math.max(c.npc.untilWake, c.npc.restedUntil),
      run: function* (c) {
        if (c.self.at !== 'sleep' && c.time.frame >= c.npc.nextAct) {
          c.act.stopActivity();
          c.act.settle('sleep');
        }
      },
    });
  },
});
