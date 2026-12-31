// 模块：study — 番茄钟（计时提醒 / 开关）与定时检查里的小铃
Modules.defineModule({
  id: 'study',
  version: '1.0.0',
  requires: ['npc-core', 'pet-affect'],
  setup(api) {
    let alarmHandle=0
    function scheduleBell(){
      clearTimeout(alarmHandle)
      if(!g.study)return
      const due=g.study.start+FOCUS+(g.study.rest?BREAK:0)
      alarmHandle=setTimeout(()=>{
        now=Date.now();t=performance.now()
        if(document.hidden||appAway){
          if(appAway||!ctx||ctx.state!=='running')return
          if(advanceStudy(g,now)){ringBell(!g.study);save(g);room.bellPending=true}
        }else studyTick()
        scheduleBell()
      },max(50,due-Date.now()+5))
    }
    function toggleStudy(){
      room.bell=0
      if(g.study){
        g.study=null;if(pet.at==='study')pet.at='read'
        sound('shut')
      }else{
        g.study={start:now,rest:false};sound('plop')
        if(guides()&&!listening()&&!pet.move&&pet.at==='read')pet.at='study'
      }
      save(g);scheduleBell()
    }
    function studyTick(){
      const event=advanceStudy(g,now)
      if(!event)return
      scheduleBell()
      let done=event==='done'
      room.bell=t+4500;ringBell(done);flare(...off('timer',332,186),'twinkle',9)
      if(done&&live())flare(102,175,'twinkle',11)
      if(guides()&&!listening()&&pet.at!=='sleep'){
        Npc.act('talk');Npc.act('happy',false)
        if(!done)care(g,now,'play')
      }
      save(g)
    }

    api.npc.action('scheduleBell', () => scheduleBell());
    api.npc.action('toggleStudy', () => toggleStudy());
    api.npc.action('studyTick', () => studyTick());

    // 旧 press('timer')：开/关番茄钟（break 后 save）
    api.npc.reflex({
      id: 'toggle-study', on: 'study:toggle-study', order: 10,
      run: function* (c) { toggleStudy(); c.act.save(); },
    });
  },
});
