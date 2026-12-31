// 一颗小冻 · 10 物品摆放几何、图层绘制与整帧重绘
// A serving stays in its own dish until an accepted drop. The transient
// grip is never saved as a loose item, even if a drag is interrupted.
function fromDish(k){return k==='serving1'?'plate':k==='serving2'?'plate2':''}
function servingKey(dish){return dish==='plate'?'serving1':'serving2'}
function dishGrip(k,x,y){
 if(!isDish(k)||!g[k].food)return k
 const p=g[k],z=dishScale(k),dx=abs(x-p.x),dy=y-p.y
 // Reserve a rim at the sides and across the near edge, even in the drawer.
 const center=dx<=round(13.5*z)&&dy>=-round(9*z)&&dy<=round(5*z)
 return center?servingKey(k):k
}
function pauseServing(k){
 const source=fromDish(k)
 if(!source)return
 if(room.mealMove===source){stopActivity();pet.move=null;pet.arc=0;pet.at='rest'}
}
function kind(k){
 if(fromDish(k))return g[fromDish(k)].food
 if(Object.prototype.hasOwnProperty.call(g.foods,k))return g.foods[k]
 if(baskets.includes(k))return g.stock[k]
 if(k==='fried')return g.fry===0?g.pan:''
 if(k==='baked')return g.bake===0?g.oven:''
 return k
}
// Surface coordinates are on the same drawing grid as the room.
function plane(x,y,z=0,cx=232,cy=157){
 return [y-cy+z-(x-cx)/2,y-cy+z+(x-cx)/2]
}
function isDish(k){return dishes.includes(k)}
function edible(k){return !!fromDish(k)||supplies.includes(k)||Object.prototype.hasOwnProperty.call(g.foods,k)}
function lift(k){return drag?.k===k&&drag.moved||carry===k}
function dropLayout(k){
 delete g.layout[k];delete g.surfaces[k]
}
function flatLayout(k,x,y,surface){
 if(fixedProps.includes(k)||k==='pillow')return
 g.layout[k]=[round(x),round(y)];g.surfaces[k]=surface
}
function zoneOf(k){return isDish(k)?g[k].surface||g[k].where:g.surfaces[k]||'floor'}
function placedKeys(){return Object.keys(g.layout).filter(k=>!stowed(k)).concat(dishes.filter(k=>g[k].where==='room'))}
function pointOf(k){return isDish(k)?[g[k].x,g[k].y]:g.layout[k]}
function onBoard(x,y){const [a,b]=loc('board');return abs(x-a)+1.85*abs(y-b+1)<27}
function boardFace(x,y){
 const [a,b]=off('board',0,0),[u,v]=plane(x-a,y-b,48)
 return onBoard(x,y)||(u>=35&&u<=64&&v>=7&&v<=33)
}
// A flat knife runs along the sloping rim. Use its diagonal, rather
// than the rectangular exclusion zone of an upright item on the bench.
function knifeCrossesBoard(x,y,a=loc('board')[0],b=loc('board')[1]){
 // Separating axes of the two rasterized shapes, with a pixel of clearance.
 // Board spans [-23,26],[-16,11],[-19,13],[-16.5,13] on X,Y,U,V.
 // Knife spans [-15,15],[-7,7],[-12,13],[-3.5,5], including the handle.
 const dx=x-a,dy=y-b,u=dy-dx*.5,v=dy+dx*.5
 return dx>=-39&&dx<=42&&dy>=-24&&dy<=19&&u>=-33&&u<=26&&v>=-22.5&&v<=17.5
}
function knifeRest(x=loc('board')[0],y=loc('board')[1]){return [x+11,y+13]}
function knifeBesideBoard(x,y,sf){
 if(sf==='edge')return true
 const [bx,by]=loc('board')
 return sf==='counter'&&!onBoard(x,y)&&y>=by&&y-by+(x-bx)*.45>=6
}
function deskAt(x,y,pad=0){
 const [u,v]=plane(x,y,38,337,209)
 return u>=5-pad&&u<=48+pad&&v>=11-pad&&v<=110+pad
}
function boardKey(){
 return Object.keys(g.layout).find(k=>zoneOf(k)==='board'&&edible(k))
}
function panArea(x,y){return ((x-238)/18)**2+((y-127)/13)**2<=1.12}
function panGrip(x,y,cx=HOB[0],cy=HOB[1]){
 const d=x-cx
 return d>=12&&d<=37&&abs(y-(cy+d*.5-3))<=5
}
function isBench(x,y,pad=0){
 const [u,v]=plane(x,y,45)
 return u>=4-pad&&u<=142+pad&&v>=1-pad&&v<=44+pad
}
function bySeat(x,y){
 const [a,b]=place('chair');return abs(x-a)+abs(y-b)*1.45<33
}
function deskCupboard(x,y){
 return x>413&&x<477&&y>222&&y<259
}
function widthFor(k,sf){
 const compact=sf==='nest'||sf==='chair'||sf==='board'||sf==='counter'||sf==='top'
 if(sf==='desk'&&edible(k))return 14
 if(isDish(k))return sf==='counter'||sf==='board'||sf==='top'||sf==='shelf'?13:compact?16:21
 if(k==='pillow')return 19
 if(k==='pet')return 19
 if(k==='pan')return 22
 if(k==='knife')return sf==='nest'?15:13
 if(['radio','potted'].includes(k))return 14
 if(k==='glass'||k==='ball')return 8
 return 11
}
function boundsFree(k,x,y,sf,solid,keepAway=false){
 const w=widthFor(k,sf)
 if(keepAway&&live()&&!away&&!pet.hidden&&abs(pet.x-x)<w+21&&abs(pet.y-6-y)<23)return false
 for(const [a,b,r,h,q] of solid){
  if(sf==='desk'&&q){
   const distance=abs(x-a)
   if(q==='radio'&&distance<w+16&&abs(y-b)<(isDish(k)?15:23))return false
   if(distance<w+r&&(edible(k)||k==='glass'||edible(q)||q==='glass')&&abs(y-b)<24)return false
  }
  if(sf==='floor'&&q){
   if(abs(x-a)<w+r&&abs(y-b)<(k==='potted'||q==='potted'?31:22))return false
   if(zoneOf(q)==='floor'&&k!=='pet'){
    const [rw,up,down]=floorShape(k),[qw,above,below]=floorShape(q)
    if(abs(x-a)<=rw+qw&&y-up<=b+below&&y+down>=b-above)return false
   }
  }
  if(q==='knife'&&sf==='board'&&edible(k)&&knifeBesideBoard(a,b,zoneOf(q)))continue
  if(k==='knife'&&q&&edible(q)&&zoneOf(q)==='board'&&knifeBesideBoard(x,y,sf))continue
  if(q&&((k==='glass'&&y>b&&isDish(q))||(isDish(k)&&y<b&&q==='glass'))&&abs(x-a)<w+r-4&&abs(y-b)<22)return false
  if(abs(x-a)<w+r+1&&abs(y-b)<w*.36+h+1)return false
 }
 return true
}
// Retain every existing position until items no longer fit. If needed, reflow
// small objects on this desktop only. The two wider end seats accept plates.
function radioAtDesk(){
 return g.layout.radio?.[0]===415&&g.layout.radio[1]===225&&zoneOf('radio')==='desk'
}
function deskPlan(k,x,y){
 if(solids.some(q=>g.furn[q]&&support(q)==='desk'))return null
 const swap=radioAtDesk()&&k!=='radio'
 const keys=placedKeys().filter(q=>q!==k&&zoneOf(q)==='desk'&&(!swap||q!=='radio'))
 if(keys.length>3||!keys.length)return null
 const any=q=>isDish(q)||q==='glass'||q==='knife'||edible(q)||q==='ball'
 if(!any(k)||!keys.every(any))return null
 // Fixed-size settings. The left gap suits a tumbler, the front seats
 // suit a full plate. Leave the speaker and the swapped lamp clear.
 const slots=[[348,212],[swap?380:383,228],[swap?389:393,swap?215:219],[311,202]]
 const meals=keys.filter(edible).length+Number(edible(k))
 const bigCount=keys.concat(k).filter(q=>isDish(q)||q==='knife').length
 if(meals&&bigCount<2){
  if(!bigCount)slots[0]=[357,218]
  slots[1]=[swap?384:390,232]
 }
 let best=null,cost=Infinity,plan=[]
 const all=[k,...keys]
 function propose(i,used,total){
  if(total>=cost)return
  if(i===all.length){best=plan.slice();cost=total;return}
  const key=all[i],big=isDish(key)||key==='knife'
  const [x0,y0]=i?pointOf(key):[x,y]
  for(let j=0;j<slots.length;j++){
   if(used&(1<<j)||big&&j>=2)continue
   if(j===3&&key!=='glass'&&key!=='ball')continue
   if(j===0&&!big&&(!meals||bigCount>0))continue
   if(j===2&&key!=='ball'&&!(edible(key)&&bigCount===2&&!swap))continue
   if(j===2&&meals&&bigCount<2)continue
   if(j===1&&swap&&edible(key)&&bigCount)continue
   const [a,b]=slots[j]
   if(key==='knife'&&knifeCrossesBoard(a,b))continue
   plan[i]=j
   propose(i+1,used|(1<<j),total+((a-x0)**2+2*(b-y0)**2)*(i?1:1.35))
  }
 }
 propose(0,0,0)
 if(!best)return null
 for(let i=1;i<all.length;i++){
  const q=all[i],[a,b]=slots[best[i]]
  if(isDish(q)){g[q].x=a;g[q].y=b}
  else flatLayout(q,a,b,'desk')
 }
 return [...slots[best[0]],'desk']
}
function balconyClear(k,x,y,r){
 if(!itemClear(k,x,y,r))return false
 if(y<264)return true
 const [u,v]=plane(x,y)
 const jelly=k==='pet',ball=k==='ball'
 const m=jelly?13:ball?8:max(6,r*.51)
 // The footprint cannot straddle a fence, but bodies behind the fence
 // may be partially visible through its openings.
 if(abs(u-157)<m+2&&v>162-m&&v<304+m&&(v<181+m||v>235-m))return false
 if(abs(v-161)<m+2&&u>155-m&&u<304+m&&(u<177+m||u>243-m))return false
 if(!behindRails(x,y)){
  if(max(u,v)>min(296-m,ball?279:287))return false
  if((ball||jelly||k==='glass')&&max(u,v)>276)return false
 }
 for(const [a,b,h] of [[253,444,76],[369,388,83]]){
  if(abs(a-x)<r+4&&abs(b-y)<m+5)return false
  // A stationary ball should never disappear behind a post. Leave a
  // strip of cover for a jelly walking past or standing behind it.
  if(!jelly&&abs(x-a)<=r+5&&y>=b-h-4&&y<b+15)return false
 }
 return true
}
function moveSpot(k,x,y,options={}){
 if(fixedProps.includes(k)||k==='pillow')return null
 if(!options.beside&&rearGap(x,y))return besideNest(k)
 const force=!!options.beside,sub=!!options.used
 const isPlate=isDish(k),key=boardKey()
 const [cx,cy]=place('chair')
 const fixed=[]
 for(const q of placedKeys()){
  if(q===k||q===options.except)continue
  const [a,b]=pointOf(q),r=widthFor(q,zoneOf(q))
  fixed.push([a,b,r,r*.39+1,q])
 }
 // Each candidate must fit on its support and leave the other objects reachable.
 function freeAt(a,b,sf,other){
  if((sf==='nest'||sf==='board')&&(edible(k)||isDish(k))&&!itemClear(k,a,b,widthFor(k,sf)))return false
  return clearOfDecor(k,a,b,sf)&&boundsFree(k,a,b,sf,fixed,force||k==='knife'&&sf==='floor')&&(!other||boundsFree(k,a,b,sf,other))
 }
 function find(sf,px,py,r,valid,other){
  // Search outwards in the two-to-one projection. No per-frame physics.
  for(let n=0;n<=r;n+=2){
   for(let dy=-n/2;dy<=n/2;dy++)for(let i=0;i<=(dy===0&&n===0?0:1);i++){
    const dx=n-abs(dy)*2
    const a=round(px+(i?-dx:dx)),b=round(py+dy)
    if(valid(a,b)&&freeAt(a,b,sf,other))return [a,b,sf]
   }
  }
 }
 const near=(a,b,w,h)=>abs(a-x)<=w&&abs(b-y)<=h
 const makeDesk=()=>{
  const r=widthFor(k,'desk'),m=r*.60
  let blockers=[[375,206,5,3]]
  if(!g.furn.timer)blockers.push([335,199,15,6])
  if(!g.furn.lamp)blockers.push([416,227,10,4])
  blockers.push([365,197,17,7])
  // A narrow free spot to the left of the timer only fits a tumbler.
  const glassSeat=()=>k==='glass'&&freeAt(311,202,'desk')?[311,202,'desk']:null
  if(x<339||fixed.some(q=>q[4]&&zoneOf(q[4])==='desk')){
   const cand=glassSeat();if(cand)return cand
  }
  if(isPlate&&!g.furn.timer&&!g.furn.lamp){
   const a=348,b=212
   if((x<=359||fixed.some(q=>q[4]&&isDish(q[4])&&zoneOf(q[4])==='desk'))&&freeAt(a,b,'desk'))return [a,b,'desk']
  }
  const point=find('desk',cap(x,310,435),cap(y,183,244),148,(a,b)=>{
   let [u,v]=plane(a,b,38,337,209)
   if(!isPlate&&(edible(k)||k==='glass'||k==='ball'||k==='potted')){
    if(!g.furn.lamp&&a+r>403)return false
    if(a+r>=369&&a-r<=380&&b<(edible(k)||k==='glass'?230:222))return false
    if(!g.furn.timer&&a-r<=350&&b<216)return false
   }
   return u>=6+m&&u<=47-m&&v>=12+m&&v<=110-m&&a>=(g.furn.timer?313:max(356,348+r*.55))&&(k!=='pan'||a<=380)
  },blockers)
  return point||glassSeat()
 }
 let p
 if(!force){
  if(k==='knife'&&(boardFace(x,y)||knifeCrossesBoard(x,y))){
   const rest=knifeRest()
   if(itemClear('knife',...rest,15)&&!placedKeys().some(q=>isDish(q)&&zoneOf(q)==='board')&&
      !placedKeys().some(q=>q!==key&&q!=='knife'&&dist(...pointOf(q),...rest)<20))return [...rest,'edge']
  }
  if(k!=='knife'&&(edible(k)?boardFace(x,y):onBoard(x,y))&&(!key||key===k)&&freeAt(...loc('board'),'board'))return [...loc('board'),'board']
  if(standTop(x,y)&&g.layout.radio&&standVacant(k)&&k!=='radio'&&freeAt(440,243,'stand'))return [440,243,'stand']
  if(deskAt(x,y,8)||near(383,222,49,16)||deskCupboard(x,y)&&!g.layout.radio){
   p=makeDesk()
   if(options.target!==undefined){
    const others=placedKeys().filter(q=>q!==k&&zoneOf(q)==='desk')
    const overlaps=p&&others.some(q=>{
     const [a,b]=pointOf(q)
     const wt=widthFor(k,'desk')+widthFor(q,'desk')
     return abs(p[0]-a)<wt-1&&abs(p[1]-b)<(k==='glass'||q==='glass'?21:17)
    })
    if(!p||overlaps||isDish(k)&&others.some(isDish)||edible(k)&&others.some(edible))p=deskPlan(k,x,y)||p
   }
   if(p)return p
   if(k!=='pet'&&options.target!==undefined)return moveSpot(k,cap(x,315,393),285,{beside:true})
  }
  if(bySeat(x,y)&&!petOnChair(true)&&freeAt(cx,cy,'chair'))return [cx,cy,'chair']
  if(inNest(x,y)){
   if(!['sleep','bed'].includes(pet.at)){
    const [l,r,a,b]=cushionLimits(k)
    p=find('nest',cap(x,l,r),cap(y,a,b),r-l+2*(b-a)+2,(u,v)=>u>=l&&u<=r&&v>=a&&v<=b)
    if(p)return p
   }
   // Never fall through to an inferred patch of floor behind a full bed.
   return besideNest(k)
  }
  const [uu,vv]=plane(x,y,102)
  if(uu>=138&&uu<=195&&vv>=3&&vv<=54&&y<=166){
   p=find('top',x,y,65,(a,b)=>{
    let [u,v]=plane(a,b,102),m=widthFor(k,'top')*.53
    return u>=143+m&&u<=190-m&&v>=(g.furn.rack?5+m:30+m*.55)&&v<=50-m
   });if(p)return p
  }
  if(near(118,131,15,9)&&k!=='pan'&&k!=='pillow'&&k!=='pet'&&freeAt(119,132,'shelf'))return [119,132,'shelf']
  if(isBench(x,y,5)&&x>=137&&x<=275){
   const r=widthFor(k,'counter'),m=r*.52
   p=find('counter',x,y,182,(a,b)=>{
    let [u,v]=plane(a,b,45)
    return a>141+r&&u>=5+m&&u<=137-m&&v>=1+m&&v<=44-m&&
      !panArea(a,b)&&!panGrip(a,b)&&!inBasin(a,b)&&!onBoard(a,b)&&
      (a+r<250||b>156)&&(a<222||b>=(k==='glass'?157:isPlate?147:edible(k)?151:146))&&
      (!isPlate||a<220||a>=234&&b>=143)&&
      (g.furn.board||abs(a-201)>r+11||b>148||abs(b-148)>16)
   },[[163,159,16,6],[238,131,15,7]])
   if(p)return p
   if(!g.furn.board&&k!=='knife'&&!key&&freeAt(...BOARD,'board'))return [...BOARD,'board']
   // A full counter can still release a cooked portion onto an open patch below it.
   if(k!=='pet')return moveSpot(k,cap(x+9,150,269),cap(y+92,239,283),{beside:true})
  }
 }
 const r=k==='pet'?19:widthFor(k,'floor')
 function clearFloor(a,b){
  if(hiddenFloor(a,b,r)||!balconyClear(k,a,b,r))return false
  const [u,v]=plane(a,b)
  const inset=max(9,r*.69)
  if(u<inset||v<inset||u>298-inset||v>298-inset)return false
  if(u<145&&v<48+inset*.50||u>=142&&u<=196&&v<56+inset*.55)return false
  if(u>195&&v<144){
   if(b<273&&a>8)return false
   if(b>342&&a>118)return false
  }
  if(a>=281-r&&a<=293+r&&b<250)return false
  if(b>=354&&b<=396&&a<105)return false
  if(abs(u-198)<5+r*.4&&v>106&&v<154||abs(v-145)<5+r*.45&&(u>190&&u<222||u>264&&u<304))return false
  if(abs(b-311)<14&&abs(a-234)<r+25&&k!=='ball'||abs(b-307)<14&&abs(a-168)<r+13)return false
  if(b>=280&&b<=323&&abs(a-232)<r+25&&b<295)return false
  if(a>309&&b<246+(a-322)*.46&&a<479)return false
  if(abs(a-cx)<r+18&&b<cy+23&&b>=cy-25)return false
  if(b>341&&abs(a-232)*.5+b>=449-r*.42)return false
  if(!g.furn.sketch&&b>340&&abs(a-190)<r+14&&abs(b-378)<16)return false
  if(!g.furn.flowers&&b>340&&abs(a-301)<r+10&&abs(b-382)<14)return false
  if(b>340&&!g.layout.potted&&k!=='potted'&&abs(a-146)<r+10&&abs(b-382)<13)return false
  if(k!=='ball'&&!g.layout.ball&&abs(a-271)<r+8&&abs(b-406)<(k==='pet'?13:9))return false
  if(a>=132&&a<=244&&b+a*.5<357+r*.19&&b+a*.5>299&&b-a*.5<174+r*.32)return false

  if(a>206&&a<278&&b+a*.5<334+r*.4)return false
  if(a<142&&a>46&&b<268&&abs(a-96)<46)return false
  if(a>=99&&a<=142&&b<269&&b+a*.5<321)return false
  if((a<174||a>276)&&b>=333&&b<357&&abs(a-231)*.5+b<395)return false
  return true
 }
 if(!force&&(abs(x-232)*.5+abs(y-309)>153||y<171||y<209&&x<141))return null
 if(!force&&!sub){
  if(['clock','window','shower','picture','calendar','shelf'].includes(options.target))return null
  if(options.target==='fridge'&&y<263||options.target==='cab'||options.target==='oven')return null
 }
 if(force&&!options.floorOnly){
  const sign=x>320?-1:1
  for(const [a,b] of [[x+sign*(23+r),y+7],[x-sign*(23+r),y+6],[x,y+22],[x,y-30]]){
   if(clearFloor(a,b)&&freeAt(a,b,'floor'))return [round(a),round(b),'floor']
  }
 }
 // A diagonal search alone can snap a drop through the dividing wall.
 // First try nearby visible floor on the same side of the desk.
 if(x>=295&&x<=397&&y>=207&&y<293&&!clearFloorArt(k,x,y)){
  p=find('floor',x,max(y,x>cx?285:254),105,(a,b)=>a>=280&&b>=250&&clearFloor(a,b))
  if(p)return p
 }
 p=find('floor',x,y,force?175:72,clearFloor)
 // At a crowded edge, find the nearest free floor tile instead of snapping home.
 if(!p&&!force&&['porch','floor','rug','desk','counter','board','chair','bed','stand'].includes(options.target))
  p=find('floor',x,y,220,clearFloor)
 if(!p&&options.floorOnly)p=find('floor',242,302,275,clearFloor)
 else if(!p&&(force||sub))p=makeDesk()||find('floor',228,281,170,clearFloor)
 return p||null
}
function putHere(k,x,y,options){
 const p=moveSpot(k,x,y,options)
 if(!p)return false
 flatLayout(k,...p);return true
}
function parkBy(k,x,y){
 if(putHere(k,x,y,{beside:true}))return
 for(const [a,b] of [[216,265],[320,312],[211,365],[125,308]])if(putHere(k,a,b,{beside:true}))return
}
function petOnChair(includeApproach=false){
 if(!live()||away||pet.hidden)return false
 const m=pet.move
 if(!m)return dist(pet.x,pet.y,...place('chair'))<5
 // Reserve the destination, but do not draw a sitting pet mid-hop.
 return includeApproach&&dist(...(m.points[m.points.length-1]||[m.x,m.y]),...place('chair'))<5
}
function manualHome(k,x,y,target){
 const near=(a,b,w=15,h=14)=>abs(x-a)<=w&&abs(y-b)<=h
 return k==='knife'&&hookHit(x,y,4)||k==='pan'&&(panArea(x,y)||panGrip(x,y))||
  k==='potted'&&near(146,376,15,20)||
  k==='duck'&&near(...off('tub',77,298))||k==='radio'&&standVacant()&&!pairClips(loc('lamp'),speakerHome)&&near(speakerHome[0],speakerHome[1]-10,19,17)||
  k==='cloth'&&near(-33,207,10,18)||k==='coral'&&near(-48,214,10,18)
}
function makeSpace(sf,x,y){
 // A pet sitting down must not cover an object already on the cushion.
 for(const q of placedKeys().filter(q=>zoneOf(q)===sf)){
  const pos=moveSpot(q,x,y,{beside:true})
  if(!pos)continue
  if(isDish(q)){dockDish(g[q],'room',pos[0],pos[1]);g[q].surface=pos[2]}
  else flatLayout(q,...pos)
  save(g)
 }
}
function moveSeat(){
 const here=placedKeys().filter(k=>zoneOf(k)==='chair')
 g.angle=(g.angle+1)%4
 g.chair=false
 for(const k of here){
  let [x,y]=place('chair')
  if(isDish(k)){g[k].x=x;g[k].y=y}
  else g.layout[k]=[x,y]
 }
}
function cutAt(x,y){
 const k=boardKey()
 if(!k||(!boardFace(x,y)&&dist(x,y,...off('board',201,138))>15))return false
 const food=kind(k)
 if(!cuts[food])return false
 const next=cuts[food]
 if(baskets.includes(k))g.stock[k]=next
 else g.foods[k]=next
 // Leave the paring knife flat on the outer edge of the board.
 const edge=moveSpot('knife',...loc('board'))
 if(edge)flatLayout('knife',...edge)
 else parkBy('knife',...off('board',201,169))
 room.chop=t+330;carry=null;save(g);sound('cut');return true
}
function flatKnife(x,y){
 poly([[x-4,y],[x+10,y-7],[x+15,y-3],[x+2,y+4],[x-1,y+4]],'acc5c4','506668')
 ln(x+2,y+3,x+13,y-3,'f5fffa');ln(x+3,y,x+9,y-3,'c4dad6')
 poly([[x-15,y+4],[x-3,y-2],[x,y+1],[x-12,y+7]],'ae6541','633f36')
 dot(x-10,y+4,'ffda80');dot(x-5,y+1,'ffda80')
}

