// 模块：pet-eat — 吃东西的反应：喂到嘴边（手上/杯子/盘里）都发出 pet:ate 刺激，由反射脚本统一处理
Modules.defineModule({
  id: 'pet-eat',
  version: '1.2.0',
  requires: ['npc-core', 'kitchen', 'pet-affect', 'pet-meal'],
  setup(api) {
    function feed(k){
      if(!live()||away||pet.hidden||g.heatAt||!edible(k))return
      const food=Npc.act('takeFood',k)
      if(food)Npc.stimulus('pet:ate',{food,served:false})
    }

    api.npc.action('feed', k => feed(k));
    api.npc.action('eat', food => eat(g, now, food));
    api.npc.action('notice', ms => { room.curious = t + ms; pet.lines = 0; });
    api.npc.action('care', kind => care(g, now, kind));
    api.npc.action('isIll', () => ill(g, now));
    api.npc.action('isListening', () => listening());
    api.npc.action('fallStill', () => { pet.move = null; g.illPos = [pet.x, pet.y]; pet.at = 'still'; pet.jump = pet.smile = 0; });
    api.npc.action('restAt', () => { pet.at = 'rest'; pet.move = null; });
    api.npc.action('reconcile', () => makePeace(g));

    // 旧 mouth(food, served)：吃到东西后的全部反应
    api.npc.reflex({
      id: 'eat-reaction', on: 'pet:ate', order: 10,
      run: function* (c, data) {
        const food = data && data.food, served = !!(data && data.served);
        if (c.world.stage !== 'live' || !food) return;
        const drink = ['water', 'juice', 'milk'].includes(food);
        c.act.eat(food);
        c.act.wake();
        c.act.stopActivity();
        c.act.notice(3900);
        c.act.sound('plop');
        c.act.flarePet(-8, drink ? 'bubble' : 'crumb', 6);
        if (!drink) c.act.care(served ? 'plate' : 'hand');
        if (c.act.isIll()) {
          c.act.fallStill();
        } else if (!c.act.isListening()) {
          c.act.restAt();
          c.act.emote('happy');
        }
        // Only a consumed meal from a real plate counts. Placing or lifting it does not.
        if (served && c.act.reconcile()) c.act.celebratePeace();
        c.act.save();
      },
    });
  },
});
