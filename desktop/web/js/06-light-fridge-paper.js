// 一颗小冻 · 06 昼夜光照、时间滑杆、冰箱内部、信纸与物品绘制
// The apartment and the sky have independent pixel scales and clocks.
let illumination=null;
function timeOfDay(ms){
 let d=new Date(ms),h=d.getHours()+d.getMinutes()/60+d.getSeconds()/3600;
 return hourLight(h)
}
function hourLight(h){
 let dawn=cap(1-abs(h-6.9)/1.65),sunset=cap(1-abs(h-18.4)/1.85);
 return {h,night:cap(max((6.9-h)/1.7,(h-18.4)/1.8)),even:max(dawn*.75,sunset),sun:cap(min((h-6)/2.5,(19.6-h)/2.5))}
}
// The dial adjusts light only. The clock, animal, kitchen and Pomodoro all keep Date.now().
const DIAL_X=325,DIAL_Y=88,DIAL_LENGTH=34
const daylightStops=[[0,6.72],[.24,8.36],[.50,12.35],[.625,16.98],[.765,18.44],[1,20.40]]
let dialTween=null
function dialMap(value,inverse=false){
 const j=inverse?1:0,k=1-j
 for(let i=1;i<daylightStops.length;i++){
  const a=daylightStops[i-1],b=daylightStops[i]
  if(value<=b[j])return a[k]+(b[k]-a[k])*cap((value-a[j])/(b[j]-a[j]))
 }
 return daylightStops[daylightStops.length-1][k]
}
function dialLight(ms,dial){
 if(!Number.isFinite(dial)){
  let a=timeOfDay(ms)
  a.knob=a.h<5.55?1:dialMap(a.h,true)
  a.auto=true
  return a
 }
 const knob=cap(dial)
 return {...hourLight(dialMap(knob)),knob,auto:false}
}
function roomLight(ms,s){
 const preview=drag?.k==='dial'&&Number.isFinite(drag.preview)
 const out=dialLight(ms,preview?drag.preview:s.lightDial)
 if(dialTween&&!preview&&t<dialTween.end){
  let u=cap((dialTween.end-t)/340),f=u*u*(3-2*u)
  for(const name of ['h','night','even','sun','knob'])out[name]+=(dialTween.from[name]-out[name])*f
 }
 return out
}
function onDial(x,y){
 return x>=303&&x<=337&&y>=69&&y<=130
}
function dialValue(x,y,d,sliding){
 let a=cap((y+(sliding?d.pad:0)-DIAL_Y)/DIAL_LENGTH)
 if(!sliding&&d.x<=319){
  if(y<92)return 0
  if(y<108)return .50
  return 1
 }
 if(y<=DIAL_Y-2||a<.04)return 0
 if(y>=DIAL_Y+DIAL_LENGTH-1||a>.96)return 1
 if(abs(a-.5)<.04)return .5
 if(abs(a-.765)<.025)return .765
 return a
}
function startDial(x,y){
 const at=roomLight(now,g).knob
 const off=DIAL_Y+at*DIAL_LENGTH-y
 drag.pad=x<=319?5:(abs(off)<=4?off:0)

 sky.style.cursor='ns-resize'
}
function moveDial(x,y){
 if(!drag.sliding&&abs(y-drag.y)<(screenScale<1?4:2))return
 drag.sliding=true
 drag.preview=dialValue(x,y,drag,true)
 dialTween=null
 skyLast=-5000
}
function setDial(v,immediate=false){
 const from=roomLight(now,g)
 if(v==null)delete g.lightDial
 else g.lightDial=cap(v)
 dialTween=immediate?null:{from,end:t+340}
 skyLast=-5000
 save(g)
}
function dropDial(d,x,y){
 const scrub=d.sliding||abs(y-d.y)>=(screenScale<1?5:3)
 const v=dialValue(x,scrub?y:d.y,d,scrub)
 setDial(v,scrub)
 sound('tap')
}
// Ivory plate on the wall beside the curtain. Sunrise, noon and a crescent.
function drawDial(sun){
 const x=DIAL_X,y=DIAL_Y
 const faceplate=[[308,75],[310,74],[330,84],[331,86],[331,126],[329,128],[309,118],[308,116]]
 poly(faceplate.map(([u,v])=>[u+1,v+2]),'bb915f','cba473')
 poly(faceplate,'ffe4b5','956846')
 poly([[309,76],[310,75],[329,85],[330,87],[330,125],[329,126],[310,117],[309,115]],'fff4d1')
 ln(310,76,329,85,'fffff1');R(309,78,1,37,'fffbed')
 ln(310,117,329,126,'e5b476')
 const X=x-10,Y=y-5
 // Amber dawn on a horizon
 E(X,Y+1,3,3,'ffa35e','ce7141')
 R(X-4,Y+2,9,2,'fff4d1');R(X-5,Y+2,11,1,'b96944');R(X-3,Y+4,7,1,'ed9852')
 dot(X,Y-4,'c76c40');dot(X-4,Y-2,'dc8040');dot(X+4,Y-2,'dc8040')
 const cy=Y+17
 for(let i=0;i<8;i++){
  let a=TAU*i/8
  ln(X+4*cos(a),cy+4*sin(a),X+5*cos(a),cy+5*sin(a),'d58d39')
 }
 E(X,cy,3,3,'ffcb51','d78c37');R(X-1,cy-2,2,1,'fffbd5')
 const b=Y+31
 E(X,b,4,4,'6879a3')
 E(X+2,b-2,3,3,'fff4d1')
 dot(X+3,b-2,'7881a5')
 // Recess and porcelain slider. The little mint stud indicates clock sync.
 box(x-2,y-2,5,39,'b58a63','9c704c',2)
 R(x,y,1,35,'7c664c')
 for(const f of [.0,.5,.765,1])R(x-3,y+round(DIAL_LENGTH*f),1,1,'a06a43')
 const v=y+round(sun.knob*DIAL_LENGTH)
 const active=drag?.k==='dial'&&!panel
 box(x-5,v-2,11,8,'bd8253','835940',3)
 box(x-5,v-4,11,9,active?'ffd178':'ffd597','825940',3)
 box(x-4,v-3,9,6,active?'ffe59a':'fff9de',null,2)
 R(x-2,v-3,5,1,'fffef5')
 E(x,v,2,2,sun.auto?'73b5a4':'f4a452',sun.auto?'468379':'ce723e')
 dot(x-1,v-1,'fffee9')
}

