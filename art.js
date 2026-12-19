const $=s=>document.querySelector(s), tau=Math.PI*2, {sin,cos,PI}=Math;
function rng(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function orb(c,x,y,r,color,edge='#00000000',hot=0){
 if(r<=0)return
 let g=c.createRadialGradient(x-r*hot,y-r*hot,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,edge);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function path(c,points,color,w=1,fill=''){
 c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
 if(fill){c.fillStyle=fill;c.fill()}if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
}
function portrait(c,id,col){
 if(id>=3)return creature(c,id-3,col)
 const rand=rng(id+711),a=id%5,h=col
 c.save();c.translate(300,225);c.lineCap='round'
 orb(c,0,0,266,h+'42')
 c.rotate(-.32)
 const polar=(p,r=1)=>{let k=(a==0?1+.18*cos(5*p+1)+.08*sin(8*p):a==2?1+.047*sin(p*12):1+.035*sin(p*9))*r;
 return [k*cos(p)*[158,173,151,166,145][a],k*sin(p)*[143,100,147,120,132][a]]}
 const ring=r=>Array.from({length:241},(_,i)=>polar(i*tau/240,r))
 function strand(p,len,width,wave){
 let v=polar(p),pts=[v]
 for(let j=1;j<=48;j++){let t=j/48,b=sin(t*7+p*4)*wave*t**.55;pts.push([v[0]+len*t*cos(p)-b*sin(p),v[1]+len*t*sin(p)+b*cos(p)])}
 path(c,pts,h+'51',width+3);path(c,pts,h+'d9',width);let [x,y]=pts.at(-1);orb(c,x,y,width*1.8,'white',h)
 }
 if(a===1)for(let i=0;i<6;i++)strand(PI+(i-3)*.14,105,1+rand()*3,46)
 for(let i=0;i<125;i++)if(a!=0)strand(i*tau/125,a===2?(i%4?18:42)+rand()*18:12+rand()*13,rand()*2+1,a===2?11:6)
 c.shadowColor=h;c.shadowBlur=24;path(c,ring(1),h,6,'#08172b');c.shadowBlur=0
 c.save();c.clip();orb(c,0,0,190,h+'20',h+'b5')
 for(let i=0;i<13;i++)path(c,ring(.8+rand()*.22),h+'57',1.6)
 for(let i=0;i<550;i++){
 let [x,y]=polar(rand()*tau,Math.sqrt(rand())*.99),r=rand()**4*11+1
 orb(c,x,y,r,rand()<.46?'#f4ffffaa':h+'fe',h+'13',.24)
 if(r>8){orb(c,x,y,r*.6,'#07122eb0',h+'75');orb(c,x-r*.25,y-r*.3,r*.27,'white')}
 }
 for(let i=0;i<9;i++){let [x,y]=polar(i*2.4,.55+rand()*.21);c.save();c.translate(x,y);c.rotate(rand()*5);c.scale(1,.5);orb(c,0,0,26,'#040e24',h);path(c,Array.from({length:32},(_,j)=>[j-16,sin(j*.61)*11]),h,2);c.restore()}
 const nucleus=(x,y,r)=>{orb(c,x,y,r*1.4,h+'96');orb(c,x,y,r,'#1a0e37','#090c29');orb(c,x,y,r*.97,'#130e38',h,.16);for(let i=0;i<70;i++){let p=rand()*tau,d=rand()*r*.86;orb(c,x+cos(p)*d,y+sin(p)*d,rand()*7+2,h+'ae')}
 orb(c,x-r*.17,y-r*.16,r*.5,'#ffffff',h);orb(c,x-r*.22,y-r*.22,r*.19,'white')}
 nucleus(18,-4,51);if(a==2)nucleus(-57,45,28)
 c.restore();path(c,ring(.97),'#ffffffb3',2);path(c,ring(1.015),h+'aa',2)
 for(let i=0;i<90;i++){let [x,y]=polar(rand()*tau,1+rand()*.56);orb(c,x,y,rand()*5,h)}
 c.restore()
}
// Keep static artwork across battle renders without retaining old DOM nodes.
const portraits=new Map(),cardImages=new Map()
function paintCached(el,cache,limit,key,w,h,draw){
 let image=cache.get(key)
 if(!image){
  image=document.createElement('canvas')
  image.width=w;image.height=h
  draw(image.getContext('2d'))
  if(cache.size>=limit)cache.delete(cache.keys().next().value)
 }else cache.delete(key)
 cache.set(key,image)
 el.width=w;el.height=h
 el.getContext('2d').drawImage(image,0,0)
}
function paint(){
 document.querySelectorAll('.cell').forEach(el=>{
  const {id,color}=el.dataset
  paintCached(el,portraits,8,id+':'+color,600,450,c=>portrait(c,+id,color))
 })
 paintCards()
}
function background(){
 let el=$('#water'),c=el.getContext('2d'),w=el.width=innerWidth*1.25,H=el.height=innerHeight*1.25,R=rng(419)
 c.fillStyle='#020914';c.fillRect(0,0,w,H);orb(c,w*.48,-H*.15,w*.68,'#135258','#07152900')
 for(let i=0;i<25;i++){let x=w*R();path(c,[[x,0],[x+R()*110,0],[x-w*.25,H]],'',0,'#76ffff05')}
 for(let i=0;i<1700;i++){let x=w*R(),y=H*R(),r=R()**6*4+.6;orb(c,x,y,r*2,R()>.5?'#6cfff885':'#ffecad66')}
 for(let i=0;i<48;i++){let x=R()*w,y=R()*H,r=R()**3*H*.085+4;orb(c,x,y,r,'#0a273310','#66dfe123');orb(c,x-r*.45,y-r*.6,r*.2,'#deffff5c')}
 for(let side=0;side<2;side++){c.save();if(side){c.translate(w,0);c.scale(-1,1)}
 for(let i=0;i<75;i++){let x=R()**2*w*.27,l=H*(.14+R()*.65)*(1-x/(w*.28)),p=R()*6
 let pts=Array.from({length:80},(_,j)=>[x+sin(p+j*.055)*j*.81,H-l*j/79])
 path(c,pts,i%3?'#0d404453':'#23526f55',R()*9);orb(c,...pts[79],R()*15,'#70f7f7aa')}
 c.restore()}
}
window.addEventListener('resize',background);background()

function creature(c,id,h){
 let type=foes[id][1],R=rng(981+id),boss=encounterRank(id)==='Boss'
 c.save();c.translate(300,225);c.lineCap='round';c.lineJoin='round'
 orb(c,0,0,245,h+'42')
 if(boss)for(let j=0;j<3;j++){c.beginPath();c.arc(0,0,193+9*j,0,tau);c.strokeStyle=h+'62';c.lineWidth=j?1:3;c.stroke()}
 // Vary the outline, markings and posture even within one body family.
 const symmetry=5+id%7
 if(encounterRank(id)==='Elite'||boss){
  c.save()
  for(let j=0;j<symmetry;j++){
   c.rotate(tau/symmetry)
   path(c,[[-17,-152],[0,-210],[17,-152]],h+'a8',2,h+'3c')
   orb(c,0,-197,8,'#fff7cd',h+'22')
  }
  c.restore()
 }
 c.rotate(-.24+(id%6)*.068)
 c.scale(.92+.025*(id%5),.91+.03*(id%4))
 function pod(x,y,w,l,rot=0,shine=true){
  c.save();c.translate(x,y);c.rotate(rot);c.scale(1,l/w)
  orb(c,0,0,w,'#0c1023','#040f1f')
  orb(c,0,0,w,h+'26',h+'c9',.2)
  for(let i=0;i<2;i++){c.beginPath();c.arc(0,0,w*(1-i*.08),0,tau);c.strokeStyle=i?'#ffffff8a':h;c.lineWidth=i?1:2.5;c.stroke()}
  for(let i=0;i<Math.min(95,w*.9);i++){let a=R()*tau,b=Math.sqrt(R())*w*.94;orb(c,b*cos(a),b*sin(a),R()*w*.09+1,h+'de')}
  if(shine)orb(c,-.33*w,-.45*w,w*.41,'#fffad694')
  c.restore()
 }
 function eye(x,y,r=24){
   orb(c,x,y,r*1.5,h);orb(c,x,y,r,'#fff6cc',h);orb(c,x-4,y,r*.64,'#05061b','#160f28');orb(c,x-8,y-r*.21,r*.27,'white')
 }
 function limb(x,y,dx,dy,thick=4,phase=0,amp=16){
   let points=Array.from({length:42},(_,i)=>{let p=i/41;return [x+dx*p+amp*sin(p*8+phase)*p,y+dy*p+amp*sin(p*6+phase)*p]})
   path(c,points,h+'61',thick*2);path(c,points,h,thick);path(c,points,'#ffffff8c',thick*.26)
   return points.at(-1)
 }
 if(type===12){
   for(let i=0;i<4;i++)for(let j of [-1,1]){
     let x=i*92-146,y=j*102;pod(x+10,y,37,54,-.32*j)
     for(let a=-1;a<=1;a++)path(c,[[x+a*12,y+j*35],[x-4+a*17,y+j*62],[x-22+a*15,y+j*67],[x-6+a*12,y+j*36]],'#ffe6ba',2,h)
   }
   for(let i=4;i>=0;i--)pod(-157+i*85,0,77,100+22*sin(i*.8))
   pod(-175,0,79,89);pod(-235,9,27,36);eye(-205,-32,17);eye(-205,39,17)
   for(let i=0;i<9;i++)pod(-124+i*37,0,17,44+14*sin(i),.18)
 }else if(type===5||type===2){
   for(let i=14;i>=0;i--){
    let x=-191+28*i,y=sin(i*.49)*68,w=62-2.5*i
    if(type===5)for(let k of [-1,1])limb(x,y,24,k*(w+42),4,i)
    pod(x,y,w,w+7)
   }
   eye(-211,-6,28)
 }else if(type===7||type===10){
   for(let i=-4;i<=4;i++){
     let t=type===7
     let [x,y]=limb(t?60:i*21,t?0:-48,t?-219:38,t?i*41:201+R()*61,t?10:4,i,25)
     if(t&&i%2===0){pod(x,y,44,33,.3*i);eye(x-17,y,14)}
   }
   if(type===7){pod(103,0,90,103);pod(164,0,47,76)}
   else{pod(0,-60,162,108);pod(0,-13,173,53);for(let i=-3;i<=3;i++)pod(i*39,-22,19,27)}
 }else if(type===8||type===6){
   for(let k of [-1,1])for(let j=0;j<7;j++)limb(48-j*24,k*39,100-j*27,k*(78+j*10),6,j,17)
   for(let i=5;i>=0;i--)pod(-85+52*i,0,61,113-13*i)
   if(type===6)for(let k of [-1,1]){pod(-135,k*89,71,67);eye(-140,k*89,34)}
   else{pod(-104,0,100,89);eye(-141,0,38)}
 }else if(type===11){
   for(let i=0;i<15;i++)limb(-70,20,-115+R()*88,132,5,i,39)
   for(let i=0;i<35;i++){let p=i*.35,r=155-i*4;pod(27+cos(p)*r,sin(p)*r,r*.41,r*.5,p)}
   eye(-105,46)
 }else if(type===3){
   for(let i=0;i<17;i++){let r=Math.sqrt(17-i)*37,p=i*2.399;pod(cos(p)*r,sin(p)*r,49,54);eye(cos(p)*r,sin(p)*r,16)}
 }else if(type===0||type===4){
   let count=type===0?40:22
   for(let i=0;i<count;i++){
     let p=tau*i/count,r=type===0?155:160+R()*55
     path(c,[[cos(p-.14)*77,sin(p-.14)*77],[cos(p)*r,sin(p)*r],[cos(p+.14)*77,sin(p+.14)*77]],h,2,h+'63')
   }
   pod(0,0,114,114);pod(0,0,78,78);eye(-13,0,43)
   for(let i=0;i<16;i++)pod(91*cos(i*PI/8),91*sin(i*PI/8),9,11)
 }else{
   c.restore();portrait(c,type===9?0:1,h);return
 }
 c.restore()
}
