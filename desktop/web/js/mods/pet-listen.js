// 模块：pet-listen — 椅子"听课"：坐下听书与结束（旧 seated / finishListen 与 listen 行为）
Modules.defineModule({
  id: 'pet-listen',
  version: '1.1.0',
  requires: ['npc-core'],
  setup(api) {
    function seated(){
      Npc.act('wake');Npc.act('stopActivity');Npc.act('settle','listen',true,place('chair'))
      pet.nextAct=t+15*60000;pet.listenUntil=now+15*60000;pet.talk=pet.smile=pet.blink=pet.lines=pet.jump=0;pet.nextTalk=pet.nextAct+14000
    }
    function finishListen(){
      if(!listening())return
      pet.nextTalk=t+rand(18000,48000);pet.untilWake=now+30000;Npc.act('settle','rug')
    }

    api.npc.action('seated', () => seated());
    api.npc.action('finishListen', () => finishListen());

    // 旧：if(pet.at==='listen'&&live()&&!away){if(t>=pet.nextAct||now>=pet.listenUntil)finishListen();return}
    api.npc.behavior({
      id: 'listen', order: 40,
      when: c => c.self.at === 'listen' && c.world.stage === 'live' && !c.player.away,
      run: function* (c) {
        if (c.time.frame >= c.npc.nextAct || c.time.wall >= c.npc.listenUntil) c.act.finishListen();
      },
    });
  },
});
