// 一颗小冻 · 03 小冻、食物、模具、杯子的像素美术
const jellyPalettes=[
 ['286e62','3cae82','81e399','b0f8ac','e3ffa8','145f57'],
 ['744256','cd6882','ffa0aa','ffbfbd','ffdfaf','8a405a'],
 ['435488','588dbb','7cd6ec','9feef3','c6ffe7','315381'],
 ['925444','e68040','ffba54','ffd56f','fff2a4','934828'],
 ['5f467e','976bc5','cfa1f1','e8bdf6','ffdbed','754690'],
 ['884a3c','ec855e','ffa577','ffc68d','ffebaa','853f42'],
 ['497335','89bd49','bfdf6e','e4f99b','faffbe','416835'],
 ['556484','678ccc','9ab0ff','c4d5ff','d9f6ff','39477b'],
 ['87725c','d1b794','fff1d4','fff7e8','ffffff','694739'],
 ['206965','269d92','4adbc1','83f4d8','caffdf','184c52'],
 ['8f3d46','ce4145','ff6d60','ff9981','ffda98','702633'],
 ['503565','70419a','9360d0','c98cf0','ffd2fb','452050'],
 ['603d38','985b47','c58864','e4ad82','ffd7a5','482831'],
 ['38425e','586785','8999b3','b5c9da','ececee','252e47'],
 ['883d6c','cc4c92','fc81c3','ffa9d6','ffe1eb','702450'],
 ['907231','d8ad39','ffe565','fff39e','fffed1','70472a']
]
function tinted(j){let g=cap(j.dirt||0,0,.93);return jellyPalettes[j.hue].map((c,i)=>mix(c,i===5?'161420':'282432',g))}
const headEdge=[12,14,14,15,15,15,15,15,15,15,15,16,16,16,17,17,17,17,17,17,17,16,16,15,13,11,8],earGap=[7,6,5,5,5,4,3];
function jelly(x,y,j,S=1){
 let [ol,shade,main,shine,lit,face]=tinted(j),hl=mix(white,main,(j.dirt||0)*.7)
 let squash=j.squash||0,stretch=j.stretch||0;
 let sx=S*(1+squash*.13-stretch*.1),sy=S*(1-squash*.21+stretch*.12);
 let h=(j.mood===2?1:0),f=j.look||0,dy=j.ear||0
 function r(a,b,w,d,c){let X=round(x+a*sx),Y=round(y+(b-27)*sy);R(X,Y,max(1,round(x+(a+w)*sx)-X),max(1,round(y+(b+d-27)*sy)-Y),c)}
 function pix(a,b,c){r(a,b,1,1,c)}
 // The clear silhouette is drawn scanline by scanline so the ear indent stays transparent.
 
 let lo=earGap;
 for(let b=0;b<27;b++){
 let edge=headEdge[b]
 if(b<7){
 for(let i of [-1,1]){
 let z=i<0?-edge:lo[b],w=edge-lo[b]+1,b0=b+(i===1?dy:h)
 r(z,b0,w,1,ol)
 if(b>0){r(z+1,b0,w-2,1,b<=1?lit:shade);if(b>1)r(z+2,b0,w-4,1,b<4?shine:main)}
 }
 }else{
 r(-edge,b,edge*2+1,1,ol)
 if(b===26)continue
 let k=b>=24?1:0;r(1-edge+k,b,2*(edge-k)-1,1,b===25?lit:shade)
 if(b===7){r(-13,b,27,1,main);r(-4,b,9,1,ol);continue}
 if(b<24){let w=edge-3-(b===23?1:0);r(-w,b,w*2+1,1,b>21?shine:main)
 if(b>14&&b<22){let a=min(w,round(7+(b-15)*1.4));r(-a,b,2*a,1,mix(shine,main,.37))}}
 if(b<21)r(-edge+1,b,1,1,lit);
 if(b>=20&&b<24)r(edge-2,b,1,1,shine)
 }
 }
 r(-5,8,11,1,lit);r(-12,2+h,4,1,lit);r(-13,3+h,2,4,lit)
 r(8,2+dy,3,1,hl);r(9,3+dy,3,2,hl);r(11,5+dy,2,1,lit);r(-10,4+h,2,2,hl)
 r(10,10,3,1,hl);r(11,11,3,2,hl);r(13,13,2,1,hl);r(14,15,1,2,hl)
 r(-14,12,2,3,lit);r(-15,18,2,2,lit);r(-14,20,3,2,lit);r(-12,22,3,1,lit)
 let a=f,b=j.drawing?13:15,drowsy=j.sleep||j.sick||j.mood===2;
 for(let i of [-1,1]){
 let z=i*6+a;
 if(drowsy||j.blink)r(z-1,b+2,4,1,face);
 else if(j.mood===1){r(z-1,b+1,3,1,face);pix(z-2,b+2,face);pix(z+2,b+2,face)}
 else r(z-1,b,2,3,face);
 if(j.mood===1||drowsy)r(z-2,b+4,4,1,mix(main,'ff907f',.65))
 }
 if(j.drawing){r(a-1,18,3,2,face);pix(a,19,'fc9c86')}
 else if(j.chat&&!j.sleep){r(a-1,b+2,3,3,face);r(a,b+4,1,1,'ff9c8b')}
 else if(j.mood===1&&!drowsy){r(a-1,b+4,3,1,face);pix(a-2,b+3,face);pix(a+2,b+3,face)}
 else if(drowsy)r(a-1,b+4,3,1,face)
 else {r(a-2,b+3,2,1,face);r(a+1,b+3,2,1,face);pix(a,b+2,face)}
 if(j.mood===3&&!j.sleep){
  for(let [z,m] of [[-13,4],[-10,6],[-7,3]]){r(z,5,1,m,'454453');r(z+1,5,1,m-1,mix(shade,'454453',.26))}
 }
}
function puddle(x,y,j,a=1){
 let [ol,shade,m,shine,lit]=tinted(j);
 for(let [dx,dy,w,h] of [[0,1,21,6],[-16,3,11,4],[16,0,8,4],[25,7,3,1],[-26,-5,4,2]]){
 let z=x+round(dx*a);E(z,y+dy*a,w*a,h*a,shade,ol);E(z-1,y+dy*a-1,(w-2)*a,(h-1)*a,m)}
 E(x-2*a,y-2*a,14*a,3*a,shine);R(x-9*a,y-4*a,7*a,1,white);R(x+13*a,y+a,4*a,1,lit);R(x-21*a,y+2*a,4*a,1,white)
}
// Each baked dish has its own silhouette. The oven, plate, drawing pad and
// loose meals all go through snack(), including when a recipe is scaled down.
const bakedPixels={
 gratin:[
  {a:'8b3d2c',b:'be4133',c:'eb5538',d:'fc7550',e:'ff996c',f:'ffd37a',g:'fff0a4',h:'fffcd9',i:'d38736',j:'39634b',k:'5f994f',m:'a1c958'},
  [
   '..............jj.......',
   '.......jjj...jmj.......',
   '......jmmkj.jmkj.......',
   '.......jkkjjmkj.jjj....',
   '.....aaajjkkkjjjkmj....',
   '...aaefffjjjjjkkjjia...',
   '..aefhhgijjffijjffgia..',
   '.adfhgggggffgggggihfia.',
   '.afhggiffggggifghggfia.',
   'afggggfggghhggfggfffiba',
   'aefgfgggggggffffggficba',
   'addfdfgggfffidcifgicbba',
   'aeedddifiiddcccbficbbba',
   'adheddifidddcccbibbbbba',
   'adgedddidddccccccbbbbba',
   '.adedddddcccccccbbbbba.',
   '.acddddddccccccbbbcbba.',
   '..accccccbbbbbbbccbba..',
   '...abcccccccccbbbbba...',
   '....aabbbbbbbbbbbaa....',
   '......aaaaaaaaaaa......'
  ]
 ],
 boat:[
  {a:'365d42',b:'47804c',c:'72ac4e',d:'adda62',e:'d7ec86',f:'fff5a8',g:'ffcc59',h:'9d652d',i:'e76739',j:'fffdda',k:'659447',m:'8bbf53'},
  [
   '......................aaa..',
   '..................aaaakmca.',
   '................aadeedakba.',
   '..............aadeffgecab..',
   '............aadefjiifgecba.',
   '..........aadegjggifhgecba.',
   '........aadeffhggfffdeccba.',
   '......aadefjfgffkggedccaba.',
   '....aadefgiiigfffedcccbba..',
   '...adeggjggigffedcccbbba...',
   '..adefhhgfffgdecccbabba....',
   '.adeffgffkgedcccbbabba.....',
   '.aeefffgfedcccbabbbaa......',
   'adeefgeedcccbbabbaa........',
   'acdeeddcccbbabbaa..........',
   'abcdccccbbabbaa............',
   'abbbbbbbbbaaa..............',
   '.aaaaaaaaa.................'
  ]
 ],
 pie:[
  {a:'864527',b:'af5a2c',c:'d68139',d:'f2aa4e',e:'ffd477',f:'ffeda4',g:'fff8cb',h:'bf3d29',i:'e95336',j:'ff7945',k:'a93627'},
  [
   '........aaaaaaaaa........',
   '.....aaaffffeffffaaa.....',
   '...aaefedccdddccdefeaa...',
   '..aefecheefhiheefhcefea..',
   '.aefdihhheefeefjhiihdfda.',
   '.afcheefhhefeeihhheefcda.',
   'afdhjheefeeehefeieefihcda',
   'aeehhihefeeihheefefhhheea',
   'afdehheefeehjhhefeejiheda',
   'aefcheefiheefheefheefcdea',
   'abefdeejihheffefhjheedfda',
   'abcefdehhheefceefhhedfecb',
   '.acbefeedeefhihfeedefdba.',
   '.abcbefedeeeedeeedefbcba.',
   '..abcdbefffeeeefffebcba..',
   '..abcdbcdbdeeedbdcbdcba..',
   '...abcdbccdbccdbccdcba...',
   '....aabcdcdbccdbcdbaa....',
   '......aaabbbbbbbaaa......',
   '.........aaaaaaa.........'
  ]
 ],
 pearPie:[
  {a:'8e522e',b:'be7335',c:'ecaa50',d:'ffd375',e:'ffefa2',f:'fff8cf',g:'ffffea',h:'789433',i:'aecd4f',j:'dfea80',k:'ac8036',m:'547645',n:'6da05b'},
  [
   '..................aa.....',
   '...............mm.a......',
   '..............mnmka......',
   '...........aaamikaaaa....',
   '.........aaffhhijjhhdaa..',
   '.......aaffhhjffghijhdca.',
   '.....aaffhhjffgfhjfgjdca.',
   '....afghhjffghhijfggjdca.',
   '...afhhjffghhjffgggfjdca.',
   '..aghjffghhijfggffehddca.',
   '.ahjfgghhijfgffehhddedca.',
   'ahifghhjfggffehhdddeecba.',
   'aehhhjfffgehhdddeefefcba.',
   'adeeeehhhdddeeffffgeecba.',
   'abddddeeeffffeeekkeecba..',
   'acbeefgffeeekkeecccbbaa..',
   '.abeeeffekkedcccbbbaa....',
   '..ackkeedcccbbbaa........',
   '...abcccbbbaa............',
   '....abbaa................',
   '.....a...................'
  ]
 ]
}
function bakedDish(x,y,k,scale){
 const [colors,rows]=bakedPixels[k]
 const w=rows[0].length,h=rows.length
 const X=round(x-w*scale/2),Y=round(y-(h-1)*scale)
 const width=max(1,round(w*scale)),height=max(1,round(h*scale))
 for(let j=0;j<height;j++){
  const row=rows[min(h-1,floor((j+.5)*h/height))]
  for(let i=0;i<width;i++){
   const tone=colors[row[min(w-1,floor((i+.5)*w/width))]]
   if(tone)dot(X+i,Y+j,tone)
  }
 }
}
function snack(x,y,k,s=1,t=0){
 let e=(a,b,r,h,c,o)=>E(x+a*s,y+b*s,r*s,h*s,c,o),r=(a,b,w,h,c)=>R(x+a*s,y+b*s,max(1,w*s),max(1,h*s),c),b=(a,d,w,h,c,o,n)=>box(round(x+a*s),round(y+d*s),round(w*s),round(h*s),c,o,round(n*s)),l=(a,d,X,Y,c)=>ln(x+a*s,y+d*s,x+X*s,y+Y*s,c)
 if(uncut[k]){
  const [rim,middle,pale]=({sliceTomato:['c94235','fa7462','ffe7a1'],sliceCarrot:['d57124','ffae38','ffde73'],sliceSquash:['33794b','c2e580','fffec9'],sliceApple:['df5144','fff3cb','fffcdf'],slicePear:['99b049','fff4cb','fffdde'],sliceToast:['b57742','ffe6b8','fffad7']})[k]
  for(let i=2;i>=0;i--){
   let a=(i-1)*6,d=-3-i*3
   if(k==='sliceToast'){b(a-6,d-6,13,8,rim,'864b2a',2);b(a-5,d-6,11,6,middle,rim,2);r(a-3,d-5,6,1,pale);continue}
   e(a,d,7,4,rim,'8c5632');e(a,d-2,7,4,middle,rim);r(a-4,d-3,2,1,pale);r(a+1,d-4,2,1,pale)
   if(k==='sliceTomato'){e(a,d-2,3,2,'f05d43');r(a-2,d-2,2,1,pale);r(a+1,d-2,2,1,pale)}
   else e(a,d-2,1,1,k==='sliceApple'||k==='slicePear'?'a46c43':pale)
  }
 }else if(k==='tomato'){
 e(0,-8,11,9,'d55037','904329');e(-1,-10,10,8,'f4724e')
 e(-3,-10,6,6,'ff8765');r(-6,-13,3,3,'fff4cd')
 for(let i of [-1,1]){l(0,-17,i*6,-15,'416d48');l(0,-18,i*5,-16,'76a948');l(0,-17,3*i,-13,'588756')}
 r(0,-20,2,4,'508352')
 }else if(k==='carrot'){
 for(let i=0;i<17;i++){let x=-7+i*.67,y=-1-i*.82,d=1+floor(i*.31)
 e(x,y,d,d*.73,'af6030');e(x-.15,y-.3,d-.8,d*.67,'ff943c')}
 for(let i=0;i<3;i++){l(-3+3*i,-5-3*i,-1+3*i,-4-3*i,'d97126');r(-5+3*i,-6-3*i,2,1,'ffdc85')}
 for(let j=0;j<3;j++){l(5,-15,4+j*4,-22+j*2,'3e7e52');e(4+j*4,-21+j*2,2,3,'68aa5a','497c49')}
 }else if(k==='squash'){
 for(let i=0;i<6;i++)e(-6+i*2.5,-4-i*2.3,5,5,'42784c')
 for(let i=0;i<6;i++)e(-6+i*2.5,-4-i*2.3,4,4,'89c361')
 l(-8,-5,3,-16,'dcf593');l(-6,-3,7,-15,'558943');l(-3,-3,9,-13,'6ca34f');l(7,-16,9,-19,'51753b')
 }else if(['rounds','greens','coins','apples','pears'].includes(k)){
 const [skin,flesh,light]=({rounds:['cc5136','ff8a66','ffe4a1'],greens:['427d49','c7e382','fffac1'],coins:['cc7230','ffb747','ffe57b'],apples:['da654b','ffdd91','fff4bd'],pears:['9a9b3a','ffeaab','fff8ce']})[k]
 for(const [a,y] of [[-6,-5],[4,-8],[5,-2]]){
  e(a,y,7,4,skin,'8c5632');e(a,y-1,6,3,flesh,skin);l(a-3,y-2,a+3,y,light);l(a+3,y-2,a-2,y,light);e(a,y-1,1,1,'e99542')
 }
 }else if(k==='grilled'||k==='roll'){
 if(k==='roll'){e(0,-7,13,8,'bd6a38','85442c');e(0,-10,12,7,'e99b47');e(-1,-11,10,5,'f8b660')
 for(let i of [-6,0,6]){l(i+1,-16,i-2,-10,'bd6f33');l(i+2,-16,i-1,-10,'fff1b6')}}
 else{b(-10,-13,21,13,'bd702f','7a4c28',3);e(0,-12,11,5,'ecad55','93542d');b(-8,-13,17,11,'ffcd66',null,1)
 for(let i of [-5,0,5])l(i,-12,i-3,-5,'c87832');b(1,-10,6,4,'fff7aa','e9b443',1)}
 }else if(k==='tart'){
 e(0,-4,11,5,'be7239','8e5130');b(-10,-10,21,7,'e29747',null,2)
 for(let i=-8;i<10;i+=4)r(i,-8,2,6,'c67833')
 e(0,-10,12,6,'ffcc66','93582d');e(0,-10,10,5,'ffaf2e','d58935')
 e(-2,-11,7,3,'ffdc5e');r(-5,-12,4,2,'fff7af');r(4,-10,2,1,'b66a2b')
 }else if(Object.prototype.hasOwnProperty.call(bakedPixels,k)){
  bakedDish(x,y,k,s)
 }else if(k==='roast'){
 for(let i=-1;i<2;i++){
  b(i*6-3,-14+i,6,14,'df802e','98542f',2);r(i*6-2,-12+i,2,8,'ffb446')
  for(let j=0;j<2;j++)l(i*6-2,-9+4*j,i*6+1,-8+4*j,'b25f2e')
  e(i*6,-14+i,2,2,'7fa84b')
 }
 }else if(k==='pancake'){
 for(let y of [-4,-8,-12]){e(0,y,12,5,'a05f36','874e2c');e(0,y-2,12,5,'efb056','bc6b2c');e(0,y-2,10,4,'ffc569')}
 r(-7,-13,3,8,'bc662a');b(-4,-18,8,6,'fff29c','d29746',1)
 }else if(k==='cake'||k==='orangeCake'){
 let a=k==='cake'
 e(0,-4,11,4,'d28643','9e633c');b(-11,-14,23,11,'f8bd69','995931',1)
 r(-10,-9,20,3,'fff2c0');e(0,-14,11,5,'fff5cf','af6d3d');e(-1,-15,10,4,'fffde5')
 for(let i of [-8,-3,3,8])e(i,-12,3,3,'fff4d7')
 e(0,-18,4,4,a?'ec6854':'ffbc45',a?'b34435':'e68227');r(-2,-20,2,2,'fff7d7');e(3,-22,3,1,'6b9850')
 }else if(k==='apple'||k==='pear'){
 let p=k==='pear';e(0,-8,9,9,p?'c6d95e':'e95145',ink);e(-3,-12,6,6,p?'c0db65':'ff7351');e(4,-12,5,5,p?'d9ee72':'f97858');r(-5,-15,2,3,white);l(0,-15,-2,-21,ink);l(0,-15,-1,-20,ink);e(3,-19,4,2,'87b84d','477949');r(3,-20,3,1,'b9e868')
 }else if(k==='toast'){
 b(-9,-16,19,17,'d58945','874831',2);e(0,-16,11,6,'e29b50','924832');b(-7,-16,15,15,'ffe3a1',null,2);e(0,-15,9,5,'ffecb0');r(-5,-14,2,2,'efc683');r(4,-8,2,1,'eab77c')
 }else if(k==='egg'){e(0,-8,7,8,'debc93','8e644b');e(0,-11,6,8,'fff1d4','aa8063');e(-1,-8,6,7,'fff1d4');r(-3,-15,3,5,white);r(2,-6,2,1,'efcaaa')
 }else if(k==='fried'){e(0,-3,13,6,'fff4dd','a37143');e(4,-5,8,5,white);e(-2,-7,6,5,'ffb627','e67b23');r(-4,-10,4,2,'fff5a1')
 }else if(k==='milk'||k==='juice'||k==='water'||k==='glass'||k==='potion'){
 let p=k==='potion'?tinted({hue:currentHue()}):null,c=p?p[2]:k==='milk'?'fffbef':k==='juice'?'ffae31':'83dfea',d=p?p[1]:k==='milk'?'dedfca':k==='juice'?'e78131':'61b6cc'
 b(-8,-22,17,22,'cce5e4','528995',3);e(0,-21,8,2,'a9d8de','478897')
 if(k!=='glass'){b(-7,-16,15,15,d,null,2);r(-6,-16,11,14,c);e(0,-16,7,2,p?p[3]:mix(c,white,.43))}
 r(-6,-19,2,14,white);r(5,-10,1,5,white);r(-4,-22,9,1,white)
 if(k==='juice'){e(6,-19,4,4,'ffd75e','db8727');l(3,-21,8,-16,white);l(7,-22,5,-17,white)}
 }else if(k==='knife'){b(-3,-30,6,13,'a46641',ink,2);r(-1,-26,2,2,'ffc567');b(-3,-18,10,19,'a4c1c8','425666',2);r(3,-17,3,15,'edffff');r(0,-12,2,6,'c6e3e4')}
}
function envelope(x,y,s=1){
 let w=round(32*s),h=round(21*s);x-=round(w/2);y-=round(h/2);
 box(x,y,w,h,'fff6d7','896451',2)
 ln(x+1,y+h-2,x+w-1,y+2,'cd9c72');ln(x+w-2,y+h-2,x+1,y+2,'cd9c72')
 poly([[x+1,y+1],[x+w-2,y+1],[x+w/2,y+h*.63]],'fffbec','c89a72');E(x+w/2,y+h*.6,round(3*s),round(3*s),'ef7e68','ab563e')
}
function moldProfile(row,rx,depth){
 if(row<0||row>=depth)return [0,rx+1]
 const i=round(26*row/(depth-1))
 return [round(headEdge[i]*rx/17),i<7?round(earGap[i]*rx/17):0]
}
function mold(x,y,j,t,filled=false,ready=false,level=filled?1:0){
 x=round(x);y=round(y);
 // Same ear gap and rounded cheeks as the pet, seen from slightly above.
 const [ol,shade,main,shine,lit]=tinted(j);
 function shell(rx,top,depth,border,paint){
  const profile=row=>moldProfile(row,rx,depth)
  for(let row=0;row<depth;row++){
   const [side,gap]=profile(row),Y=y+top+row;
   const [prevSide,prevGap]=profile(row-1),[nextSide,nextGap]=profile(row+1);
   const inner=max(prevGap,nextGap,gap?gap+1:0),outer=min(prevSide,nextSide,side-1);
   for(let sign of [-1,1]){
    R(x+(sign<0?-side:gap),Y,side-gap+1,1,border);
    if(inner<=outer)R(x+(sign<0?-outer:inner),Y,outer-inner+1,1,paint)
   }
  }
 }
 // A continuous rounded silicone wall, with one pale lip.
 const body=(pts,c,o)=>poly(pts.map(([a,b])=>[x+a,y+b]),c,o);
 body([[-35,-21],[35,-21],[31,-8],[27,-4],[21,-2],[14,0],[-14,0],[-21,-2],[-27,-4],[-31,-8]],'7dbdc9','427482')
 body([[-33,-20],[29,-20],[25,-6],[20,-4],[14,-2],[-14,-2],[-22,-4],[-28,-7]],'a8dedd')
 body([[-30,-16],[-25,-15],[-23,-6],[-27,-8]],'d4f5e9')
 body([[21,-14],[30,-16],[27,-7],[20,-5]],'91ced0')
 R(x-17,y-8,4,2,'e3fff4');R(x-11,y-7,18,2,'c5f3e6')
 shell(36,-47,37,'497d89','daf6ed')
 shell(34,-45,33,'f5fffa','effff9')
 shell(29,-43,30,'568c9a','80b6bf')
 shell(26,-39,24,'9bced0','bfe3e0')
 R(x-19,y-34,5,1,'e2fbf2');R(x-22,y-32,3,2,'def7ef')
 R(x-14,y-19,10,1,'dafff4');R(x+16,y-22,4,1,'ddf8f1')
 if(ready){
  shadow(x,y-20,23,5,'588c93',.34);
  jelly(x-.5,y-15,{hue:j.hue,blink:t%4000<160,squash:.16*sin(t/310)},1.55);
 }else if(level>0){
  let f=cap(level),s=Math.sqrt(f),r=round(26*s);
  if(f<.76){
   E(x,y-25,r,round(10*s),main,shade);E(x-2,y-25,max(1,r-4),round(6*s),shine)
  }else{
   let q=(f-.76)/.24;
   shell(round(24+3*q),-34-round(7*q),20+round(7*q),shade,main)
   E(x-1,y-23,17,5,mix(shine,main,.41));
   if(q>.55){R(x+13,y-38,5,2,lit);R(x-18,y-37,4,1,shine)}
   R(x-21,y-29,5,2,white);R(x-23,y-27,2,2,lit);
   R(x+18,y-23,3,2,lit);R(x-13,y-18,12,1,shine)
  }
 }
}