function reading(k){return k===(room.readBook||'book')&&!pet.move&&pet.at==='read'}
function isHeld(k){return drag?.k===k&&drag.moved||!!g.layout[k]||carry===k}
function held(k,x,y,s=1){
 if(k==='glass')drinkingGlass(x,y,g.tumbler.full?1:0,s)
 else if(k==='puddle')puddle(x,y,{hue:g.hue},.8)
 else if(isDish(k))plate(x,y,g[k].dirty,g[k].food)
 else drawItem(kind(k),x,y,t,k==='pet'?appearance():g,s)
}
function drawDish(k){
 const p=g[k],z=dishScale(k)
 if(!dishVisible(k)||lift(k))return
 shadow(p.x,p.y+2,round(19*z),round(7*z),'a38167',.31);plate(p.x,p.y,p.dirty,lift(servingKey(k))?'':p.food,z)
 if(p.where==='sink'&&room.rinse&&room.tap){
  R(162,152,3,11,'a8ebff');for(let i=0;i<6;i++)E(p.x+12*sin(i+t/170),p.y-3+3*cos(i+t/107),3,2,'bdf6f5',white)
 }
}
// Two independent back pockets leave both plate positions usable.
const cubbies=[[166,226],[191,213]]
const stowable=['glass','knife','cloth','coral','duck','radio','ball']
function stowed(k){return g.surfaces[k]==='cab'&&!!g.layout[k]}
function storedAt(x,y){
 if(room.cab!==3)return ''
 return stowable.find(k=>stowed(k)&&!lift(k)&&abs(g.layout[k][0]-x)<=10&&abs(g.layout[k][1]-y-4)<=8)||''
}
function pocket(k,x,y){
 if(room.cab!==3||!stowable.includes(k))return false
 if(!(x>=141&&x<=230&&y+x*.5>=283&&y+x*.5<=348&&y-x*.5>=96&&y-x*.5<=164))return false
 const pos=cubbies.filter(([a])=>!stowable.some(q=>q!==k&&stowed(q)&&g.layout[q][0]===a))
   .sort(([a,b],[c,d])=>dist(x,y,a,b)-dist(x,y,c,d))[0]
 carry=null
 if(!pos){sound('tap');return true}
 if(k==='glass'){if(g.tumbler.sink&&room.tap)faucet(false);g.tumbler.sink=false}
 if(k==='ball')cancelBallPlay()
 flatLayout(k,...pos,'cab');sound('shut');save(g);return true
}
function insideCabinet(){
 for(const k of stowable)if(stowed(k)&&!lift(k)&&!reading(k)){
  const [x,y]=g.layout[k]
  const a=sprite(()=>k==='knife'?flatKnife(0,0):held(k,0,0))
  if(!a)continue
  const s=min(17/a.w,13/a.h,.72)
  shadow(x,y,8,3)
  stamp(a,x,y-4,a.w*s,a.h*s)
 }
}

