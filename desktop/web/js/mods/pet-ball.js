// 模块：pet-ball — 球：点球/拖球/落球，以及飞行落地结算（旧 press('ball')/putDown('ball')/playBall 等）
Modules.defineModule({
  id: 'pet-ball',
  version: '1.2.0',
  requires: ['npc-core', 'pet-affect'],
  setup(api) {
    function cancelBallPlay(){
      room.volley=null
      if(room.running==='toy')room.running=''
      if(pet.at==='toy'){
        pet.at='rest';pet.move=null;pet.arc=0;pet.nextAct=t+3500
      }
    }
    function restBall(x,y){
      let pos=moveSpot('ball',x,y,{target:hit(x,y,true)})
      if(!pos||pos[2]!=='floor'&&y<170)pos=moveSpot('ball',cap(x,15,439),cap(y,266,410),{used:true})
      if(pos){flatLayout('ball',...pos);return g.layout.ball}
      return g.layout.ball||[271,406]
    }
    function launchBall(from,to,catching=false,back=null){
      if(!catching)to=restBall(...to)
      else if(back)back=restBall(...back)
      const length=dist(...from,...to)
      room.volley={start:t,from,to,back,catching,duration:cap(260+length*1.55,340,780),lift:cap(10+length*.115,10,38)}
      g.layout.ball=(catching&&back?back:to).map(round)
      save(g);sound('tap')
    }
    function dropBall(x,y,fast,gesture){
      room.ballRest=t+85000
      let from=stowed('ball')?[271,406]:gesture?.ballOrigin||ballPos()
      const to=clampBall(x,y)
      if(free()&&!g.refuses&&!pet.hidden&&!listening()&&pet.at!=='sleep'&&dist(x,y,pet.x,pet.y-13)<37){
        const back=dist(...from,pet.x,pet.y)<52?clampBall(pet.x+(pet.x>248?-76:76),pet.y+24):from
        room.running='';room.mealMove=false;pet.move=null;pet.arc=0
        if(!['bath','bed'].includes(pet.at))pet.at='rest'
        pet.nextAct=t+18000
        launchBall([x,y+5],[pet.x,pet.y-7],true,back);return
      }
      if(fast&&gesture&&t-gesture.pt<100){
        const u=clampBall(x+cap(gesture.vx||0,-1,1)*54,y+cap(gesture.vy||0,-1,1)*54)
        if(dist(x,y,...u)>12){launchBall(to,u);return}
      }
      room.volley=null;restBall(...to);sound('tap');save(g)
    }
    function playBall(){
      const v=room.volley
      if(!v||t-v.start<v.duration)return
      room.volley=null
      if(v.catching&&pet.at!=='sleep'&&free()&&!listening()&&!pet.hidden&&drag?.k!=='pet'&&dist(pet.x,pet.y-7,...v.to)<38){
        care(g,now,'play');rememberPlay(g,'toy');Npc.act('happy',false,'ball');pet.jump=t+405
        launchBall(v.to,v.back);sound('plop')
      }else{restBall(...v.to);save(g);sound('tap')}
    }

    api.npc.action('restBall', (x, y) => restBall(x, y));
    api.npc.action('launchBall', (from, to, catching = false, back = null) => launchBall(from, to, catching, back));
    api.npc.action('dropBall', (x, y, fast, gesture) => dropBall(x, y, fast, gesture));
    api.npc.action('playBall', () => playBall());
    api.npc.action('cancelBallPlay', () => cancelBallPlay());

    // 旧 routine() 第一行的 playBall()：接球或落回
    api.npc.system({ id: 'ball-landing', order: 10, run: () => playBall() });

    // 旧 press('ball')：有球飞着→收球；小冻空着→抛给它；否则→滚到一旁（break 后 save）
    api.npc.reflex({
      id: 'throw-ball', on: 'player:throw-ball', order: 10,
      run: function* (c) {
        if (c.npc.volley) { restBall(...ballPos()); room.volley = null; c.act.sound('tap'); c.act.save(); return; }
        const free = c.world.stage === 'live' && !c.player.away && !c.world.ill && !c.world.heat;
        const listening = c.self.at === 'listen' && c.world.stage === 'live' && !c.player.away;
        if (free && !c.self.hidden && !listening && !c.world.refusing && c.self.at !== 'sleep' && !c.self.moving) {
          const from = ballPos(); launchBall(from, [pet.x, pet.y - 7], true, from);
        } else { const [a, b] = ballPos(); launchBall([a, b], clampBall(a > 245 ? a - 30 : a + 30, b + 4)); }
        c.act.save();
      },
    });

    // 旧 onUp：球飞着时点球→直接收回落地
    api.npc.reflex({
      id: 'recall-tap', on: 'pet-ball:recall-tap', order: 10,
      run: function* (c) {
        restBall(...ballPos()); room.volley = null; room.ballRest = t + 85000; c.act.save(); c.act.sound('tap');
      },
    });

    // 旧 onMove：开始拖球→收起飞球、取消玩具玩球并记下起点
    api.npc.reflex({
      id: 'drag-ball', on: 'player:drag-ball', order: 10,
      run: function* (c) {
        if (room.volley) restBall(...ballPos());
        cancelBallPlay(); drag.ballOrigin = ballPos();
      },
    });

    // 旧 putDown('ball')：放到窝后/界外/桌面/架子/地面，或丢向小冻（dropBall）
    api.npc.reflex({
      id: 'drop-ball', on: 'player:drop-ball', order: 10,
      run: function* (c, d) {
        const { x, y, fly, gesture, onPet, target } = d;
        if (!onPet && rearGap(x, y)) {
          const dest = besideNest('ball');
          if (dest) { room.volley = null; room.ballRest = t + 85000; flatLayout('ball', ...dest); c.act.sound('tap'); c.act.save(); }
          return;
        }
        if (y < 110 || abs(x - 232) * .5 + abs(y - 309) > 172) { c.act.sound('tap'); return; }
        if (!onPet && (stowed('ball') || deskAt(x, y, 4) || bySeat(x, y) || onBoard(x, y) || inNest(x, y) || isBench(x, y) || !fly || gesture && t - gesture.pt > 85)) {
          const spot = moveSpot('ball', x, y, { target });
          if (spot) { room.volley = null; room.ballRest = t + 85000; flatLayout('ball', ...spot); c.act.sound('tap'); c.act.save(); }
          return;
        }
        dropBall(x, y, fly, gesture); return;
      },
    });
  },
});
