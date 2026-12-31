// 一颗小冻 · 04 房间壳体与家具美术（地板/墙/窗/厨房/冰箱/书桌/小窝/浴缸/烤箱）
const N=304,door=['fff4d9','cea37c','edc390','91684f'];
function floorboards(){
 let n=rng(94);B(0,0,N,N,-15,15,['ffdfac','c1835d','ebae79','845f51'])
 for(let v of [1,5,13]){
 L([N,0,-v],[N,N,-v],v===5?'ac7852':'e9ad73')
 L([0,N,-v],[N,N,-v],v===5?'cb875d':'ffd893')}
 for(let v=0;v<N;v+=14){
 let a=0;
 while(a<N){let b=min(N,a+(a===0?15+floor(n()*62):63+floor(n()*30))),w=b-a,h=min(14,N-v)
 T(a,v,w,h,0,['f5d39f','f8dbaa','fce1b2','f6d4a3','ffe4b6'][floor(n()*5)],'dfb582')
 L([a+1,v+1,0],[b-1,v+1,0],'fff0c6')
 for(let i=0;i<w/8;i++){let u=a+1+floor(n()*max(1,w-7)),p=v+3+floor(n()*(h-5));if(u<b-2)L([u,p,0],[min(u+floor(n()*10),b-1),p,0],i%2?'ebc28e':'ffedc2')}
 a=b}}
 for(let k=0;k<4;k++){
 L([N,1,-k],[N,N,-k],['996849','fff1c9','ffdda2','e8ab6f'][k])
 L([1,N,-k],[N,N,-k],['96654d','fff7d5','ffe6a9','f2b680'][k])}
 for(let i=0;i<107;i++){let a=round(n()*300),b=min(303,a+round(3+11*n())),v=6+floor(n()*7);if(i%2)L([N,a,-v],[N,b,-v],i%3?'b78059':'d29469');else L([a,N,-v],[b,N,-v],i%3?'e39c67':'f7c28e')}
}
function walls(){
 let edged='638a81'
 B(-8,-8,8,312,0,137,['fff9de','ffefcf','f8dbac',edged]);B(0,-8,304,8,0,137,['fff7d9','ddc18f','fffbdf',edged]);
 // Mint wainscoting with a fine frosted stripe
 side(0,0,304,0,135,'fff3d6');front(0,0,304,0,135,'fffbe0')
 for(let i=0;i<=303;i+=11){
 side(0,i,3,0,134,'ffedcf');front(i,0,3,0,134,'fff7d8')
 for(let j=58;j<128;j+=21){let [x,y]=P(0,i+5,j);dot(x,y,'f0dbb1');dot(x+1,y+1,'f0dbb1')}
 }
 for(let h=0;h<50;h+=10)for(let i=0;i<304;i+=10){
 front(i,0,min(10,304-i),h,10,(i+h)%20?'d5e8ce':'e4f1d8','f9fbde')
 side(0,i,min(10,304-i),h,10,(i+h)%20?'b6d6b9':'c4e0bc','ecf4cf')}
 for(let i of [0,1]){
 let m=i?side:front;m(0,0,304,0,6,i?'83af97':'a3c7aa',edged)
 m(0,0,304,50,4,i?'9ec5a7':'bddcc0',edged)
 m(0,0,304,53,1,i?'d0ebbd':'f1ffdf')
 m(0,0,304,131,6,i?'e4bb84':'f5ce91','a57957')
 m(0,0,304,136,1,'fff3bc')
 m(0,0,304,130,0,'ebd8a8')}
 B(-1,-1,3,3,0,134,oak);
 B(-9,303,10,3,0,138,oak);B(303,-9,3,10,0,138,wood)
 B(-9,-9,9,313,137,4,oak);B(0,-9,304,9,137,4,oak)
 L([-8,-7,141],[-8,304,141],white); L([1,-8,141],[303,-8,141],white)
 L([0,0,137],[0,303,137],'e5af76');L([1,0,137],[303,0,137],'eab577')
}
function windowView(s,t,light,warm){
 let n=rng(37),X=253,Y=46,w=85,h=62;
 const air=mix('77d5ee','efa889',warm*.74),horizon=mix('fffddd','ffdb8d',warm)
 side(1,15,99,48,80,'ebd3a7');side(2,15,98,52,78,'c48b5f','9b704d');side(3,17,94,54,74,'fff6d9','fbeacd')
 for(let i=0;i<=w;i++){
 let x=X+i,y=Y+floor(i/2);
 for(let j=0;j<h;j++){
 let c=mix(air,horizon,j/h);
 let q=i+round(t/1000)%180;
 if(j>16&&j<24&&sin(q*.18)+sin(q*.35)+sin(j*.4)>1.1)c=white
 if(j>37+6*sin(i*.083)+4*sin(i*.15))c='99d6cd'
 if(j>43+7*sin(i*.13))c='7ac6b0'
 if(j>51-6*sin(i*.08)+3*cos(i*.4))c='7fbf7a'
 if(j>53-6*sin(i*.08)+3*cos(i*.4)&&n()>.73)c='c3e589';
 dot(x,y+j,mix(c,'49578f',light*.7))
 }}
 // Fade the crescent and stars in without sampling outside the window.
 const twilight=cap((light-.36)/.5),stars=rng(85)
 if(twilight>0){
  const brighten=(x,y,c)=>dot(x,y,mix(pixels[x+ox+(y+oy)*W],c,twilight))
  for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
   if(i*i+j*j<=51&&(i-3)**2+(j+3)**2>37)brighten(311+i,88+j,'fff6bf')
  }
  for(let i=0;i<17;i++){
   const x=round(263+stars()*62),y=round(48+(x-X)*.5+stars()*26)
   if(abs(x-311)>9||abs(y-88)>8)brighten(x,y,white)
  }
 }
 for(let i=0;i<32;i++){let x=X+6+n()*70,y=Y+51+(x-X)/2+n()*5;R(x,y,round(n()*4)+1,2,i%2?'aecf75':'e2ed97')}
 side(4,64,4,55,71,'fffbe4','d5ad80');side(4,21,88,89,4,'fffdeb','ceac85');
 for(let a of [20,108])side(4,a,3,55,71,'fff7dc','d3ad77')
 for(let i of [54,125])side(4,18,94,i,3,'fffbdf','d7b183')
 const drawn=s.curtain??(s.blind?1:0)
 if(drawn>.96)side(5,18,94,54,73,'aacea3')
 B(1,13,8,102,51,4,oak,1)
 function curtain(x,y,dir){
 let e=drawn,sw=round((1-e)*1.5*sin(t/1800));
 let pt=(a,b)=>[x+a*dir,y+a*dir*.5+b]
 let colors=['69a999','91c5a3','c2e1b5','aad6ac','e1f1c7','bbdfb0']
 for(let i=5;i>=0;i--){
 let q=i*(5+e*3.65),d=i*(2+e*7.1),u=i*(4+e*5.1)+sw
 poly([pt(q,0),pt(q+6+e*4,0),pt(d+7+e*2,43),pt(u+6+e*5,74),pt(u+4,76),pt(u-1,75),pt(d-1,43)],colors[i],i===5?'69968b':colors[i])
 ln(...pt(q+1,1),...pt(d+1,42),i%2?'d6edc0':'8bbe9e')
 ln(...pt(d+1,45),...pt(u,73),i%2?'daefc7':'81ba9d')
 }
 if(e<.1){
 poly([pt(-1,42),pt(16,44),pt(15,48),pt(-2,46)],'feeab4','b58859')
 blossom(...pt(10,45),2)}
 }
 curtain(243,34,1);curtain(344,85,-1)
 ln(237,30,351,87,'795f47');ln(237,31,351,88,'976143');ln(237,32,351,89,'ebae6a')
 for(let [x,y] of [[236,30],[352,88]])E(x,y,3,3,'f6c67b','926644')
 for(let a of [2,8,14,20,26,80,86,92,98,104])R(238+a,31+a/2,2,6,'ffe8b6')
}
function clockTime(ms){
 const d=new Date(ms),sec=d.getSeconds(),m=d.getMinutes()+sec/60
 return [d.getHours()%12+m/60,m,sec]
}
function clock(ms,ring=false){
 const [x,y]=WALL_CLOCK
 if(ring)for(let i of [-1,1]){ln(x+i*20,y-10,x+i*23,y-12,'d4944f');ln(x+i*21,y-5,x+i*25,y-5,'e3a759')}
 E(x+2,y+3,17,18,'dcc499');E(x,y,17,18,'b5764e',ink);E(x,y-1,15,16,'ffcb7b');E(x,y,13,14,'fffada','96664c')
 for(let j=0;j<12;j++){let q=j/6*PI;R(x+10*sin(q),y-11*cos(q),j%3?1:2,2,'966349')}
 let [h,m,sec]=clockTime(ms)
 for(let [a,b,c] of [[sec/30,10,'e39567'],[h/6,7,ink],[m/30,10,ink]])ln(x,y,x+b*sin(a*PI),y-b*cos(a*PI),c)
 E(x,y,1,1,'d38442')
}
function calendar(day,j=0){
 let x=364,y=129+j;
 side(1,121,28,74-j,32,'e5c598');side(2,120,28,76-j,31,'fffefa','8b6953');side(2,120,28,100-j,7,'f08a67','9b5643')
 for(let a of [5,11,17,23]){let [X,Y]=P(2,120+a,106-j);box(X,Y-4,2,7,'816459');dot(X,Y-2,white)}
 num(x,y+1,day,'705147',day<1000?2:1,.5)
}
function picture(k){
 let v=158;
 side(2,v,25,82,31,'e7bb83','926550');side(3,v+2,21,84,27,'fffdde','bd8759')
 let [x,y]=P(3,v+12,97)
 if(k===0){E(x-3,y+1,5,6,'ea7750','b95c44');E(x+2,y+3,5,6,'f08a5c');R(x-4,y-2,2,2,white);ln(x,y-2,x-1,y-8,ink);leafShape(x,y-5,6,-3)}
 else if(k===1){ln(x,y+7,x,y-3,deep);leafShape(x,y+5,-5,-5);blossom(x,y-4,4,'ffb556')}
 else {E(x,y,7,8,'aadecf');E(x+2,y-2,4,4,'fff4a6');poly([[x-6,y+2],[x-2,y-4],[x+5,y+6],[x,y+7]],'61967f')}
}
function shelf(s,t){
 front(51,1,82,75,5,'e7d6a8')
 for(let a of [58,119])B(a,1,4,9,71,12,wood)
 B(50,0,85,14,81,4,oak)
 for(let a of [65,78]){
 let [x,y]=P(a,7,85);
 cyl(x,y,5,3,11,['fff7d1','cd995f','eabe7d','88634e']);cyl(x,y-11,6,3,2,wood);box(x-3,y-9,6,5,'fff0ce');R(x-3,y-10,1,3,white)}
 // The glass can leave the coaster. There is no second glass behind it.
 const [cx,cy]=glassSpot(false)
 E(cx,cy,11,4,'c18a55','9c6e49');E(cx,cy-1,10,3,'efc375')
 E(cx,cy-1,8,2,'f8dfa6')
 if(s.glassOnShelf)drinkingGlass(cx,cy-1,s.glassLevel,.91)
 L([61,4,69],[126,4,69],'805546');L([61,4,68],[126,4,68],'c98a56')
 for(let i=0;i<4;i++){
 let [x1,y1]=P(i===2?60:i===0?78:i===1?92:107,4,69),dx=round(sin(t*.008+i)*(s.wiggle?3:0));
 if(i===2)continue
 else if(i===3){box(x1-2,y1,5,10,'dda260',ink);box(x1-5,y1+7,11,15,'efbf83','996444',3);R(x1-3,y1+10,1,9,'ffda9e')}
 else {ln(x1,y1,x1+dx,y1+13,ink);ln(x1+1,y1+2,x1+1+dx,y1+14,'af794f');E(x1+dx,y1+14,3,4,i?'d19451':'b1cfca',i?'8c613f':'677c77');dot(x1+dx-1,y1+12,white)}
 }}