// Precompute only geometry. Scrubbing the day never rebuilds the lighting field.
function glow(s){
 const [lx,ly]=loc('lamp',s);const key=[lx,ly,!!s.lamp,!!s.hot].join()
 if(illumination?.key===key)return illumination
 const plane=()=>new Float32Array(W*H)
 const l=illumination={key,lamp:plane(),local:plane(),depth:plane(),beam:plane(),shade:plane(),light:plane()}
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
  const dst=(X,Y,a,b)=>max(0,1-((x-X)/a)**2-((y-Y)/b)**2)**2
  let lamp=s.lamp?dst(lx+100,ly-9,109,115)+.78*dst(lx+99,ly-12,54,55)+.53*dst(368,389,146,77):0
  let top=0
  if(s.lamp&&y<220&&x<344)for(let j=0;j<9;j++){
   let dx=kitchenLights[j]
   top+=dst(135+dx,139-dx*.5+16*abs(sin(PI*dx/82)),24,25)
  }
  const u=x-100,v=y-8,d=v-u*.50+31,fire=s.hot?dst(338,139,56,39):0
  const porch=cap(min((v+u*.5-430)/8,(v-u*.5-193)/8))
  l.local[i]=u+v*1.28-735
  l.depth[i]=v>224&&abs(d-132)>=3?cap(min((d-70)/15,(199-d)/32))*.76:0
  l.beam[i]=dst(484,172,116,118)*.36
  l.shade[i]=(1-porch)*(1-.7*cap(lamp+top*.72+fire*.5))
  l.light[i]=min(1,dst(332,258,312,209)*.56+lamp*.69+top*.7+fire*.48)
  l.lamp[i]=lamp*.9+top+.4*fire
 }
 return l
}
function tintScene(ms,s,state=roomLight(ms,s)){
 const l=glow(s),cover=s.curtain??(s.blind?1:0)
 const {h,night,even}=state,drift=(h-12)*5
 const lux=state.sun*(1-cover),shadeScale=(.14+(1-night)*.28)*cover
 const sunset=even*.58,bulb=.17+.59*night
 for(let i=0;i<pixels.length;i++){
  const c=pixels[i];if(!c)continue
  let local=l.local[i]+drift,pattern=0
  if(l.depth[i]>0&&local>=0&&local<=145&&abs(local-71)>=3)
   pattern=l.depth[i]*min(1,local/16,(145-local)/16)
  const sun=lux*(pattern+l.beam[i]),shade=l.shade[i]*shadeScale
  const lit=l.light[i]*night,cool=night*.88-lit*.77,gold=min(1,sunset+l.lamp[i]*bulb)
  const r=min(255,(c&255)*(1-.54*cool-.04*gold-.16*sun-.84*shade)+cool*13+gold*44+lit*10+88*sun+22*shade)
  const green=min(255,((c>>8)&255)*(1-.54*cool-.17*gold-.21*sun-.78*shade)+cool*12+gold*20+lit*7+77*sun+32*shade)
  const b=min(255,((c>>16)&255)*(1-.39*cool-.26*gold-.22*sun-.53*shade)+cool*51+gold*5+lit*5+48*sun+69*shade)
  pixels[i]=(0xff000000|(b<<16)|(green<<8)|r)
 }
}

