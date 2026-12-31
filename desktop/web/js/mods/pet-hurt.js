// 模块：pet-hurt — 小冻受伤与死亡（刀戳、重物砸落、生命周期结束）
Modules.defineModule({
  id: 'pet-hurt',
  version: '1.0.0',
  requires: ['npc-core', 'pet-affect', 'kitchen', 'dishes'],
  setup(api) {
    function endLife(animate=true){
      hideName()
      if(away)backHome()

      pet.smile=0
      let [x,y]=dropPoint()
      room.wet=false;room.stove=false;room.rinse=0;room.running='';room.volley=null;room.mealMove=false;
      stopSound('shower');Npc.act('hot',false);Npc.act('faucet',false);pet.hidden=false;pet.move=null;pet.jump=0;pet.at='';melt=animate?t:t-1300;drag=carry=null;
      show('');save(g);if(animate){sound('melt');flare(x,y,'drop',12)}
    }
    function spill(x,y){
      if(!live())return
      die(g,now,[round(x),round(y)]);endLife()
    }

    api.npc.action('endLife', (animate = true) => endLife(animate));

    // 旧 putDown('knife') 落在小冻身上：扎一下→生气的蒸汽；累计五次致命
    api.npc.reflex({
      id: 'knife-on', on: 'pet:knife-on', order: 10,
      run: function* (c) {
        parkBy('knife',pet.x,pet.y);poke(g,now,[round(pet.x),round(pet.y)])
        if(g.stage==='gone'){endLife();return}
        Npc.act('sulk');flare(pet.x,pet.y-23,'steam',3);c.act.save();return
      },
    });

    // 旧 putDown：收音机/盆栽扔到小冻身上
    api.npc.reflex({
      id: 'pet-crush', on: 'pet:crush', order: 10,
      run: function* (c, d) { parkBy(d.k,pet.x,pet.y);spill(pet.x,pet.y); },
    });
  },
});