// A separate hook on the wall, clear of the top shelf and tile border.
const HOOK=[207,80]
function hookHit(x,y,slop=0){
 const [u,v]=HOOK
 return abs(x-u)<=8+slop&&y>=v-3-slop&&y<=v+30+slop
}
function wallKnife(s){
 const [x,y]=HOOK
 box(x-4,y-2,9,7,'ce9258','986237',2)
 R(x-2,y-1,5,2,'ffce87')
 if(s.noKnife){
  box(x-1,y+1,4,6,'b38754','755537',1)
  R(x,y+2,2,2,'ffdf94');return
 }
 // A notched cherrywood grip with a brass hanging eye.
 box(x-3,y+2,7,13,'aa593a','734333',2)
 R(x-2,y+4,1,9,'ed9862');R(x+2,y+4,1,9,'92462f')
 box(x-1,y+3,3,3,'ffe195','7a4931',1)
 R(x,y+3,2,2,'ffe4a2');dot(x,y+10,'ffd883')
 poly([[x-3,y+15],[x+5,y+15],[x+5,y+21],[x+4,y+25],[x+1,y+28],[x-3,y+30]],'a4c1c5','4e6266')
 R(x-2,y+16,2,12,'cde1dd')
 path([[x+4,y+16],[x+4,y+21],[x+3,y+24],[x,y+27],[x-2,y+28]],'fffef0')
 R(x+1,y+17,1,4,'e4f5ef')
 box(x-4,y+13,10,3,'ffcd86','80523b',1)
}
// Return displaced objects one time only, without changing their contents.
function reconcileFixtures(){
 const moved=restoredHomes.delete(g),limited=restoredShelf.delete(g)
 if(!moved&&!limited){repairNook();return}
 const collision=(k,x,y,sf,w,h)=>{
  if(sf==='nest')return x+w>454
  if(sf==='desk')return shelfBooks.some((q,i)=>abs(x-357-i*5)<w+5&&abs(y-196-i*2.5)<h+3)
  if(!moved)return false
  if(sf==='top')return abs(x-85)<=27+w&&abs(y-143)<=18+h
  if(sf!=='floor')return false
  return ['bed','tub'].some(key=>{
   const [a,b]=homes[key],[u,v]=foot[key]
   return ((x-a)/(w+u+1))**2+((y-b)/(v+h+4))**2<1.05
  })||isDecor(k)&&abs(x-107)<w+6&&abs(y-345)<h+7
 }
 for(const k of Object.keys(g.furn)){
  const [x,y,sf]=g.furn[k]
  if(!collision(k,x,y,sf,...foot[k]))continue
  let pos
  for(const [a,b] of [homes[k],[208,266],[312,316],[271,368],[373,223],[160,289],[216,399],[327,370],[91,336]]){
   pos=findDecor(k,a,b)
   if(pos&&!collision(k,...pos,...foot[k]))break
   pos=null
  }
  const [a,b]=pos||homes[k]
  if(pos)g.furn[k]=pos
  else delete g.furn[k]
  for(const q of placedKeys())if(linked(k,q)){
   const [u,v]=pointOf(q)
   if(isDish(q)){g[q].x=u+a-x;g[q].y=v+b-y}
   else g.layout[q]=[u+a-x,v+b-y]
  }
 }
 for(const k of placedKeys()){
  const [x,y]=pointOf(k),sf=zoneOf(k),w=widthFor(k,sf)
  if(!collision(k,x,y,sf,w,Math.ceil(w*.45))&&!(moved&&sf==='floor'&&!clearOfDecor(k,x,y,sf)))continue
  let p
  if(sf==='nest')p=moveSpot(k,min(x,454-w),y)
  if(sf==='desk')p=moveSpot(k,388,max(y,221))
  if(!p)for(const dest of [[x,y],[222,260],[272,350],[346,318],[159,277],[229,400]]){
   p=moveSpot(k,...dest,{beside:true});if(p)break
  }
  if(!p)continue
  if(isDish(k)){g[k].x=p[0];g[k].y=p[1];g[k].surface=p[2]}
  else flatLayout(k,...p)
 }
 repairNook()
}
// Render to a transparent temporary surface, measure opaque pixels only. Handles
// narrow glasses, domed loaves and flat pastries without hand-tuned offsets.
const spriteCache=new Map()
let isolatedPixels=null
function sprite(draw,tag){
 if(tag&&spriteCache.has(tag))return spriteCache.get(tag)
 const prev=pixels,X=ox,Y=oy
 const sheet=isolatedPixels??=new Uint32Array(W*H)
 for(let j=0;j<84;j++)sheet.fill(0,j*W,j*W+84)
 pixels=sheet;ox=42;oy=56
 try{draw()}finally{pixels=prev;ox=X;oy=Y}
 let l=84,r=-1,top=84,b=-1
 for(let j=0;j<84;j++)for(let i=0;i<84;i++)if(sheet[j*W+i]){
  l=min(i,l);r=max(i,r);top=min(j,top);b=max(j,b)
 }
 if(r<l)return null
 const w=r-l+1,h=b-top+1,px=new Uint32Array(w*h)
 for(let j=0;j<h;j++)px.set(sheet.subarray((j+top)*W+l,(j+top)*W+l+w),j*w)
 const art={w,h,px}
 if(tag)spriteCache.set(tag,art)
 return art
}
function stamp(a,x,y,w,h,slope=0,oven=0){
 if(!a)return
 w=max(1,round(w));h=max(1,round(h))
 const x0=round(x-(w-1)/2)
 for(let i=0;i<w;i++){
  const top=round(y-(h-1)/2+(i+x0-x)*slope)
  const col=floor((i+.5)*a.w/w)
  for(let j=0;j<h;j++){
   const c=a.px[floor((j+.5)*a.h/h)*a.w+col]
   if(!c)continue
   if(!oven){dot(x0+i,top+j,c);continue}
   const X=x0+i,Y=top+j,line=Y+X*.5
   if(oven===1?(line<292||line>304):(line<309.5||line>319))continue
   const blank=(u,v)=>u<0||u>=w||v<0||v>=h||!a.px[floor((v+.5)*a.h/h)*a.w+floor((u+.5)*a.w/w)]
   const rim=blank(i-1,j)||blank(i+1,j)||blank(i,j+1)||blank(i,j-1)
   dot(X,Y,rim?mix(c,'73381f',j>h*.58?.7:.53):c)
  }
 }
}
function portion(k){return sprite(()=>snack(0,0,k,1),'food.'+k)}
function ovenServing(k,open){
 const a=portion(k);if(!a)return
 // In screen space the glass centre line is y + x/2 = 298.
 // The rack, its shadow and the food all stay inside the inset.
 const x=open?242:236,y=open?193:180
 const f=min(.92,20/a.w,(open?10:12.4)/(a.h+(open?.08:.21)*a.w))
 if(open){
  for(let i=-9;i<=9;i++)R(x+i,round(y-i/2)+4,1,1,'947457')
 }else{
  L([27,44,13],[53,44,13],'ffcb7c')
 }
 stamp(a,x,y,a.w*f*(open?1.16:1.12),a.h*f,open?-.42:-.29,open?2:1)
}
function dishServing(x,y,k,z){
 const a=portion(k);if(!a)return
 const f=min(1.08,27/a.w,22/a.h)
 const w=round(a.w*f*z),h=round(min(13,a.h*f*.73)*z)
 E(x,y+2*z,round(w*.47),round(3*z),'d5c4a4')
 stamp(a,x,y-round(z),w,h)
}

