// 模块：pet-idle — 空闲调度：眨眼、说话计时与"下一件事"的选择
// 对应旧 routine() 的 blink、talk、idle-gate、idle-pick 分支。
Modules.defineModule({
  id: 'pet-idle',
  version: '1.0.0',
  requires: ['npc-core'],
  setup(api) {
    const pickOf = (rng, arr) => arr[Math.floor(rng() * arr.length)];
    const between = (rng, a, b) => a + (b - a) * rng();

    api.npc.action('blink', () => { pet.blink = t + 145; pet.nextBlink = t + between(Math.random, 2300, 5050); });
    api.npc.action('talk', () => talk());
    api.npc.action('nextActIn', ms => { pet.nextAct = t + ms; });
    api.npc.action('studySit', () => { pet.at = 'study'; pet.since = t; });

    // 旧：dest==='toy'&&(stowed('ball')||lift('ball')||t<room.ballRest||ballPos()[1]<225)
    api.npc.perceptProvider('toyBlocked', () => stowed('ball') || lift('ball') || t < room.ballRest || ballPos()[1] < 225);

    // 旧：if(t>pet.nextBlink){pet.blink=t+145;pet.nextBlink=t+rand(2300,5050)}
    api.npc.system({
      id: 'ambient-blink', order: 50,
      when: c => c.time.frame > c.npc.nextBlink,
      run: c => c.act.blink(),
    });

    // 旧：if(t>pet.nextTalk&&!pet.hidden)talk()
    api.npc.system({
      id: 'ambient-talk', order: 140,
      when: c => c.time.frame > c.npc.nextTalk && !c.self.hidden,
      run: c => c.act.talk(),
    });

    // 旧：if(t<=pet.nextAct||room.volley)return
    api.npc.behavior({
      id: 'idle-gate', order: 150,
      when: c => c.time.frame <= c.npc.nextAct || c.npc.volley,
      run: function* () {},
    });

    // 旧 routine() 尾部：到点选下一件事（藏起来→门口；番茄钟→study；否则按权重/偏好挑）
    api.npc.behavior({
      id: 'idle-pick', order: 160,
      when: c => c.time.frame > c.npc.nextAct && !c.npc.volley,
      run: function* (c) {
        const act = c.act;
        act.stopActivity();
        if (c.self.hidden) {
          act.settle('door');
        } else if (!c.world.refusing && c.world.study && !c.world.study.rest && !['bath', 'bed'].includes(c.self.at)) {
          if (!['sleep', 'bath', 'study'].includes(c.self.at)) act.studySit();
          act.nextActIn(45000);
        } else {
          let dest = pickOf(c.rng, ['rug', 'read', 'read', 'toy', 'bed', 'wait', 'garden', 'door', 'fridge', 'draw', 'mat', 'bath']);
          const fav = c.world.favorites;
          if (fav.length && c.rng() < Math.min(.40, fav.length * .08)) dest = pickOf(c.rng, fav);
          if (dest === 'fridge' && (c.self.at !== 'door' || c.world.refusing)) dest = 'door';
          if (dest === 'toy' && c.p.toyBlocked) dest = 'wait';
          if (dest === c.self.at) dest = 'rug';
          if (['draw', 'toy', 'read'].includes(dest)) act.activity(dest, true);
          else act.settle(dest);
        }
        if (c.world.refusing) act.nextActIn(between(c.rng, 5800, 14000));
      },
    });
  },
});
