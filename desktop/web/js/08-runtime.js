// 一颗小冻 · 08 运行时状态、小冻动作与日常行为
const $=id=>document.getElementById(id),canvas=$('home'),context=canvas.getContext('2d'),frameData=new ImageData(new Uint8ClampedArray(world.buffer),W,H),sky=$('sky'),bg=sky.getContext('2d'),main=document.querySelector('main'),form=$('name'),given=$('given'),answer=$('answer'),paperView=$('paperView'),paperCtx=paperView.getContext('2d'),overlayData=new ImageData(new Uint8ClampedArray(modal.buffer),W,H);
let g=initial(),now=Date.now(),t=performance.now(),panel='',drag=null,mouse=[-100,-100],zoom=1,screenScale=1,skyLast=-5000,modeStart=0;
const currentHue=()=>g.hue,rand=(a,b)=>a+(b-a)*Math.random(),dist=(x,y,a,b)=>Math.hypot(x-a,y-b);
let away=null,windowPet=null
let room={curtain:g.blind?1:0,curtainAt:0,wet:false,tap:false,stove:false,cal:0,wiggle:0,cab:-1,drawer:false,roll:0,pot:0,ring:0,rub:0,steam:0,bell:0,
 rinse:0,filling:0,unmaking:0,running:'',volley:null,soap:-1,soapAt:0,dry:0,breeze:false,bloom:false,chop:0,mealAt:0,mealMove:false,curious:0},
 pet={x:242,y:264,at:'rug',talk:0,jump:0,smile:0,blink:0,nextBlink:0,nextAct:0,nextTalk:0,untilWake:0,move:null,hidden:false,lines:0},
 carry=null,marks=[],burst=[],birthAt=-5000,pouring=-5000,melt=-5000,readAt=0,focused=false;
function live(){return g.stage==='live'}
function awake(){return !away&&live()&&pet.at!=='sleep'}
function free(){return !away&&live()&&!ill(g,now)&&!g.heatAt}
function guides(){return free()&&!g.refuses&&!pet.hidden}
function sleeping(){return live()&&bedtime(g,now)&&now>=max(pet.untilWake,g.restedUntil)}
function tuckedIn(){return live()&&pet.at==='sleep'&&!!g.napUntil}
function snuggle(){
 stopActivity();pet.move=null;pet.arc=pet.jump=pet.smile=pet.talk=pet.lines=0
 room.fluff=t+500
 settle('sleep',true);startNap(g,now)
 if(ill(g,now))g.illPos=place('sleep')
 save(g)
}
function wakeOnTime(){
 if(!live()||!g.napUntil||now<g.napUntil)return false
 const due=g.napUntil
 endNap(g,due)
 if(pet.at==='sleep'||!away&&!g.heatAt&&!pet.move){
  stopActivity()
  settle(ill(g,now)?'still':'bed',true,place('sleep'))
  pet.jump=pet.talk=pet.smile=0;pet.blink=t+125;pet.nextBlink=t+3600
  pet.nextAct=t+6500;pet.nextTalk=t+16000
 }
 save(g)
 return true
}
const spots={rug:[239,273],read:[341,333],bed:[445,308],sleep:[445,308],bath:[53,289],fridge:[172,141],chair:seatCenter(false),door:[162,253],wait:[235,267],pan:HOB,draw:[227,385],garden:[224,390],study:seatCenter(false),mat:[101,349],kitchen:[234,251]}
function furnitureArt(k,x,y,s,t){
 const [a,b]=k==="lamp"?[311,175]:k==="rug"?[232,271]:homes[k]
 around(round(x-a),round(y-b),()=>{switch(k){
 case 'board':{
 // End-grain board and a separate burner share the same counter height.
 B(35,7,29,26,45,2,['edb56e','bf7747','d39151','99603c'],3)
 B(35,7,29,26,47,1,['f7ce8b','f6c383','efac61','ac7141'],3)
 T(37,9,25,22,48,'ffe7b9','cd8d54')
 T(38,10,23,20,48,'f9cf8f','f3b76d')
 for(const [u,v,w] of [[40,13,10],[53,16,6],[43,20,10],[41,24,5],[52,26,6]]){
  L([u,v,48],[u+w,v,48],'ecbc7f')
 }
 E(...P(58,12,48),2,2,'fce6af','c08042');E(...P(58,12,48),1,1,'975b35')

 break}
 case 'rack':{
 // A quiet exterior, with three individual wells on the lid.
 B(147,10,39,19,102,5,['fff0bd','b57e4a','efbd76','976138'],2)
 for(let i=0;i<3;i++){
  let [a,b]=P(179-i*12,20,108)
  E(a,b,6,3,'a77546','986840');E(a,b,4,2,'c89c64')
  if(s.stage!=='live'||(s.stock[eggs[i]]&&!s.layout[eggs[i]]&&s.eggHeld!==eggs[i]))snack(a,b-(s.docked===eggs[i]?round(2*sin(PI*cap((t-s.dockedAt)/220))):0), 'egg',.72)
  arc(a,b-1,6,3,0,PI,'ffda93')
 }

 break}
 case 'lamp':{
 E(311,175,9,4,'d99643',ink);E(311,174,7,3,'ffcd74');R(309,154,4,20,'846346');R(310,154,2,20,'ffdc94')
 E(311,155,4,4,s.lamp?'fffbac':'d6b885','a47543')
 poly([[298,153],[303,139],[307,137],[315,137],[319,139],[324,153],[318,156],[304,156]],s.lamp?'ffce63':'e9a95b','a96740')
 E(311,153,12,3,s.lamp?'fffce2':'ffedba','a96740');E(311,138,8,3,'ffdd88','a96740');R(306,136,7,2,'fff2b6')
 ln(305,141,302,150,'fff1a1')
 break}
 case 'tub':{
 shadow(53,318,50,15,'64a39d',.35)
 around(-122,20,()=>bath(s,t,null))

 break}
 case 'mat':{
 E(107,346,29,13,'82b4b3','629599');E(107,345,27,12,'fff4ce');E(107,345,24,10,'f7d299')
 for(let i of [-1,1]){E(106+i*7,345+i*3,5,3,'fefaed','bca97b');E(108+i*7,344+i*3,3,2,'d2b488')}
 break}
 case 'porch':{
 // Keep the rug free for the ball.
 for(let [r,c] of [[54,'b97c52'],[52,'fff0ba'],[49,'bd895d'],[47,'f7d79f'],[43,'ffedc6'],[41,'e9bd86'],[37,'f9d79b']])E(233,390,r,r*.49,c)
 for(let i=0;i<16;i++)E(233+round(46*cos(i*PI/8)),390+round(22*sin(i*PI/8)),2,1,'fffbde')

 break}
 case 'bed':{
 nest(s,t)
 break}
 case 'rug':{
 rug()
 break}
 case 'sketch':{
 sketchpad(s)
 break}
 case 'timer':{
 if(s.timer)tomato(335,199,s.timer.mode,s.timer.ratio,s.timer.bell,s.timer.pulse)
 break}
 case 'flowers':{
 daisyPot(301,386,s,t);rainOnPot('daisy',301,386,s.lastDaisy)
 break}
 }})
}
// The anchor is always the contact point on a support. Art, hit testing,
// attachments, lamps and the animal's action targets use this same coordinate.
const homes={bed:[450,298],tub:[53,289],rug:[337,323],porch:[233,390],mat:[107,345],
 timer:[335,199],lamp:[416,227],board:[201,148],rack:[85,143],sketch:[190,380],flowers:[301,386]}