function drawerPlates(){
 insideCabinet()
 for(let k of dishes)if(g[k].where==='drawer')drawDish(k)
}
function drawPlaced(k){
 if(lift(k)||room.volley&&k==='ball'||k===room.fabric&&room.dry>t||reading(k))return
 if(isDish(k)){drawDish(k);return}
 let [x,y]=g.layout[k],sf=zoneOf(k)
 if(k==='knife'){
  if(sf==='edge'&&t<room.chop){
   const n=(room.chop-t)/330
   snack(...off('board',202+round(n*6),146-round(abs(sin(n*2*PI))*9)),'knife',.86);return
  }
  if(sf!=='edge')shadow(x,y+1,12,3);flatKnife(x,y);return
 }
 if(k==='pan'){shadow(x,y+1,14,6);pan(x,y-3,'',t);return}
 const f=sf==='board'?.85:['chair','counter','top'].includes(sf)?.88:1
 shadow(x,y,round(10*f),3);held(k,x,y,f)
}
function actorLayer(s){
 if(g.tumbler.sink&&!isHeld('glass')){
  const [x,y]=glassSpot(true)
  shadow(x,y+1,10,3,'658679',.4)
  drinkingGlass(x,y+1,waterline(),.76)
  if(room.tap){
   R(162,152,3,4,'a8e8f3');R(162,152+floor(t/100)%3,1,2,'fffefa')
   for(let i=-1;i<2;i++)dot(x+i*3,155+round(sin(t/80+i)*2),'fffefa')
  }
 }
 for(const k of dishes)if(g[k].where==='sink')drawDish(k)
 // Sort by contact point, not jump height. A flying ball and its shadow
 // cross the same barrier. Anything held up by the player is in a later pass.
 const layers=[[],[],[],[]]
 const nestContents=[],onBoardItems=[]
 const props=Object.create(null)
 function prop(k,x,y,fn){add(k,[x,y]);props[k]=fn}
 if(s){
  if(s.angle>=2){const [a,b]=seatCenter(s.chair);prop('~chair',a,b+5,chairFront)}
  if(!s.noPlant)prop('~pot',146,384,()=>balconyHerb(146,384-(s.pot?2:0)))
  if(s.exchange){
   const [u,v]=s.exchange.speaker
   prop('~radio',u,v,()=>{if(s.exchange.speaker[2]!=='stand')shadow(u,v,9,3);radio(u,v,s.music,t)})
  }
  for(const k of solids){
   if(lift(k)&&!(s.exchange&&k==='lamp'))continue
   const [x,y]=loc(k,s)
   prop('~'+k,x,y-(k==='board'?1:0),()=>{
    furnitureArt(k,x,y,k==='bed'?{...s,nestContents}:s,t)
    if(k==='board')for(const q of onBoardItems)drawPlaced(q)
   })
  }
  if(!s.noBall&&!s.volley)prop('~ball',271,406,()=>{shadow(271,406,11,4);ball(271,406)})
 }
 function add(k,[x,y]){
  const [u,v]=plane(x,y)
  // The bathroom return lies behind its front panel. The porch is closer still.
  const layer=!behindRails(x,y)?3:v>=145?2:u<198?0:1
  const passing=(k==='*'||k==='@'&&g.stage==='gone'&&!g.rinsing)&&inNest(x,y)&&!rearGap(x,y)
  layers[layer].push([k,x,y,passing?max(NEST_Y+1,y):y])
 }
 // A linked object always shares its support's barrier layer. Its own
 // contact point orders it within that group only.
 for(const k of placedKeys()){
  if(movingWith(k)||s?.exchange&&k==='radio')continue
  if(s&&linked('bed',k))nestContents.push(k)
  else if(s&&linked('board',k))onBoardItems.push(k)
  else add(k,pointOf(k))
 }
 const frontLast=(a,b)=>pointOf(a)[1]-pointOf(b)[1]
 nestContents.sort(frontLast);onBoardItems.sort(frontLast)
 add('@',g.stage==='gone'?dropPoint():[pet.x,pet.y])
 if(room.volley&&!(drag?.k==='ball'&&drag.moved))add('*',ballPos())
 for(let i=0;i<layers.length;i++){
  if(i===1)bathReturn()
  if(i===2)bathFront()
  if(i===3)backRails()
  for(const [k,x,y] of layers[i].sort((a,b)=>a[3]-b[3])){
   if(k==='@'){if(!drag?.moved||!isDecor(drag.k)||!occupied(drag.k))displayPet()}
   else if(k==='*'){shadow(x,y,9,3);ball(x,y-ballHeight())}
   else if(props[k])props[k]()
   else drawPlaced(k)
  }
 }
}
function carriedLayer(s){
 if(drag?.k==='pet'&&drag.moved&&!dragMap)dragMap=world.slice()
 if(carry&&!drag?.moved){
  let [x,y]=carryPoint();shadow(x,y,16,5);held(carry,x,y-5+round(sin(t/310)*2),carry==='glass'||edible(carry)?1:1.2)}
 if(panel)return
 if(drag?.moved&&movable(drag.k)&&drag.k!=='pillow'&&!s.exchange){
  let [x,y]=mouse
  if(isDecor(drag.k)){previewDecor(drag.k,x,y,s);return}
  if(drag.k==='radio'&&pairClips(loc('lamp'),[x,y+4])){
   const p=overPair('radio',x,y)&&!stowed('radio')?speakerAt():
    manualHome('radio',x,y)?speakerHome:moveSpot('radio',x,y)||speakerAt()
   if(p){radio(p[0],p[1],s.music,t);return}
   return
  }
  shadow(x,y+13,13,4);held(drag.k,x,y+4,drag.k==='glass'||edible(drag.k)?1:1.2)
 }
}
function namePlate(){
 pageArt(141,117,182,177);
 jelly(232,183,{hue:g.hue,mood:1,squash:.17*sin(t/410),blink:t%4300<140},1.65)
 box(193,198,37,34,'fffef2','d0bb94',5);R(197,230,29,2,focused?'6a997c':'a89776')
 for(let j=0;j<2;j++){
 let x=178+j*48,p=g.gender===j?j?'ffbdad':'a5d9ee':'f9ebc8',k=j?'a95247':'3d7a97';
 box(x-18,248,37,32,p,g.gender===j?k:'ccae7d',7)
 E(x-1,261+j,7,7,p,k);arc(x-1,261+j,6,6,0,TAU,k)
 if(j){R(x-2,268,3,8,k);R(x-6,271,11,2,k)}
 else {for(let d=0;d<2;d++)ln(x+4,256+d,x+10,250+d,k);R(x+5,250,7,2,k);R(x+10,250,2,8,k)}
 }
 let c=g.gender!==null&&given.value?'659e78':'b5bb9e';box(267,248,38,31,c,'809276',7);
 for(let j=0;j<4;j++)path([[276,261+j],[282,267+j],[294,255+j]],'fff7da')
}
function showOverlay(){
 if(!panel)return
 let [x,y]=mouse;
 if(panel==='fridge'){
 let mixCup=t-pouring;
 openFridge(x,y,g,{pouring:mixCup<705,level:mixCup<705?cap((mixCup-105)/493):undefined,hidden:pet.hidden,held:drag?.moved?drag.k:null,dragCup:drag?.k==='cup'&&drag.moved||mixCup<705,
 dragTray:drag?.k==='tray'&&drag.moved,appearance:appearance()},t)
 if(mixCup<705){
 let u=cap(mixCup/680);let n=tinted(g);let h=round(sin(PI*u)*9)
 // The liquid leaves the tipped glass and spreads into a single pool.
 poly([[138,251-h],[160,227-h],[191,253-h],[174,278-h]],'e6fcf2','568390')
 let a=cap(u/.83),p=round(30*a);
 poly([[142+p,251-h+round(22*a)],[158+p,232-h+round(21*a)],[188,253-h],[173,274-h]],n[2])
 ln(143,249-h,157,234-h,white)
 ln(174,277-h,190,254-h,'649daa')
 const top=round(269-h),bottom=309,flow=cap(u*6.4),tail=cap((u-.8)*6);
 if(tail<flow){
  for(let i=0;i<5;i++)ln(179+i+round(34*tail),top+round((bottom-top)*tail),179+i+round(34*flow),top+round((bottom-top)*flow),i===0?n[1]:i<3?n[3]:n[2]);
  if(flow===1){let r=round(3+4*abs(sin(PI*u*4)));E(215,309,r,2,n[3]);R(215-r,308,r-1,1,white)}
 }
 }
 }else if(panel==='name')namePlate()
 else if(panel==='paper'||panel==='reply')notePage(panel,marks)
 else if(panel==='seal'){envelope(232,196+round(sin(t/400)*3),5.4)}
 else if(panel==='calendar'){
 pageArt(166,124,132,126)
 R(167,125,130,29,'ef9675')
 for(let i=0;i<5;i++)box(182+i*23,116,6,18,'92795c','644737')
 let a=age(g,now);num(232,180,a,'795640',a<1000?7:4)}
}
function redraw(){
 if(dialTween&&t>=dialTween.end){dialTween=null;skyLast=-5000}
 const step=cap((t-room.curtainAt)/490),goal=g.blind?1:0;
 room.curtainAt=t
 room.curtain=room.curtain<goal?min(goal,room.curtain+step):max(goal,room.curtain-step)
 const exchange=drag?.moved?exchangeAt(drag.k,...mouse):null
 const state={...g,exchange,furn:exchange?{...g.furn,lamp:exchange.lamp}:g.furn,sortedPorch:true,scale:screenScale,curtain:room.curtain,tap:room.tap,wet:room.wet,cal:room.cal>t?round(sin((room.cal-t)/95)*4):0,wiggle:room.wiggle>t,cab:room.cab,
 glassOnShelf:!g.tumbler.sink&&!isHeld('glass'),glassLevel:g.tumbler.full?1:0,
 fluff:room.fluff||0,paperAvailable:live()&&g.lastNote<calendarKey(now),drawer:room.drawer,pillow:drag?.moved&&drag.k==='pillow'?pillowTarget(...mouse,drag):g.pillowInside,letter:availableLetter(),roll:0,pot:room.pot>t,ring:room.ring>t,
 docked:room.docked,dockedAt:room.dockedAt,noCloth:isHeld('cloth')||room.dry>t&&room.fabric==='cloth',noCoral:isHeld('coral')||room.dry>t&&room.fabric==='coral',soap:t<room.soapAt?room.soap:-1,eggHeld:drag?.moved?drag.k:carry,bakedHeld:isHeld('baked'),pan:isHeld('fried')?'':g.pan,
 booksGone:shelfBooks.map(k=>isHeld(k)||reading(k)),noPan:isHeld('pan'),noKnife:isHeld('knife'),noBook:isHeld('book')||pet.at==='read'&&!pet.move,noRadio:!!exchange||isHeld('radio'),noBall:isHeld('ball'),noDuck:isHeld('duck'),noPlant:isHeld('potted'),
 hot:!!g.heatAt||room.stove,chill:g.stage==='start'&&g.since,
 volley:room.volley,lastDaisy:room.lastDaisy,bloom:room.bloom||t-room.lastDaisy>430&&t-room.lastDaisy<6000,breeze:room.breeze,
 timer:{...focusPhase(g,now),pulse:g.study?(now-g.study.start)%60000/60000:0,bell:max(0,room.bell-t)},sketch:{active:live()&&!pet.move&&pet.at==='draw'&&room.running==='draw'},
 closed:panel==='fridge'};
 roomArt(state,t,now,age(g,now),{post:actorLayer,inside:drawerPlates,lifted:carriedLayer},particles,g.stage!=='gone')
 if(panel){
  veiling(panel==='fridge'?.34:.51);pixels=modal;ox=oy=0;modal.fill(0)
  try{
   showOverlay()
   if(overlayData.data&&overlayData.data.buffer!==modal.buffer)overlayData.data.set(new Uint8ClampedArray(modal.buffer))
   paperCtx.putImageData(overlayData,0,0,0,0,464,400)
  }finally{pixels=world;ox=100;oy=8}
 }
 context.putImageData(frameData,0,0)
 followName()
 if(t-skyLast>100||drag?.k==='dial'||dialTween){skyArt();skyLast=t}
}
