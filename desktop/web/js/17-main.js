// 一颗小冻 · 13 主循环、恢复、多标签同步与启动
let last=-1000,lastCheck=-1000,paused=0,appAway=false
function loop(frame){
 t=frame;now=Date.now();requestAnimationFrame(loop)
 if(appAway||document.hidden||t-last<(drag||dialTween||room.curtain!==(g.blind?1:0)||pet.move||pet.jump>t||room.volley||pet.talk>t||t-pouring<830||t-melt<1500||burst.length||room.heart?32:68))return
 last=t;
 if(t-lastCheck>220){check();lastCheck=t}
 if(room.wet&&t-room.rub>360){room.rub=t;flare(...off('tub',54,279),'bubble',3)}
 if((g.fry>0||g.heatAt)&&t-room.steam>310){room.steam=t;flare(238,126,'steam',2)}
 routine();redraw()
}
function resume(){
 now=Date.now();t=performance.now()
 if(document.hidden||appAway){
  hideName();if(!paused)paused=now;music.pause();drag=null;fingers.clear();pinch=null;
  for(let k of runningSounds.keys())stopSound(k)
  return
 }
 if(hasTouched){beginSound();if(room.wet)flowSound('shower',1560);if(room.tap)flowSound('tapWater',2450);if(room.stove)flowSound('sizzle',3850)}
 check()
 if(paused&&now-paused>22000&&live()&&!panel&&!listening()&&!away&&!(pet.at==='bed'&&now<g.restedUntil)&&!tuckedIn()){carry=null;Npc.act('stopActivity');Npc.act('enter')}
 if(room.bellPending){room.bellPending=false;room.bell=t+4200;flare(...off('timer',332,186),'twinkle',9)}
 Npc.act('scheduleBell');paused=0
}
sky.addEventListener('pointerdown',onDown);sky.addEventListener('pointermove',onMove);sky.addEventListener('pointerup',onUp);
window.addEventListener('blur',cancelNameGesture)
window.addEventListener('pagehide',cancelNameGesture)
sky.addEventListener('lostpointercapture',ev=>{if(drag?.id===ev.pointerId)cancelNameGesture()})
sky.addEventListener('pointercancel',ev=>{hideName();fingers.delete(ev.pointerId);pinch=null;drag=null;sky.style.cursor='default'})
sky.addEventListener('wheel',ev=>{ev.preventDefault();changeZoom(zoom*Math.exp(-ev.deltaY*.0016),ev.clientX,ev.clientY)},{passive:false})
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',resume)
function syncHouse(next){
 const anchor=({sleep:'bed',bed:'bed',bath:'tub',draw:'sketch',garden:'porch',mat:'mat'})[pet.at]
 const prior=anchor&&loc(anchor).join()
 let before=g.stage,gen=g.generation,wasUpset=g.refuses
 next=house(next);
 if(next.generation<gen||next.generation===gen&&before==='gone'&&next.stage!=='gone')return
 let onHeat=!!g.heatAt,wasCook=g.pan,oldNap=g.napUntil;
 if(next.lightDial!==g.lightDial){dialTween=null;skyLast=-5000}
 // A second window may have eaten or replaced the serving during a drag.
 for(const k of [drag?.k,carry]){
  const q=fromDish(k)
  if(q&&(g[q].food!==next[q].food||g[q].served!==next[q].served||g[q].where!==next[q].where)){
   if(drag?.k===k)cancelNameGesture()
   if(carry===k)carry=null
  }
 }
 g=next;reconcileFixtures()
 if(wasUpset&&!g.refuses&&live()&&before==='live'&&gen===g.generation)Npc.act('celebratePeace')
 if(stowed('ball'))Npc.act('cancelBallPlay')
 if(anchor&&prior!==loc(anchor).join()&&!pet.move&&!away&&live())[pet.x,pet.y]=place(pet.at)
 if(typeof g.dishDrawerOpen==='boolean')room.cab=g.dishDrawerOpen?3:-1
 if(live()&&!away&&oldNap!==g.napUntil){
  Npc.act('stopActivity')
  if(g.napUntil){Npc.act('settle','sleep',true);pet.talk=pet.jump=pet.smile=0}
  else if(pet.at==='sleep')Npc.act('settle','bed',true)
 }
 if(onHeat&&!g.heatAt||wasCook!==g.pan&&!g.fry)Npc.act('hot',false)
 if(g.fry>0&&!room.stove)Npc.act('hot',true)
 Npc.act('checkWaterTarget')
 if(g.heatAt&&!onHeat){Npc.act('stopActivity');Npc.act('settle','pan',true);Npc.act('hot',true)}
 if(onHeat&&!g.heatAt&&pet.at==='pan'&&live())Npc.act('settle','rug',true)
 if(g.stage!==before||g.generation!==gen){
  hideName()
  if(away)backHome()

  Npc.act('stopActivity');drag=carry=null;Npc.act('faucet',false);Npc.act('hot',false);Npc.act('wash',false)
  show(g.stage==='name'?'name':'');Npc.act('enter')
 }
 check();Npc.act('scheduleBell')
}
window.addEventListener('storage',e=>{if(e.key===SLOT&&e.newValue)syncHouse(JSON.parse(e.newValue))})
window.addEventListener('pageshow',e=>{if(e.persisted)syncHouse(initial())})
window.addEventListener('resize',sizeGame);window.visualViewport?.addEventListener('resize',sizeGame)
window.visualViewport?.addEventListener('scroll',sizeGame);
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')Npc.stimulus('ui:escape',{})})
Modules.boot();
sizeGame()
reconcileFixtures()
if(g.layout.ball&&(!g.surfaces.ball||zoneOf('ball')==='floor'&&!balconyClear('ball',...g.layout.ball,8)))Npc.act('restBall',...g.layout.ball)
Npc.act('enter');check();show(g.stage==='name'?'name':g.stage==='start'&&g.open?'fridge':'')
if(g.fry>0)room.stove=true;
// Older rooms permitted small things over the dial and the new handle.
for(const key of placedKeys()){
 const [x,y]=pointOf(key),surface=zoneOf(key)
 if(surface==='floor'&&!itemClear(key,x,y,widthFor(key,'floor'))){
  const spot=moveSpot(key,x,y,{target:'floor',used:true})
  if(spot){
   if(isDish(key)){g[key].x=spot[0];g[key].y=spot[1];g[key].surface=spot[2]}
   else flatLayout(key,...spot)
  }
  continue
 }
 const nearTimer=!g.furn.timer&&surface==='desk'&&x<348&&!((key==='glass'||key==='ball')&&x===311&&y===202)
 const overGrip=surface==='counter'&&x+widthFor(key,surface)>=250&&y<=156&&x<277
 if(!nearTimer&&!overGrip)continue
 const pos=moveSpot(key,x,y)
 if(!pos||pos[2]!==surface)continue
 if(isDish(key)){g[key].x=pos[0];g[key].y=pos[1]}else flatLayout(key,...pos)
}
room.cab=g.dishDrawerOpen?3:-1
save(g);Npc.act('scheduleBell');redraw();requestAnimationFrame(loop);
