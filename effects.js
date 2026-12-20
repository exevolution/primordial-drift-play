let fast=false,audio,muted=false,motion=true,meshes,animations=[],ticker=0
const fx=$('#fx'),ctx=fx.getContext('2d')
function sound(freq,duration=.25,vol=.18,to=.42,type='triangle',delay=0){
 if(muted)return
 try{
   audio??=new AudioContext()
   if(audio.state==='suspended')audio.resume()
   let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay
   o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*to,t+duration)
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
   o.connect(g).connect(audio.destination);o.start(t);o.stop(t+duration+.01)
 }catch{}
}
function impact(d){
 if(!d){sound(650,.3,.16,1.4);sound(970,.38,.09,1.4,'sine',.05);return}
 sound(168,.29,.4,.22,'sine');sound(95,.44,.27,.3);sound(490,.075,.12,.13,'sawtooth')
 if(muted||!audio)return
 let t=audio.currentTime,L=.11+Math.min(.25,d/200),b=audio.createBuffer(1,Math.ceil(audio.sampleRate*L),audio.sampleRate),a=b.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*(1-i/a.length)**4
 let src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
 src.buffer=b;filter.type='lowpass';filter.frequency.value=2600;filter.frequency.exponentialRampToValueAtTime(140,t+L)
 gain.gain.value=.3;src.connect(filter).connect(gain).connect(audio.destination);src.start()
}
function flash(text){
 let el=document.createElement('div');el.className='flash';el.textContent=text;document.body.append(el);setTimeout(()=>el.remove(),1500)
}
const profiles=[
 [[-1,0],[-.57,.29],[-.15,.22],[1.37,0]],
 [[-.3,0],[-.2,.62],[0,1],[.17,.96],[.43,.58],[.54,0]],
 [[-.99,0],[-.7,.38],[-.21,.23],[.2,.58],[.65,.44],[1,0]],
 [[-1.28,0],[-.36,.36],[0,.55],[.26,.36],[1.4,0]],
 [[-.9,0],[-.64,.58],[0,.89],[.67,.57],[.9,0]],
 [[-.85,0],[-.44,.73],[.14,.85],[.7,.39],[1,0]],
 [[-.3,0],[-.2,.61],[0,1.17],[.2,.61],[.3,0]]
]
meshes=profiles.map((profile,m)=>profile.flatMap(([x,r])=>Array.from({length:16},(_,i)=>{
 let p=i*PI/8,k=r*((m===3||m===6)&&i%2?.48:1)
 return [x,k*cos(p),k*sin(p)]
})))
native('mesh').then(list=>{if(list?.length===7){meshes=list;cardImages.clear()}})
// Software renderer. Rotate in model space, project with a perspective camera and shade both faces.
function model(c,m,x,y,size,col,roll,yaw,angle){
 const cr=cos(roll),sr=sin(roll),cy=cos(yaw),sy=sin(yaw),ca=cos(angle),sa=sin(angle)
 let points=meshes[m].map(([a,b,d])=>{
  let Y=b*cr-d*sr,Z=b*sr+d*cr
  let X=a*cy+Z*sy,z=Z*cy-a*sy
  let f=size*5/(5-z)
  return [X,Y,z,x+(X*ca-Y*sa)*f,y+(X*sa+Y*ca)*f]
 })
 let faces=[]
 function tri(a,b,d){
   let A=points[a],B=points[b],C=points[d]
   let u=B[0]-A[0],v=B[1]-A[1],w=B[2]-A[2],p=C[0]-A[0],q=C[1]-A[1],r=C[2]-A[2]
   let nx=v*r-w*q,ny=w*p-u*r,nz=u*q-v*p,l=Math.hypot(nx,ny,nz)
   if(l<.0001)return
   let light=(nx*.29-ny*.64+nz*.69)/l*Math.sign(nz)
   faces.push([A[2]+B[2]+C[2],A,B,C,light])
 }
 for(let i=0;i<points.length-16;i++){let j=i%16===15?i-15:i+1;tri(i,j,i+16);tri(j,j+16,i+16)}
 const rgb=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16))
 c.lineWidth=.75
 for(const [,A,B,C,k] of faces.sort((a,b)=>a[0]-b[0])){
   const diffuse=.5+.48*k,shine=Math.max(0,k)**9*152
   let shade=rgb.map(v=>Math.round(Math.min(255,v*diffuse+shine)))
   c.fillStyle=c.strokeStyle='rgb('+shade.join(',')+')'
   c.beginPath();c.moveTo(A[3],A[4]);c.lineTo(B[3],B[4]);c.lineTo(C[3],C[4]);c.closePath();c.fill();c.stroke()
 }
}
function paintCards(){
 document.querySelectorAll('canvas.art').forEach(el=>{
  const m=+el.dataset.model,id=+el.dataset.id,h=getComputedStyle(el).getPropertyValue('--h').trim()||'#52eaff'
  const tier=el.closest('[data-tier]')?.dataset.tier
  paintCached(el,cardImages,32,[m,id,h,tier].join(':'),360,200,c=>drawCardArt(c,m,id,h,tier))
 })
}
function drawCardArt(c,m,id,h,tier){
  const gene=tier?genes[base(id)]:null
  const R=rng(base(id)+75)
  orb(c,180,100,150,h+'49')
  for(let j=0;j<65;j++)orb(c,R()*360,200*R(),R()*5,h+'bb')
  c.save();c.translate(180,100);c.rotate(-.42)
  for(let i=0;i<3;i++){c.beginPath();c.ellipse(0,0,118-i*10,40+i*14,.05*base(id),0,tau);c.strokeStyle=h+'65';c.lineWidth=1.5;c.stroke()}
  c.restore()
  let angle=-.42+sin(base(id))*.22
  if(tier==='Rare'||tier==='Uncommon'){
    const rare=tier==='Rare',metal=rare?'#ffda82':'#78c7ff'
    c.save();c.translate(180,100);c.scale(1.5,1)
    for(let i=0;i<72;i++){
      const long=i%9===0,inner=rare?75:80,outer=long?97:inner+4+R()*9
      c.rotate(tau/72)
      path(c,[[inner,0],[outer,0]],metal+(long?'ef':'75'),long?2.2:1)
      if(rare&&long)orb(c,outer-1,0,5,'#fffbe0',metal+'00')
    }
    c.restore()
  }
  // The two versions share a silhouette. Upgrades add a small gold corona.
  if(tier&&upgraded(id)){
   c.save();c.translate(180,100)
   for(let i=0;i<12;i++){c.rotate(tau/12);path(c,[[125,0],[136,0]],'#ffda8b',2)}
   c.restore()
  }
  if(gene)return drawEmblem(c,gene,m,h,angle)
  if(m===3)for(let j of [-1,1])model(c,0,170+j*13,100+j*39,50,h,.5,.4,angle+.17*j)
  model(c,m,180,100,78,h,.45+base(id)*.29,[1,6].includes(m)?1.09:.33,angle)
  orb(c,164,81,22,'#ffffffb5')
}
// Radial organisms, light rays and branching cilia give each suite a
// distinct outline. Use the base gene seed so an upgrade stays recognizable.
function drawEmblem(c,gene,m,h,angle){
 const {kind,type,id,effects}=gene
 const roll=rng(Math.imul(641+id,2654435761))
 const palette=[
  ['#50ffe0','#84cfff','#a1ffa1','#ffab80'],
  ['#ffc34d','#ff8d9c','#fdfca6','#79f6ff'],
  ['#ee86ff','#9384ff','#ff77b0','#78f2e9']
 ][kind]
 const accent=palette[Math.floor(roll()*palette.length)]
 const sides=3+Math.floor(roll()*6),power=type==='Power'
 c.save();c.translate(180,100);c.rotate(angle+roll()*.5)
 const radius=45+roll()*19
 if(power||effects.area||effects.mist){
  const points=[]
  for(let i=0;i<sides*2;i++){
   const a=tau*i/(sides*2),l=i%2?radius*.55:88
   points.push([cos(a)*l,sin(a)*l])
  }
  points.push(points[0])
  path(c,points,accent+'d9',2,accent+'38')
 }
 if(kind===0){
  // Buds and flexible, tapering lobes.
  for(let i=0;i<sides;i++){
   const reach=radius+roll()*25,r=10+roll()*14
   c.rotate(tau/sides)
   path(c,[[0,-r],[reach,-r*.4],[reach,r*.4],[0,r]],h+'80',2,h+'42')
   orb(c,reach,0,r,'#092437',accent+'bb',.24)
   orb(c,reach+r*.25,-r*.35,r*.54,'#ffffff',accent+'00')
  }
 }else if(kind===1){
  for(let i=0;i<sides*2;i++){
   c.rotate(tau/(sides*2))
   const l=radius+roll()*31
   path(c,[[20,0],[l*.72,-7],[l,0],[l*.65,7],[20,0]],accent,1.8,accent+(i%2?'44':'ab'))
   if(i%2)orb(c,l,0,8,'#fffce3',accent+'00')
  }
 }else{
  const winding=roll()>.5?-1:1
  for(let i=0;i<sides+3;i++){
   c.rotate(tau/(sides+3))
   const reach=radius+roll()*27,curve=winding*(10+roll()*25)
   c.beginPath();c.moveTo(15,0);c.bezierCurveTo(50,curve,reach,-curve,reach,12)
   c.strokeStyle=accent;c.lineWidth=2+roll()*3;c.stroke()
   orb(c,reach,12,5+roll()*6,'#fff7fc',accent+'60')
  }
 }
 c.restore()
 const shapes=type==='Attack'?[0,3,6]:type==='Skill'?[1,2,5]:[4,5,6]
 const core=roll()<.34?m:shapes[Math.floor(roll()*shapes.length)]
 const size=power?49:effects.block?62:58
 model(c,core,180,100,size,h,.45+id*.29,[1,6].includes(core)?1.09:.33,angle)
 if(effects.hits>1)for(const side of [-1,1])model(c,0,180+side*23,100+side*39,40,h,.5,.4,angle+.17*side)
 if(power){
  orb(c,180,100,29,'#0a1632',accent+'b8')
  orb(c,176,95,16,'white',accent)
 }
 orb(c,163,83,15,'#ffffffde')
}
function clearEffects(){
 if(!ticker&&!animations.length)return
 cancelAnimationFrame(ticker);ticker=0;animations.length=0
 ctx.clearRect(0,0,fx.width,fx.height)
}
function effect(m,d,toEnemy,label,incoming=false,hits=1,index=S.target){
 const els=[$('.hero .cell'),$('.foe[data-foe="'+index+'"] .cell')]
 if(!els[1]||!els[0])return
 const center=el=>{let b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]}
 let [x,y]=center(els[+toEnemy]),[ox,oy]=center(els[+incoming]),attack=incoming?!!d||label==="Blocked":toEnemy
 let col=incoming?'#ff8a71':m===1?'#84dfff':unit()[1]
 const rate=fast?2:1
 let t=performance.now()+(incoming?index*65/rate:0),size=Math.min(innerHeight*.108,innerWidth*.076)
 let count=motion?Math.min(105,18+Math.round(d*2)):3
 let sparks=Array.from({length:count},()=>{
  const r=Math.random()*tau,l=Math.random()*size*2.2
  return [l*cos(r),l*sin(r),Math.random()*4+2]
 })
 if(incoming&&!attack){x=ox;y=oy}
 animations.push({rate,t,x,y,ox,oy,size,m,d,col,label,sparks,attack,incoming,hits})
 let target=incoming&&attack?0:incoming||toEnemy?1:0
 requestAnimationFrame(()=>{
   let cells=[$('.hero .cell'),$('.foe[data-foe="'+index+'"] .cell')]
   if(!motion||!cells[1]||!cells[0])return
   if(attack)cells[+incoming].animate([{}, {translate:(incoming?'7%':'-7%')+' 0',scale:'.93 1.08'}, {translate:(incoming?'-21%':'21%')+' 0',scale:'1.2 .83'},{}],{duration:430/rate,easing:'ease-out'})
   cells[target].animate(attack?[{}, {filter:'brightness(2.6) saturate(.5)',translate:(incoming?'-10%':'10%')+' 0',scale:'.8 1.18'}, {scale:'1.08 .95'},{}]:[{}, {filter:'brightness(1.55) drop-shadow(0 0 16px '+col+')',scale:'1.16'},{}],{duration:380/rate,delay:270/rate})
 })
 if(attack){
  sound(incoming?136:245,.24,.1,incoming?.43:2.7,'sawtooth')
  for(let j=1;j<Math.min(6,hits);j++)sound(280+j*29,.125,.12,.19,'triangle',.31+.066*j)
 }else if(m===1){
  sound(300,.45,.1,1.01,'sine');sound(606,.5,.06,1.02,'sine',.05)
 }else for(let j=0;j<3;j++)sound([392,494,659][j],.21,.09,1.5,'sine',j*.069)
 if(!ticker)ticker=requestAnimationFrame(frame)
}
function frame(t){
 if(fx.width!==innerWidth||fx.height!==innerHeight){fx.width=innerWidth;fx.height=innerHeight}
 ctx.clearRect(0,0,fx.width,fx.height)
 animations=animations.filter(f=>{
   let {x,y,ox,oy,size,m,d,col,label,sparks,attack,incoming}=f
   let a=(t-f.t)*f.rate/1000,u=Math.min(1,a/.31),p=(a-.31)/.65
   if(a<0)return true
   if(p>1)return false
   if(p<.25){
     let X=ox+(x-ox)*u*u,Y=oy+(y-oy)*u*u-size*sin(u*PI)*.68
     let s=size*(attack?.83:1.38)*Math.min(1,u*4)*Math.min(1,1-4*p)
     ctx.save();ctx.globalAlpha=motion?1:.65
     orb(ctx,X,Y,2*s,col+'ac')
     let count=attack?Math.min(f.hits,5):1
     for(let j=0;j<count;j++){
      let r=j-(count-1)*.5
      model(ctx,m,X-Math.abs(r)*s*.45,Y+r*s*.74,s/Math.sqrt(count),col,5*u+j,(attack?.4:1.15)+.45*sin(u*6),attack?(incoming?PI:0)+.42*(u-.5)+r*.16:u*2)
     }
     ctx.restore()
   }
   if(p>=0){
    if(!f.hit){f.hit=true;impact(d)
     let j=Math.min(24,Math.pow(d,.72)*1.33)
     if(motion&&j)root.animate(Array.from({length:9},(_,i)=>({transform:'translate('+cos(i*2.8)*j*(1-i/8)+'px,'+sin(i*2)*j*(1-i/8)+'px)'})),(175+4*j)/f.rate)
    }
    ctx.save();ctx.globalAlpha=1-p
    orb(ctx,x,y,size*(1.35+p),col+'8d')
    const spread=p**.58,fall=55*p*p,edge=col+'50'
    for(let [dx,dy,k] of sparks)orb(ctx,x+dx*spread,y+dy*spread+fall,k,'white',edge)
    ctx.beginPath();ctx.arc(x,y,size*(.5+1.3*p),0,tau);ctx.lineWidth=5*(1-p);ctx.strokeStyle=col;ctx.stroke()
    ctx.fillStyle='#fff7dc';ctx.font='bold '+Math.round(Math.min(56,size*.4+d*.3))+'px Georgia';ctx.textAlign='center';ctx.shadowColor='#020711';ctx.shadowBlur=7
    ctx.fillText(label,x,y-size*(.25+p));ctx.restore()
   }
   return true
 })
 ticker=animations.length?requestAnimationFrame(frame):0
}

