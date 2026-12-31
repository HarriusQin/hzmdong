// 模块：pet-activity — 进行中活动（画画/玩球）的启动与结算（旧 activity / activityFrame）
Modules.defineModule({
  id: 'pet-activity',
  version: '1.1.0',
  requires: ['npc-core', 'pet-affect', 'pet-ball'],
  setup(api) {
    function activity(k,auto=false,immediate=false){
      if(k==='toy'&&(stowed('ball')||lift('ball')))return
      if(!free()||pet.hidden||listening()||!auto&&g.refuses)return
      if(!auto){Npc.act('wake');care(g,now,'play');rememberPlay(g,k)}
      Npc.act('stopActivity');room.running=k;Npc.act('settle',k,immediate)
      if(k==='draw'){
        const pool=sketchChoices.filter(a=>a!==g.canvas.subject)
        g.canvas={subject:pick(pool),progress:0};if(!auto)sound('rustle')
      }
      if(k==='read'&&!auto)sound('rustle')
      save(g)
    }
    function activityFrame(){
      if(pet.move||pet.at!==room.running)return
      const d=t-pet.since,k=room.running
      if(k==='draw'){
        g.canvas.progress=cap(d/7400)
        if(d>=7400){room.running='';pet.at='rest';Npc.act('happy',false);save(g)}
      }
      if(k==='toy'&&(stowed('ball')||lift('ball'))){Npc.act('cancelBallPlay');return}
      if(k==='toy'&&d>750&&!room.volley){
        const [x,y]=ballPos()
        room.running='';pet.at='rest'
        if(dist(pet.x,pet.y,x,y)<60){
          const dest=clampBall(x+(pet.x>x?-47:47),y+rand(-21,21))
          Npc.act('launchBall',[x,y],dest,false);Npc.act('happy',false,'ball')
        }
      }
    }

    api.npc.action('activity', (k, auto = false, immediate = false) => activity(k, auto, immediate));
    api.npc.system({ id: 'activity-progress', order: 95, run: () => activityFrame() });
  },
});
