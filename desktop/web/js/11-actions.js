// 一颗小冻 · 11 面板显示、命中检测与输入解码（把点击/拖放翻译成 Npc.stimulus）
// 交互反应本身已迁到 web/js/mods/*.js 的反射脚本；这里只保留世界/几何查询与输入分发。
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
for(let j=0;j<2;j++)$(j?'girl':'boy').onclick=()=>Npc.stimulus('ui:pick-gender',{j})
form.onsubmit=ev=>{
 ev.preventDefault();if(composing||g.stage!=='name')return;
 let c=oneChar(given.value);if(!c){given.focus();return}
 Npc.stimulus('ui:submit-name',{name:c+'冻'})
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
  const i=cap(round((x-354)/5),0,3),q=shelfBooks[i];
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

// 点击：只做命中/条件判断，把具体反应交给对应领域模块的反射脚本。
function press(k,x,y){
 if(panel==='fridge'){Npc.stimulus('ui:fridge-tap',{k,x,y});return}
 if(panel==='paper'){Npc.stimulus('ui:paper-tap',{k,x,y});return}
 if(panel==='seal'){Npc.stimulus('ui:seal-tap',{k,x,y});return}
 if(panel==='reply'){Npc.stimulus('ui:reply-tap',{k,x,y});return}
 if(panel==='name')return;
 if(panel){Npc.stimulus('ui:panel-close',{k,x,y});return}
 if(k==='sink'&&g.rinsing){Npc.stimulus('dishes:tap-sink',{x,y,via:'rinsing'});return}
 if(k==='sink'&&carry&&tapControl(x,y)&&(carry==='glass'&&g.tumbler.sink||carry===basinDish())){
  Npc.stimulus('dishes:tap-sink',{x,y,via:'carry'});return
 }
 if(carry){
  let old=carry;carry=null
  if(k===old){Npc.stimulus('items:return-tap',{k:old});return}
  putDown(old,x,y);return
 }
 if(!k)return
 if(stowed(k)){Npc.stimulus('items:pickup',{k,kind:'stowed'});return}
 if(g.layout[k]&&loose.includes(k)&&!['ball','radio'].includes(k)){Npc.stimulus('items:pickup',{k,kind:'loose'});return}
 if(edible(k)){Npc.stimulus('kitchen:pickup-food',{k});return}
 switch(k){
 case 'fridge':Npc.stimulus('ui:tap-fridge',{k,x,y});return
 case 'puddle':Npc.stimulus('dishes:pickup-puddle',{k,x,y});return
 case 'plate':case 'plate2':Npc.stimulus('dishes:pickup-plate',{k,x,y});return
 case 'pet':Npc.stimulus('player:tap-pet',{});return
 case 'lamp':case 'lights':case 'calendar':case 'clock':case 'window':case 'picture':case 'radio':case 'chair':case 'bed':case 'pillow':case 'drawer':case 'book0':case 'book2':case 'book3':case 'book':case 'books':case 'sketch':case 'chime':case 'flowers':case 'potted':case 'shelf':case 'board':case 'coaster':
  Npc.stimulus('room:tap',{k,x,y});return
 case 'timer':Npc.stimulus('study:toggle-study',{});return
 case 'letter':Npc.stimulus('ui:open-seal',{});return
 case 'paper':case 'pen':Npc.stimulus('ui:open-paper',{save:true});return
 case 'ball':Npc.stimulus('player:throw-ball',{});return
 case 'duck':case 'tub':case 'shower':Npc.stimulus('pet:tap-bath',{k,x,y});return
 case 'oven':Npc.stimulus('kitchen:tap-oven',{});return
 case 'soap':Npc.stimulus('pet:tap-soap',{x,y});return
 case 'cloth':case 'coral':Npc.stimulus('items:pickup',{k,kind:'cloth'});return
 case 'pan':case 'skillet':case 'cooking':case 'stove':Npc.stimulus('kitchen:tap-stove',{k});return
 case 'sink':Npc.stimulus('dishes:tap-sink',{x,y,via:'switch'});return
 case 'glass':Npc.stimulus('dishes:pickup-glass',{k,x,y});return
 case 'cab':Npc.stimulus('dishes:tap-cab',{});return
 case 'knife':Npc.stimulus('items:pickup',{k,kind:'knife'});return
 case 'desk':case 'mat':case 'porch':case 'rug':case 'floor':return
 default:Npc.stimulus('room:tap',{k,x,y});return
 }
}

// 放下：把拖拽落点交给 room-items 的玩家摆放反射，由其按类别转交各领域。
function putDown(k,x,y,fly=false,gesture=null){
 Npc.stimulus('player:drop',{k,x,y,fly,gesture})
}

// 旧全局动作名的薄转发（实现都在 mods/ 的模块动作里，供控制台调试/旧脚本调用）
function settle(k,immediate=false,pt=null){return Npc.act('settle',k,immediate,pt)}
function enter(){return Npc.act('enter')}
function snuggle(){return Npc.act('snuggle')}
function wakeOnTime(){return Npc.act('wakeOnTime')}
function seated(){return Npc.act('seated')}
function finishListen(){return Npc.act('finishListen')}
function talk(){return Npc.act('talk')}
function happy(jump=true,occasion=''){return Npc.act('happy',jump,occasion)}
function sulk(){return Npc.act('sulk')}
function celebratePeace(){return Npc.act('celebratePeace')}
function runOff(){return Npc.act('runOff')}
function bothered(){return Npc.act('bothered')}
function noticeMeal(){return Npc.act('noticeMeal')}
function wake(){return Npc.act('wake')}
function stopActivity(){return Npc.act('stopActivity')}
function updateMotion(){return Npc.act('updateMotion')}
function activity(k,auto=false,immediate=false){return Npc.act('activity',k,auto,immediate)}
function moveHome(k,x,y){return Npc.act('moveHome',k,x,y)}
function wash(on){return Npc.act('wash',on)}
function bathed(){return Npc.act('bathed')}
function panOff(){return Npc.act('panOff')}
function onPan(){return Npc.act('onPan')}
function hot(active){return Npc.act('hot',active)}
function feed(k){return Npc.act('feed',k)}
function serve(k,which){return Npc.act('serve',k,which)}
function eatPlate(which){return Npc.act('eatFromDish',which)}
function getFood(k){return Npc.act('takeFood',k)}
function pauseServing(k){return Npc.act('pauseServing',k)}
function cancelBallPlay(){return Npc.act('cancelBallPlay')}
function restBall(x,y){return Npc.act('restBall',x,y)}
function launchBall(from,to,catching=false,back=null){return Npc.act('launchBall',from,to,catching,back)}
function dropBall(x,y,fast,gesture){return Npc.act('dropBall',x,y,fast,gesture)}
function playBall(){return Npc.act('playBall')}
function glassDrop(x,y,onPet,target){return Npc.act('glassDrop',x,y,onPet,target)}
function endLife(animate=true){return Npc.act('endLife',animate)}
function tapFridge(){return Npc.act('tapFridge')}
function pour(){return Npc.act('pour')}
function hatch(){return Npc.act('hatch')}
function openPaper(){return Npc.act('openPaper')}
function leaveLetter(){return Npc.act('leaveLetter')}
function fileLetter(){return Npc.act('fileLetter')}
function toggleStudy(){return Npc.act('toggleStudy')}
