// 模块：pet-bath — 洗澡（开关水 / 肥皂 / 擦干布 / 浴缸玩具）
Modules.defineModule({
  id: 'pet-bath',
  version: '1.0.0',
  requires: ['npc-core', 'pet-affect'],
  setup(api) {
    function bathed(){
      if(!live()||pet.at!=='bath')return
      g.bath=now;g.soaked=true;Npc.act('happy',false);care(g,now,'bath');save(g)
    }
    function wash(on=!room.wet){
      room.wet=on
      if(on){flowSound('shower',1560);sound('plop');bathed()}
      else stopSound('shower')
    }

    api.npc.action('wash', (on = !room.wet) => wash(on));
    api.npc.action('bathed', () => bathed());

    // 旧 press('duck'|'tub'|'shower')：开关水（break 后 save）
    api.npc.reflex({
      id: 'tap-bath', on: 'pet:tap-bath', order: 10,
      run: function* (c) { wash(); c.act.save(); },
    });

    // 旧 press('soap')：放肥皂并按位置起泡（湿身时顺带洗好）
    api.npc.reflex({
      id: 'tap-soap', on: 'pet:tap-soap', order: 10,
      run: function* (c, d) {
        room.soap=cap(round((10-(d.x||0))/11),0,2);room.soapAt=t+600
        flare(...(room.wet?off('tub',51,280):[7,191]),'bubble',7);c.act.sound('plop');if(room.wet)bathed();c.act.save();
      },
    });

    // 旧 putDown('cloth'|'coral') 落在小冻身上：擦干
    api.npc.reflex({
      id: 'cloth-on', on: 'pet:cloth-on', order: 10,
      run: function* (c, d) {
        if(pet.at==='bath'&&room.wet)wash(false)
        g.soaked=false;room.dry=t+1080;room.fabric=d.k
        if(!listening()&&!ill(g,now)&&!tuckedIn())Npc.act('happy',false)
        parkBy(d.k,pet.x,pet.y)
        flare(pet.x,pet.y-13,'twinkle',4);c.act.sound('rustle');c.act.save();
      },
    });

    // 旧 putDown('duck') 落在小冻身上：陪玩
    api.npc.reflex({
      id: 'duck-on', on: 'pet:duck-on', order: 10,
      run: function* (c) {
        parkBy('duck',pet.x,pet.y);c.act.sound('plop');if(!g.refuses&&!listening()&&!tuckedIn())Npc.act('happy');c.act.save();
      },
    });
  },
});
