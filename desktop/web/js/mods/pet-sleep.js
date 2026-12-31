// 模块：pet-sleep — 小睡 / 睡觉 / 到点起（旧 snuggle / wakeOnTime 与 sleep-nest / nap-tucked / bedtime 行为）
Modules.defineModule({
  id: 'pet-sleep',
  version: '1.1.0',
  requires: ['npc-core'],
  setup(api) {
    function snuggle(){
      Npc.act('stopActivity');pet.move=null;pet.arc=pet.jump=pet.smile=pet.talk=pet.lines=0
      room.fluff=t+500
      Npc.act('settle','sleep',true);startNap(g,now)
      if(ill(g,now))g.illPos=place('sleep')
      save(g)
    }
    function wakeOnTime(){
      if(!live()||!g.napUntil||now<g.napUntil)return false
      const due=g.napUntil
      endNap(g,due)
      if(pet.at==='sleep'||!away&&!g.heatAt&&!pet.move){
        Npc.act('stopActivity')
        Npc.act('settle',ill(g,now)?'still':'bed',true,place('sleep'))
        pet.jump=pet.talk=pet.smile=0;pet.blink=t+125;pet.nextBlink=t+3600
        pet.nextAct=t+6500;pet.nextTalk=t+16000
      }
      save(g)
      return true
    }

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