const fridgeSlots=[['solid',120,207],['veg',174,207],['loaf',228,207],['fruit',142,259],['liquid',211,259]]
function fridgeTray(g){return g.tray?[215,334]:[176,142]}
function insideMold(g,x,y){
 // Match the inner lip, including the dip between the ears.
 const [a,b]=fridgeTray(g),dx=abs(x-a)
 const [edge,gap]=moldProfile(y-b+43,29,30)
 return dx>=gap&&dx<=edge
}
function openFridge(x,y,g,m,t){
 // Cutaway with a pull-out work board. The shelves serve as the interaction surfaces.
 box(67,42,204,255,'51756e','44695f',20);box(70,39,200,253,'91c5ae','3c685e',18)
 box(76,39,201,250,'caf0d1','426f64',17);box(80,42,193,241,'ecffed','e9fff4',13)
 box(87,49,179,227,'94c0b4','649184',10);box(95,54,163,216,'a9d0ca','7db1a8',9)
 box(102,57,148,208,'d3e8d9','8bbab2',7);box(102,59,148,85,'b6cfd0','7e9e9e',7)
 box(108,63,136,79,'e2f3ec',null,5);box(150,57,53,7,'fffce1','95bcb4',3)
 for(let i=0;i<9;i++)box(147+i*7,72,3,9,'bbdbd8',null,1)
 for(let y of [147,218,267]){
 poly([[90,y],[104,y-10],[249,y-10],[262,y]],'f0fdf3','74a69f');box(90,y,173,6,'a1cdc6','61958d');R(93,y,166,2,'f7fff6')
 }
 box(94,231,165,31,'bcdfd1','9ab9ab',4);box(146,234,59,7,'93b8ad','e1f5e5',3)
 // Open door and shelves
 poly([[274,51],[373,74],[378,81],[378,307],[373,312],[274,281]],'91c8b1','487d71')
 poly([[278,55],[366,77],[370,83],[370,299],[365,302],[278,278]],'f4fff0','72a595')
 poly([[287,68],[360,87],[360,289],[287,267]],'cce7d5','9ac4af')
 for(let y of [124,185,245]){
 poly([[282,y],[353,y+19],[360,y+13],[294,y-4]],'f4ffef','85b9aa')
 poly([[282,y-14],[353,y+6],[353,y+20],[282,y+1]],'abd8c7','719d91')
 ln(284,y-13,351,y+6,white)
 }
 for(let y of [66,252]){box(269,y,12,17,'c7d6bb','668a7b');R(272,y+1,3,15,'fff8cf')}
 box(376,128,9,62,'eec479','845f45',4);R(378,133,2,51,'fff2c0')
 // Counter ledge
 poly([[67,286],[270,286],[297,349],[297,358],[40,358],[40,349]],'d39764','946545')
 poly([[67,286],[270,286],[297,349],[40,349]],'ffe1ad','a67649')
 R(43,349,251,2,'fff0c4')
 for(let y of [296,319,336]){let u=round((y-286)*.4);R(68-u,y,202+u*2,1,'f6c987');R(67-u,y+1,202+u*2,1,'ffeabd')}
 if(g.stage==='start'){
 let ready=g.elapsed>=CHILL;
 const cupPos=g.cup?[94,333]:[174,212],trayPos=fridgeTray(g);
 if(!m.dragTray){
 shadow(...trayPos,33,4,'598887',.18);
 mold(...trayPos,g,t,g.filled,ready,m.level)}
 if(!m.dragCup)shadow(...cupPos,24,5,'548a81',.24)
 // Lifting the empty glass must not draw a second serving of liquid.
 if(!m.pouring)snack(...(m.dragCup?[x,y+25]:cupPos),g.filled?'glass':'potion',2.13)
 if(g.elapsed&&g.filled&&!g.tray){
 let n=rng(82);for(let i=0;i<g.elapsed/3100;i++){let x=round(114+n()*120),y=round(96+n()*43);if(abs(x-176)>36)star(x,y,i%2+1,white)}
 }
 }else if(g.stage==='live'){
 // Four fresh foods and a drink. A second silhouette shows bonus stock.
 for(let [n,x,y] of fridgeSlots){
  const food=g.stock[n]
  if(!food||g.layout[n]||m.held===n)continue
  const more=min(2,g.extra[n]?.length||0)
  shadow(x,y+1,17,4,'679e94',.26)
  for(let i=more;i>=0;i--) snack(x+4*i,y-4*i,food,1.5,t)
 }
 if(m.hidden){shadow(174,141,35,6);jelly(174,141,m.appearance,1.85)}
 }
 if(m.dragTray)mold(x,y+24,g,t,g.filled,g.elapsed>=CHILL)
}
function pageArt(x,y,w,h,color='fff8dc'){
 box(x+4,y+7,w,h,'635b55','685545',4);box(x+2,y+4,w,h,'d4bd92','9d7b61',4);box(x,y,w,h,color,'8b7058',4)
 R(x+4,y+2,w-9,2,white);R(x+2,y+5,2,h-10,white);R(x+5,y+h-3,w-9,1,'f1dcad')
 poly([[x+w-18,y+h-1],[x+w-1,y+h-18],[x+w-1,y+h-1]],'b3845e','9c7450')
 poly([[x+w-18,y+h-1],[x+w-1,y+h-18],[x+w-18,y+h-18]],'efd6a0','b89362')
}
function notePage(k,strokes){
 pageArt(80,84,304,211)
 if(k==='paper'){
 for(let j=123;j<280;j+=19)R(98,j,261,1,'e8dac0')
 for(let a of strokes){
 if(!a.length)continue;
 if(a.length===1)R(...a[0],2,2,ink);
 else {path(a,'666353');path(a.map(([x,y])=>[x,y+1]),'827966')}}
 for(let i=0;i<4;i++)R(350+i*4,96,2,3,'b5b496')
 // Close keeps the draft. Only the wax seal can send a letter.
 const ready=hasInk(strokes)
 E(232,324,19,19,ready?'dc7655':'c8c3ae',ready?'8b5949':'a19b86')
 E(232,324,15,15,ready?'e79067':'e1daca',ready?'bb583d':'ada794')
 envelope(232,323,.78)
 if(!ready)R(230,321,5,4,'bdb5a1')
 E(382,83,14,14,'fff3ce','996f56')
 for(let i=-1;i<=1;i++){ln(376,77+i,388,89+i,'9b6751');ln(376,89+i,388,77+i,'9b6751')}
 if(strokes.length){
  E(117,324,14,14,'fff3ce','996f56')
  arc(116,326,7,6,-PI*.6,PI*.59,'986e53');arc(116,326,8,7,-PI*.6,PI*.59,'986e53')
  poly([[108,319],[116,315],[116,323]],'996750')
 }

 }else{
 blossom(232,119,6,'ffd479');leafShape(221,123,-8,-4);leafShape(243,123,8,-4);
 R(145,228,175,1,'ecdcbc');R(182,232,101,1,'eddcc2')
 }
}
function drawItem(k,x,y,t,j,amt=1){
 if(k==='cloth'||k==='coral')towelSprite(x,y,k)
 else if(k==='ball')ball(x,y)
 else if(k==='duck')duck(x,y)
 else if(k==='pan')pan(x,y-7,j.pan,t)
 else if(k==='radio')radio(x,y,j.music,t)
 else if(k==='potted')balconyHerb(x,y,t)
 else if(k==='letter')envelope(x,y-10)
 else if(k==='paper')box(x-16,y-24,32,24,'fff5d9','91765a',2)
 else if(k==='pet')jelly(x,y,j,amt)
 else snack(x,y,k,amt,t)
}
function veiling(a=.43){
 for(let i=0;i<pixels.length;i++){let v=pixels[i];if(v)pixels[i]=mix(v,'233c4b',a)}
}
