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
 if(el.paintedKey===key)return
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
 el.paintedKey=key
}
function paint(scope=document){
 scope.querySelectorAll('.cell').forEach(el=>{
  const {id,color}=el.dataset
  paintCached(el,portraits,8,id+':'+color,600,450,c=>portrait(c,+id,color))
 })
 paintCards(scope)
}
function surface(c,w,H){
 const R=rng(419)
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

// Each region has its own water, light, membrane and plankton colors.
const waterscapes=[
 ['#031727','#16818b','#75f5e1','#ffda80'],
 ['#021420','#126653','#53efc1','#b4e878'],
 ['#100f20','#843330','#ff8657','#ffd07b'],
 ['#080c22','#372e82','#9a91ff','#63eaff']
]
// The same three perspectives are populated with the local organisms.
// The first number is the light source. Each colony has x, y, radius.
const perspectives=[
 [.23,[.005,.83,.21],[.98,.54,.085],[.86,.035,.065]],
 [.77,[.99,.79,.2],[.05,.77,.063],[.012,.87,.043]],
 [.48,[.011,.54,.103],[.986,.22,.095],[.92,1,.083],[.14,.97,.076]]
]
function paintWater(el,view,z=0,angle=0){
 const width=el.clientWidth,height=el.clientHeight
 if(!width||!height)return
 const scale=Math.min(1.25,Math.sqrt(2400000/(width*height)))
 const w=Math.round(width*scale),h=Math.round(height*scale)
 const key=[view,z,angle,w,h].join(':')
 if(el.dataset.water===key)return
 if(el.width!==w||el.height!==h){el.width=w;el.height=h}
 const c=el.getContext('2d')
 c.save()
 if(view==='surface')surface(c,w,h)
 else soup(c,w,h,z,view==='fight',angle)
 c.restore()
 el.dataset.water=key
}
function soup(c,w,h,z,close,angle){
 const [water,light,glow,accent]=waterscapes[z],size=Math.min(w,h)
 const [source,...colonies]=perspectives[angle]
 const R=rng(2437+z*613+angle*127),sun=close?source:.47
 const brightness=close?1:.55
 c.fillStyle=water;c.fillRect(0,0,w,h)
 c.globalAlpha=brightness
 orb(c,w*sun,z===2?h*1.07:-h*.12,Math.max(w*.72,h*.82),light,water+'00')
 // Soft shafts from the shallows or rising columns of heat.
 c.save()
 if(z===2){c.translate(0,h);c.scale(1,-1)}
 for(let i=0;i<21;i++){
  const x=w*(sun+(R()-.5)*.83),dx=(x-sun*w)*.5+size*(.08+R()*.09),b=size*(.018+R()*.084)
  const shaft=c.createLinearGradient(0,0,0,h*(.25+.7*R()))
  shaft.addColorStop(0,glow+(close?'12':'0b'));shaft.addColorStop(1,glow+'00')
  path(c,[[x,0],[x+b,0],[x+dx+b*2,h],[x+dx,h]],'',0,shaft)
 }
 c.restore()
 // Suspended particles and out-of-focus vesicles, sparse at map scale.
 for(let i=0;i<(close?680:185);i++){
  const x=R()*w,y=R()*h,r=(.0007+R()**5*.006)*size
  orb(c,x,y,r*1.6,(R()>.25?glow:accent)+(close?'99':'6a'))
 }
 for(let i=0;i<(close?42:16);i++){
  const x=R()*w,y=R()*h,r=size*(.008+R()**3*(close?.064:.019))
  orb(c,x,y,r,water+'05',glow+'21')
  orb(c,x-r*.38,y-r*.55,r*.26,'#eaffff5c')
 }
 // One view looks through a chain of dividing cells, another across a current.
 if(close&&angle===1){
  for(let strand=0;strand<2;strand++){
   const r=size*(strand?.016:.034)
   for(let i=0;i<25;i++){
    const t=i/24,x=size*(.036+.26*t*t+.052*sin(t*7+strand)-strand*.08)
    const y=size*(.58-.67*t+strand*.09)
    c.globalAlpha=(strand?.28:.62)*(.68+.32*cos(t*14))
    orb(c,x,y,r*1.7,glow+'66');orb(c,x,y,r,water+'bf',glow+'a9')
    orb(c,x-r*.22,y+r*.08,r*.55,accent,accent+'20')
    orb(c,x+r*.32,y-r*.48,r*.22,'#effffe')
   }
  }
  c.globalAlpha=1
 }
 if(close&&angle===2){
  for(let i=0;i<26;i++){
   const offset=R(),wave=Array.from({length:98},(_,j)=>{
    const t=j/97
    return [w*t,h*(.19+.16*sin(t*6+offset*.76)-.14*t+.07*offset)]
   })
   path(c,wave,glow+'14',size*(.001+R()**4*.012))
   for(let j=0;j<8;j++){
    const [x,y]=wave[Math.floor(R()*wave.length)]
    orb(c,x,y+size*(R()-.5)*.06,size*.006,accent+'be')
   }
  }
 }
 // Distant water behind the arena and route lines stays low contrast.
 const veil=c.createLinearGradient(0,0,0,h)
 veil.addColorStop(0,'#02091314');veil.addColorStop(.4,close?'#02091396':'#020913ce')
 veil.addColorStop(.7,'#020913a6');veil.addColorStop(1,'#02091324')
 c.globalAlpha=1;c.fillStyle=veil;c.fillRect(0,0,w,h)
 c.lineCap='round'
 for(let side=0;side<2;side++){
  c.save()
  if(side){c.translate(w,0);c.scale(-1,1)}
  const tall=angle===2||side===angle
  const reach=h*(close?(tall?.84:.53):.23)
  const spread=size*(close?.32:.26)
  orb(c,0,h,spread*1.7,light+'be')
  for(let i=0;i<(close?26:13);i++){
   const x=R()**1.65*spread,y=reach*(.34+.66*R())*(1-x/spread*.72)
   const bend=R()*5,d=size*(.003+.007*R())
   const points=Array.from({length:49},(_,j)=>{
    const t=j/48
    return [x+size*t*(.04*sin(bend+t*5)+.045*t),h-y*t]
   })
   c.globalAlpha=brightness*(.14+.38*R())
   if(z===1){
    // Broad kelp blades, a fine midrib and chains of pearl-like spores.
    const edge=points.map(([a,b],j)=>[a+sin(j*PI/48)*d*2.7,b])
    path(c,points.concat(edge.reverse()),glow+'34',1,light)
    path(c,points,glow+'95',1.4)
   }else if(z===2){
    const [a,b]=points.at(-1)
    path(c,[[x-d*3,h],[a-d,b],[a+d,b],[x+d*3,h]],glow+'49',1,'#160e20')
    orb(c,a,b,d*6,glow+'cc')
    path(c,[[a-d,b],[a+d,b]],accent,d*.52)
    orb(c,a,b,d*1.5,accent)
    for(let j=0;j<12;j++){
     const t=R()
     orb(c,a+sin(10*t+bend)*t*size*.05,b-t*y*.7,d*R()*.85,accent)
    }
   }else{
    path(c,points,glow+'36',d)
    path(c,points,glow+'bf',size*.0016)
   }
   if(z!==2){
    const step=z===3?4:8
    for(let j=i%3?48:step;j<=48;j+=step){
     const [a,b]=points[j]
     orb(c,a,b,d*2.4,glow+'bf');orb(c,a,b,d*.64,accent,glow+'3c')
    }
   }
  }
  c.restore()
 }
 for(const [x,y,r] of (close?colonies:[[.045,.945,.051],[.97,.89,.032]])){
  c.save();c.translate(x*w,y*h);c.rotate(R()*tau)
  c.globalAlpha=close?.69:.35
  const radius=size*r
  colony(c,z,radius,glow,accent,R)
  c.globalAlpha*=.55
  for(let i=0;i<(close?5:2);i++){
   c.rotate(.54+R());c.save();c.translate(radius*(1.24+R()*.64),0)
   colony(c,z,radius*(.1+R()*.18),glow,accent,R)
   c.restore()
  }
  c.restore()
 }
}
// Magnified plankton. Keep the detailed structures near the viewport edges.
function colony(c,z,r,glow,accent,R){
 c.save()
 const color=z===0||z===2?accent:glow
 const ring=(s,tint,line)=>{c.beginPath();c.arc(0,0,s*r,0,tau);c.strokeStyle=tint;c.lineWidth=line;c.stroke()}
 orb(c,0,0,r*1.45,glow+'78')
 if(z===1||z===2)c.scale(1,z===1?.68:.56)
 orb(c,0,0,r,'#091526cc',color+'77',.14)
 ring(1,color+'bd',r*.012);ring(.96,'#ebffff66',r*.007)
 if(r<24){
  // Tiny satellites need only a membrane and a nucleus.
  orb(c,-.16*r,.08*r,r*.54,accent,glow+'15')
  c.restore()
  return
 }
 if(z===0){
  // Radial pores in a diatom's glass shell.
  for(let i=0;i<36;i++){
   c.rotate(tau/36)
   path(c,[[r*.31,0],[r*.94,0]],color+'aa',r*.009)
   for(let j=0;j<5;j++)orb(c,r*(.42+j*.115),r*.038,r*.034,accent)
  }
  ring(.71,color+'b5',r*.013);ring(.26,color,r*.022)
 }else if(z===3){
  // Silica skeletons suspended over the rift.
  for(let i=0;i<17;i++){
   c.rotate(tau/17)
   const tip=r*(1.12+.42*R())
   path(c,[[.63*r,-.13*r],[tip,0],[.63*r,.13*r]],glow+'d0',r*.011,glow+'24')
   orb(c,tip,0,r*.065,accent)
  }
  ring(.65,accent+'9f',r*.018)
 }else if(z===2){
  // A double coil running down the length of a heat-loving microbe.
  for(let j=0;j<2;j++){
   const coil=Array.from({length:81},(_,i)=>{
    const t=i/40-1
    return [t*r*.88,r*.46*sin(t*13+PI*j)*Math.sqrt(1-t*t)]
   })
   path(c,coil,glow+'71',r*.11);path(c,coil,accent+'db',r*.023)
   for(let i=4;i<80;i+=8){
    const [x,y]=coil[i]
    path(c,[[x,y],[x,0]],glow+'ce',r*.018)
    orb(c,x,y,r*.073,accent)
   }
  }
 }else{
  for(let i=0;i<16;i++){
   const x=(i-7.5)/9,y=.61*Math.sqrt(1-x*x)
   c.beginPath();c.moveTo(x*r,-y*r);c.quadraticCurveTo((x+.24)*r,0,x*r,y*r)
   c.strokeStyle=color+'9a';c.lineWidth=r*.035;c.stroke()
  }
 }
 for(let i=0;i<26;i++){
  const a=R()*tau,d=Math.sqrt(R())*r*.9
  orb(c,d*cos(a),d*sin(a),r*(.02+R()*.072),accent+'cc',glow+'0a')
 }
 orb(c,0,0,r*.35,glow+'b3');orb(c,0,0,r*.19,'#081128de',color+'be')
 orb(c,-r*.1,-r*.08,r*.078,'#edffff')
 c.restore()
}

function creature(c,id,h){
 let type=foes[id][1],R=rng(981+id),boss=encounterRank(id)==='Boss'
 c.save();c.translate(300,225);c.lineCap='round';c.lineJoin='round'
 orb(c,0,0,245,h+'42')
 if(id===4)for(const side of [-1,1]){
  path(c,[[-60,40*side],[-292,158*side],[-82,99*side]],'#624832',7,'#ffdc78')
  path(c,[[-76,65*side],[-292,158*side],[-60,40*side]],'#fff6c6',3,'#fffbe4')
 }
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