function glassSpot(atTap){return atTap?[164,169]:[142,125]}
function drinkingGlass(x,y,level=0,s=1){
 // Bright open lip, clear sides, visibly rising waterline.
 const px=(a,b,c,d,color)=>R(x+round(a*s),y+round(b*s),max(1,round(c*s)),max(1,round(d*s)),color)
 const oval=(a,b,w,h,col,edge)=>E(x+a*s,y+b*s,w*s,h*s,col,edge)
 const rim='457e88'
 oval(0,-2,8,3,'bcdfdc',rim)
 px(-8,-19,17,18,rim);px(-7,-19,15,17,'d8f2ec')
 px(-5,-18,10,17,'e8f4df');px(4,-18,3,17,'b7deda')
 oval(0,-2,7,2,'a3d3d8');oval(0,-3,6,1,'eefef7')
 if(level>0){
  const h=round(12*level)
  px(-7,-h-3,14,h+1,'61bfd7')
  px(-5,-h-2,10,h+1,'72def2')
  oval(0,-3,7,2,'66c9df');oval(-1,-3,5,1,'86e2ee')
  oval(0,-3-h,7,2,'adf5f6','72ceee')
  px(-3,-4-h,5,1,white)
 }
 oval(0,-20,8,3,'b4dce0',rim)
 oval(0,-20,7,2,'edfffc');oval(0,-20,5,1,'98c8c8')
 px(-5,-18,2,10,'ffffff');px(-5,-6,2,2,'ffffff');px(5,-12,1,7,'ecfffd')
 px(-4,-22,6,1,'fffef0');px(-3,-1,7,1,'e8fcf5')
}