function castCard(i){
 if(!motion)return
 let el=document.querySelectorAll('.hand .card')[i];if(!el)return
 let b=el.getBoundingClientRect(),clone=el.cloneNode(true)
 clone.classList.remove('raised');clone.removeAttribute('data-gene');clone.querySelector('canvas').getContext('2d').drawImage(el.querySelector('canvas'),0,0)
 Object.assign(clone.style,{position:'fixed',left:b.x+'px',top:b.y+'px',width:b.width+'px',height:b.height+'px',pointerEvents:'none',zIndex:4})
 document.body.append(clone)
 clone.animate([{}, {transform:'translateY(-20vh) scale(.58) rotate(9deg)',opacity:0,filter:'brightness(3)'}],fast?130:260).onfinish=()=>clone.remove()
}
function deal(){
 if(!motion)return
 document.querySelectorAll('.hand .card').forEach((el,i)=>{
   el.animate([{transform:'translate(-12vw,20vh) rotate(-18deg)',opacity:0},{}],{duration:fast?145:290,delay:(fast?22:45)*i,fill:'backwards',easing:'ease-out'})
   sound(215+i*60,.09,.023,.65,'triangle',.045*i)
 })
}
function consume(){
 const [hunter,prey]=document.querySelectorAll('.arena .cell')
 if(!hunter||!prey)return
 let a=hunter.getBoundingClientRect(),b=prey.getBoundingClientRect()
 for(let j=0;j<6;j++)sound(108+j*46,.33,.125,1.92,'sine',.4+j*.078)
 if(!motion||fast)return
 prey.animate([{}, {filter:'brightness(2.2)',scale:'.68'}, {scale:'.08',translate:(a.x-b.x)+'px 0',rotate:'180deg',opacity:0}],{delay:300,duration:600,fill:'forwards'})
 hunter.animate([{}, {scale:'1.3',filter:'brightness(2)'},{}],{delay:680,duration:390})
 for(let i=0;i<27;i++){
   let bit=document.createElement('i')
   bit.className='bit';bit.style.left=b.x+b.width/2+'px';bit.style.top=b.y+b.height/2+'px';document.body.append(bit)
   bit.animate([{scale:0},{translate:(Math.random()-.5)*220+'px '+(Math.random()-.5)*300+'px',scale:1.4,offset:.26},{translate:a.x-b.x+'px 0',scale:.1}],{duration:490+Math.random()*170,delay:315,easing:'ease-in-out',fill:'both'}).onfinish=()=>bit.remove()
 }
}
