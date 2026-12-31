// 一颗小冻 · 11 面板显示、命中检测、喂食/清洗/烹饪/拖放/信件/按压交互
function availableLetter(){return awake()&&g.letters.length>0&&g.letters[0].wake<=now}
function show(p){
 const switching=p!==panel
 if(switching)hideName()
 if(panel==='calendar'&&switching)room.cal=0
 panel=p;modeStart=t;skyLast=-5000;
 form.hidden=p!=='name';answer.hidden=p!=='reply';
 if(p==='name'){given.value='';birthAt=t;}
 if(p==='reply'){document.querySelector('#answer span').textContent=answers[g.letters[0].id];readAt=t}
 if(!p){document.querySelector('#answer span').textContent='';given.blur()}
 // Present each new panel and its veil together, independent of the animation throttle.
 if(switching){
  if(!p){modal.fill(0);paperCtx.clearRect?.(0,0,464,400)}
  redraw()
 }
 paperView.hidden=!p
}
function tapFridge(){
 if(panel==='fridge'){closeIce(g,now);g.open=false;show('');sound('shut')}
 else{openIce(g,now);g.open=g.stage==='start';show('fridge');sound('open')}
 save(g)
}
function pour(){
 if(g.filled)return;
 g.cup=true;g.tray=true;g.filled=true;pouring=t;sound('pour');save(g)
}
function hatch(){
 if(g.stage!=='start'||g.elapsed<CHILL)return;
 g.stage='name';g.open=false;show('name');save(g);sound('chime')
}
function oneChar(v){
 v=v.normalize('NFC').replace(/[\s\u0000-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069\ufeff]/gu,'');
 if(typeof Intl.Segmenter==='function'){let a=new Intl.Segmenter(undefined,{granularity:'grapheme'});return a.segment(v)[Symbol.iterator]().next().value?.segment||''}
 return Array.from(v)[0]||''
}
let composing=false;
given.addEventListener('compositionstart',()=>composing=true);
given.addEventListener('compositionend',()=>{composing=false;given.value=oneChar(given.value)});
given.addEventListener('input',e=>{if(!e.isComposing&&!composing)given.value=oneChar(given.value)});
given.onfocus=()=>{focused=true;sizePanel()};given.onblur=()=>{focused=false;sizePanel()};
for(let j=0;j<2;j++)$(j?'girl':'boy').onclick=()=>{g.gender=j;sound('plop');save(g)}
form.onsubmit=ev=>{
 ev.preventDefault();if(composing||g.stage!=='name')return;
 let c=oneChar(given.value);if(!c){given.focus();return}if(g.gender==null){sound('tap');return}
 g.name=c+'冻';now=Date.now();arrive(g,now);show('');save(g);
 settle('rug',true);pet.untilWake=now+10*60000;pet.nextTalk=t+4200;happy(true,'name');sound('hop');flare(238,254)
}
function carryPoint(){
 if(fromDish(carry))return pointOf(fromDish(carry))
 if(eggs.includes(carry))return g.layout[carry]||eggSpot(eggs.indexOf(carry))
 if(carry==='baked')return [241,188]
 if(shelfKeys.includes(carry)&&!g.layout[carry])return [148,239]
 if(carry==='puddle')return dropPoint()
 if(isDish(carry))return pointOf(carry)
 if(carry==='glass')return g.layout.glass||glassSpot(g.tumbler.sink)
 if(carry&&g.layout[carry])return g.layout[carry]
 if(carry==='cloth')return [-33,220]
 if(carry==='coral')return [-48,227]
 return ({solid:[147,231],liquid:[154,233],fried:HOB,knife:[HOOK[0],HOOK[1]+31],pan:HOB})[carry]||[227,242]
}
function rect(x,y,a,b,c,d){return x>=a&&x<=c&&y>=b&&y<=d}
function hit(x,y,ignore=false){
 const near=(a,b,c,d=c)=>abs(x-a)<=c&&abs(y-b)<=d;
 if(panel==='fridge'){
 if(g.stage==='start'){
 if(near(...(g.tray?[215,310]:[176,118]),44,30)||g.elapsed>=CHILL&&near(176,99,49,37))return 'tray';
 if(near(...(g.cup?[94,306]:[174,184]),30,35))return 'cup'
 }else if(live()){
 if(pet.hidden&&near(173,111,44,39))return 'peek'
 for(const [key,a,b] of fridgeSlots)if(g.stock[key]&&!g.layout[key]&&near(a,b-16,24,23))return key
 }
 if(x>268||x<65||y<37||y>360)return 'door';
 return 'inside'
 }
 if(panel==='paper')return near(382,83,21)?'close':near(117,324,21)?'undo':near(232,324,27,23)?'send':rect(x,y,92,101,370,278)?'draw':'outside'
 if(panel)return panel;
 if(!ignore&&onDial(x,y))return 'dial'
 if(!ignore){
  if(g.stage==='gone'&&g.rinsing&&near(161,155,23,21))return 'sink'
  if(g.stage==='gone'&&!g.rinsing&&near(...dropPoint(),33,15)&&!(carry==='puddle'&&inBasin(x,y)))return 'puddle'
  if(tapControl(x,y))return 'sink'
  const found=storedAt(x,y);if(found)return found
  const dk=dishAt(x,y)
  const glass=g.layout.glass
  if(glass&&!stowed('glass')&&!lift('glass')&&near(glass[0],glass[1]-10,8,11)&&(!dk||glass[1]>g[dk].y||y<g[dk].y-8))return 'glass'
  if(dk&&!(zoneOf(dk)==='counter'&&panArea(x,y)&&y<=131&&!isHeld('pan')))return dk
  const [bx,by]=ballPos()
  if(!stowed('ball')&&!lift('ball')&&near(bx,by-7-ballHeight(),13,13))return 'ball'
  if(g.angle>=2&&onChairRail(x,y))return 'chair'
  if(live()&&!away&&!pet.hidden&&near(pet.x,pet.y-14-(pet.move?pet.arc||0:0),22,20)){
   if(live()&&g.lastNote<calendarKey(now)&&room.drawer&&near(354,245,16,9)&&!listening())return 'paper'
   return 'pet'
  }
  if(carry==='glass'&&inBasin(x,y)&&!g.tumbler.sink)return 'sink'
  if(!isHeld('glass')&&!g.tumbler.sink&&near(142,113,13,15))return 'glass'
  if(!isHeld('glass')&&g.tumbler.sink&&near(164,162,11,10))return 'glass'
  if(carry){
   let [a,b]=carryPoint()
   if(carry==='knife'&&g.layout.knife){
    if(abs(x-a)<17&&abs(y-b+(x-a)*.43)<5)return carry
   }else if(near(a,b-12,15,14))return carry
  }
  const keys=Object.keys(g.layout).filter(k=>!stowed(k)&&k!=='ball'&&!lift(k)&&!(k===room.fabric&&room.dry>t||reading(k))).sort((a,b)=>g.layout[b][1]-g.layout[a][1])
  if(zoneOf('knife')==='edge'&&g.layout.knife&&!lift('knife')){
   const [kx,ky]=g.layout.knife
   if(abs(x-kx)<17&&abs(y-ky+(x-kx)*.46)<6)return 'knife'
  }
  for(const k of keys){
   const [a,b]=g.layout[k]
   if(k==='knife'){if(abs(x-a)<17&&abs(y-b+(x-a)*.43)<6)return k;continue}
   if(k==='pan'){if(near(a,b-4,17,13)||panGrip(x,y,a,b-3))return k;continue}
   const r=widthFor(k,zoneOf(k))
   if(near(a,b-8,r+2,edible(k)?13:16))return k
  }
 }
 const furniture=decorHit(x,y,ignore)
 if(furniture)return furniture
 if(g.study&&!ignore){let b=clockBounds(screenScale);if(rect(x,y,b.left,b.top,b.left+b.width,b.top+b.height+4))return 'timer'}
 if(near(469,185,19,19))return 'calendar'
 if(near(507,196,16,19))return 'picture'
 if(near(...WALL_CLOCK,20))return 'clock'

 if(near(speakerHome[0],speakerHome[1]-10,16,15)&&!isHeld('radio'))return 'radio'
 if(g.pillowInside&&availableLetter()&&near(...pillowSpot(false),15,10))return 'letter'
 if(near(...pillowSpot(g.pillowInside),23,13))return 'pillow'
 if(g.furn.bed&&inNest(x,y))return 'bed'
 if(live()&&g.lastNote<calendarKey(now)&&room.drawer&&near(354,245,21,10)&&!ignore)return 'paper'

 const [cx,cy]=place('chair')
 if(onChairRail(x,y)||(ignore&&bySeat(x,y))||near(cx,cy+14,24,10)||abs(x-cx)+2*abs(y-cy)<26)return 'chair'
 if(deskAt(x,y,1)&&ignore)return 'desk'
 if(near(364,242,31,14)||near(392,251,17,16))return 'drawer'
 if(near(375,201,5,13))return 'pen'
 if(near(363,191,13,14)){
  const i=cap(round((x-354)/5),0,3),q=shelfBooks[i]
  if(!isHeld(q)&&!reading(q))return q
  return 'books'
 }
 if(bySeat(x,y))return 'chair'
 if(deskAt(x,y,1))return 'desk'
 if(inNest(x,y))return 'bed'
 if(near(-33,207,8,18)&&!isHeld('cloth'))return 'cloth'
 if(near(-48,214,8,18)&&!isHeld('coral'))return 'coral'
 if(near(6,194,18,13))return 'soap'
 if(near(...off('tub',77,297),12,10)&&!isHeld('duck'))return 'duck'
 if(near(...off('tub',41,231),17,15)||near(...off('tub',17,257),15,12)||near(...off('tub',18,236),9,22))return 'shower'
 if(!g.furn.tub&&(near(53,288,51,28)||near(67,320,30,17)))return 'tub'
 if(live()){
  const a=eggs.map((k,i)=>{let [u,v]=eggSpot(i);return [k,dist(x,y,u,v-6)]}).filter(([k,d])=>g.stock[k]&&!g.layout[k]&&d<13).sort((a,b)=>a[1]-b[1])
  if(a.length)return a[0][0]
 }
 if(near(146,372,20,18)&&!isHeld('potted'))return 'potted'
 if(near(94,198,46,50)||near(82,250,40,20))return 'fridge'
 if(hookHit(x,y,1)&&!isHeld('knife'))return 'knife'
 if(!isHeld('pan')&&panGrip(x,y))return !ignore&&(g.pan||g.heatAt)?'cooking':'pan'
 if(panArea(x,y)){
  if(isHeld('pan')&&ignore&&drag?.k!=='pan'||g.layout.pan)return 'stove'
  if(ignore)return 'pan'
  if(g.pan)return g.fry?'cooking':'fried'
  return 'skillet'
 }
 if(boardFace(x,y))return 'board'
 if(inBasin(x,y))return ignore||carry?'sink':'basin'
 if(isBench(x,y,1)&&x>140)return 'counter'
 const faceY=y+x*.5
 if(x>=209&&x<=268&&faceY>=278&&faceY<=312||g.ovenOpen&&near(247,199,27,13)){
  if(ignore)return 'oven'
  if(g.oven&&g.ovenOpen&&!g.bake)return 'baked'
  return 'oven'
 }
 if(x>=139&&x<=209&&faceY>=278&&faceY<=313||room.cab===3&&x>=140&&x<=243&&faceY>=310&&faceY<=352&&y-x*.5<=169&&y-x*.5>=94)return 'cab'
 if(near(142,114,13,15))return 'coaster'
 if(near(146,110,19,24)||near(122,136,28,11))return 'shelf'
 if(x>=344&&x<=453&&y>=81+(x-344)*.5&&y<=164+(x-344)*.5)return 'window'
 if(near(109,101,61,21)||near(60,121,22,16))return 'lights'

 if(near(343,342,9,15))return 'chime'

 for(const k of mats){
  const [a,b]=loc(k),[w,h]=foot[k]
  if(((x-a)/w)**2+((y-b)/h)**2<=.8)return k
 }
 if(abs(x-232)*.5+abs(y-309)<150)return 'floor'
 return ''
}
const loose=['knife','radio','duck','ball','potted','cloth','coral'];
const supplies=[...baskets,'fried','baked'];
function movable(k){return k==='pillow'||isDecor(k)||loose.includes(k)||edible(k)||isDish(k)||['cup','tray','pet','glass','plate','puddle','paper','peek','letter'].includes(k)}
function point(ev){
 let b=(panel?paperView:canvas).getBoundingClientRect()
 return panel?[round(464*(ev.clientX-b.left)/b.width),round(400*(ev.clientY-b.top)/b.height)]:[round(W*(ev.clientX-b.left)/b.width)-100,round(H*(ev.clientY-b.top)/b.height)-8]
}
function hot(active){
 room.stove=active;
 if(active)flowSound('sizzle',3850);else stopSound('sizzle')
}
function panOff(){
 g.heatAt=0;hot(false)
 if(live()&&pet.at==='pan'){settle('rug');if(ill(g,now))g.illPos=[pet.x,pet.y]}
 save(g)
}
function onPan(){
 if(!live()||away||listening()||g.pan||g.layout.pan||g.heatAt||g.refuses)return
 stopActivity();wake();settle('pan',true);g.heatAt=now;hot(true);sulk();save(g)
}
function endLife(animate=true){
 hideName()
 if(away)backHome()
 
 pet.smile=0
 let [x,y]=dropPoint()
 room.wet=false;room.stove=false;room.rinse=0;room.running='';room.volley=null;room.mealMove=false;
 stopSound('shower');hot(false);faucet(false);pet.hidden=false;pet.move=null;pet.jump=0;pet.at='';melt=animate?t:t-1300;drag=carry=null;
 show('');save(g);if(animate){sound('melt');flare(x,y,'drop',12)}
}
function spill(x,y){
 if(!live())return
 die(g,now,[round(x),round(y)]);endLife()
}
function noticeMeal(){
 if(!g.refuses||!free()||listening()||tuckedIn())return
 room.curious=t+7200;pet.lines=0;happy(false);talk()
}
function getFood(k){
 const food=kind(k)
 if(!food)return ''
 const source=fromDish(k)
 if(source){
  const p=g[source]
  p.food='';p.served=0
  if(room.mealMove===source)room.mealMove=false
  carry=null
  return food
 }
 if(baskets.includes(k)){
  g.stock[k]=g.extra[k]?.shift()||null
 }else if(k==='fried'){g.pan='';g.fry=0;hot(false)}
 else if(k==='baked'){g.oven='';g.bake=0}
 delete g.foods[k];dropLayout(k);carry=null;return food
}
function mouth(food,served){
 if(!live()||!food)return
 eat(g,now,food);wake();stopActivity();room.curious=t+3900;pet.lines=0;sound('plop');
 flare(pet.x,pet.y-8,['water','juice','milk'].includes(food)?'bubble':'crumb',6)
 if(!['water','juice','milk'].includes(food))care(g,now,served?'plate':'hand')
 if(ill(g,now)){
  pet.move=null;g.illPos=[pet.x,pet.y];pet.at='still';pet.jump=pet.smile=0
 }else if(!listening()){pet.at='rest';pet.move=null;happy()}
 // Only a consumed meal from a real plate counts. Placing or lifting it does not.
 if(served&&makePeace(g))celebratePeace()
 save(g)
}
function feed(k){
 if(!live()||away||pet.hidden||g.heatAt||!edible(k))return
 mouth(getFood(k),false)
}
function serve(k,which){
 const p=g[which]
 if(!dishVisible(which)||p.where==='sink'||!live()||!kind(k)||['water','juice','milk'].includes(kind(k)))return false
 if(p.dirty||p.food)return false
 const food=getFood(k);if(!food)return false
 p.food=food;p.served=now;room.mealMove=false;room.mealAt=t+3000
 sound('plop');save(g);return true
}
function eatPlate(which){
 const p=g[which]
 if(!p||!live()||away||g.heatAt||!p.food||pet.hidden)return
 const food=p.food
 p.food='';p.dirty=true;p.served=0
 if(carry===which)carry=null
 room.mealMove=false;mouth(food,true)
}
function cupboardTap(){
 room.cab=room.cab<0?3:-1;g.dishDrawerOpen=room.cab===3
 sound(room.cab===3?'open':'shut')
}
function dishVisible(k){return g[k].where!=='drawer'||room.cab===3}
function dishScale(k){
 const p=g[k]
 return p.where==='drawer'?.56:p.where==='sink'?.77:
  ['board','counter','top','shelf'].includes(p.surface)?.62:
  ['chair','nest'].includes(p.surface)?.76:1
}
function dishAt(x,y,except){
 let closest=null,d=Infinity
 for(const k of dishes){
  const p=g[k];if(!dishVisible(k)||k===except||lift(k))continue
  const a=dishScale(k),dx=abs(p.x-x),dy=y-p.y
  if((p.surface==='desk'||p.surface==='stand')&&dx*dx/484+(dy-1)*(dy-1)/100>1.07)continue
  if(p.where==='sink'&&y<158)continue
  if(dx>round(20*a)+2||dy<-(p.food?25:9)*a-2||dy>10*a+2)continue
  let score=dx+abs(dy)*1.15
  if(score<d){closest=k;d=score}
 }
 return closest
}
function basinDish(){return dishes.find(k=>g[k].where==='sink')}
// Only pressing the faucet opens the valve. The bowl is a drop target.
function tapControl(x,y){
 // The original curved metal spout and its base, with a little touch padding.
 // End above the rim of the inserted glass, and above either plate.
 if(y<=149&&dist(x,y,157,148)<=11.5)return true
 if(x>=146&&x<=156&&y>=145&&y<=161)return true
 return x>=158&&x<=168&&y>=144&&y<=(g.tumbler.sink?151:155)
}
function inBasin(x,y){
 const [u,v]=plane(x,y,46)
 return u>=67&&u<=102&&v>=10&&v<=32||abs(x-163)<11&&y>139&&y<=171
}
const FILL_TIME=950
function waterline(){
 if(g.tumbler.full)return 1
 return room.filling?cap((t-room.filling)/FILL_TIME):0
}
function returnGlass(){
 if(room.filling)faucet(false)
 g.tumbler.sink=false;dropLayout('glass')
 if(carry==='glass')carry=null
}
function clearSink(forKey){
 const k=basinDish()
 if(g.rinsing&&forKey!=='puddle')return false
 if(k&&k!==forKey){
  const p=g[k]
  if(p.dirty&&forKey!=='puddle')return false
  const spot=moveSpot(k,153,258,{used:true})
  if(!spot)return false
  dockDish(p,'room',spot[0],spot[1]);p.surface=spot[2]
 }
 if(forKey!=='glass'&&g.tumbler.sink){
  returnGlass()
  putHere('glass',150,263,{used:true})
 }
 if(room.tap)faucet(false)
 return true
}
function wateredPot(x,y){
 let [a,b]=g.layout.potted||[146,384]
 if(abs(x-a)<=18&&y>=b-36&&y<=b+6)return ['herb',a,b]
 const [u,v]=loc('flowers');if(abs(x-u)<=17&&y>=v-40&&y<=v+6)return ['daisy',u,v]
 return null
}
function glassDrop(x,y,onPet,target){
 carry=null
 const cup=g.tumbler
 const plant=cup.full&&wateredPot(x,y)
 if(plant){
  const [which,a,b]=plant
  if(cup.sink&&room.tap)faucet(false)
  cup.sink=false;cup.full=false
  if(which==='herb')room.lastHerb=t
  else room.lastDaisy=t
  // A full tumbler gives one drink. The empty glass remains in reach.
  let done=false
  const prefer=a<230?1:-1
  for(const [dx,dy] of [[prefer*28,2],[prefer*35,6],[-prefer*31,1],[0,-23]]){
   const p=moveSpot('glass',a+dx,b+dy,{used:true})
   if(!p||p[2]!=='floor'||abs(p[0]-a)<24&&abs(p[1]-b)<23||
      !pet.hidden&&live()&&abs(pet.x-p[0])<29&&abs(pet.y-p[1])<24)continue
   flatLayout('glass',...p);done=true;break
  }
  if(!done)parkBy('glass',a,b)
  sound('pour')
 }else if(inBasin(x,y)||tapControl(x,y)){
  if(!clearSink('glass')){sound('tap');return}
  dropLayout('glass');cup.sink=true
  sound('dish')
 }else if(onPet&&cup.full&&live()&&!pet.hidden&&!away&&!g.heatAt&&!g.refuses){
  if(cup.sink&&room.tap)faucet(false)
  cup.sink=cup.full=false
  parkBy('glass',pet.x,pet.y)
  mouth('water',false);return
 }else if(onPet){
  if(cup.sink)faucet(false)
  cup.sink=false;parkBy('glass',pet.x,pet.y);sound('tap')
 }else if(abs(x-142)<=13&&abs(y-114)<=15){
  returnGlass();sound('dish')
 }else{
  const spot=moveSpot('glass',x,y,{target})
  if(spot){
   if(cup.sink&&room.tap)faucet(false)
   cup.sink=false;flatLayout('glass',...spot);sound('dish')
  }else sound('tap')
 }
 save(g)
}
function faucet(on){
 room.tap=on;room.rinse=0;room.rinseKey=null;room.filling=0;room.unmaking=0;
 if(!on){stopSound('tapWater');return}
 flowSound('tapWater',2450)
 const k=basinDish()
 if(g.stage==='gone'&&g.rinsing)room.unmaking=t||1
 else if(k&&g[k].dirty){room.rinseKey=k;room.rinse=t||1}
 else if(g.tumbler.sink&&!g.tumbler.full)room.filling=t||1
}
function flush(){
 if(g.stage!=='gone'||!g.rinsing||!room.tap)return;
 const lightDial=g.lightDial;g=newCup(g);if(lightDial!=null)g.lightDial=lightDial;room.cab=-1;g.dishDrawerOpen=false;room.drawer=false;g.pillowInside=false;room.rinse=0;room.mealMove=false;room.mealAt=0;
 stopActivity();faucet(false);wash(false);hot(false);drag=carry=null;pet.lines=0;pet.smile=0;pet.hidden=false;
 burst=[];show('');pouring=-5000;save(g);sound('chime');flare(164,164,'bubble',9);flare(107,186,'twinkle',6)
}
function checkWaterTarget(){
 if(room.filling&&(!g.tumbler.sink||g.tumbler.full)||
    room.rinse&&(basinDish()!==room.rinseKey||!g[room.rinseKey]?.dirty))faucet(false)
}
function sinkTap(){
 if(room.tap){faucet(false);sound('tap');return}
 faucet(true);sound('plop')
}
function dishDrop(which,x,y,onPet,target){
 const p=g[which]
 if(!dishVisible(which))return
 carry=null
 const from=p.where
 if(onPet&&p.food&&live()&&!g.heatAt){
  const loc=moveSpot(which,pet.x,pet.y,{beside:true})
  if(loc){dockDish(p,'room',loc[0],loc[1]);p.surface=loc[2]}
  eatPlate(which);return
 }
 if((inBasin(x,y)||tapControl(x,y))&&!p.food&&!g.rinsing){
  if(!clearSink(which)){sound('tap');return}
  dockDish(p,'sink')
  sound('dish')
 }else if(target==='cab'&&!p.food&&!p.dirty){
  if(from==='sink')faucet(false)
  dockDish(p,'drawer');room.cab=3;g.dishDrawerOpen=true;sound('dish')
 }else{
  const spot=moveSpot(which,x,y,{target})
  if(!spot){sound('tap');return}
  if(from==='sink')faucet(false)
  dockDish(p,'room',spot[0],spot[1]);p.surface=spot[2]
  if(p.food)room.mealAt=t+2000
  sound('dish')
 }
 room.mealMove=false
 save(g)
}
function cook(k){
 const a=kind(k),raw=uncut[a]||a
 if(!edible(k)||!panMenu[raw]||g.pan||g.layout.pan||g.heatAt||!live())return false
 g.pan=getFood(k);g.fry=now+(uncut[a]?2800:recipeTime.fry);hot(true);room.steam=t;save(g);return true
}
function bake(k){
 const raw=kind(k)
 if(!edible(k)||!ovenMenu[uncut[raw]||raw]||g.oven||!live())return false
 const ingredient=getFood(k)
 g.oven=uncut[ingredient]||ingredient;g.bake=now+recipeTime.bake;g.ovenOpen=false;carry=null;sound('shut');save(g);return true
}
function ovenTap(){
 g.ovenOpen=!g.ovenOpen
 if(g.bake>0)g.bake=-max(1,g.bake-now)
 else if(g.bake<0&&!g.ovenOpen)g.bake=now-g.bake
 sound(g.ovenOpen?'open':'shut');save(g)
}
function stoveTap(){
 if(g.heatAt){panOff();sound('tap');return}
 if(g.fry>0){g.fry=-max(1,g.fry-now);hot(false)}
 else if(g.fry<0){g.fry=now-g.fry;hot(true)}
 else if(!g.pan)hot(!room.stove)
 sound('tap');save(g)
}
function bathed(){
 if(!live()||pet.at!=='bath')return
 g.bath=now;g.soaked=true;happy(false);care(g,now,'bath');save(g)
}
function wash(on=!room.wet){
 room.wet=on
 if(on){flowSound('shower',1560);sound('plop');bathed()}
 else stopSound('shower')
}
function moveHome(k,x,y){
 if(!live()||g.refuses)return
 if(k==='sleep'){snuggle();sound('rustle');return}
 if(k==='listen'&&!ill(g,now)){seated();sound('tap');save(g);return}
 if(k==='draw'&&!ill(g,now)){if(listening())pet.at='rest';activity('draw',false,true);return}
 wake();stopActivity();settle(k==='listen'?'chair':k,true,k==='rest'?[x,y]:null)
 pet.nextAct=t+rand(29000,51000)
 pet.jump=pet.talk=0

 if(ill(g,now))g.illPos=[pet.x,pet.y]
 if(k==='bath'&&room.wet)bathed()
 sound('plop');save(g)
}
function cartonDock(k,x,y){
 if(kind(k)!=='egg'||!live()||!rackHit(x,y))return false
 const holes=eggs.filter(q=>q===k||!g.stock[q]||g.layout[q])
 if(!holes.length)return false
 function delta(q){const [a,b]=eggSpot(eggs.indexOf(q));return dist(a,b-4,x,y)}
 const q=holes.sort((a,b)=>delta(a)-delta(b))[0]
 if(k===q)dropLayout(k)
 else if(eggs.includes(k)){
  // Reassign the displaced slot without teleporting another loose egg.
  g.stock[k]=g.stock[q]||null
  if(g.layout[q])flatLayout(k,...g.layout[q],zoneOf(q))
  else dropLayout(k)
 }else{
  // Yesterday's loose eggs have their own IDs. Preserve an occupied surface.
  if(g.layout[q]&&g.stock[q])parcel(g,g.stock[q],...g.layout[q],zoneOf(q))
  getFood(k)
 }
 g.stock[q]='egg';dropLayout(q);carry=null;room.docked=q;room.dockedAt=t
 sound('dish');save(g);return true
}
function putDown(k,x,y,fly=false,gesture=null){
 if(fixedProps.includes(k))return
 if(k==='pillow'){
  const next=pillowTarget(x,y,gesture)
  if(next!==g.pillowInside){g.pillowInside=next;sound('rustle');save(g)}
  return
 }
 const pair=exchangeAt(k,x,y)
 if(pair){swapPair(pair);return}
 if((k==='lamp'||k==='radio')&&!stowed('radio')&&overPair(k,x,y)){sound('tap');return}
 if(isDecor(k)){dropDecor(k,x,y);return}
 if(pocket(k,x,y))return
 const over=hit(x,y),target=hit(x,y,true),lit=live()&&!away&&!pet.hidden
 const onPet=lit&&!deskAt(x,y,1)&&dist(x,y,pet.x,pet.y-13)<(k==='pan'?29:23)
 if(k==='ball'){
  if(!onPet&&rearGap(x,y)){
   const dest=besideNest('ball')
   if(dest){room.volley=null;room.ballRest=t+85000;flatLayout(k,...dest);sound('tap');save(g)}
   return
  }
  if(y<110||abs(x-232)*.5+abs(y-309)>172){sound('tap');return}
  if(!onPet&&(stowed('ball')||deskAt(x,y,4)||bySeat(x,y)||onBoard(x,y)||inNest(x,y)||isBench(x,y)||!fly||gesture&&t-gesture.pt>85)){
   const spot=moveSpot(k,x,y,{target})
   if(spot){room.volley=null;room.ballRest=t+85000;flatLayout(k,...spot);sound('tap');save(g)}
   return
  }
  dropBall(x,y,fly,gesture);return
 }
 if(k==='puddle'){
  if(g.stage!=='gone')return
  carry=null
  if(inBasin(x,y)){
   if(!clearSink(k))return
   g.rinsing=true;g.drop=[163,163];faucet(false);sound('plop')
  }else{
   const spot=moveSpot(k,x,y,{target})
   if(spot){g.rinsing=false;g.drop=spot.slice(0,2);room.unmaking=0;sound('tap')}
  }
  save(g);return
 }
 if(k==='glass'){glassDrop(x,y,onPet,target);return}
 if(isDish(k)){dishDrop(k,x,y,onPet,target);return}
 if(k==='pet'){
  if(!live())return
  if(g.refuses&&tuckedIn())wake()
  if(g.refuses){runOff();return}
  if(g.heatAt)panOff()
  if(isDish(over)&&g[over].food){
   let p=g[over]
   if(p.surface==='desk')moveHome('chair',...place('chair'))
   else moveHome('rest',...clampBall(x+30,max(y+8,260)))
   eatPlate(over);return
  }
  if(['pan','skillet'].includes(target)&&!g.pan&&!g.layout.pan){if(listening())pet.at='rest';if(!bothered())onPan();return}
  if(rearGap(x,y)&&target!=='pillow'&&target!=='letter'){
   const p=besideNest('pet');if(p)moveHome('rest',p[0],p[1])
   return
  }
  let destination=['tub','duck','shower'].includes(target)?'bath':['bed','pillow','letter'].includes(target)?'sleep':
   target==='chair'?'listen':target==='sketch'?'draw':target==='fridge'&&!ill(g,now)?'fridge':['rug','floor','porch','flowers','ball','mat'].includes(target)?'rest':''
  if(destination){
   if(dist(pet.x,pet.y-12,x,y)>8&&bothered())return
   if(destination==='rest'){
    const pos=moveSpot('pet',x,y,{target})
    if(pos?.[2]==='floor'){x=pos[0];y=pos[1]}
    else if(target==='floor'||target==='porch')return
   }
   moveHome(destination,x,y)
  }else sound('tap')
  return
 }
 if(k==='paper'){openPaper();return}
 if(k==='letter'){if(availableLetter()){show('seal');sound('rustle')}return}
 if(edible(k)){
  if(!kind(k)||cartonDock(k,x,y))return
  const dish=dishAt(x,y)
  if(dish&&serve(k,dish))return
  // An occupied or original plate cannot accept a second portion.
  if(dish&&fromDish(k)){room.mealAt=t+3000;return}
  if(onPet&&!dish&&!boardFace(x,y)){feed(k);return}
  if(['skillet','pan','oven'].includes(target)){
   const ok=target==='oven'?bake(k):cook(k)
   if(ok)return
  }
  if(target==='fridge'&&baskets.includes(k)&&y>166){dropLayout(k);carry=null;sound('dish');save(g);return}
  let spot=moveSpot(k,x,y,{target})
  if(spot){
   if(fromDish(k)||['fried','baked'].includes(k))parcel(g,getFood(k),...spot)
   else flatLayout(k,...spot)
  }
  if(!spot&&fromDish(k))room.mealAt=t+3000
  carry=null;sound(spot?'plop':'tap');save(g);return
 }
 if(!loose.includes(k))return
 carry=null
 if(k==='knife'&&!hookHit(x,y,4)&&cutAt(x,y))return
 if(manualHome(k,x,y,target)){
  if(k==='knife')clearPricks(g)
  dropLayout(k)
  sound('shut');save(g);return
 }
 if(onPet){
  if(k==='knife'){
   parkBy(k,pet.x,pet.y);poke(g,now,[round(pet.x),round(pet.y)])
   if(g.stage==='gone'){endLife();return}
   sulk();flare(pet.x,pet.y-23,'steam',3);save(g);return
  }
  if(k==='cloth'||k==='coral'){
   if(pet.at==='bath'&&room.wet)wash(false)
   g.soaked=false;room.dry=t+1080;room.fabric=k
   if(!listening()&&!ill(g,now)&&!tuckedIn())happy(false)
   parkBy(k,pet.x,pet.y)
   flare(pet.x,pet.y-13,'twinkle',4);sound('rustle');save(g);return
  }
  if(k==='duck'){parkBy(k,pet.x,pet.y);sound('plop');if(!g.refuses&&!listening()&&!tuckedIn())happy();save(g);return}
  if(fly&&['radio','potted'].includes(k)){parkBy(k,pet.x,pet.y);spill(pet.x,pet.y);return}
 }

 putHere(k,x,y,{target})
 save(g);sound('tap')
}
function openPaper(){
 if(!live()||g.lastNote>=calendarKey(now)){room.drawer=!room.drawer;sound('rustle');return}
 room.drawer=true;marks=g.scribble?.day===calendarKey(now)?g.scribble.lines:[];show('paper');sound('rustle')
}
function leaveLetter(){
 g.scribble=hasInk(marks)?{day:calendarKey(now),lines:marks}:null
 marks=[];show('');room.drawer=true;save(g);sound('shut')
}
function fileLetter(){
 if(!hasInk(marks)){leaveLetter();return}
 if(!writeNote(g,now,marks)){sound('tap');return}
 g.scribble=null;
 save(g);show('');room.drawer=false;marks=[];sound('rustle')
}
function press(k,x,y){
 if(panel==='fridge'){
 if(t-pouring<700)return;
 if(k==='door'){tapFridge();return}
 if(k==='tray'){
 if(g.elapsed>=CHILL){hatch();return}
 if(!g.filled&&g.cup){pour();return}
 g.tray=!g.tray;sound('tap')
 }else if(k==='cup'){
 if(g.tray&&!g.filled){pour();return}
 g.cup=!g.cup;sound('tap')
 }else if(k==='peek'){sound('plop');pet.blink=t+150}
 else if(shelfKeys.includes(k)&&g.stock[k]){tapFridge();carry=k;noticeMeal();save(g);sound('plop')}
 else if(k==='inside'&&g.tray&&y<158){g.tray=false;sound('tap')}
 save(g);return
 }
 if(panel==='paper'){
  if(k==='send')fileLetter()
  else if(k==='outside'||k==='close')leaveLetter()
  else if(k==='undo'){marks.pop();sound('tap')}
  return
 }
 if(panel==='seal'){if(availableLetter()){show('reply');sound('rustle')}else show('');return}
 if(panel==='reply'){if(t-readAt<500)return;g.letters.shift();g.pillowInside=false;save(g);show('');sound('rustle');return}
 if(panel==='name')return;
 if(panel){show('');sound('shut');return}
 if(k==='sink'&&g.rinsing){sinkTap();return}
 if(k==='sink'&&carry&&tapControl(x,y)&&(carry==='glass'&&g.tumbler.sink||carry===basinDish())){
  carry=null;sinkTap();return
 }
 if(carry){
  let old=carry;carry=null
  if(k===old){if(fromDish(k))room.mealAt=t+3000;sound(isDish(old)?'dish':'tap');return}
  putDown(old,x,y);return
 }
 if(!k)return
 if(stowed(k)){carry=k;sound('tap');return}
 if(g.layout[k]&&loose.includes(k)&&!['ball','radio'].includes(k)){carry=k;sound('tap');return}
 if(edible(k)){if(kind(k)){pauseServing(k);carry=k;sound('plop')}return}
 switch(k){
 case 'fridge':tapFridge();return
 case 'puddle':carry=k;sound('plop');break
 case 'plate':case 'plate2':
  if(!dishVisible(k))return
  if(g[k].where==='sink'&&g[k].dirty&&room.tap){faucet(false);sound('tap');break}
  carry=k;sound('dish');break
 case 'pet':
  if(listening()){finishListen();return}
  if(tuckedIn()){wake();pet.blink=t+125;room.fluff=t+500;sound('rustle');break}
  if(g.heatAt){panOff();sound('tap');break}
  if(room.wet&&pet.at==='bath'){wash(false);sound('tap');break}
  if(g.refuses){runOff();break}
  if(ill(g,now)){sound('tap');flare(pet.x,pet.y-18,'steam',2);break}
  wake();if(pet.move){pet.move=null;pet.at='rest';room.mealMove=false}
  happy();talk();break
 case 'lamp':case 'lights':g.lamp=!g.lamp;sound('tap');break
 case 'calendar':room.cal=t+540;show('calendar');sound('rustle');break
 case 'timer':toggleStudy();break
 case 'clock':if(g.lightDial!=null)setDial(null);room.ring=room.ring>t?0:t+860;sound('chime');break
 case 'window':g.blind=!g.blind;room.curtainAt=t;sound('rustle');break
 case 'picture':g.picture=(g.picture+1)%3;sound('tap');break
 case 'radio':g.music=!g.music;if(g.music)beginSound();else music.pause();sound('tap');break
 case 'chair':moveSeat();sound('tap');break
 case 'bed':
  if(tuckedIn()){wake();pet.blink=t+130}
  room.fluff=t+500;sound('rustle');break
 case 'pillow':g.pillowInside=!g.pillowInside;sound('rustle');break
 case 'letter':show('seal');sound('rustle');break
 case 'drawer':room.drawer=!room.drawer;sound(room.drawer?'open':'shut');break
 case 'paper':openPaper();break
 case 'book0':case 'book2':case 'book3':case 'book':case 'books':
  room.readBook=k==='books'?'book':k
  if(guides()&&!listening()&&!pet.move&&pet.at!=='bath'&&pet.at!=='sleep'&&!room.mealMove&&dist(pet.x,pet.y,339,265)<60){
   pet.at=pet.at==='read'?'rest':'read';pet.since=t;pet.nextAct=t+52000
   stopActivity();care(g,now,'play');rememberPlay(g,'read')
  }
  sound('rustle');break
 case 'sketch':
  if(room.running==='draw'&&pet.at==='draw'){stopActivity();pet.at='rest'}
  else if(!g.refuses&&free()&&!pet.hidden&&!listening()&&!pet.move&&dist(pet.x,pet.y,...place('draw'))<2)activity('draw',false,true)
  else {g.canvas={progress:0}}
  sound('rustle');break
 case 'pen':openPaper();break
 case 'ball':{
  if(room.volley){restBall(...ballPos());room.volley=null;sound('tap')}
  else if(free()&&!pet.hidden&&!listening()&&!g.refuses&&pet.at!=='sleep'&&!pet.move){
   const from=ballPos()
   launchBall(from,[pet.x,pet.y-7],true,from)
  }else {const [a,b]=ballPos();launchBall([a,b],clampBall(a>245?a-30:a+30,b+4))}
  break
 }
 case 'duck':case 'tub':case 'shower':wash();break
 case 'oven':ovenTap();break
 case 'soap':
  room.soap=cap(round((10-(x||0))/11),0,2);room.soapAt=t+600
  flare(...(room.wet?off('tub',51,280):[7,191]),'bubble',7);sound('plop');if(room.wet)bathed();break
 case 'cloth':case 'coral':carry=k;sound('rustle');return
 case 'pan':case 'skillet':case 'cooking':case 'stove':stoveTap();break
 case 'basin':break
 case 'sink':if(x==null||tapControl(x,y))sinkTap();break
 case 'glass':
  if(g.tumbler.sink&&room.filling){faucet(false);sound('tap');break}
  carry='glass';sound('dish');break
 case 'coaster':sound('tap');break
 case 'cab':cupboardTap();break
 case 'knife':carry='knife';sound('tap');return
 case 'shelf':room.wiggle=room.wiggle>t?0:t+1450;sound('tap');break
 case 'board':sound('tap');break
 case 'chime':room.breeze=!room.breeze;sound(room.breeze?'chime':'tap');break
 case 'flowers':room.bloom=!room.bloom;if(room.bloom)flare(x,y,'twinkle',6);sound('plop');break
 case 'potted':room.pot=room.pot>t?0:t+1450;sound('plop');if(room.pot)flare(x,y,'bubble',4);break
 case 'desk':case 'mat':case 'porch':case 'rug':case 'floor':return
 }
 save(g)
}