function kitchen(s,t,inside){
 // A continuous counter, its only fronts are a single pull-out and the oven.

 B(5,2,137,39,2,37,['fff4dd','b3b98d','ebc68f','a57856'])
 front(6,42,135,3,4,'b67c54','9b6e50')
 L([7,42,6],[140,42,6],'e7aa72')
 for(let u of [7,68,136])front(u,42,5,7,31,'f0bf82','a97651')
 for(let j of [0,1])L([8,43,37-j],[141,43,37-j],j?'daa469':'996949')
 // Sliding dish drawer.
 if(s.cab===3){
  front(74,43,61,7,29,'9e6847','805c40')
  front(76,43,57,9,26,'694834')
 }else{
  front(74,43,61,7,29,'fff7dd','9b754d')
  front(77,43,55,10,23,'f9eed2','e3c796')
  L([77,43,32],[132,43,32],white)
  cabinetHandle(104,44,25)
 }
 ovenFace(s,t)
 B(4,1,139,43,38,5,wood,1);B(4,1,139,43,43,2,oak,1)
 L([5,45,43],[141,45,43],'fff7ca')
 T(8,4,130,36,45,'fff0d2')
 B(65,9,39,25,45,1,steel,3);T(68,12,33,19,46,'668789','52686e');T(71,14,29,15,46,'93b8b7');T(75,18,20,8,46,'a7c9c0')
 let x=150,y=158; // large silver tap
 arc(x+7,y-10,8,8,PI,TAU,'50676e');arc(x+7,y-10,7,7,PI,TAU,'f1fcf1')
 for(let i=0;i<4;i++){arc(x+7,y-10,8-i,8-i,PI,TAU,['53656a','ecfcf6','a7c4c8','657876'][i])}
 box(x-1,y-11,5,13,'acccd0','586363');R(x,y-10,1,10,white);box(x+12,y-12,5,6,'dbeae0','536771')
 E(x+1,y+1,4,2,'abc2be',ink)
 if(s.tap){for(let i=0;i<13;i++)R(x+13,y-6+i,3,1,(i+floor(t/90))%3?'9be9f4':white);E(x+14,y+7,6+round(sin(t/120)),2,'b7e9e9',white)}
 B(6,8,26,32,45,2,steel,2)
 {const [x,y]=HOB
 E(x,y+3,14,8,'505b5e','434e51')
 if(s.hot){E(x,y+3,16,9,'ff9439','cd6032');E(x,y+2,14,8,'ffecac');for(let i=-1;i<=1;i++)E(x+i*9,y+8-2*abs(i),2,3+sin(i+t/104),'ffd06b')}
 if(!s.noPan)pan(x,y,s.pan,t)}
 if(s.cab===3)cupboard(inside)
}
function pan(x,y,k,t){
 cyl(x,y+3,15,8,5,['536069','40474a','7e8b8f','414549']);E(x,y-2,13,6,'434e58','99a7a1')
 {
  // Low profile connector and beech handle, clear of the chopping board.
  poly([[x+9,y+3],[x+13,y+1],[x+19,y+4],[x+17,y+9],[x+10,y+6]],'7c8582','444849')
  ln(x+12,y+2,x+16,y+4,'d3dad0')
  poly([[x+15,y+7],[x+16,y+4],[x+19,y+3],[x+35,y+11],[x+36,y+13],[x+34,y+17],[x+32,y+17],[x+15,y+9]],'a56340','684835')
  poly([[x+16,y+7],[x+18,y+4],[x+34,y+12],[x+35,y+13],[x+33,y+15],[x+31,y+15]],'dc9561')
  ln(x+18,y+5,x+32,y+12,'ffe0a1')
  dot(x+17,y+7,'ffe8b7');R(x+31,y+12,2,2,'744332')
  dot(x+32,y+14,'ffd195')
 }
 if(k){if(k==='egg'){E(x,y-2,10,4,'dbcba0','d49c5c');E(x-1,y-4,4,3,'ec9b27');R(x-3,y-5,2,1,white)}else snack(x,y-1,k,.78,t);if(k==='egg')for(let i=0;i<4;i++)dot(x+round(sin(i+t/170)*12),y+sin(t/190+i)*4,white)}
}
function refrigerator(s,t){
 let x=80,y=195;
 // The centre line of the bathroom wall is u=196. Keep even the
 // feathered outer edge of the contact shadow inside the kitchen.
 for(let d=3;d>=1;d--){
  const shade=['','ab8866','c9a47a','e3c193'][d]
  face([[145,47,0],[184,47,0],[189+d,6,0],[189+d,49,0],[184,54+d,0],[146,54+d,0],[142,52,0]],shade)
 }
 B(144,3,45,50,0,6,['b4bba6','67958b','809f89','586b60'],4)
 B(143,3,47,47,5,97,['edfff0','83bead','d2f4da','517a72'],4)
 L([190,9,8],[190,9,99],'b0dcca')
 for(let j=0;j<2;j++){
 let z=j?69:6,h=j?33:61;
 B(143,48,47,7,z,h,['eaffec','8ec8b5',j?'cdf3da':'baebcc','49776e'],2)
 front(146,55,41,z+3,h-6,j?'c9f0d6':'b2e5c7')
 for(let d=0;d<2;d++)L([147,55,z+h-2-d],[186,55,z+h-2-d],d?'daf4cb':'f3ffdb')
 L([187,55,z+4],[187,55,z+h-4],'eaffeb');L([186,55,z+5],[186,55,z+h-6],'dcf9d6')
 let a=j?76:43;
 B(178,55,4,5,a,17,['ffffee','b2905f','fff0ad','877553'],1)
 L([181,60,a+1],[181,60,a+15],'fffce4')}
 // bright apple magnet
 E(128,179,4,5,'e7785a','b35c46');E(132,177,4,5,'ee8160','b35c46');E(130,179,3,4,'eb6d50')
 ln(130,174,129,170,'705349');leafShape(130,173,5,-4);R(126,177,2,2,'ffe9ad')
 blossom(118,214,3,'fff7e0')
 if(s.chill){R(116,197,3,3,'58b5be');dot(117,197,white)}

}
function rug(){
 let x=232,y=271;
 shadow(x,y+3,70,35)
 for(let [a,b,c] of [[68,34,'b77d58'],[67,33,'fff6db'],[62,31,'ecc786'],[60,30,'fef7d5'],[57,28,'efb264'],[55,27,'ffcf83'],[49,24,'ffe6a2'],[47,23,'ffda8c']])E(x,y,a,b,c)
 for(let i=0;i<48;i++){let a=TAU*i/48;ln(x+63*cos(a),y+31*sin(a),x+66*cos(a),y+32*sin(a),'e4b987')}
 for(let i=0;i<12;i++){let a=TAU*i/12;E(x+53*cos(a),y+26*sin(a),2,1,'ffefbf')}
 for(let i=0;i<8;i++){let a=TAU*i/8;E(x+17*cos(a),y+8*sin(a),11,6,'ffefb7')}
 E(x,y,10,5,'fac674')
}
function book(x,y,k=0){
 for(let i of [-1,1]){let pts=[[x,y],[x+8*i,y-3],[x+14*i,y-3],[x+13*i,y+8],[x+7*i,y+8],[x,y+10]]
 poly(pts.map(([a,b])=>[a+i,b+2]),k?'75b3a0':'e17b57',ink);poly(pts,i<0?'fff6d5':'fffde9',line)
 for(let j=0;j<3;j++)ln(x+3*i,y+1+j*2,x+10*i,y-1+j*2,'dbc5a4')}
}
function desk(s,t){
 // The far end of the top, apron, feet and shadow share the same extension.
 T(5,13,44,93,0,'c39a68')
 for(let [a,b] of [[7,16],[7,102],[40,16],[40,102]])B(a,b,5,5,0,34,wood)
 B(8,15,36,91,22,12,wood);B(5,11,43,99,34,4,oak,1)
 L([48,13,37],[48,108,37],'ffdfa3')
 L([7,12,38],[46,12,38],'fff6d1')
 L([47,13,38],[47,108,38],'fff5d4')
 let d=s.drawer?12:0;
 if(d){B(43,52,d,38,22,6,wood);T(44,55,d-2,31,28,'81513b');if(s.paperAvailable)B(45,58,d-4,24,28,1,cream)}
 side(44+d,51,40,22,11,'f3bd77','8e6243');side(44+d,53,36,24,7,'facd8d','df995e')
 let [x,y]=P(44+d,70,28);E(x,y,3,2,'a56a3e','734930');R(x-1,y-1,3,1,'ffe2a6')
 // books, pen cup and a soft lamp
 for(let i=0;i<4;i++){
 if(s.booksGone?.[i]||i===1&&!s.booksGone&&s.noBook)continue;
 let h=[14,17,13,16][i];B(5,33+i*5,13,5,38,h,['fff9db',['7fb39b','dc805e','e9b756','92b9c3'][i],'c99669','805849'])
 side(18,34+i*5,3,41,1,'fff1c5')}
 let X=270,Y=154;cyl(X,Y+3,5,3,9,cream)
 for(let i=-1;i<2;i++){ln(X+i*2,Y-4,X+5*i,Y-14-3*i,'665a54');ln(X+i*2+1,Y-4,X+5*i+1,Y-14-3*i,['df775b','efa73e','6a9188'][i+1])}


}
// Chair projection is the single source for the cushion, pet and pointer.
function seatCenter(pulled){
 const u=pulled?68:54,v=pulled?66:56
 return [337+v-u,round(209+(u+v)/2+14-23)]
}
function chair(s){
 const u=s.chair?68:54,v=s.chair?66:56
 const [x,y]=P(u+14,v+14,23)
 shadow(x,y+24,26,12)
 for(let i of [2,23])for(let j of [2,23])B(u+i,v+j,3,3,0,18,wood)
 if((s.angle||0)<2)chairRail(s)
 B(u,v,28,28,17,4,oak,3)
 B(u+1,v+1,26,26,21,2,['bce0ae','76ae87','82ba90','548163'],4)
 T(u+4,v+4,20,20,23,'a3d4a3','d7ebbb')
}
const railProfile={near:24,far:1,z:26,h:5,thickness:3,length:28}
function onChairRail(x,y){
 const [cx,cy]=place('chair'),{near,far,z,h,thickness,length}=railProfile
 const along=(g.angle%2?cx-x:x-cx),side=(g.angle>=2?near:far)+thickness*.5
 const top=cy+23-z-h-length*.5+side-along*.5
 return along>=side-length-1&&along<=side+1&&y>=top-1&&y<=top+h+1
}
function chairRail(s){
 const u=s.chair?68:54,v=s.chair?66:56,angle=s.angle||0
 const front=angle>=2,across=angle%2===0
 const {near,far,z,h,thickness,length}=railProfile,side=front?near:far
 const beam=(a,len,start,height,p=wood,r=0)=>B(u+(across?a:side),v+(across?side:a),across?len:thickness,across?thickness:len,start,height,p,r)
 for(const i of [far,near])beam(i,thickness,18,z+h-18,wood,1)
 beam(0,length,z,h,oak,1)
}
function chairFront(){
 if(g.angle>=2)around(105,52,()=>chairRail(g))
}
function radio(x,y,on,t){
 box(x-15,y-24,30,17,'926446',ink,5);box(x-12,y-22,24,14,'cca56e',null,4)
 box(x-15,y-17,31,20,'ad6544',ink,4);box(x-14,y-16,29,17,'ee8e57','bd643d',3)
 box(x-12,y-14,16,13,'5e6462','ffe6a8',3)
 for(let i=0;i<4;i++)R(x-10,y-12+i*3,12,1,'ae9471')
 R(x+6,y-13,6,3,on?'fbfba6':'7d8069')
 E(x+9,y-5,3,3,'fcd391','965934');dot(x+9,y-7,white);
 if(on&&t%7000<1800){let z=t%7000/100;let a=round(x+6+4*sin(z/5));E(a,y-23-z,2,1,ink);R(a+2,y-29-z,1,7,ink);R(a+2,y-29-z,3,2,ink)}
}
function bedside(s,t){
 T(3,108,32,24,0,'b88e68');B(5,109,27,24,2,28,wood,1);B(4,108,29,26,30,4,oak);side(32,111,20,10,16,'f5cc8d','9c6445')
 let [x,y]=P(32,121,18);E(x,y,2,2,'ab7243',ink)
 if(!s.noRadio)radio(speakerHome[0]-105,speakerHome[1]-52,s.music,t)
}
// A low fabric basket. Screen coordinates are shared by the cushion and its hit area.
const NEST_X=450,NEST_Y=298
function inNest(x,y){
 const [a,b]=loc('bed');return ((x-a)/56)**2+((y-b-1)/44)**2<=1.04
}
function pillowSpot(inside){return inside?[476,289]:[473,267]}
function pillowTarget(x,y,gesture){
 const current=g.pillowInside
 if(abs(x-463)>42||y<244||y>325)return current
 if(gesture&&abs(gesture.y-y)<5)return current
 return y>=279
}
function nestPillow(inside){
 const [x,y]=pillowSpot(inside)
 around(x,y,()=>{
  // A gently tilted little bolster, with its stitched ends still visible.
  const seam=[[-23,1],[-22,-5],[-19,-10],[-16,-11],[-11,-10],[-4,-10],[5,-8],[16,-4],[21,-4],[23,-1],[22,4],[19,10],[15,12],[9,11],[-2,9],[-10,7],[-18,7],[-22,5]]
  poly(seam.map(([u,v])=>[u,v+4]),'cfaa76','906b52')
  poly(seam.map(([u,v])=>[u,v+2]),'ffe5ae','b28d6b')
  poly(seam,'fff8da','ba9672')
  poly([[-19,-4],[-15,-8],[-5,-8],[6,-6],[14,-3],[20,-2],[17,5],[11,8],[3,7],[-7,4],[-16,4]],'fffef1')
  path([[-21,0],[-18,-6],[-15,-9],[-8,-9]],white)
  for(let i=0;i<7;i++)ln(-14+i*5,5+floor(i*.8),-12+i*5,5+floor(i*.8),'efd6a8')
  for(let i=0;i<2;i++){ln(-19,-8+3*i,-16,-5+2*i,'e4c792');ln(20,6-i*3,17,4-i*2,'e5cb99')}
  R(8,0,2,3,'f7cf79');R(7,1,4,1,'f7cf79')
 })
}
function nestFront(){
 around(NEST_X,NEST_Y,()=>{
  // A soft dipped opening edged with two lines of cotton piping.
  for(let x=-53;x<=53;x++){
   const v=Math.sqrt(max(0,1-(x/53.35)**2)),w=Math.exp(-(((x+12)/24)**2))
   let a=round(21*v-12+7*w),b=round(26*v+15-4*(1-v)),c=round(20*v+1+7*w)
   let d=x<=-48||x>=45?'6aa8a4':x<-33?'80bfb2':x>25?'87c7b8':'96d3ba'
   R(x,a,1,b-a+1,'537b77')
   if(abs(x)>=53)continue
   R(x,a+1,1,b-a-1,d)
   R(x,b-4,1,4,'67aaa2');R(x,b-1,1,1,'588d8b')
   R(x,c,1,2,'6fb3a7')
   R(x,c-1,1,1,'598e89')
   R(x,a+1,1,c-a-2,x<-40||x>44?'8ac6b6':'b3e4c3')
   R(x,a+1,1,2,'fff0ce')
   R(x,a+3,1,2,'d8f2c4')
   R(x,c-3,1,2,'97ceb1')
   if((x+53)%7<3)R(x,b-6,1,1,'e0f2cf')
   if([10,31,43,49].includes(abs(x))){R(x,c+2,1,max(1,b-c-7),'7ebfae');R(x,a+6,1,3,'9cceae')}
  }
  // The little front patch is sewn onto the rim.
  box(-20,21,17,11,'f8e3ae','8e9171',3)
  box(-19,22,15,8,'fffae0',null,3)
  R(-17,24,1,4,'ead3ad');R(-7,24,1,4,'ead3ad')
  R(-13,25,3,3,'e6a15b');R(-14,24,2,2,'eead60');R(-11,24,2,2,'eead60')
  for(const [x,y] of [[-37,13],[18,16],[33,11],[-27,17]]){
   E(x,y,2,1,'def2c7');dot(x,y-1,'fff6cf')
  }
 })
}
function nest(s,t){
 const puff=round(max(0,(s.fluff||0)-t)/500*2)
 around(NEST_X,NEST_Y,()=>{
  shadow(-1,19,57,28,'aa6d43',.29);shadow(0,21,52,23,'945b3e',.25)
  E(0,-9,53,29,'7bb4aa','537a74')
  E(0,-11,53,28,'9bd0b5','537a74')
  E(0,-11,52,27,'d6ebbf')
  E(0,-10,51,26,'fff6d8')
  E(0,-8,51,25,'bce7c6')
  E(0,-5,47,23,'89c3ab')
  E(0,-3,44,20,'609992','5d8b78')
  E(0,2,43,19,'82b8a8')
  for(let i=0;i<10;i++){
   let a=.2+2.72*i/9,x=round(45*cos(a)),y=round(-7-22*sin(a))
   ln(x,y,x*.96,y+4,'92c9b0');ln(x+1,y,x*.96+1,y+3,'c1e6b8')
  }
  E(-1,6,44,19,'ceab78','759885')
  E(-1,4-puff,43,18,'fff1c7')
  E(-1,4-puff,41,16,'fffbe0')
  for(let v=-14;v<=14;v++)for(let u=-40;u<=40;u++){
   if((u/41)**2+(v/15)**2>1)continue
   const a=floor((u+2*v+90)/10)%2,b=floor((2*v-u+90)/10)%2
   dot(u-1,v+4-puff,!a&&!b?'fffbdf':a&&b?'ffd690':'ffe9ac')
  }
  arc(-1,5-puff,41,16,PI+.2,TAU-.2,'fff4cd')
  arc(-1,6-puff,43,17,PI+.45,PI+1.9,'d4af79')
 })
 if(s.letter&&s.pillow)envelope(...pillowSpot(false),.82)
 nestPillow(s.pillow)
 // Contents belong between the back and the front lip regardless of screen Y.
 if(s.nestContents)for(const k of s.nestContents)drawPlaced(k)
 nestFront()
}
function bath(s,t,pet){
 // Porcelain on brass feet with a little duck.
 for(let a of [149,195,209]){E(a,298+(a-149)*.5-(a>200?11:0),5,3,'9f7354');box(a-3,287+(a-149)*.5-(a>200?11:0),7,13,'d89f50',ink)}
 let x=172,y=267;
 let curve=[[127,248],[128,241],[134,238],[145,237],[158,240],[215,268],[222,275],[221,282],[212,289],[203,292],[191,291],[180,288],[134,265],[128,256]]
 let bottom=curve.map(([a,b])=>[x+(a-x)*.86,y+(b-y)*.86+30])
 poly([...curve.slice(5),...bottom.slice(5).reverse()],'cadece','618382')
 poly([[129,253],[135,261],[186,288],[202,291],[198,316],[187,315],[143,294],[137,286]],'b9d7cb')
 poly([[132,259],[148,269],[152,295],[142,290],[137,285]],'d6e7d6')
 poly([[159,275],[185,287],[185,312],[162,302]],'ebf0db')
 poly([[196,290],[217,285],[211,308],[205,313],[197,315]],'f7fae9')
 poly(curve.map(([a,b])=>[a,b+5]),'e1eede','6d9086');poly(curve,'fffdf0','79978b')
 let inset=k=>curve.map(([a,b])=>[x+(a-x)*k,y+(b-y)*k])
 poly(inset(.82),'93b2ab','75968b');poly(inset(.73),s.wet?'7dd3d7':'b6cfbf')
 poly([[141,254],[151,250],[164,252],[206,273],[206,278],[198,284],[185,282]],s.wet?'a2eced':'d4e2d0')
 if(s.wet){for(let i=0;i<19;i++){let ax=i*17%61;let X=143+ax+sin(i+t*.003)*2,Y=253+ax*.5+5*sin(i*2.5);E(X,Y,i%3+1,i%2,white)}}
 if(pet)pet()
 if(s.wet)for(let i=0;i<9;i++)E(155+i*4,266+i*2+sin(i+t*.005)*2,4,3,'f8fff9','c9f5ec')
 if(!s.noDuck)duck(199,282+round(sin(t/380)));
 // shower
 // Opaque bent pipe, including the steps along the arch above the wall trim.
 box(137,205,5,40,'a9c2c1','627f7c');R(138,206,1,36,white)
 const curvePipe=(a,b)=>Array.from({length:41},(_,i)=>{
  const k=PI+PI*i/40;return [round(150+a*cos(k)),round(206+b*sin(k))]
 })
 poly(curvePipe(13,14).concat(curvePipe(9,10).reverse()),'a9c2c1','56736e')
 path(curvePipe(12,13),white)
 E(161,206,6,5,'9ebcba','54736e');E(161,209,9,4,'d0dfd3','607a74');E(161,210,8,3,'9db4a9','54736e')
 for(let i=0;i<4;i++)dot(155+i*3,210,'546563')
 for(let i=0;i<2;i++){E(134+i*10,240+i*3,4,3,'97b6b2','527477');E(134+i*10,239+i*3,3,2,i?'f0997e':'a5e5e2')}
 if(s.wet)for(let i=0;i<27;i++){let y=(i*11+floor(t/26))%44;R(154+i%7*2+sin(i)*y/10,213+y,1,3,i%3?'75c6ce':'f3ffff')}
}
function duck(x,y){E(x,y-3,8,5,'ffc453','a86636');E(x-4,y-8,5,5,'ffdd64','a86636');R(x-10,y-8,4,3,'ed8345');dot(x-5,y-9,ink);E(x+2,y-3,3,2,'ffe897');R(x-6,y-12,3,1,'fffad8')}
function ball(x,y){
 E(x,y-7,8,8,'e87b5b','964f3f');E(x-1,y-8,7,6,'ffa86d')
 arc(x-5,y-9,8,7,-1.2,1.45,'fff8c5');arc(x-4,y-9,8,7,-1.3,1.7,'fff8c5');R(x-5,y-12,3,2,'fffceb')
}
// Both lamp pixels and their evening glow use the same wall anchors.
const kitchenLights=Array.from({length:9},(_,i)=>15+i*17)
function finishings(s,t){
 // Warm, low hanging lights.
 let v=[];
 for(let x=35;x<=199;x++)v.push([x,round(126-(x-35)*.5+16*abs(sin(PI*(x-35)/82)))])
 path(v,'8c996a')
 for(let j=0;j<9;j++){let [x,y]=v[kitchenLights[j]];R(x-1,y,3,4,'96764b');E(x,y+5,3,4,s.lamp?'ffe778':'efc97a','bf9552');E(x,y+5,2,3,s.lamp?'fffdd6':'ffebae');R(x-1,y+3,1,3,white)}
}
function towelSprite(x,y,tone){
 const c=tone==='coral'?'f39878':'fff5d9',line=tone==='coral'?'fddba7':'63b2ac'
 box(x-9,y-25,19,26,c,'936a55',2);R(x-7,y-24,2,22,'fff6cf');R(x+5,y-24,2,22,mix(c,'663943',.19))
 R(x-8,y-5,17,2,line);R(x-8,y-8,17,1,line)

}