const foot={bed:[55,36],tub:[51,34],rug:[68,34],porch:[54,27],mat:[29,13],
 timer:[15,6],lamp:[13,5],board:[27,14],rack:[27,14],sketch:[18,12],flowers:[13,7]}
const mats=['rug','porch','mat'],solids=['tub','bed','board','rack','timer','lamp','sketch','flowers']
const volumes={bed:56,tub:78,board:17,rack:23,lamp:40,timer:27,sketch:28,flowers:35}
const originals={board:'counter',rack:'top',lamp:'desk',timer:'desk'}
function isDecor(k){return portableProps.includes(k)}
function loc(k,s=g){return (isDecor(k)&&s.furn?.[k]?.slice(0,2))||homes[k]}
function support(k){return g.furn?.[k]?.[2]||originals[k]||'floor'}
function off(k,x,y,s=g){const [a,b]=loc(k,s),[u,v]=homes[k];return [x+a-u,y+b-v]}
function rackHit(x,y){
 const [a,b]=loc('rack')
 return abs(x-a)<=29&&abs(y-b+(x-a)*.5+4)<=16&&abs(y-b-(x-a)*.5+3)<=23
}
function decorHit(x,y,ignore){
 const near=(k,w,top,h)=>{const [a,b]=loc(k);return abs(a-x)<=w&&y>=b-top&&y<=b+h}
 if(rackHit(x,y)&&!lift('rack')){
  if(!ignore&&live()){
   const pick=eggs.map((k,i)=>{const [a,b]=eggSpot(i);return [k,dist(x,y,a,b-6)]})
     .filter(([k,d])=>g.stock[k]&&!g.layout[k]&&d<8.5).sort((a,b)=>a[1]-b[1])
   if(pick.length)return pick[0][0]
  }
  return 'rack'
 }
 if(!lift('board')&&boardFace(x,y))return 'board'
 for(const k of ['timer','lamp','sketch','flowers'].sort((a,b)=>loc(b)[1]-loc(a)[1])){
  if(lift(k))continue
  if(near(k,foot[k][0]+1,volumes[k],k==='sketch'?10:4))return k
 }
 if(g.furn.tub){
  const [dx,dy]=off('tub',0,0),a=x-dx,b=y-dy
  if(!isHeld('duck')&&abs(a-77)<12&&abs(b-297)<10)return 'duck'
  if((abs(a-41)<14&&abs(b-231)<15)||(abs(a-17)<9&&abs(b-242)<26))return 'shower'
  if(abs(a-53)<50&&abs(b-290-(a-53)*.45)<35)return 'tub'
 }
 return ''
}
function linked(k,q){
 const sf=zoneOf(q)
 return k==='board'&&(sf==='board'||sf==='edge')||k==='bed'&&sf==='nest'
}
function movingWith(q){return drag?.moved&&linked(drag.k,q)}
function artistSpot(){
 const [x,y]=loc('sketch')
 if(support('sketch')==='desk')return place('chair')
 if(['counter','top'].includes(support('sketch')))return [x+27,y+14]
 const s=x>332?-1:1
 for(const d of [s,-s]){
  const a=x+d*39,b=y+5
  if(abs(a-232)*.5+abs(b-307)<141&&balconyClear('pet',a,b,16)&&!hiddenFloor(a,b,19)&&!inNest(a,b)&&b>=222)return [a,b]
 }
 return moveSpot('pet',x,y+21,{beside:true})?.slice(0,2)||[227,385]
}
// In addition to the floor footprint reserve the visible post, handrail
// and upright silhouette in screen space. A plate and its topping travel together.
let railCoverage,floorCoverage
function coverageOf(draw){
 const prev=pixels,X=ox,Y=oy
 const surface=new Uint32Array(W*H)
 try{
  pixels=surface;ox=100;oy=8
  draw()
 }finally{pixels=prev;ox=X;oy=Y}
 const a=new Uint32Array((W+1)*(H+1))
 for(let j=0;j<H;j++){
  let n=0
  for(let i=0;i<W;i++){
   if(surface[j*W+i])n++
   const b=j*(W+1)+i+1
   a[b+W+1]=a[b]+n
  }
 }
 return a
}
function clearRect(a,x,y,w,h,base){
 const l=cap(floor(x-w+99),0,W),r=cap(Math.ceil(x+w+102),0,W)
 const top=cap(floor(y-h+7),0,H)*(W+1),bottom=cap(Math.ceil(y+base+10),0,H)*(W+1)
 return a[bottom+r]-a[bottom+l]===a[top+r]-a[top+l]
}
function awayFromRails(x,y,w,h,base=3){
 railCoverage??=coverageOf(()=>{
  bathReturn();bathFront();backRails();frontGarden(0,{lamp:true})
  around(11,5,()=>B(62,100,6,7,0,71,wood,1))
  B(192,46,8,6,0,72,oak,1)
  // Full travel of the wind chime in a breeze.
  for(const i of [-1,1])frontGarden(i*182,{breeze:true,lamp:true})
 })
 return clearRect(railCoverage,x,y,w,h,base)
}
// A gap between the legs in the projection is not necessarily open floor.
// Use the original art, including every position of a rail or moving drawer.
// Cache this once. Real surfaces (the seat, worktops and stand) stay usable.
function fixedFurniture(){
 around(105,52,()=>{
  B(5,11,44,99,0,38)
  desk({drawer:false},0);desk({drawer:true,paperAvailable:true},0)
  bedside({noRadio:true},0)
  for(let angle=0;angle<4;angle++){
   chair({angle})
   if(angle>=2)chairRail({angle})
  }
 })
 around(11,5,()=>divider(0))
 refrigerator({},0)
 kitchen({noPan:true,cab:-1},0)
 kitchen({noPan:true,cab:3,ovenOpen:true},0)
}
// Half width, height above the contact point, and depth below it.
const floorShapes={
 plate:[21,9,10],plate2:[21,9,10],glass:[10,23,3],ball:[10,15,3],
 knife:[15,7,7],radio:[16,25,4],duck:[10,14,3],potted:[19,33,6],
 lamp:[14,41,5],flowers:[14,39,5],timer:[16,27,5],sketch:[24,28,11],
 board:[27,28,21],pet:[22,31,3],puddle:[32,13,12]
}
function floorShape(k){
 return floorShapes[k]||(edible(k)?[15,26,6]:[11,26,4])
}
function clearFloorArt(k,x,y){
 if(y>339||x<4)return true
 floorCoverage??=coverageOf(fixedFurniture)
 return clearRect(floorCoverage,x,y,...floorShape(k))
}
// The rightmost strip of the desk shares a silhouette with the daisy.
function reachesStand(k,x){
 return x+floorShape(k)[0]>431
}
function itemClear(k,x,y,r){
 if(k==='pet')return true
 if(edible(k))return awayFromRails(x,y,15,26,3)
 return awayFromRails(x,y,r,isDish(k)?10:k==='knife'?8:k==='potted'?32:23,isDish(k)?11:k==='knife'?8:3)
}
function onProp(k,q){
 return k==='bed'&&q==='nest'||k==='board'&&['board','edge'].includes(q)
}
// The wall, the back of the nightstand and the rim of the basket
// enclose two tiny slivers of floor. Test the full width, including
// the board and its contents. The cushion and stand are separate supports.
function hiddenFloor(x,y,r=0){
 return y<295&&x+r>=390||y<336&&x+r>=397||y<=342&&x+r>=419
}
function rearGap(x,y){
 if(x<389||x>545||y<219||y>338)return false
 if(y<259)return x>=469&&!deskCupboard(x,y)
 if(y>=294&&inNest(x,y)&&x<=501||x<397&&y>=295)return false
 // Use the visible inner ellipse for drops, not its much larger tap target.
 return ((x-450)/50)**2+((y-292)/30)**2>1
}
// Keep each footprint on the checked pad and clear of both pillow positions.
function cushionLimits(k){
 const dish=isDish(k),knife=k==='knife',r=widthFor(k,'nest')
 return [dish?434:knife?437:416+r,454-r,299,dish?301:knife?300:304]
}
function cushionSpot(k,x,y){
 const [l,r,a,b]=cushionLimits(k)
 return x>=l&&x<=r&&y>=a&&y<=b
}
function besideNest(k){
 return moveSpot(k,373,306,{beside:true,floorOnly:true,used:true})
}
function transport(k,p){
 if(isDish(k)){g[k].x=p[0];g[k].y=p[1];g[k].surface=p[2]}
 else flatLayout(k,...p)
}
function relocateProp(k,p){
 const [a,b]=loc(k),dx=p[0]-a,dy=p[1]-b
 if(p[0]===homes[k][0]&&p[1]===homes[k][1])delete g.furn[k]
 else g.furn[k]=p
 for(const q of placedKeys())if(linked(k,q)){
  const [u,v]=pointOf(q)
  transport(q,[u+dx,v+dy,zoneOf(q)])
 }
}
// Upgrade only inaccessible placements. Keep plate toppings, food IDs,
// water, knife offsets and the rest of each saved room intact.
function repairNook(){
 previewKey=''
 // Refit the old miniature place settings only when their newly restored
 // plate rims would overlap. Keep food IDs and the contents of both plates.
 if(dishes.every(k=>g[k].where==='room'&&zoneOf(k)==='desk')){
  const {plate:a,plate2:b}=g
  const nearRadio=radioAtDesk()&&dishes.some(k=>abs(g[k].x-415)<35&&abs(g[k].y-225)<13)
  const nearGlass=g.layout.glass&&zoneOf('glass')==='desk'&&dishes.some(k=>
   abs(g[k].x-g.layout.glass[0])<30&&abs(g[k].y-g.layout.glass[1])<24)
  if(nearRadio||nearGlass||((a.x-b.x)/43)**2+((a.y-b.y)/19)**2<=1.05){
   const p=deskPlan('plate',a.x,a.y)
   if(p)transport('plate',p)
  }
 }
 for(const k of portableProps){
  if(!g.furn[k]||support(k)!=='floor')continue
  const at=loc(k)
  if(!hiddenFloor(...at,foot[k][0])&&clearFloorArt(k,...at))continue
  for(const [x,y] of [[cap(at[0],145,375),max(275,at[1])],[369,308],[314,312],[221,267],[274,383],[150,290],homes[k]]){
   const p=findDecor(k,x,y)
   if(p){relocateProp(k,p);break}
  }
 }
 for(const k of placedKeys()){
  const [a,b]=pointOf(k),sf=zoneOf(k)
  if(sf==='nest'&&!cushionSpot(k,a,b)){
   const p=moveSpot(k,cap(a,427,446),cap(b,299,304))||besideNest(k)
   if(p)transport(k,p)
  }else if(sf==='floor'&&hiddenFloor(a,b,widthFor(k,'floor'))){
   const p=besideNest(k)
   if(p)transport(k,p)
  }else if(sf==='floor'&&!clearFloorArt(k,a,b)){
   const p=moveSpot(k,a,b,{beside:true,floorOnly:true})
   if(p)transport(k,p)
  }
 }
 if(g.layout.knife&&!stowed('knife')){
  const [a,b]=pointOf('knife'),[x,y]=knifeRest(),sf=zoneOf('knife')
  if(sf==='edge'?a!==x||b!==y:sf==='board'||knifeCrossesBoard(a,b)){
   const pos=moveSpot('knife',...loc('board'))||moveSpot('knife',...loc('board'),{beside:true,floorOnly:true})
   if(pos)transport('knife',pos)
  }
 }
 if(!stowed('radio')&&pairClips(loc('lamp'),speakerAt())){
  if(standVacant()&&!pairClips(loc('lamp'),speakerHome))dropLayout('radio')
  else {
   const p=besideNest('radio')
   if(p)transport('radio',p)
  }
 }
 for(const key of ['illPos','drop'])if(Array.isArray(g[key])&&rearGap(...g[key])){
  const p=besideNest(key==='drop'?'puddle':'pet')
  if(p)g[key]=p.slice(0,2)
 }
}
function clearOfDecor(k,x,y,sf){
 const r=widthFor(k,sf)
 if(sf==='floor'&&(hiddenFloor(x,y,r)||!clearFloorArt(k,x,y)))return false
 if(sf==='desk'&&support('flowers')==='stand'&&reachesStand(k,x))return false
 if(k==='radio'&&pairClips(loc('lamp'),[x,y]))return false
 if(sf==='nest'&&!cushionSpot(k,x,y))return false
 if(k==='knife'&&sf!=='edge'&&knifeCrossesBoard(x,y))return false
 for(const q of solids){
  if(!g.furn[q]&&!['bed','tub','sketch','flowers'].includes(q)||onProp(q,sf))continue
  if(support(q)!==sf&&!(sf==='floor'&&['bed','tub'].includes(q)))continue
  const [a,b]=loc(q),[w,h]=foot[q]
  if(q==='bed'||q==='tub'){
   if(((x-a)/(w+r*.6))**2+((y-b)/(h+r*.55))**2<1.08)return false
  }else if(abs(x-a)<w+r&&abs(y-b)<h+r*.44+3)return false
  else if(abs(x-a)<max(w,r)&&abs(y-b)<(y>b?20:volumes[q]))return false
 }
 return true
}
function spaceFor(k,x,y,sf,ignorePet=false,except=''){
 const [w,h]=foot[k],flat=mats.includes(k)
 if(sf==='floor'&&hiddenFloor(x,y,w))return false
 if(sf==='desk'&&reachesStand(k,x)&&(k==='lamp'||support('flowers')==='stand'))return false
 if(k==='lamp'&&except!=='radio'&&pairClips([x,y],speakerAt()))return false
 if(k==='board'&&g.layout.knife&&!stowed('knife')&&!linked(k,'knife')&&knifeCrossesBoard(...pointOf('knife'),x,y))return false
 if(flat){
  // Leave a reachable section of fabric. Never bury a small bath mat
  // beneath another object or under the swivel chair.
  if(k==='mat'&&(!g.layout.potted&&abs(x-146)<24&&abs(y-384)<25||
    placedKeys().some(q=>abs(pointOf(q)[0]-x)<widthFor(q,zoneOf(q))+5&&abs(pointOf(q)[1]-y)<17)))return false
  if(k==='mat'&&(inNest(x,y)||abs(x-loc('tub')[0])<51&&abs(y-loc('tub')[1])<36||
    abs(x-337)<32&&y>=232&&y<292))return false
  if(k==='mat'&&solids.some(q=>abs(loc(q)[0]-x)<foot[q][0]+6&&abs(loc(q)[1]-y)<foot[q][1]+8))return false
 }
 if(!flat){
  if((k==='board'||k==='bed')&&placedKeys().some(q=>{
   if(!linked(k,q)||!edible(q)&&!isDish(q)&&q!=='knife')return false
   const [a,b]=pointOf(q),[u,v]=loc(k)
   if(q==='knife')return !itemClear(q,...knifeRest(x,y),15)
   return !itemClear(q,x+a-u,y+b-v,widthFor(q,zoneOf(q)))
  }))return false
  const [mx,my]=loc('mat')
  if(abs(mx-x)<w+5&&abs(my-y)<h+6)return false
  if(!ignorePet&&!occupied(k)&&live()&&!pet.hidden&&!away&&abs(x-pet.x)<w+18&&abs(y-pet.y)<max(h+12,y>pet.y?volumes[k]+3:31))return false
  if(g.stage==='gone'&&!g.rinsing&&dist(x,y,...dropPoint())<w+15)return false
  if(sf==='desk'&&((abs(375-x)<w+4&&abs(205-y)<h+4)||
   shelfBooks.some((q,i)=>abs(x-357-i*5)<w+5&&abs(y-196-i*2.5)<h+3)))return false
  for(const q of placedKeys()){
   if(q===except||linked(k,q))continue
   const [a,b]=pointOf(q),r=widthFor(q,zoneOf(q))
   if(abs(x-a)<w+r+1&&abs(y-b)<h+r*.45+4)return false
   if(w<43&&abs(x-a)<max(w,r)+2&&abs(y-b)<(y>b?volumes[k]:q==='potted'?32:23))return false
  }
  if(!g.layout.potted&&abs(x-146)<w+15&&abs(y-384)<h+11)return false
  if(!g.layout.ball&&abs(x-271)<w+9&&abs(y-406)<h+7)return false
 }
 for(const q of flat?mats:solids){
  if(k===q)continue
  const [a,b]=loc(q),[u,v]=foot[q]
  if(((x-a)/(w+u+1))**2+((y-b)/(h+v+(flat?0:4)))**2<1.035)return false
  if(flat||w>45||u>45)continue
  if(abs(x-a)<max(w,u)+3&&abs(y-b)<(y>b?volumes[k]:volumes[q])+3)return false
 }
 return true
}
function safeFloor(k,x,y){
 const [w,h]=foot[k],flat=mats.includes(k),big=k==='bed'||k==='tub'
 const [u,v]=plane(x,y),m=flat?Math.ceil(w*.70):big?45:Math.ceil(w*.67)+2
 if(big){
  // Large objects can stand behind a rail. Their base never crosses
  // the sill. Keep the entire left and right gates free for walking.
  if(k==='bed'&&min(u,v)>=203&&max(u,v)<=255&&abs(x-232)<=29&&y<=392&&y>=368)return true
  if(x>=4&&x<=78&&y>=278&&y<=316&&u<=261&&v>=31&&x+w<137&&y+x*.5<356)return true
  if(k==='bed'&&x>=231&&x<=241&&y>=263&&y<=269&&y+x*.5>381&&y-x*.5>139)return true
  if(x>=346&&x<=460&&y>=292&&y<=336&&v<=257&&y>=289+(x-346)*.055&&
   (x>=425||y<=306)&&x-w>290)return true
  return false
 }
 if(hiddenFloor(x,y,w)||min(u,v)<m+2||max(u,v)>300-m)return false
 // Counter run, partition, desk, fridge and connected fixed cabinetry.
 if(u<198&&v<50+m||u<68+m&&v<107+m)return false
 if(u>=193-m&&v<54+m&&u<201+m)return false
 if(x<145+w&&x>42-w&&y-h<271)return false
 if(x>283-w&&x<293+w&&y-h<250)return false
 if(x>302-w&&y-h<243+(min(x,465)-319)*.43&&x<472+w)return false
 if(flat){
  if(abs(u-198)<m&&v>111-m&&v<145+m||abs(v-145)<m&&u>198-m)return false
  if(abs(u-157)<m&&v>161-m&&(v<179+m||v>237-m)||abs(v-161)<m&&u>157-m&&(u<175+m||u>245-m))return false
  return true
 }
 if(!clearFloorArt(k,x,y))return false
 if(abs(x-337)<w+26&&y>=232-h&&y<=289+h)return false
 if(x>133-w&&x<263+w&&y-h<246-(x-155)*.4+22)return false
 if(x>135-w&&x<230+w&&y+x*.5<354+volumes[k])return false
 if(x<128+w&&x>-60-w&&y-h<245)return false
 if(k==='board'){
  if(!awayFromRails(x,y,15,26,15)||!awayFromRails(x-15,y,12,9,10)||
     !awayFromRails(x+16,y,12,10,12)||!awayFromRails(x+6,y+11,10,5,7))return false
 }else if(!awayFromRails(x,y,w,volumes[k],h))return false
 return true
}
function findDecor(k,X,Y){
 if(!isDecor(k))return null
 if(rearGap(X,Y)){X=370;Y=307}
 if((k==='flowers'||k==='lamp')&&standTop(X,Y)){
  if(!g.layout.radio||!standVacant(k)||!spaceFor(k,...standSeat))return null
  if(k==='flowers'&&(placedKeys().some(q=>zoneOf(q)==='desk'&&reachesStand(q,pointOf(q)[0]))||
    portableProps.some(q=>q!==k&&support(q)==='desk'&&reachesStand(q,loc(q)[0]))))return null
  return standSeat.slice()
 }
 const x=round(X),y=round(Y),[a,b]=homes[k],[w,h]=foot[k]
 const flat=mats.includes(k),big=flat||k==='bed'||k==='tub'
 if(abs(x-a)<=(big?8:max(w*.60,14))&&abs(y-b)<=(big?7:max(13,h*.6))&&spaceFor(k,a,b,originals[k]||'floor'))return [a,b,originals[k]||'floor']
 if(y<100||y>456||x<-74||x>535)return null
 let sf='floor'
 if(!big){
  if(deskAt(x,y,9)||deskCupboard(x,y))sf='desk'
  else if(isBench(x,y,10)&&x>=139)sf='counter'
  else if(x>=42&&x<=138&&y>=117&&y<=168)sf='top'
 }
 if(sf==='floor'&&y<190)return null
 const valid=(A,B)=>{
  if(sf==='floor')return safeFloor(k,A,B)
  if(sf==='desk'){
   if(A>418&&B>222&&!g.layout.radio)return false
   const [u,v]=plane(A,B,38,337,209),m=w*.51
   return u>=5+m&&u<=48-m&&v>=11+m&&v<=110-m&&A>=310&&A<=427
  }
  if(sf==='counter'){
   const [u,v]=plane(A,B,45),m=w*.53
   const uSpan=k==='rack'?20:m
   return u>=6+uSpan&&u<=137-uSpan&&v>=2+m&&v<=44-m&&A>=139+w&&A<=225-w*.72&&
    (u+uSpan<=65||u-uSpan>=104||v-m>=34||v+m<=9)&&
    (B-volumes[k]>131||A-w>=183||A+w<172||k==='rack'&&B>143)
  }
  const [u,v]=plane(A,B,102),m=w*.49
  return u>=141+m&&u<=191-m&&v>=2+m&&v<=53-m&&A+w<135
 }
 for(let n=0;n<=(big?106:72);n+=2){
  for(let j=-n/2;j<=n/2;j++)for(const i of [1,-1]){
   const A=x+i*(n-2*abs(j)),B=y+j
   if(valid(A,B)&&spaceFor(k,A,B,sf))return [A,B,sf]
  }
 }
 return null
}
let previewKey='',previewPoint
function candidate(k,x,y){
 const key=[k,round(x),round(y),round(pet.x),round(pet.y),speakerAt(),support('lamp')].join()
 if(key!==previewKey){previewKey=key;previewPoint=findDecor(k,x,y)}
 return previewPoint
}
function atNewSpot(k,x,y,draw){
 const [a,b]=loc(k)
 around(round(x-a),round(y-b),draw)
}
function previewDecor(k,x,y,s){
 const p=k==='lamp'&&!stowed('radio')&&overPair(k,x,y)?null:candidate(k,x,y),[w,h]=foot[k]
 const [a,b]=p||(k==='lamp'&&pairClips([x,y],speakerAt())?loc(k):[round(x),round(y)])
 furnitureArt(k,a,b,s,t)
 atNewSpot(k,a,b,()=>{
  for(const q of placedKeys())if(linked(k,q))drawPlaced(q)
  if(occupied(k))displayPet()
 })
 const c=p?'3b946c':'b0503f'
 for(const j of [-1,1]){
  let i=a+j*w
  box(i-3,b+h-3,7,7,c,'fff9db',2)
  if(p)path([[i-2,b+h],[i-1,b+h+1],[i+2,b+h-2]],'fff9e1')
  else {ln(i-1,b+h-1,i+1,b+h+1,'fff9e1');ln(i+1,b+h-1,i-1,b+h+1,'fff9e1')}
 }
}
function occupied(k){
 if(!live()||away||pet.hidden)return false
 const [a,b]=loc(k)
 return k==='bed'&&(['bed','sleep'].includes(pet.at)||pet.at==='still'&&inNest(pet.x,pet.y))||
  k==='tub'&&pet.at==='bath'||k==='sketch'&&pet.at==='draw'||
  k==='mat'&&pet.at==='mat'||k==='porch'&&pet.at==='garden'||k==='rug'&&pet.at==='read'&&dist(pet.x,pet.y,a,b)<32
}
// Preview and commit share the very same contact points. The small table
// takes one object. A different object already there must never be covered.
const speakerHome=[446,245,'stand'],standSeat=[446,244,'stand']
function standTop(x,y){return deskCupboard(x,y)&&x>=424&&abs(y-242)<=16}
function speakerAt(){return stowed('radio')?null:g.layout.radio||speakerHome}
// Projected outlines, not just the feet. Include the floating music note
// above the speaker, so switching it on cannot draw through a lampshade.
function pairClips(l,r){
 if(!r||abs(l[0]-r[0])>=30)return false
 return l[1]+5>=r[1]-25&&r[1]+4>=l[1]-41||
    l[0]>=r[0]-12&&l[1]+5>=r[1]-48&&l[1]-41<=r[1]-22
}
function standVacant(except){
 return !portableProps.some(q=>q!==except&&support(q)==='stand')&&
  !placedKeys().some(q=>q!=='radio'&&q!==except&&zoneOf(q)==='stand')
}
function overPair(k,x,y){
 const [a,b]=k==='lamp'?g.layout.radio||speakerHome:loc('lamp')
 return abs(x-a)<=(k==='lamp'?16:14)&&y<=b+4&&y>=b-(k==='lamp'?24:40)
}
function exchangeAt(k,x,y){
 if(k!=='lamp'&&k!=='radio'||stowed('radio')||!overPair(k,x,y))return null
 const l=[...loc('lamp'),support('lamp')]
 const r=g.layout.radio?[...pointOf('radio'),zoneOf('radio')]:speakerHome
 // Free placement still works. Deliberate swaps use only supporting surfaces.
 if(![l,r].every(q=>['desk','stand','floor'].includes(q[2])))return null
 const home=l[0]===416&&l[1]===227,back=r[0]===415&&r[1]===225&&r[2]==='desk'
 const lamp=r[2]==='stand'?standSeat:back?[416,227,'desk']:r
 const speaker=l[2]==='stand'?speakerHome:home?[415,225,'desk']:l
 if(pairClips(lamp,speaker))return null
 if(lamp[2]==='floor'&&!safeFloor('lamp',lamp[0],lamp[1]))return null
 if(lamp[2]==='desk'&&!deskAt(lamp[0],lamp[1],0))return null
 if(speaker[2]==='desk'&&speaker[0]<383)return null
 if(speaker[2]==='desk'&&support('flowers')==='stand'&&reachesStand('radio',speaker[0]))return null
 if(lamp[2]!=='stand'&&!spaceFor('lamp',...lamp,false,'radio'))return null
 if(speaker[2]==='floor'&&(hiddenFloor(...speaker.slice(0,2),15)||!clearFloorArt('radio',...speaker)||!balconyClear('radio',speaker[0],speaker[1],14)))return null
 for(const q of placedKeys()){
  if(q==='radio')continue
  const [u,v]=pointOf(q),w=widthFor(q,zoneOf(q))
  if(abs(u-speaker[0])<w+15&&abs(v-speaker[1])<(isDish(q)?13:23))return null
 }
 return {lamp,speaker}
}
function swapPair(pair){
 const {lamp,speaker}=pair
 if(lamp[0]===416&&lamp[1]===227)delete g.furn.lamp
 else g.furn.lamp=lamp.slice()
 if(speaker[2]==='stand')dropLayout('radio')
 else flatLayout('radio',...speaker)
 previewKey='';save(g);sound('shut')
}
function dropDecor(k,x,y){
 if(!isDecor(k))return
 const p=findDecor(k,x,y);previewKey=''
 if(!p){sound('tap');return}
 const [a,b]=loc(k)
 if(p[0]===a&&p[1]===b)return
 const attached=occupied(k)
 relocateProp(k,p)
 if(attached){
  const pos=pet.at==='still'?place('bed'):place(pet.at)
  pet.move=null;pet.arc=0;[pet.x,pet.y]=pos
  if(ill(g,now))g.illPos=pos.slice(0,2)
 }
 save(g);sound('shut')
}

