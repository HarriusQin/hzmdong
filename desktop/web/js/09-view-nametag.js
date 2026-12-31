// 一颗小冻 · 09 镜头/缩放、天空背景、名牌与宠物显示
let viewX=0,viewY=0,fit=1,modalScale=1,centerY=0;
function camera(){
 let w=window.innerWidth,h=window.innerHeight;
 screenScale=zoom*fit;
 let mx=max(0,(W*screenScale-w)/2+12),my=max(0,(H*screenScale-h)/2+12);
 viewX=cap(viewX,-mx,mx);viewY=cap(viewY,-my,my)
 canvas.style.left=(w*.5+viewX)+'px';canvas.style.top=(centerY+viewY)+'px';
 canvas.style.width=W*screenScale+'px';canvas.style.height=H*screenScale+'px';skyLast=-5000
}
function sizePanel(){
 let v=window.visualViewport,w=window.innerWidth,h=window.innerHeight,hh=focused&&v?min(v.height,h):h;
 modalScale=min(w/(w<600?427:469),hh/(w<600?390:414))
 main.style.top=(hh*.5+(focused&&v?v.offsetTop:0))+'px'
 main.style.width=464*modalScale+'px';main.style.height=400*modalScale+'px';main.style.setProperty('--u',modalScale+'px');
}
function sizeGame(){
 const w=window.innerWidth,h=window.innerHeight
 sizePanel()
 if(!w||!h)return
 centerY=h*.5;
 fit=min(w/(w<600?644:683),h/517);
 camera()
 // Assigning even the same canvas dimensions erases the current sky.
 const unit=max(1.06,fit),sw=max(1,round(w/unit)),sh=max(1,round(h/unit))
 if(sw!==sky.width||sh!==sky.height){
  if(sw!==sky.width)sky.width=sw
  if(sh!==sky.height)sky.height=sh
  // Repaint before the browser can composite a transparent frame.
  skyArt();skyLast=t
 }
}
function changeZoom(scale,x,y,dx=0,dy=0){
 if(panel)return
 let ratio=cap(scale,1,3.2)/zoom
 viewX+=(x-window.innerWidth*.5-viewX)*(1-ratio)+dx
 viewY+=(y-centerY-viewY)*(1-ratio)+dy
 zoom=cap(scale,1,3.2)
 if(zoom===1)viewX=viewY=0
 camera()
}
function colorCss(c){let n=col(c);return 'rgb('+(n&255)+','+(n>>8&255)+','+(n>>16&255)+')'}
function skyArt(){
 let {night:q,even:e}=roomLight(now,g),w=sky.width,h=sky.height;
 let top=mix(mix('acdff0','f4baa7',e),'313763',q),bottom=mix(mix('f4fbe8','fff0c4',e),'889bbe',q);
 let grad=bg.createLinearGradient(0,0,0,h);grad.addColorStop(0,colorCss(top));grad.addColorStop(.75,colorCss(mix(top,bottom,.83)));grad.addColorStop(1,colorCss(bottom));
 bg.fillStyle=grad;bg.fillRect(0,0,w,h)
 const square=(x,y,a,b,c)=>{bg.fillStyle=colorCss(c);bg.fillRect(round(x),round(y),round(a),round(b))}
 let n=rng(259);
 function cloud(x,y,z){
 let c=mix('fbffff','a4acd6',q),d=mix('d4f4f6','7a8aba',q)
 for(let a=0;a<62;a++){let ht=round(max(0,min(6,9-abs(a-15)*.4),min(14,18-abs(a-27)*.85),min(8,11-abs(a-41)*.6),min(4,8-abs(a-49)*.5)));let j=round((a+1)*z)-round(a*z);let v=round(a*z)
 square(x+v,y-round(ht*z),j,round(ht*z)+1,c);if(a>6&&a<55)square(x+v,y,j,z*2,d)}
 square(x-7*z,y,12*z,z,c);square(x+53*z,y+5*z,16*z,z,c);square(x+57*z,y+3*z,5*z,z,c)
 }
 bg.globalAlpha=.62-q*.41;
 for(let j=0;j<10;j++){let x=([.1,.74,.005,.91,.2,.76,.89,.32,.05,.67][j]*w+(t/1000)*(.75+n()*.41))%(w+180)-52;
 let y=[.18,.1,.57,.41,.86,.89,.67,.04,.76,.51][j]*h;cloud(x,y,[1.7,1.2,2,1.5,1.3,2.1,.95,1,1.1,1.2][j])}
 bg.globalAlpha=1;
 for(let j=0;j<w*h/3200;j++){let x=n()*w,y=n()*h,k=n();let a=sin(.0014*t+j*4)*.45+.5;let r=k>.93?3:k>.84?2:k>.73?1:0;
 bg.globalAlpha=.25+a*.7;
 if(q>.6&&k>.97){square(x-1,y-1,3,3,'e1e6ff')}square(x-r,y,2*r+1,1,white);square(x,y-r,1,2*r+1,white)}
 bg.globalAlpha=1
 // The shadow sits below the cutaway, leaving a soft rim of sky.
 let z=screenScale/max(1.06,fit),x=w/2+viewX/max(1.06,fit),y=h/2+94*z+viewY/max(1.06,fit);
 bg.fillStyle=q>.6?'#1b2a5133':'#63a69e34';
 bg.beginPath();bg.moveTo(x-302*z,y-5*z);bg.lineTo(x,y-144*z);bg.lineTo(x+302*z,y-5*z);bg.lineTo(x,y+143*z);bg.closePath();bg.fill();
 if(panel){bg.fillStyle='rgba(31,46,63,.33)';bg.fillRect(0,0,w,h)}
}
function flare(x,y,k='twinkle',count=8){
 for(let i=0;i<count;i++)burst.push({x,y,k,at:t+rand(0,200),dx:rand(-26,26),dy:rand(13,42),d:rand(530,1220),size:round(rand(1,3))})
}
const peacePixels=[
 '..ooo...ooo..',
 '.olllooorrro.',
 'olwwllorrrrro',
 'olwlrrrrrrrro',
 'olrrrrrrrrrdo',
 'orrrrrrrrrrdo',
 '.orrrrrrrrdo.',
 '..orrrrrrdo..',
 '...orrrrdo...',
 '....orrdo....',
 '.....odo.....',
 '......o......'
]
function peaceHeart(){
 const h=room.heart
 if(!h)return
 if(!live()||g.refuses||g.generation!==h.generation){room.heart=null;return}
 if(panel||away||pet.hidden||document.hidden||appAway)return
 h.start??=t
 const a=cap((t-h.start)/2100)
 if(a>=1){room.heart=null;return}
 const held=drag?.k==='pet'&&drag.moved
 const yJump=max(0,pet.jump-t)
 const lift=held?0:pet.move?pet.arc||0:yJump?abs(sin(yJump*PI/405))*17:0
 const cx=round((held?mouse[0]:pet.x)+sin(2*PI*a)*1.6)
 const cy=round((held?mouse[1]+4:pet.y)-lift-43-14*a)
 const u=cap(min(a*6,(1-a)*4)),z=.45+.55*(1-(1-u)**3)+.09*sin(PI*min(a*2,1))
 const colors={o:'a84355',r:'ff7885',l:'ffb5ae',w:'fff8e0',d:'e8566d'}
 const w=round(13*z),height=round(12*z)
 for(let j=0;j<height;j++)for(let i=0;i<w;i++){
  const pixel=peacePixels[floor((j+.5)*12/height)][floor((i+.5)*13/w)]
  if(pixel!=='.')dot(cx-floor(w/2)+i,cy-floor(height/2)+j,colors[pixel])
 }
 if(a>.13&&a<.7)star(cx-10,cy-3,1,'fff9d3')
 if(a>.25&&a<.86)star(cx+10,cy+1,1,'fff4ce')
}
function particles(){
 burst=burst.filter(p=>t-p.at<p.d)
 for(let p of burst){let v=(t-p.at)/p.d;if(v<0)continue;let x=p.x+p.dx*v,y=p.y-p.dy*v;
 if(p.k==='bubble')E(x,y,(1-v)*5+1,(1-v)*5+1,'b9f0f1',white)
 else if(p.k==='steam')arc(x+sin(v*7)*3,y,2,4,.5,4.3,white)
 else if(p.k==='drop')E(x,y+v*v*54,2,2,tinted(g)[2],tinted(g)[1])
 else if(p.k==='crumb')R(x,y+v*v*39,2,2,'fff2b4')
 else star(x,y,max(1,p.size*(1-v)),p.size===2?'ffe78e':white)
 }
 peaceHeart()
}
// Hold until the name bubble appears.
const TAG_HOLD=5000, TAG_LINGER=3000
const genderGlyph=[
 ['......#####','.........##','........###','.......##.#','..####.##.#','.##..###...','##....##...','##....##...','##....##...','.##..##....','..####.....'],
 ['..####..','.##..##.','##....##','##....##','##....##','.##..##.','..####..','...##...','.######.','.######.','...##...','...##...']
]
function isNamed(){
 return live()&&typeof g.name==='string'&&g.name.length>0&&(g.gender===0||g.gender===1)
}
function tagPosition(x,y,u,w,h){
 const width=62*u, height=31*u
 const left=round(cap(x-width/2,5,max(5,w-width-5)))
 const under=y-height<4
 const top=round(cap(under?y+max(30,35*screenScale)+6:y-height,4,max(4,h-height-4)))
 return {left,top,width,height,under,tip:round(cap((x-left)/u,9,53))}
}
function paintTag(el,pos,u){
 const {width,height,under,tip}=pos
 const key=[g.name,g.gender,u,under,tip].join('|')
 if(el._key===key)return
 el._key=key
 // Native resolution for CJK names. Snap the cream border, pointer and
 // gender glyph to a coarser grid so they match the rest of the pixel art.
 const scale=4
 el.width=62*scale;el.height=31*scale
 const ctx=el.getContext('2d')
 const rect=(a,b,w,h,c)=>{
  ctx.fillStyle=c;ctx.fillRect(a*scale,b*scale,w*scale,h*scale)
 }
 const edge='#775e49',paper='#fffae9',rim='#efc892'
 const yy=under?6:0
 const outline=(x,y,w,h,c)=>{
  rect(x+5,y,w-10,h,c);rect(x+3,y+1,w-6,h-2,c)
  rect(x+1,y+3,w-2,h-6,c);rect(x,y+5,w,h-10,c)
 }
 outline(0,yy+1,62,24,'#7d573c45')
 outline(0,yy,62,24,edge);outline(1,yy+1,60,22,rim);outline(1,yy+1,60,20,paper)
 rect(6,yy+1,49,1,'#fffffa')
 for(let i=0;i<6;i++){
  const off=under?yy-i:yy+23+i
  rect(tip-5+i,off,11-i*2,1,edge)
  if(i<5)rect(tip-4+i,off,9-i*2,1,i<3?paper:rim)
 }
 if(!under){rect(tip-4,yy+21,9,2,paper);rect(tip-5,yy+21,11,1,paper)}
 const glyph=genderGlyph[g.gender]
 const color=g.gender?'#c85a5b':'#327d99'
 for(let i=0;i<glyph.length;i++)for(let j=0;j<glyph[i].length;j++)
  if(glyph[i][j]==='#')rect((g.gender?45:44)+j,yy+6+i,1,1,color)
 ctx.fillStyle='#523f32'
 ctx.font='600 '+(13*scale)+'px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
 ctx.textBaseline='middle';ctx.textAlign='center'
 ctx.fillText(g.name,22*scale,(yy+11.7)*scale,32*scale)
}
function placeTag(el,x,above,u,w,h,time,state){
 const pos=tagPosition(x,above,u,w,h)
 const alpha=min(1,max(.45,(time-state.start)/100),cap((state.end-time)/250))
 paintTag(el,pos,u)
 el.style.left=pos.left+'px';el.style.top=pos.top+'px'
 el.style.width=pos.width+'px';el.style.height=pos.height+'px'
 el.style.opacity=alpha
 el.hidden=false
}
const nameTag=$('nameTag')
let nameState=null
function hideName(){
 nameState=null;nameTag.hidden=true
 if(nameTag._key){nameTag.width=1;nameTag._key=''}
}
function canShowName(inFridge){
 return isNamed()&&!away&&!appAway&&!document.hidden&&(inFridge?panel==='fridge'&&pet.hidden:!panel&&!pet.hidden)
}
function revealHold(d,ms){
 if(!d||!d.forName||d.moved||d.pan||d.revealed||ms-d.started<TAG_HOLD||!canShowName(d.k==='peek'))return
 d.revealed=true
 nameState={start:ms,end:Infinity,inFridge:d.k==='peek',generation:g.generation}
}
function followName(){
 revealHold(drag,t)
 if(!nameState)return
 const inside=nameState.inFridge
 if(!canShowName(inside)||g.generation!==nameState.generation||t>=nameState.end||
    (nameState.end===Infinity&&!drag?.revealed)){hideName();return}
 const rect=(inside?paperView:canvas).getBoundingClientRect()
 const s=rect.width/(inside?464:W)
 const x=rect.left+(inside?174:pet.x+100)*s
 const head=inside?90:pet.y+8-(petOnChair()?26:34)-(pet.move?pet.arc||0:0)
 const y=rect.top+head*s-max(5,3*s)
 const u=cap(s*.94,1.36,2.7)
 placeTag(nameTag,x,y,u,window.innerWidth,window.innerHeight,t,nameState)
}
function cancelNameGesture(){
 if(fromDish(drag?.k)){
  fingers.delete(drag.id);drag=null;sky.style.cursor='default';room.mealAt=t+3000
 }
 if(drag?.forName&&!drag.moved){
  fingers.delete(drag.id);drag=null;sky.style.cursor='default'
 }
 hideName()
}
function refusedTouch(){
 if(room.wet&&pet.at==='bath')wash(false);else runOff()
}