function eggSpot(i){return off('rack',...P(179-i*12,20,108))}
function cabinetHandle(u,v,h){
 L([u-9,v,h],[u+9,v,h],'9a6a45')
 for(let j of [-8,8]){let [x,y]=P(u+j,v,h);E(x,y,2,2,'ad7242','875735')}
 for(let a=0;a<3;a++)L([u-9,v+2,h+a],[u+9,v+2,h+a],['87583b','d78b42','ffe19b'][a])
}
function ovenFace(s,t){
 const open=s.ovenOpen,heat=s.bake>0,food=s.oven&&!s.bakedHeld
 front(14,43,52,6,31,'c27b4e','8a563d')
 front(15,43,50,8,28,'f2ab72','fed097')
 front(17,44,46,9,21,open?'5b443e':heat?'984931':'5b6968','894e34')
 front(20,44,40,11,16,open?'503c38':heat?'dd7841':'364c50','e5ba87')
 if(!open){
  for(let i=0;i<2;i++)L([24,44,12+i],[33,44,22+i],heat?'ffcd71':'5a7270')
  for(let z of [15,25])L([21,44,z],[59,44,z],heat?'ffb452':'536668')
  cabinetHandle(38,46,28)
 }else{
  T(15,44,49,14,8,'ea9a67','884e3c')
  T(18,45,43,11,9,'57483b','fed6a9')
  for(let i=0;i<3;i++)L([21,47+4*i,10],[58,47+4*i,10],'a7937e')
  L([16,58,8],[64,58,8],'ffd393')
 }
 for(let a of [19,26,59]){let [x,y]=P(a,44,33);E(x,y,2,2,a===59?(heat?'ff5446':'875b45'):'ffedc3','885137');dot(x,y-1,'fffccc')}
 if(food){
  ovenServing(s.oven,open)
  if(!open)cabinetHandle(38,46,28)
 }
}
