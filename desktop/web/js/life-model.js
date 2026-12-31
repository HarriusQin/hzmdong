// 一颗小冻 · 02 小冻生命周期、存档、食谱与小屋状态模型
const DAY=86400000,NAP=30*60000,CHILL=60000,LEGACY_SLOT=location.protocol==='file:'?'dew.home.first':'dew.play.room',SLOT=location.protocol==='file:'?'dew.home.room':'dew.play.room',pick=a=>a[Math.floor(Math.random()*a.length)];
const calendarKey=ms=>{let d=new Date(ms);return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
const answers=[
 '有些事，明天再想也来得及。','先去见一面吧。','我觉得，可以。','要不要再等一场雨？','先选那个让你松一口气的。','你已经偷偷选过一次了。','没有说完的那句话，我听见啦。','这一次，听自己的。','先试一小步就好。','可以再给它一点时间。','今天也可以什么都不决定。','有一扇窗忘了打开。','你可以改变主意。','绕一点路也没关系。','有些话，见了面再说吧。','要是累了，就来我这里坐一会儿。','我会把灯给你留着。','这次先别答应。','试试看，或许会很好玩。','别急着把这页翻过去。','你回来的时候，我很高兴。','明天早上，记得看看天。','没人规定你一定要喜欢。','把最想说的那句放在开头。','今天的风会帮你保密。','等心里安静一点，再选一次。','可以先把它放在这里。','那就从最小的那件事开始。','你想到谁了？','先睡一觉，醒来再看。','答案也许还在路上。','有一个人也在等你开口。','现在就很好。','还是会有下一次的。','不用勉强自己点头。','有一点点喜欢就够了。','我陪你再等一会儿。','今天就到这里吧。','那件小事，其实很重要。','不如先问问对方。','不是每个问题都要马上有答案。','别忘了你最开始想要什么。','你也可以留一份给自己。','今天的你有没有吃好饭？','那个念头值得再听一遍。','等到花开，或许就知道了。','明天我还想听你说。','你不欠谁一个完美的结局。','我把你的秘密藏好啦。','先别赶路，陪我看看窗外吧。','再靠近一点点就知道了。','想回头的话，也可以。','有些喜欢藏不住的。','我喜欢你刚才画的那一笔。','等一个不用猜的回答吧。','今晚的月亮也想知道。','不必为了今天忘掉昨天。','再想一次那个让你笑起来的名字。','去吧，我在这里等你。','慢一点，我跟得上。'
];
const portableProps=['lamp','timer','board','sketch','flowers']
const shelfBooks=['book0','book','book2','book3']
const fixedProps=['bed','tub','rug','mat','porch','rack','chair','pan','desk','books',...shelfBooks]
const restoredHomes=new WeakSet(),restoredShelf=new WeakSet()
function fresh(){
 return house({stage:'start',hue:Math.floor(Math.random()*jellyPalettes.length),tray:false,cup:false,filled:false,elapsed:0,since:0,
 day:0,stock:{},pan:'',fry:0,meal:0,drink:0,bath:0,ill:0,until:0,death:0,sleepAt:0,wakeAt:0,
 layout:{},dishDrawerOpen:false,letters:[],outbox:[],lastReplyDay:0,paper:null,lastNote:0,blind:false,music:true,lamp:true,picture:0,chair:false,gender:null,name:''})
}
function freezeAmount(g,ms){return g.elapsed+(g.since?Math.max(0,ms-g.since):0)}
function openIce(g,ms){
 if(g.stage!=='start')return;
 g.elapsed=Math.min(CHILL,freezeAmount(g,ms));g.since=0
}
function closeIce(g,ms){
 if(g.stage==='start'&&g.filled&&!g.tray&&!g.since&&g.elapsed<CHILL)g.since=ms
}
function arrive(g,ms){
 if(g.stage!=='name')return;
 g.stage='live';g.habits.played=ms;g.born=g.bath=g.meal=g.drink=ms;g.sleepAt=22*60+Math.floor(Math.random()*80);g.wakeAt=6*60+Math.floor(Math.random()*95);stock(g,ms)
}
const shelfKeys=['solid','veg','loaf','fruit','liquid'], eggs=['egg0','egg1','egg2']
const baskets=[...shelfKeys,...eggs]
const panMenu={egg:'fried',toast:'grilled',tomato:'rounds',carrot:'coins',squash:'greens',apple:'apples',pear:'pears',milk:'pancake'}
const ovenMenu={egg:'tart',toast:'roll',tomato:'gratin',carrot:'roast',squash:'boat',apple:'pie',pear:'pearPie',milk:'cake',juice:'orangeCake'}
const HOB=[238,128], BOARD=[201,148], WALL_CLOCK=[281,89]
const cuts={tomato:'sliceTomato',carrot:'sliceCarrot',squash:'sliceSquash',apple:'sliceApple',pear:'slicePear',toast:'sliceToast'}
const uncut=Object.fromEntries(Object.entries(cuts).map(([whole,sliced])=>[sliced,whole]))
function parcel(g,food,x,y,surface='floor'){
 let k='food'+(++g.nextFood)
 g.foods[k]=food;g.layout[k]=[x,y];g.surfaces[k]=surface;return k
}
const recipeTime={fry:4200,bake:8000}
const sketchChoices=[...new Set([...Object.keys(ovenMenu),...Object.values(panMenu),...Object.values(ovenMenu),'ball','duck','radio','book','pillow','potted','timer','flower','plate','board','clock','lamp','pan','envelope','towel','jelly','fridge','bed','chair','tub','window','oven','jar','calendar','bottle','knife','tap','bell','pencil'])]
function harvest(){
 return {solid:'tomato',veg:pick(['carrot','squash']),loaf:'toast',fruit:pick(['apple','pear']),liquid:pick(['milk','juice'])}
}
function refill(g){
 const batch=harvest()
 for(const k of shelfKeys){
  const queue=g.extra[k]??=[]
  if(g.layout[k]){queue.push(batch[k]);continue}
  if(g.stock[k])queue.push(g.stock[k])
  g.stock[k]=batch[k]
 }
}
function stock(g,ms){
 let d=calendarKey(ms);if(g.day>=d)return
 // Food on a surface belongs to the room when the new stock arrives.
 for(const k of baskets)if(g.layout[k]&&g.stock[k])parcel(g,g.stock[k],...g.layout[k],g.surfaces[k])
 for(const k of baskets)delete g.surfaces[k]
 g.day=d;g.extra={};g.stock={...harvest(),egg0:'egg',egg1:'egg',egg2:'egg'}
 for(let k of baskets)delete g.layout[k]
}
function restoreFittings(g){
 // 2.10 stored anchors in screen pixels. The two dishes have separate positions.
 const bed=g.furn.bed, tub=g.furn.tub
 if(bed||tub||g.furn.rack||g.furn.mat||g.chair)restoredHomes.add(g)
 if(shelfBooks.some(k=>g.layout[k])||g.layout.pillow||typeof g.pillowInside!=='boolean')restoredShelf.add(g)
 g.pillowInside=g.pillowInside===true
 delete g.layout.pillow;delete g.surfaces.pillow
 if(bed){
  const dx=450-bed[0],dy=298-bed[1]
  for(const [key,p] of Object.entries(g.layout)){
   if(g.surfaces[key]==='nest'){p[0]+=dx;p[1]+=dy}
  }
  for(const key of dishes){
   const dish=g[key]
   if(dish?.where==='room'&&dish.surface==='nest'){dish.x+=dx;dish.y+=dy}
  }
 }
 if(Array.isArray(g.illPos)){
  const [x,y]=g.illPos
  if(bed&&Math.hypot(x-bed[0],y-bed[1])<36)g.illPos=[445,308]
  else if(tub&&Math.hypot(x-tub[0],y-tub[1])<30)g.illPos=[53,289]
 }
 if(g.chair){
  for(const [key,p] of Object.entries(g.layout))if(g.surfaces[key]==='chair')g.layout[key]=seatCenter(false)
  for(const key of dishes)if(g[key]?.surface==='chair')[g[key].x,g[key].y]=seatCenter(false)
 }
 g.chair=false
 for(const key of Object.keys(g.furn))if(!portableProps.includes(key))delete g.furn[key]
 for(const key of fixedProps){delete g.layout[key];delete g.surfaces[key]}
}
function pantry(g){
 g.surfaces??={};g.foods??={};g.nextFood??=0
 if(!g.furn||typeof g.furn!=='object'||Array.isArray(g.furn))g.furn={}
 for(const [key,p] of Object.entries(g.furn)){
  if(!Array.isArray(p)||p.length!==3||!Number.isInteger(p[0])||!Number.isInteger(p[1])||
   p[0]<-70||p[0]>529||p[1]<102||p[1]>456||!['floor','desk','top','counter'].includes(p[2])&&
   !((key==='lamp'||key==='flowers')&&p[2]==='stand'&&p[0]===446&&p[1]===244))delete g.furn[key]
 }
 g.angle=(g.angle|0)&3
 restoreFittings(g)
 if(!Number.isInteger(g.hue)||g.hue<0||g.hue>=jellyPalettes.length)g.hue=0
 g.extra??={};g.oven??='';g.bake??=0;g.ovenOpen??=false;g.scribble??=null
 g.soaked??=false;g.canvas??={progress:0}
 if(g.canvas.subject==='kettle')g.canvas.subject='board'
 if(!g.kitchen22){
  if(g.stage==='live'){
   const batch=harvest()
   // Move legacy stock to its own shelf, including a piece left out in the room.
   const previous=g.stock.solid,onFloor=g.layout.solid
   delete g.layout.solid
   if(g.pan==='fried')g.fry=0
   if(!g.pan&&previous){
    const slot={egg:'egg2',apple:'fruit',pear:'fruit',toast:'loaf'}[previous]
    if(slot){
     if(onFloor)g.layout[slot]=onFloor
     if(slot!=='egg2')batch[slot]=previous
    }
   }
   if(g.stock.liquid)batch.liquid=g.stock.liquid
   g.stock={...batch,egg0:'egg',egg1:'egg',egg2:'egg'}
   if(g.pan==='egg'&&!g.fry)g.fry=-4200
   if(g.paper&&!hasInk(g.paper.strokes||[])){
    const day=g.paper.day
    g.letters=g.letters.filter(l=>{let d=new Date(l.wake);d.setDate(d.getDate()-1);return calendarKey(d.getTime())!==day})
    if(g.lastNote===day)g.lastNote=0
    g.paper=null
   }
  }
  delete g.blocks;delete g.layout.blocks;g.canvas={progress:0}
  g.favorites=g.favorites.filter(k=>['read','toy','draw'].includes(k))
  g.kitchen22=true
 }
}
function finishCooking(g,ms){
 if(g.fry>0&&ms>=g.fry){g.pan=panMenu[uncut[g.pan]||g.pan]||g.pan;g.fry=0}
 if(g.bake>0&&ms>=g.bake){g.oven=ovenMenu[g.oven]||g.oven;g.bake=0;g.ovenOpen=true}
}
function hasInk(lines){
 return lines.some(line=>line.length>=2&&line.some(([x,y])=>Math.hypot(x-line[0][0],y-line[0][1])>=4))
}
function die(g,ms,p=[230,274]){
 if(g.stage!=='live')return;
 g.napUntil=0;g.stage='gone';g.heatAt=0;g.rinsing=false;g.death=ms;g.drop=p;g.paper=null;g.letters=[];g.outbox=[];g.name='';g.gender=null;
}
function ill(g,ms){return g.ill>0&&g.until>ms}
function eat(g,ms,item){
 if(g.stage!=='live')return;
 if(['juice','milk','water'].includes(item))g.drink=ms;
 else {
 g.meal=ms;
 if(item==='egg'){
 if(!g.ill||g.until<ms){g.ill=ms;g.until=ms+DAY}
 else g.until+=DAY
 }}
}
function minutes(ms){let d=new Date(ms);return d.getHours()*60+d.getMinutes()}
function bedtime(g,ms){let m=minutes(ms);return m>=g.sleepAt||m<g.wakeAt}
// A reply belongs to a specific, completed, real-time nap. Changing
// daylight or crossing midnight never completes a nap or sends a draft.
function answerAfterNap(g,due){
 const d=calendarKey(due), note=g.outbox[0]
 if(g.stage!=='live'||!note||note.sent>=due||d<=g.lastReplyDay)return false
 let id=note.id??(note.hash+Math.floor(Math.random()*answers.length))%answers.length
 if(note.id==null&&id===g.oldReply)id=(id+1)%answers.length
 g.letters.push({wake:due,id});g.pillowInside=false
 g.outbox.shift()
 g.oldReply=id;g.lastReplyDay=d
 return true
}
function startNap(g,ms){
 if(g.stage!=='live')return
 g.napUntil=ms+NAP
}
function endNap(g,ms){
 if(!g.napUntil)return
 if(ms>=g.napUntil)answerAfterNap(g,g.napUntil)
 g.napUntil=0
 g.restedUntil=ms+NAP
 // After a nighttime nap, stay up until the normal morning instead of
 // falling straight back asleep on the next frame or a reload.
 if(bedtime(g,ms)){
  const morning=new Date(ms)
  if(minutes(ms)>=g.sleepAt)morning.setDate(morning.getDate()+1)
  morning.setHours(0,g.wakeAt,0,0)
  g.restedUntil=Math.max(g.restedUntil,morning.getTime())
 }
}
function darkness(g,ms){let d=(ms-g.bath)/DAY;return d<=1?0:Math.min(.92,.16+.45*(d-1))}
function age(g,ms){return g.born?Math.max(1,Math.floor(((g.death||ms)-g.born)/DAY)+1):0}
function writeNote(g,ms,strokes){
 let d=calendarKey(ms);
 if(g.stage!=='live'||g.lastNote>=d||!hasInk(strokes))return false;
 let hash=0;
 for(let line of strokes)for(let [x,y] of line)hash=(hash*31+x*11+y)>>>0;
 // Only a sealed, inked page can enter the queue. A draft has no effect.
 g.lastNote=d;g.paper={strokes,day:d}
 g.outbox.push({sent:ms,hash})
 return true
}
function tickLife(g,ms,where){
 if(g.stage!=='live')return;
 expirePricks(g,ms)
 let neglected=Math.min(g.meal,g.drink)+3*DAY;
 let sickDeath=g.ill&&g.until-g.ill>3*DAY?g.ill+3*DAY:Infinity;
 let cooked=g.heatAt?g.heatAt+HEAT:Infinity,deadline=Math.min(neglected,sickDeath,cooked);
 if(ms>deadline){die(g,deadline,deadline===cooked?HOB.slice():where);return}
 if(g.ill&&ms>g.until)g.until=g.ill=0;
 stock(g,ms);
 finishCooking(g,ms);
 if(g.paper&&g.paper.day<calendarKey(ms))g.paper=null
}
function initial(){
 let raw;try{raw=localStorage.getItem(SLOT)||localStorage.getItem(LEGACY_SLOT);if(raw){let g=JSON.parse(raw);if(['start','name','live','gone'].includes(g.stage))return house(g)}}catch{}
 return fresh()
}
function save(g){
 let raw=JSON.stringify(g);
 try{
  const prior=localStorage.getItem(SLOT);
  if(prior){let p=JSON.parse(prior);
   if((p.generation||0)>(g.generation||0)||((p.generation||0)===(g.generation||0)&&p.stage==='gone'&&g.stage!=='gone'))return
  }
  localStorage.setItem(SLOT,raw)
 }catch{}
}

// Keep the old storage key so a first-generation puddle can still be carried.
const FOCUS=25*60000,BREAK=5*60000,HEAT=60000;
const SHELF_POS=[180,231],SECOND_POS=[205,218],SINK_POS=[164,165]
const dishes=['plate','plate2']
function dockDish(p,where,x,y){
 const loc=where==='drawer'?(p.slot===1?SECOND_POS:SHELF_POS):where==='sink'?SINK_POS:[Math.round(x),Math.round(y)]
 p.where=where;[p.x,p.y]=loc;delete p.surface
}
function initDishes(g){
 const p=g.plate??={food:'',dirty:false,served:0}
 if(!p.where){
  // Retire the old automatic table location without losing meals or wash state.
  const vanishedTable=p.x===199&&p.y===232
  const where=p.sink||vanishedTable&&p.dirty?'sink':p.out&&!vanishedTable?'room':'drawer'
  dockDish(p,where,p.x,p.y)
 }
 delete p.out;delete p.sink
 p.slot=0
 const q=g.plate2??={where:'drawer',food:'',dirty:false,served:0}
 q.slot=1
 if(q.where==='drawer'||q.where==='sink'&&p.where==='sink')dockDish(q,'drawer')
 delete g.layout.plate;delete g.layout.plate2
}

function house(g){
 if(g.house!==2){
  for(const [k,p] of Object.entries(g.layout||{})){
   if(p[0]>242&&p[1]<288){p[0]+=105;p[1]+=52}
  }
  if(g.stage==='gone'&&!g.drop)g.drop=[240,270]
  g.house=2
 }
 g.favorites??=[];g.moves??=[];g.refuses??=false;g.generation??=0;
 // Counts from older rooms have no reliable time, so they start clean.
 if(!Number.isInteger(g.pricks)||g.pricks<=0||!Number.isFinite(g.lastPrickAt))clearPricks(g)
 initDishes(g);pantry(g)
 g.lastReplyDay??=0
 g.letters??=[]
 if(!Array.isArray(g.outbox)){
  // Keep unread mail in older rooms. Convert undelivered 2.6 letters
  // only once, so a scheduled sunrise cannot deliver a second copy.
  g.outbox=[]
  const upgrade=Date.now()
  g.letters=g.letters.filter(l=>{
   if(l.wake<=upgrade){
    g.lastReplyDay=Math.max(g.lastReplyDay,calendarKey(l.wake))
    return true
   }
   const post=new Date(l.wake)
   post.setDate(post.getDate()-1);post.setHours(0,0,0,0)
   if(g.lastNote&&calendarKey(post.getTime())<=g.lastNote)
    g.outbox.push({sent:post.getTime(),id:l.id})
   return false
  })
  // Previous versions opened the drawer automatically on first run.
  if(dishes.every(k=>g[k].where==='drawer'))g.dishDrawerOpen=false
 }
 g.dishDrawerOpen??=false
 g.napUntil??=0;g.restedUntil??=0
 g.tumbler??={sink:false,full:false}
 if(g.rinsing||dishes.some(k=>g[k].where==='sink'))g.tumbler.sink=false
 if(g.tumbler.sink)delete g.layout.glass
 // The old fridge potion stays independent from the one reusable tumbler.
 delete g.layout.water;delete g.cover
 g.habits??={bare:0,played:g.born||0,good:0};
 g.study??=null;g.heatAt??=0;g.rinsing??=false
 if(g.plate.where==='drawer')dockDish(g.plate,'drawer')
 return g
}
const PEACE_DELAY=30*60000
function quietEnough(g,ms){
 if(g.stage!=='live'||!g.refuses)return false
 // Old saves already record the last successful move. Count time away too.
 const since=g.refusedAt??g.moves[g.moves.length-1]
 return !Number.isFinite(since)||since<=0||since>ms||ms-since>=PEACE_DELAY
}
function makePeace(g){
 if(g.stage!=='live'||!g.refuses)return false
 g.refuses=false;g.moves=[];delete g.refusedAt
 return true
}
function recent(g,ms){return g.moves.filter(m=>ms-m<120000&&ms>=m)}
function resistance(g,ms){
 let habits=g.habits,extra=(habits.bare>=3?1:0)+(ms-g.bath>DAY*1.5?1:0)+(ms-(habits.played||g.born)>DAY*2?1:0);
 return 18-extra
}
function disturb(g,ms){
 if(g.stage!=='live'||g.refuses)return false;
 g.moves=recent(g,ms);g.moves.push(ms);
 if(g.moves.length>=resistance(g,ms)){g.refuses=true;g.refusedAt=ms}
 return g.refuses
}
// Things the player does with a companion become more familiar when it is alone.
function rememberPlay(g,k){
 if(!g.refuses&&['read','toy','draw'].includes(k)){
  g.favorites.push(k);g.favorites=g.favorites.slice(-6)
 }
}
function care(g,ms,kind){
 if(kind==='hand'){g.habits.bare++;return}
 if(kind==='play')g.habits.played=ms
 if(kind==='plate'){g.habits.bare=0;g.habits.good++}
 if(!g.refuses)g.moves=recent(g,ms).slice(kind==='plate'?4:2)
}
const KNIFE_GAP=60000
function clearPricks(g){
 g.pricks=0;g.lastPrickAt=null
}
function expirePricks(g,ms){
 if(g.pricks>0&&(!Number.isFinite(g.lastPrickAt)||ms<g.lastPrickAt||ms-g.lastPrickAt>=KNIFE_GAP))clearPricks(g)
}
function poke(g,ms,where){
 if(g.stage!=='live')return;
 // Check again at contact even if the previous frame was suspended.
 expirePricks(g,ms)
 g.lastPrickAt=ms
 g.pricks++;if(g.pricks>=5)die(g,ms,where)
}
function focusPhase(g,ms){
 let s=g.study;if(!s)return {mode:'',ratio:0}
 let passed=Math.max(0,ms-s.start);
 if(passed<FOCUS)return {mode:'work',ratio:passed/FOCUS,remaining:Math.ceil((FOCUS-passed)/1000)}
 if(passed<FOCUS+BREAK)return {mode:'break',ratio:(passed-FOCUS)/BREAK,remaining:Math.ceil((FOCUS+BREAK-passed)/1000)}
 return {mode:'done',ratio:1}
}
function advanceStudy(g,ms){
 let p=focusPhase(g,ms);
 if(p.mode==='done'){
  g.study=null
  if(g.stage==='live'){stock(g,ms);refill(g)}
  return 'done'
 }
 if(p.mode==='break'&&!g.study.rest){g.study.rest=true;return 'break'}
 return ''
}
function newCup(old){
 if(old.stage!=='gone'||!old.rinsing)return old;
 let g=house(fresh());g.generation=1+(old.generation||0)
 for(let k of ['music','blind','picture','lamp','chair','study','angle','furn'])g[k]=old[k]
 for(let k of ['radio','potted','ball','duck','cloth','coral','knife','glass'])if(old.layout[k]){
  g.layout[k]=old.layout[k];g.surfaces[k]=old.surfaces?.[k]||'floor'
 }
 return g
}