function appearance(){
 if(listening())return {hue:g.hue,dirt:darkness(g,now),look:0,mood:0,blink:false,ear:0,squash:.04*sin(t/800)}
 let asleep=pet.at==='sleep'&&!pet.move,sick=ill(g,now),jump=max(0,pet.jump-t);
 let taking=t<room.curious,lines=pet.lines>t||g.heatAt||g.refuses&&!taking&&t%14000<2800;
 return {hue:g.hue,dirt:darkness(g,now),sick,chat:t<pet.talk&&sin(t/47)>.05&&!asleep&&!lines,
 look:pet.move?Math.sign(pet.move.x-pet.move.sx):round(.66*sin(t/2670)),mood:asleep||sick?2:lines?3:pet.smile>t?1:0,
 blink:pet.blink>t,sleep:asleep,ear:sin(t/400)>.91?1:0,
 squash:asleep?.54+.17*sin(t/685):sick?.55:.17*sin(t/460)+((jump%400)>310?.24:0),stretch:jump?.49:0}
}
function dropPoint(){return g.rinsing?[163,163]:g.drop||[232,267]}
function displayPet(){
 if(g.stage==='gone'){
  if((drag?.k==='puddle'&&drag.moved)||carry==='puddle')return;
  let [x,y]=dropPoint(),u=cap((t-melt)/1150),v=room.unmaking?cap((t-room.unmaking)/2300):0;
  if(u<.98)jelly(x,y,{hue:g.hue,squash:u*4.3,sleep:true},1-u*.6)
  if(u>.12&&v<.99)puddle(x,y,{hue:g.hue},(.4+.6*u)*(g.rinsing?.48:1)*(1-v))
  if(g.rinsing&&room.tap){R(162,152,3,11,'9beaf3');R(162,153+floor(t/85)%7,1,3,white);if(v<.86)arc(164,163,9*(1-v),4*(1-v),t/170,t/170+3.7,white)}
  return
 }
 if(!live()||away||pet.hidden||(drag?.k==='pet'&&drag.moved))return;
 let j=appearance(),x=round(pet.x),y=round(pet.y),jump=max(0,pet.jump-t);
 let Y=y-round(pet.move?pet.arc||0:0)-round(jump?abs(sin(jump*PI/405))*17:0),at=pet.at;
 const inSeat=petOnChair()
 if(inSeat)shadow(x,y+2,14,3,'608857',.33)
 else if(at!=='bath')shadow(x,y-1,19,at==='sleep'?4:6,'895438',.33)
 if(!pet.move&&at==='dine')Y+=round(2*sin(t/72))
 if(g.heatAt){let a=cap((now-g.heatAt)/60000);j.squash=a*2+.1*sin(t/57);x+=round(1.5*sin(t/73))}
 const nestled=!pet.move&&(at==='sleep'||at==='bed'||at==='still'&&inNest(x,y))
 if(nestled&&at==='sleep')Y+=3
 const drawing=!pet.move&&at==='draw'&&room.running==='draw'
 if(drawing){
  j.look=loc('sketch')[0]<x?-1:1;j.chat=false
  x+=j.look*2;Y+=round(.8*sin(t/182));j.squash=.08+.1*sin(t/182);j.drawing=true
 }
 jelly(x,Y+(inSeat?3:0),j,inSeat?1:at==='pan'?.93:1.2)
 if(nestled)around(...off('bed',0,0),nestFront)
 if(pet.move)return;
 if(at==='read'||at==='study'){
  book(x,Y-6,at==='study')
  let turn=(t-pet.since)%7100
  if(turn>6450){let f=(turn-6450)/650,d=round(13*cos(PI*f))
   poly([[x,Y-5],[x+d,Y-8-6*sin(PI*f)],[x+d,Y+2-4*sin(PI*f)],[x,Y+4]],'fffce2','c7ad82')}
 }
 if(drawing){
  const [a,b]=loc('sketch'),d=j.look
  const mx=x+d*2,my=Y+(inSeat?-4:-8),f=cap(g.canvas.progress)
  let tip=a-d*11+round(sin(t/163)*2.6),end=b-9+round(f*12+cos(t/122)*1.6)
  // If the book is on a high shelf or far across the desk, work on a
  // loose sheet by the seat. Never stretch the pencil across the room.
  if(abs(a-pet.x)>42||abs(a-pet.x)<34||abs(b-pet.y)>10){
   const cx=mx+d*26,cy=my+3
   box(cx-9,cy-8,19,16,'f6d393','9e7954',2)
   box(cx-9,cy-10,19,16,'fff9e2','b58359',2)
   for(let i=0;i<4;i++)R(cx-6+4*i,cy-11,2,3,'99694c')
   if(f>.08)arc(cx,cy-2,4,4,0,TAU*f,'f5946b')
   tip=mx+d*22+round(sin(t/167)*2);end=cy-6+round(f*9+cos(t/144))
  }
  if(!j.sick)for(const side of [-1,1])R(x+side*11-1,Y+(inSeat?-5:-10),3,1,'ffa598')
  littlePencil(mx,my,tip,end)
 }
 if(g.soaked&&(!room.wet||pet.at!=='bath')&&!listening())for(let i of [-1,1])E(x+15*i,Y-12+((t/280+3*i+9)%10),1,2,'97d8df','65b4d0')
 if(room.dry>t)towelSprite(x+round(sin(t/64)*9),Y+5,room.fabric)
 if(at==='bath'&&!pet.move){
  if(room.wet)for(let i=0;i<7;i++)E(x-15+i*5,y-2+sin(i+t/190)*2,5,4,'f8fff9','c9f5ec')
  else E(x,y,15,2,'c9e5dc')
  if(!isHeld('duck'))duck(...off('tub',77,302+round(sin(t/380))))
 }
 if(at==='sleep'){
  const f=(t-pet.since)%4050/4050
  if(f<.84){
   const u=x+4+round(12*sin(f*1.9)),v=Y-8-round(10*f),r=round(1+2.2*sin(f*3.5))
   E(u,v,r,r,'bee5df','fafffb');dot(u-1,v-1,white)
  }
 }
 if(j.sick)for(let i=0;i<3;i++)arc(x-10+i*9+sin(t/270+i)*1.5,y-29-(t/130+i*4)%10,2,4,PI*.26,PI*1.2,'889d96')
}
