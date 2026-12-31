// 模块：pet-ball — 球：玩家点球（player:throw-ball 反射）与飞行落地结算（ball-landing 系统）
Modules.defineModule({
  id: 'pet-ball',
  version: '1.1.0',
  requires: ['npc-core'],
  setup(api) {
    api.npc.action('recallBall', () => { restBall(...ballPos()); room.volley = null; });
    api.npc.action('throwBallToPet', () => { const from = ballPos(); launchBall(from, [pet.x, pet.y - 7], true, from); });
    api.npc.action('rollBall', () => { const [a, b] = ballPos(); launchBall([a, b], clampBall(a > 245 ? a - 30 : a + 30, b + 4)); });

    // 旧 routine() 第一行的 playBall()：接球或落回
    api.npc.system({ id: 'ball-landing', order: 10, run: () => playBall() });

    // 旧 press('ball')：有球飞着→收球；小冻空着→抛给它；否则→滚到一旁
    api.npc.reflex({
      id: 'throw-ball', on: 'player:throw-ball', order: 10,
      run: function* (c) {
        if (c.npc.volley) { c.act.recallBall(); c.act.sound('tap'); return; }
        const free = c.world.stage === 'live' && !c.player.away && !c.world.ill && !c.world.heat;
        const listening = c.self.at === 'listen' && c.world.stage === 'live' && !c.player.away;
        if (free && !c.self.hidden && !listening && !c.world.refusing && c.self.at !== 'sleep' && !c.self.moving) {
          c.act.throwBallToPet();
        } else c.act.rollBall();
      },
    });
  },
});
