// 一颗小冻 · 05 细节道具与阳台美术（盘子/橱柜/番茄/浴室隔断/画本/阳台/花园/整屋合成）
// Shared isometric coordinates keep all four spaces on a single, draggable floor.
const blues=['ebffff','86bfc4','b7e1de','638e98'],terra=['ffd69b','c77751','ef9565','995441'];
function plate(x,y,dirty=false,food='',scale=1){
 const a=scale;
 E(x,y+2*a,20*a,8*a,'b0d0d2','5e8190')
 E(x,y,21*a,8*a,'fffef3','5d8493')
 E(x,y,19*a,7*a,'87cbd4');E(x,y,17*a,6*a,'ffffee');E(x,y+1,13*a,4*a,'e6ede2')
 R(x-10*a,y-3*a,9*a,1,white)
 if(dirty){E(x+4*a,y,6*a,2*a,'e9b670');E(x+8*a,y-1,3*a,2*a,'d0985d')
 for(let [i,j] of [[-10,-2],[-5,2],[-7,0],[2,-3],[11,3]])R(x+i*a,y+j*a,2*a,a+1,'b67e52')}
 if(food)dishServing(x,y,food,a)
}
function cupboard(inside){
 // The back, bottom, contents, near side and fascia are distinct layers.
 B(76,45,54,37,7,5,wood)
 T(78,45,50,36,12,'f8daac','b58352')
 for(let j of [52,64,76])L([78,j,12],[128,j,12],'f3ce94')
 B(76,45,2,36,12,9,oak)
 inside?.()
 B(128,45,2,36,12,9,oak)
 B(76,81,54,3,7,14,cream)
 front(78,84,50,9,10,'fff8dc','e4cca6')
 L([77,84,20],[129,84,20],'fffdf0')
 cabinetHandle(103,85,14)
}
function tomato(x,y,mode,ratio,bell=0,pulse=0){
 let a=mode==='break',running=!!mode;
 x+=round(sin(bell*.038)*min(2,bell/220));
 shadow(x,y,15,5);
 E(x,y-1,14,5,'f6bd79','94533f');
 E(x,y-10,15,12,a?'7bc997':'eb6352',a?'45745e':'93463d')
 E(x-2,y-12,12,9,a?'a8ddb1':'ff8261')
 R(x-11,y-16,3,5,white);R(x-8,y-18,4,2,white);
 E(x,y-21,5,2,'62a465','44755b');leafShape(x,y-20,-8,-4);leafShape(x,y-20,8,-5)
 R(x,y-26,2,6,'447e50')
 E(x+2,y-9,9,8,'fff8d8','985c43')
 for(let i=0;i<12;i++)dot(x+2+6*sin(TAU*i/12),y-9-6*cos(TAU*i/12),'b78a54')
 if(running){
  arc(x+2,y-9,7,6,-PI/2,-PI/2+ratio*TAU,a?'398e76':'e65c42')
  ln(x+2,y-9,x+2+7*sin(pulse*TAU),y-9-7*cos(pulse*TAU),a?'51b188':'f39868')
  if(pulse*60%2<1)R(x-12,y-8,3,3,'fffaba')
 }
 ln(x+2,y-9,x+2+6*sin(ratio*TAU),y-9-6*cos(ratio*TAU),'704c42')
 E(x+2,y-9,1,1,'805642')
 if(bell>0){star(x-17,y-22,3,'ffed8b');star(x+18,y-26,2)}
}
// Rail endpoints are the centres of posts. Each corner has just one solid post.
// Beams end within the post and balusters stay between the sill and the handrail.
function railPost(u,v,height=24){
 B(u-2,v-2,5,5,0,height+5,wood,1)
 const [x,y]=P(u,v,height+5);R(x-2,y-1,5,1,'fff3cf')
}
function railSpan(u,v,U,V,height=24){
 const du=U>u?1:0,dv=V>v?1:0,len=U-u+V-v
 const span=(z,h,p,b=0)=>B(u-2+du*4,v-2+dv*4,du?len-4:4,dv?len-4:4,z,h,p,b)
 span(0,5,wood)
 const n=max(1,round(len/10)-1)
 for(let j=1;j<=n;j++){
  const k=round(j*len/(n+1))
  B(u-1+du*k,v-1+dv*k,3,3,5,height-7,cream)
 }
 span(height-2,4,oak,1)
}
function bathReturn(){
 railPost(198,111)
 railSpan(198,111,198,145)
}
function bathFront(){
 railPost(198,145)
 railSpan(198,145,216,145)
 railPost(216,145)
 railPost(270,145,22)
 railSpan(270,145,302,145,22)
 railPost(302,145,22)
}
function washroom(s,t){
 const blue=['d6f5ed','a0d9d5','78bec3','668a91']
 for(let u=196;u<304;u+=12)for(let v=0;v<144;v+=12){
  let p=(u-196+v)%24;T(u,v,12,12,0,p?'c5e9e2':'ddf4e8','faffee');
  if(!p)T(u+4,v+4,3,3,0,'9dd4ca')
 }
 for(let u=196;u<304;u+=12)for(let z=0;z<130;z+=13)
  front(u,1,12,z,13,(u+z*12)%24===4?'bce7dc':'c6ecdf','f3fff0')
 // Stop both faces at the post. Draw the cap over the join, below the shower.
 B(193,0,6,6,0,132,oak,1)
 B(194,6,4,43,0,66,blue);B(193,6,6,43,66,4,oak)
 B(192,46,8,6,0,72,oak,1)
 // The soaps stand on the near edge of a dedicated shelf, clear of the towel rail.
 B(223,3,36,13,65,4,oak,1)
 for(let i=0;i<3;i++){
  const u=226+11*i,h=12+[4,0,2][i],a=s.soap===i?4:0
  B(u,7,8,8,69+a,h,[mint,terra,cream][i],2)
  B(u+2,9,4,4,69+a+h,3,wood,1)
  front(u+1,15,6,73+a,5,'fff8d7')
  if(i===0){B(u+2,10,3,2,72+a+h,3,steel);B(u,9,9,2,75+a+h,1,wood)}
 }
 L([264,6,108],[297,6,108],'95694e');L([264,6,109],[297,6,109],'fde19e')
 for(let i=0;i<2;i++){
  if(i?s.noCoral:s.noCloth)continue
  let u=266+15*i;front(u,7,13,76,34,i?'f3a487':'fff6d8','a38268')
  front(u+1,7,11,80,2,i?'ffe8a6':'68bbaf');front(u+1,7,11,83,1,i?'ffe8a6':'68bbaf')
  front(u+2,7,1,85,23,'fff3cd')
 }

}
function divider(t){
 B(0,101,66,5,0,62,cream);B(0,101,5,5,0,135,oak)
 B(0,100,67,7,62,4,oak);B(62,100,6,7,0,71,wood,1)
 for(let h=4;h<62;h+=10)front(4,106,57,h,8,'cde4c1','ebf3d2')
}
// Short, round-ended pencil. Project each pixel onto the stroke so the
// outline stays one pixel wide while the tip sweeps over the page.
function littlePencil(ax,ay,tx,ty){
 const length=Math.hypot(tx-ax,ty-ay)
 if(length<2)return
 const u=(tx-ax)/length,v=(ty-ay)/length
 for(let y=floor(min(ay,ty))-3;y<=max(ay,ty)+3;y++){
  for(let x=floor(min(ax,tx))-3;x<=max(ax,tx)+3;x++){
   const d=(x-ax)*u+(y-ay)*v,h=((y-ay)*u-(x-ax)*v)*(u<0?-1:1)
   const n=abs(h),left=length-d
   if(d<-.5||left<-.5||n>min(2.8,1.25+d, .65+left*.48))continue
   let c='ac8072'
   if(left<1.8)c='473c38'
   else if(d>.55&&n<min(1.82,.4+d,left*.48-.25)){
    if(left<5.5)c=h>.65?'dbaf8a':'f5d7ae'
    else c=h<-.46?'f4dbbd':h>.56?'daa88f':'eec7a7'
   }
   dot(x,y,c)
  }
 }
 dot(tx,ty,'473c38')
}
function sketchpad(s){
 let [x,y]=[190,380],active=s.sketch?.active,subject=s.canvas?.subject
 // A little spiral book. Its illustration remains visible after it has been drawn.
 shadow(x+2,y+2,21,8)
 box(x-17,y-21,36,32,'519788','326f68',3)
 box(x-16,y-23,34,32,'fae2a6','9e7954',2)
 box(x-16,y-24,34,30,'fffbea','bc9162',2)
 if(!active&&!subject){box(x-16,y-24,34,30,'91c9ae','467865',2);blossom(x,y-10,4,'fffae3');R(x+10,y-24,2,30,'efbf77')}
 for(let i=-11;i<=11;i+=5)box(x+i,y-27,2,6,'a68b6b','785d49',1)
 if(subject){
  const rows=round(23*cap(s.canvas.progress)), save=[]
  const from=round(x+ox-15),base=round(y+oy-18)
  for(let j=rows;j<24;j++)save.push(pixels.slice((base+j)*W+from,(base+j)*W+from+31))
  miniArt(subject,x,y+2)
  for(let j=rows;j<24;j++)pixels.set(save[j-rows],(base+j)*W+from)
 }
 if(!active)littlePencil(x-16,y+5,x-21,y-13)
}
function miniArt(k,x,y){
 if(ovenMenu[k]||Object.values(ovenMenu).includes(k)||Object.values(panMenu).includes(k))return snack(x,y,k,.83)
 if(k==='jelly')return jelly(x,y,{hue:currentHue()},.73)
 if(k==='timer')return tomato(x,y+2,'',0)
 if(k==='plate')return plate(x,y-7,false,'',.6)
 if(k==='flower')return blossom(x,y-9,5,'f7977d')
 if(k==='clock'){E(x,y-9,9,9,'fff9d4','9a6a49');ln(x,y-8,x-3,y-14,ink);ln(x,y-8,x+5,y-9,ink);return}
 if(k==='potted')return plant(x,y,.72)
 if(k==='pan'){E(x-3,y-10,10,6,'51646b',ink);ln(x+2,y-7,x+12,y,ink);return}
 if(k==='towel')return towelSprite(x,y+2,'coral')
 if(k==='board'){box(x-12,y-14,25,13,'ffce87','965c38');R(x-8,y-10,4,2,'9e6b43');R(x-2,y-6,8,1,'edaa66');return}
 if(k==='envelope')return envelope(x,y-10,.74)
 if(k==='pillow'){box(x-12,y-16,25,15,'fbeed2','bc856b',3);return}
 if(k==='radio'){box(x-12,y-17,25,16,'ef9955',ink,2);box(x-10,y-13,13,10,'725a47');E(x+7,y-8,3,3,'ffe092',ink);return}
 if(k==='lamp'){R(x-1,y-15,2,14,ink);E(x,y-2,7,2,'ffbc4b',ink);poly([[x-5,y-18],[x+5,y-18],[x+10,y-8],[x-10,y-8]],'ffcb61',ink);return}
 if(k==='chair'){box(x-8,y-19,16,13,'edb877',ink);box(x-10,y-10,20,5,'a9d594',ink);for(let a of [-7,6])R(x+a,y-6,2,6,ink);return}
 if(k==='tub'){box(x-11,y-12,23,10,'bcddcf',ink,4);E(x,y-13,13,4,'fffacb',ink);E(x,y-13,10,2,'82dbe5');return}
 if(k==='bed'){
  E(x,y-5,14,7,'92d0af','578672');E(x,y-9,14,7,'caf0c2','578672')
  E(x,y-9,11,5,'ffe09b','7ba783');box(x,y-17,11,7,'fffce0','ac8d69',2)
  R(x-3,y-4,5,3,white);return
 }

 if(k==='pencil')return littlePencil(x+7,y-18,x-7,y-3)
 if(k==='knife'){for(let i=0;i<4;i++)ln(x-8+i,y-3,x+4+i,y-16,'809590');for(let i=0;i<3;i++)ln(x+4+i,y-16,x+8+i,y-20,ink);return}
 if(k==='tap'){arc(x,y-10,7,6,PI,TAU,ink);R(x-8,y-10,3,9,'64858a');E(x+7,y-4,2,3,'78bce3');return}
 if(k==='bell'){E(x,y-13,7,7,'a2dcc4',ink);R(x-8,y-11,17,3,'ffdf8c');R(x,y-8,1,7,ink);return}
 if(['fridge','window','oven','jar','calendar','bottle'].includes(k)){
  const d={fridge:'a3debf',window:'99dfe9',oven:'f1ac74',jar:'f8d5ae',calendar:'fffce3',bottle:'a6dbde'}
  box(x-8,y-18,17,18,d[k],ink)
  if(k==='window'){R(x-7,y-10,15,2,white);R(x-1,y-17,2,16,white)}
  if(k==='fridge'){R(x-7,y-11,15,1,ink);R(x-5,y-8,2,4,'fffced')}
  if(k==='oven')box(x-6,y-12,13,9,'775c4c')
  if(k==='calendar'){R(x-7,y-17,15,4,'f39364');blossom(x,y-7,2,'ffba86')}
  if(k==='jar'||k==='bottle'){R(x-6,y-20,13,4,'bd8758');R(x-5,y-12,11,7,white)}
  return
 }
 drawItem(k,x,y,0,{})
}
function rainOnPot(k,x,y,at){
 if(at==null)return
 const ms=t-at
 if(ms<0||ms>4200)return
 if(ms<925){
  for(let i=0;i<6;i++){
   const w=ms-i*92
   if(w<0||w>449)continue
   const q=w/450,u=x-7+(i*11)%15,v=y-45+q*q*29
   R(u,v-3,1,3,'338fba');E(u,v,2,2,'81def7','439cbf');dot(u-1,v-1,white)
  }
 }
 if(ms>350&&ms<2400){
  for(let i=0;i<3;i++){
   const q=cap((ms-350-200*i)/1450)
   if(q>0&&q<1)star(x+[-13,9,3][i],y-20-i*3-round(11*q),min(2,1+round(sin(q*PI))),i===1?'fff090':white)
  }
 }
 if(k==='herb'&&ms>420&&ms<4000){
  const f=min(cap((ms-420)/310),cap((4000-ms)/450))
  const top=y-23-round(10*f)
  ln(x,y-19,x+2,top,'4f8860');leafShape(x+1,top+3,6,-4)
  if(f>.48)blossom(x+2,top,round(2*f),'fff3b7')
 }
}
function balconyHerb(x,y){
 const a=room.lastHerb,ms=t-a
 plant(x,y,1.12+(ms>=0&&ms<1210?.06*sin(ms*.011):0),false,['ffe8bd','ce7955','f4ac75','935c46'])
 rainOnPot('herb',x,y,a)
}
function daisyPot(x,y,s,t){
 const ms=t-s.lastDaisy,dx=round(1.4*sin(t*.0018)+(ms>=0&&ms<1550?sin(ms*.013)*3*(1-ms/1550):0)),h=s.bloom?32:27
 cyl(x,y,10,4,11,mint);cyl(x,y-9,11,4,4,mint);E(x,y-13,9,3,'946749')
 ln(x,y-13,x+dx,y-h,'4a9169');leafShape(x,y-15,-12,-7);leafShape(x,y-19,10,-5)
 blossom(x+dx,y-h,4,'fffef0')
 if(s.bloom){ln(x,y-13,x-10,y-23,leaf);blossom(x-10,y-23,2,'ffcc86')}
}
function backRails(){
 railSpan(157,161,175,161)
 railSpan(157,161,157,179)
 railPost(157,161)
 railPost(175,161)
 railPost(157,179)
 railPost(157,237)
 railSpan(157,237,157,302)
 railPost(245,161)
 railSpan(245,161,302,161)
}
function behindRails(x,y){
 const [u,v]=plane(x,y)
 return u<157||v<161
}
function balcony(s,t,ms){
 for(let v=160;v<304;v+=12){
  T(156,v,148,12,1,v%24===4?'eab282':'ecb98a','bb7d59');L([157,v+1,1],[303,v+1,1],'ffdaa1')
  for(let u=170;u<298;u+=27)L([u,v+4,1],[u+9,v+4,1],'efca9d')
 }

 if(!s.sortedPorch)porchStillLife(s,t)
}
function porchStillLife(s,t){
 if(!s.noPlant)balconyHerb(146,384-(s.pot?2:0))
 daisyPot(301,386,s,t);rainOnPot('daisy',301,386,s.lastDaisy)
 sketchpad(s)
 // The soft ball is always safe to return.
 if(!s.noBall&&!s.volley){shadow(271,406,11,4);ball(271,406)}
}
function frontGarden(t,s){
 B(160,297,4,4,0,83,wood);B(274,297,5,4,0,76,wood)
 for(let i=0;i<118;i++){
 let [x,y]=P(161+i,299,81-9*sin(i/117*PI)-i*.054)
 dot(x,y,'896849');if(i%17===9){R(x-1,y,2,4,'866b4f');E(x,y+5,3,4,s.lamp?'fff4ac':'efb076','ad7350');if(s.lamp)E(x,y+4,1,2,white)}
 }
 let f=sin(t/(s.breeze?117:724))*(s.breeze?9:2)
 let [x,y]=P(188,299,73);
 ln(x,y,x+f,y+13,ink);E(x+f,y+14,6,6,'b2dcca','517d79');E(x+f,y+17,7,3,'edffea','5d9486');ln(x+f,y+18,x+2*f,y+28,'906746')
 box(round(x+2*f-2),y+26,6,13,'f9db99','ac8361');R(x+2*f,y+29,2,5,'dd8064')
 // The two tall outside posts also terminate the rear spans.
 railPost(157,302)
 railPost(302,161)
 railSpan(157,302,302,302,17)
 railSpan(302,161,302,302,17)
 railPost(302,302,17)
}
function roomArt(s,t,ms,days,visit,after,living=true){
 world.fill(0);ox=100;oy=8;pixels=world
 const sunState=roomLight(ms,s),{night}=sunState
 floorboards();walls()
 around(105,52,()=>{windowView(s,t,night,sunState.even);picture(s.picture);calendar(days,s.cal)})
 finishings(s,t);clock(ms,s.ring);drawDial(sunState)
 T(8,5,132,38,0,'ddab78')
 T(13,42,53,4,0,'d5a174')
 L([14,43,0],[65,43,0],'b47c51')
 shelf(s,t);kitchen(s,t,visit?.inside);wallKnife(s)
 // Solid wall posts always cover the floor shadow, including with the door open.
 around(11,5,()=>divider(t))
 refrigerator(s,t);washroom(s,t)
 balcony(s,t,ms)
 for(const k of mats)if(!lift(k))furnitureArt(k,...loc(k,s),s,t)
 around(105,52,()=>{desk(s,t);chair(s);bedside(s,t)})

 if(visit?.post)visit.post(s)
 else {bathReturn();bathFront();backRails()}
 frontGarden(t,s)
 visit?.lifted?.(s)
 tintScene(ms,s,sunState)
 clockDisplay(s.timer,s.scale||2)
 for(let i=0;i<(s.blind?0:10);i++){
 let f=(t/80+i*71)%160,x=357+(i*31)%105-f*.44+cos(f/20+i)*7,y=171+f;
 if((i+round(f/15))%7===0&&living)star(x,y,1,'fff7ba')
 else if(i%3&&f>11&&f<146)dot(x,y,night>.5?'ffe5ae':'ffffef')}
 after?.()
}
// The clock's small flip display is only visible during a running session.
// Increase pixel size at portrait scale so the four digits remain legible.
function clockBounds(scale){
 const size=scale<.7?5:scale<.9?4:scale<1.22?3:2
 const width=size*17+12,height=size*5+10
 const [a,b]=loc('timer');const cx=cap(a-(scale<.8?7:0),width/2-94,557-width/2),cy=b-35-height/2
 return {left:round(cx-width/2),top:round(cy-height/2),width,height,size}
}
function showTime(seconds){
 const two=n=>String(n).padStart(2,'0')
 return two(floor(seconds/60))+':'+two(seconds%60)
}
function clockDisplay(timer,scale){
 if(!timer?.remaining)return
 const {left:x,top:y,width:w,height:h,size:z}=clockBounds(scale)
 const phase=timer.mode==='break'
 const rim=phase?'498773':'b65a45',color=phase?'265d50':'843e34'
 const text=showTime(timer.remaining)
 const tail=loc('timer')[0]
 box(x,y+2,w,h,'a27c56','8a715b',5)
 box(x,y,w,h,'fff9df',rim,5)
 R(x+5,y+1,w-10,1,white)
 poly([[tail-4,y+h-1],[tail,y+h+4],[tail+4,y+h-1]],rim)
 poly([[tail-3,y+h-2],[tail,y+h+2],[tail+3,y+h-2]],'fff9df')
 for(let i=0;i<5;i++){
  const start=x+6+[0,4,8,10,14][i]*z,top=y+5
  if(i===2){R(start,top+z,z,z,rim);R(start,top+z*3,z,z,rim);continue}
  for(let row=0;row<5;row++)for(let j=0;j<3;j++){
   if(Number(digits[Number(text[i])][row])&(4>>j))R(start+j*z,top+row*z,z,z,color)
  }
 }
}
