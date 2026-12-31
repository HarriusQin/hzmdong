// 模块：npc-core — 小冻的身体/姿态/移动基础动词与通用动作原语
Modules.defineModule({
  id: 'npc-core',
  version: '0.4.0',
  requires: ['legacy-world', 'nav'],
  setup(api) {
    // 按坐标划分房间分区（porch 阳台 / bath 浴缸区 / bed 床区 / hall 大厅）；settle 用它决定是否走门洞路径点
    function zone(x,y){
      if(!behindRails(x,y))return 'porch'
      if(x<144&&y>261)return 'bath'
      if(x>=275&&y<363)return 'bed'
      return 'hall'
    }
    // 设置一段跳跃移动：从当前坐标依次跳到 points 各点；每段按距离约 39px 一跳（n 为跳数），弧高由 updateMotion 计算
    function hopTo(points){
      let [x,y]=points.shift(),n=max(1,Math.ceil(dist(pet.x,pet.y,x,y)/39))
      pet.move={x,y,sx:pet.x,sy:pet.y,start:t,n,points}
    }
    // 让小冻前往并落座到姿态 k（落点取 pt 或 place(k)）：先按家具/阳台/小窝避让微调落点，
    // 立即或按分区路径点跳过去（跨区走门洞路径点），并清理小睡、重置下次空闲时间 nextAct
    function settle(k,immediate=false,pt=null){
      let [x,y]=pt||place(k)
      const at=pet.at
      if(['toy','dine','rest','still'].includes(k)&&rearGap(x,y))[x,y]=besideNest('pet')||place('rug')
      if(Object.keys(g.furn).length&&['read','mat','garden','door','rug','wait','toy','dine'].includes(k)&&
         !bySeat(x,y)&&(!clearOfDecor('pet',x,y,'floor')||!balconyClear('pet',x,y,18))){
        const spot=moveSpot('pet',x,y,{beside:true,used:true})
        if(spot&&spot[2]==='floor')[x,y]=spot
      }
      if(['toy','dine','rest','still'].includes(k)&&y>269&&!balconyClear('pet',x,y,19)){
        const spot=moveSpot('pet',x,y,{used:true})
        if(spot&&spot[2]==='floor')[x,y]=spot
      }
      if(dist(x,y,...place('chair'))<5)makeSpace('chair',x,y)
      if(k==='sleep'||k==='bed')makeSpace('nest',x,y)
      if(k!=='sleep'&&g.napUntil&&pet.at==='sleep'){endNap(g,now);save(g)}
      pet.smile=0
      pet.hidden=k==='fridge';pet.at=k;pet.since=t;pet.arc=0;
      if(immediate||k==='fridge'||at==='fridge'){
        pet.x=x;pet.y=y;pet.move=null
      }else{
        // 优先用 nav 模块的 A* 路线（默认关闭，关闭时 navRoute 返回 null）；走不通或未开启则回退旧版跨区门洞路点
        const route = Npc.act('navRoute', pet.x, pet.y, x, y);
        if (route) hopTo(route);
        else {
        let a=zone(pet.x,pet.y),b=zone(x,y),points=[];
        if(a!==b){
          // Walk through one of the two actual gaps. Both ways reverse the
          // same three waypoints, keeping even the landing hops clear of posts.
          const right=[[287,322],[284,340],[261,351]]
          const left=[[209,309],[188,343],[217,353]]
          if(a==='bath')points.push([124,285])
          if(a==='porch')points.push(...(b==='bed'||b==='hall'&&x>210?right:left).slice().reverse())
          if(a==='bed'&&b==='bath')points.push([267,269])
          if(b==='porch')points.push(...(a==='bed'||a==='hall'&&pet.x>210?right:left))
          if(b==='bath')points.push([124,285])
          if(b==='bed'&&a==='bath')points.push([252,273])
        }
        points.push([x,y]);hopTo(points)
        }
      }
      pet.nextAct=t+rand(25000,65000)
    }
    // 每帧推进当前跳跃移动（motion 系统调用）：按已过时间插值位置与弧高，一段结束接下一段，到终点清 move 并记 since
    function updateMotion(){
      if(!pet.move)return
      let m=pet.move,d=cap((t-m.start)/(290*m.n));
      pet.x=m.sx+(m.x-m.sx)*d;pet.y=m.sy+(m.y-m.sy)*d;pet.arc=abs(sin(d*m.n*PI))*13;
      if(d>=1){pet.arc=0;pet.move=null;if(m.points.length)hopTo(m.points);else pet.since=t}
    }
    // 清掉进行中的活动/端盘标记（不改姿态）
    function stopActivity(){
      room.running='';room.mealMove=false
    }
    // 唤醒：结束小睡、刷新清醒计时；若正睡在床上则回到床上姿态并提前安排下一次空闲
    function wake(){
      if(g.napUntil){endNap(g,now);save(g)}
      pet.smile=0;pet.untilWake=now+180000;
      if(pet.at==='sleep'){pet.at='bed';pet.nextAct=t+12000;pet.nextTalk=t+13000}
    }
    // 进入房间（开局/读档/换日）：按当前世界状态选初始姿态——热锅→灶台，到点醒，小睡→睡窝，
    // 生病→病位，睡前→依偎，闹别扭→随机角落，否则随机挑选空闲活动
    function enter(){
      if(!live())return;
      pet.smile=0
      if(g.heatAt){settle('pan',true);room.stove=true}
      else if(Npc.act('wakeOnTime'))return
      else if(g.napUntil>now){stopActivity();settle('sleep',true);pet.jump=pet.smile=pet.talk=0}
      else if(ill(g,now))settle('still',true,g.illPos||place('rug'))
      else if(sleeping())Npc.act('snuggle')
      else if(g.refuses)settle(pick(['garden','mat','wait','read']),true)
      else {
        const a=pick(['wait','wait','read','bath','garden','bed','fridge','rug','fridge','read','draw','mat'])
        if(a==='draw')Npc.act('activity','draw',true,true);else settle(a,true)
      }
      pet.nextTalk=t+rand(7200,24000)
    }
    // 玩家把小冻放到目标 k（拖放/落点）：睡觉→依偎，听课→入座，画画→开始画画，其余→立即落座并保存
    function moveHome(k,x,y){
      if(!live()||g.refuses)return
      if(k==='sleep'){Npc.act('snuggle');sound('rustle');return}
      if(k==='listen'&&!ill(g,now)){Npc.act('seated');sound('tap');save(g);return}
      if(k==='draw'&&!ill(g,now)){if(listening())pet.at='rest';Npc.act('activity','draw',false,true);return}
      wake();stopActivity();settle(k==='listen'?'chair':k,true,k==='rest'?[x,y]:null)
      pet.nextAct=t+rand(29000,51000)
      pet.jump=pet.talk=0

      if(ill(g,now))g.illPos=[pet.x,pet.y]
      if(k==='bath'&&room.wet)Npc.act('bathed')
      sound('plop');save(g)
    }

    api.npc.action('stopActivity', () => stopActivity());
    api.npc.action('wake', () => wake());
    api.npc.action('settle', (k, immediate = false, pt = null) => settle(k, immediate, pt));
    api.npc.action('goTo', (k, immediate = false, pt = null) => settle(k, immediate, pt));
    api.npc.action('updateMotion', () => updateMotion());
    api.npc.action('enter', () => enter());
    api.npc.action('moveHome', (k, x, y) => moveHome(k, x, y));
    api.npc.action('save', () => save(g));
    api.npc.action('sound', id => sound(id));
    api.npc.action('flarePet', (dy, kind, n) => flare(pet.x, pet.y + dy, kind, n));
  },
});