function place(k){
 if(k==='bed'||k==='sleep')return off('bed',445,308)
 if(k==='bath')return loc('tub')
 if(k==='mat')return off('mat',101,349)
 if(k==='read'&&g.furn.rug)return off('rug',341,333)
 if(k==='garden'&&g.furn.porch)return off('porch',224,390)
 if(k==='draw'&&g.furn.sketch)return artistSpot()
 if(k==='chair'||k==='study')return seatCenter(g.chair)
 if(k==='toy'&&g.surfaces.ball==='desk')return place('chair')
 if(k==='toy'){const [x,y]=ballPos();return clampBall(x+(x>240?-30:30),y-1)}
 return spots[k]||spots.rug
}
function listening(){return pet.at==='listen'&&live()&&!away}
function seated(){
 wake();stopActivity();settle('listen',true,place('chair'))
 pet.nextAct=t+15*60000;pet.listenUntil=now+15*60000;pet.talk=pet.smile=pet.blink=pet.lines=pet.jump=0;pet.nextTalk=pet.nextAct+14000
}
function finishListen(){
 if(!listening())return
 pet.nextTalk=t+rand(18000,48000);pet.untilWake=now+30000;settle('rug')
}
function zone(x,y){
 if(!behindRails(x,y))return 'porch'
 if(x<144&&y>261)return 'bath'
 if(x>=275&&y<363)return 'bed'
 return 'hall'
}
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
 pet.nextAct=t+rand(25000,65000)
}
function hopTo(points){
 let [x,y]=points.shift(),n=max(1,Math.ceil(dist(pet.x,pet.y,x,y)/39))
 pet.move={x,y,sx:pet.x,sy:pet.y,start:t,n,points}
}
function enter(){
 if(!live())return;
 pet.smile=0
 if(g.heatAt){settle('pan',true);room.stove=true}
 else if(wakeOnTime())return
 else if(g.napUntil>now){stopActivity();settle('sleep',true);pet.jump=pet.smile=pet.talk=0}
 else if(ill(g,now))settle('still',true,g.illPos||place('rug'))
 else if(sleeping())snuggle()
 else if(g.refuses)settle(pick(['garden','mat','wait','read']),true)
 else {
  const a=pick(['wait','wait','read','bath','garden','bed','fridge','rug','fridge','read','draw','mat'])
  if(a==='draw')activity('draw',true,true);else settle(a,true)
 }
 pet.nextTalk=t+rand(7200,24000)
}
function talk(){if(!live()||listening()||tuckedIn()||away||!hasTouched)return;pet.talk=t+speak();pet.nextTalk=t+rand(21000,69000)}
function happy(jump=true,occasion=''){
 pet.smile=occasion==='name'?t+2450:occasion==='ball'?t+1650:0;pet.jump=jump?t+810:0;pet.nextAct=t+rand(9300,23000)
}
function wake(){
 if(g.napUntil){endNap(g,now);save(g)}
 pet.smile=0;pet.untilWake=now+180000;
 if(pet.at==='sleep'){pet.at='bed';pet.nextAct=t+12000;pet.nextTalk=t+13000}
}
function celebratePeace(){
 // Wait to show the one heart until the pet is actually visible.
 pet.lines=0;room.curious=0;room.heart={generation:g.generation,start:null}
 if(!tuckedIn()&&!ill(g,now)&&!pet.hidden&&!listening()&&!g.heatAt){
  pet.smile=t+1700;pet.nextAct=max(pet.nextAct,t+2800)
 }
}
function sulk(){pet.lines=t+3400;pet.smile=0;pet.jump=0;pet.talk=0;sound('tap')}
function runOff(){
 sulk();room.running='';room.volley=null;room.mealMove=false;
 if(free()){settle(pick(['garden','mat','rug','wait'].filter(k=>k!==pet.at)));pet.nextAct=t+4700}
}
function bothered(){
 if(!live())return false;
 if(g.refuses||disturb(g,now)){runOff();save(g);return true}
 if(g.moves.length>=10)sulk()
 save(g);return false
}
function updateMotion(){
 if(!pet.move)return
 let m=pet.move,d=cap((t-m.start)/(290*m.n));
 pet.x=m.sx+(m.x-m.sx)*d;pet.y=m.sy+(m.y-m.sy)*d;pet.arc=abs(sin(d*m.n*PI))*13;
 if(d>=1){pet.arc=0;pet.move=null;if(m.points.length)hopTo(m.points);else pet.since=t}
}
function stopActivity(){
 room.running='';room.mealMove=false
}
function activity(k,auto=false,immediate=false){
 if(k==='toy'&&(stowed('ball')||lift('ball')))return
 if(!free()||pet.hidden||listening()||!auto&&g.refuses)return
 if(!auto){wake();care(g,now,'play');rememberPlay(g,k)}
 stopActivity();room.running=k;settle(k,immediate)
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
  if(d>=7400){room.running='';pet.at='rest';happy(false);save(g)}
 }
 if(k==='toy'&&(stowed('ball')||lift('ball'))){cancelBallPlay();return}
 if(k==='toy'&&d>750&&!room.volley){
  const [x,y]=ballPos()
  room.running='';pet.at='rest'
  if(dist(pet.x,pet.y,x,y)<60){
   const dest=clampBall(x+(pet.x>x?-47:47),y+rand(-21,21))
   launchBall([x,y],dest,false);happy(false,'ball')
  }
 }
}
function cancelBallPlay(){
 room.volley=null
 if(room.running==='toy')room.running=''
 if(pet.at==='toy'){
  pet.at='rest';pet.move=null;pet.arc=0;pet.nextAct=t+3500
 }
}
function ballPos(){
 const v=room.volley
 if(!v)return g.layout.ball||[271,406]
 const q=cap((t-v.start)/v.duration)
 return v.from.map((p,i)=>p+(v.to[i]-p)*q)
}
function ballHeight(){
 const v=room.volley;if(!v)return 0
 const q=cap((t-v.start)/v.duration)
 return v.lift*(q<.77?sin(PI*q/.77):.22*sin(PI*(q-.77)/.23))
}
function clampBall(x,y){
 if(rearGap(x,y))return [370,306]
 // Keep the ball inside the diamond and within reach at the bottom rail.
 let u=cap(y-157-(x-232)/2,12,288),v=cap(y-157+(x-232)/2,12,288)
 const p=P(u,v)
 return rearGap(...p)?[370,306]:p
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
  care(g,now,'play');rememberPlay(g,'toy');happy(false,'ball');pet.jump=t+405
  launchBall(v.to,v.back);sound('plop')
 }else{restBall(...v.to);save(g);sound('tap')}
}
function approachPlate(){
 if(!free()||listening()||panel||drag||isDish(carry)||fromDish(carry)||t<room.mealAt||room.wet&&pet.at==='bath'||pet.at==='sleep')return false
 const chosen=dishes.filter(k=>g[k].food&&g[k].where==='room').sort((a,b)=>g[a].served-g[b].served)
 const k=chosen.includes(room.mealMove)?room.mealMove:chosen[0]
 if(!k){room.mealMove=false;return false}
 const p=g[k]
 if(k!==room.mealMove){
  stopActivity();wake();room.mealMove=k
  const sf=p.surface==='board'?support('board'):p.surface
  let x=p.x+(p.x>250?-34:34),y=p.y+(p.y>385?-9:13)
  if(sf==='desk'||sf==='stand'){
   const occupied=placedKeys().some(q=>zoneOf(q)==='chair')
   if(!occupied)[x,y]=place('chair')
   else [x,y]=[293,277]
  }else if(['board','counter','top','shelf'].includes(sf)){
   x=223;y=264
  }else if(sf==='nest'){[x,y]=off('bed',367,306);if(x<40)[x,y]=off('bed',516,310)}
  else if(sf==='chair'){x=293;y=280}
  else {
   let [a,b]=clampBall(x,y);x=a;y=b
   if(y<242)y=256
  }
  if(pet.hidden)settle('door',true)
  settle('dine',false,[x,y]);return true
 }
 if(!pet.move&&t-pet.since>=950){eatPlate(k);room.mealAt=t+2000}
 return true
}
function routine(){
 playBall()
 if(!live()||away)return
 if(drag?.k==='pet'||drag?.moved&&isDecor(drag.k))return
 if(listening()){if(t>=pet.nextAct||now>=pet.listenUntil)finishListen();return}
 if(t>pet.nextBlink){pet.blink=t+145;pet.nextBlink=t+rand(2300,5050)}
 if(tuckedIn()){
  wakeOnTime()
  return
 }
 if(ill(g,now)||g.heatAt){pet.move=null;pet.jump=0;return}
 if(panel==='fridge'&&pet.hidden)return
 updateMotion();activityFrame()
 if(pet.at==='sleep'&&!pet.move){snuggle();return}
 if(approachPlate()||pet.move)return
 if(panel||drag||(carry&&carry!=='glass'&&!g.refuses)||room.wet&&pet.at==='bath')return
 if(sleeping()){if(pet.at!=='sleep'&&t>=pet.nextAct){stopActivity();settle('sleep')}return}

 if(t>pet.nextTalk&&!pet.hidden)talk()
 if(t<=pet.nextAct||room.volley)return
 stopActivity()
 if(pet.hidden)settle('door')
 else if(!g.refuses&&g.study&&!g.study.rest&&!['bath','bed'].includes(pet.at)){
  if(!['sleep','bath','study'].includes(pet.at)){pet.at='study';pet.since=t}
  pet.nextAct=t+45000
 }else{
  let dest=pick(['rug','read','read','toy','bed','wait','garden','door','fridge','draw','mat','bath'])
  if(g.favorites.length&&Math.random()<min(.40,g.favorites.length*.08))dest=pick(g.favorites)
  if(dest==='fridge'&&(pet.at!=='door'||g.refuses))dest='door'
  if(dest==='toy'&&(stowed('ball')||lift('ball')||t<room.ballRest||ballPos()[1]<225))dest='wait'
  if(dest===pet.at)dest='rug'
  if(['draw','toy','read'].includes(dest))activity(dest,true);else settle(dest)
 }
 if(g.refuses)pet.nextAct=t+rand(5800,14000)
}
