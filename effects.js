let fast=false,muted=false,motion=true,meshes,animations=[],ticker=0
const fx=$('#fx'),ctx=fx.getContext('2d')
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
function paintCards(scope=document){
 scope.querySelectorAll('canvas.art').forEach(el=>{
  const card=el.closest('[data-tier]')
  const m=+el.dataset.model,id=+el.dataset.id,h=card?.style.getPropertyValue('--h').trim()||getComputedStyle(el).getPropertyValue('--h').trim()||'#52eaff'
  const tier=card?.dataset.tier
  paintCached(el,cardImages,32,[m,id,h,tier].join(':'),360,200,c=>drawCardArt(c,m,id,h,tier))
 })
}
function drawUndertow(c,h){
 const R=rng(1759)
 c.save();c.translate(180,100);c.rotate(-.14);c.lineCap='round'
 orb(c,0,0,115,h+'55')
 // Threads of water spiral down into a dark central funnel.
 for(let i=0;i<52;i++){
  const angle=R()*tau,radius=66+R()*97
  const stream=Array.from({length:68},(_,j)=>{
   const r=radius*(1-j/78),a=angle+j*.079
   return [r*cos(a),.57*r*sin(a)]
  })
  path(c,stream,i%5?h+'3b':'#ddfffacc',.55+R()*1.5)
  orb(c,...stream[i],2+R()*4,'#fffbe1',h+'00')
 }
 orb(c,0,0,68,'#010818','#03273700')
 c.rotate(-.54)
 const helix=side=>Array.from({length:97},(_,i)=>[i*1.5-72,side*17*sin(i*.13)])
 const a=helix(1),b=helix(-1)
 for(let i=3;i<96;i+=6)path(c,[a[i],b[i]],'#ffde9bbd',2)
 for(const strand of [a,b]){
  path(c,strand,'#ffe39939',10);path(c,strand,'#ffdd94',3)
  for(let i=0;i<=96;i+=6)orb(c,...strand[i],4,'#fffdf2','#ffb54a44')
 }
 c.restore()
}
function drawCardArt(c,m,id,h,tier){
  if(!tier&&m===7)return drawUndertow(c,h)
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
  if(tier==='Curse'){
   // Distinct silhouettes for curses that share the same base model.
   if(id===curse.ballast){
    for(let j=0;j<4;j++)model(c,1,165+j*9,28+j*26,18,h,j,.7,0)
    model(c,4,195,135,62,h,.7,.4,.34)
    return
   }
   if(id===curse.husk){
    for(const side of [-1,1]){
     c.save();c.beginPath();c.rect(side<0?0:194,0,166,200);c.clip()
     model(c,1,180+side*14,100,75,h,.3,1,.23)
     c.restore()
    }
    return
   }
   if(id===curse.rupture){
    for(let i=0;i<12;i++){
     const t=i*tau/12
     path(c,[[180+42*cos(t),100+42*sin(t)],[180+98*cos(t),100+92*sin(t)]],h,4)
    }
    model(c,6,180,100,66,'#ffbb72',1,.3,.1)
    return
   }
  }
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
 clearClouds()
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
 const rate=fast?1:.5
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
 if(attack)sound('cast',incoming)
 else sound(m===1?'guard':'power')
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
    if(!f.hit){f.hit=true;if(attack)sound('impact',d)
     let j=Math.min(24,Math.pow(d,.72)*1.33)
     if(motion&&j)$('.arena')?.animate(Array.from({length:9},(_,i)=>({transform:'translate('+cos(i*2.8)*j*(1-i/8)+'px,'+sin(i*2)*j*(1-i/8)+'px)'})),(175+4*j)/f.rate)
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

// A faint sequence of soft silhouettes follows the same path as the sharp card.
function fly(el,frames,options){
 if(!motion||!el)return
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const r=el.getBoundingClientRect()
  for(const lag of [26,52,78]){
   const ghost=document.createElement('div')
   ghost.className='gene-wake';ghost.setAttribute('aria-hidden','true')
   Object.assign(ghost.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px',opacity:.2-lag*.0015})
   document.body.append(ghost)
   const path=frames.map(({opacity,...frame})=>frame)
   ghost.animate(path,{...options,fill:'none',delay:(options.delay||0)+lag})
   setTimeout(()=>ghost.remove(),(options.delay||0)+options.duration+lag+30)
   ghost.animate([{opacity:0},{opacity:.2-lag*.0015,offset:.3},{opacity:0}],{duration:options.duration,delay:(options.delay||0)+lag,fill:'both'})
  }
 }
 return el.animate(frames,options)
}
function vector(from,to){
 return (to.x+to.width/2-from.x-from.width/2)+'px '+(to.y+to.height/2-from.y-from.height/2)+'px'
}
function sendCard(el,to,ms,done){
 const dest=to.getBoundingClientRect(),from=el.getBoundingClientRect()
 fly(el,[{},{translate:vector(from,dest),scale:Math.min(.64,dest.width/from.width),opacity:.08}],{duration:ms,easing:'ease-in',fill:'forwards'})
 // Background tabs may suspend WAAPI finish callbacks. Keep the combat clock independent.
 setTimeout(done,ms)
}
function fromPile(el,pile,delay=0){
 const start=$(pile)?.getBoundingClientRect()
 if(start)el.arrival=fly(el,[{translate:vector(el.getBoundingClientRect(),start),scale:.25,rotate:'-12deg',opacity:.3},{}],{duration:fast?235:470,delay,fill:'backwards',easing:'ease-out'})
}
function deal(){
 sound('deal')
 if(!motion)return
 document.querySelectorAll('.hand .card').forEach((el,i)=>{
  if(S.hand[i]!==rinse)fromPile(el,'.rail .pile',(fast?32:64)*i)
 })
}
// Counts are presentation-only. The resolver has already committed the pile transfer.
const burning=new Set()
function visibleExhaust(){
 let count=pileIDs('banished').length
 for(const el of burning)if(el.encounter===S.group&&(el.gene!==rinse||S.banished.includes(rinse)))count--
 return Math.max(0,count)
}
function smolder(id,source,remaining=0){
 if(quietMotion())return
 const el=document.createElement('div'),ms=pace(540)
 el.encounter=S.group;el.gene=id
 el.className='in-transit smolder'
 el.setAttribute('aria-hidden','true')
 el.innerHTML=face(id,null)
 document.body.append(el);paintCards(el)
 const center=el.getBoundingClientRect()
 const start=source||$('.hand').getBoundingClientRect()
 const stack=burning.size%5
 burning.add(el)
 const count=$('[data-count="banished"]')
 if(count&&id!==rinse)count.textContent=Math.min(+count.textContent,visibleExhaust())
 el.animate([{translate:vector(center,start),scale:Math.min(1,start.width/center.width)},{translate:'0 0',rotate:(stack%2?-1:1)*stack*5+'deg'}],{duration:ms*.34,easing:'ease-out',fill:'forwards'})
 const card=el.firstElementChild
 const rim=document.createElement('div')
 rim.style.cssText='position:absolute;border-radius:.8em;box-shadow:inset 0 0 9px 2px #ffac38,0 0 9px #f54;border:1px solid #ffdb79'
 el.append(rim)
 rim.animate([{inset:'0%',opacity:0},{opacity:1,offset:.15},{inset:'50%',opacity:0}],{delay:ms*.34,duration:ms*.66,fill:'both',easing:'ease-in'})
 card.animate([0,12,27,41,50].map((edge,i)=>({
  clipPath:'inset('+edge+'% round '+i*6+'%)',
  filter:'sepia('+i/4+') brightness('+(1+.26*i)+')',
  boxShadow:'inset 0 0 '+(i*10)+'px '+i*3+'px #ff621d',
  opacity:i===4?0:1
 })),{delay:ms*.34,duration:ms*.66,fill:'forwards',easing:'ease-in'})
 for(let i=0;i<16;i++){
  const spark=document.createElement('i'),a=i*2.4
  const dx=Math.cos(a)*center.width*.45,dy=Math.sin(a)*center.height*.43
  el.append(spark)
  spark.animate([{translate:dx+'px '+dy+'px',opacity:0},{opacity:1,offset:.2},{translate:(dx*1.3)+'px '+(dy-35)+'px',opacity:0,scale:.25}],
   {delay:ms*(.31+i%4*.06),duration:ms*.49,fill:'both'})
 }
 setTimeout(()=>{if(el.isConnected)sound('fizzle')},ms*.33)
 setTimeout(()=>{
  el.remove();burning.delete(el)
  const counter=$('[data-count="banished"]')
  if(counter&&S?.group===el.encounter)counter.textContent=Math.max(0,visibleExhaust()-remaining)
 },ms)
}
function transferCard(id,mode,source,remaining=0){
 if(mode==='banished')return smolder(id,source,remaining)
 const el=document.createElement('div')
 el.className='in-transit';el.setAttribute('aria-hidden','true');el.innerHTML=face(id,null)
 document.body.append(el)
 const b=source||$('.hand').getBoundingClientRect()
 paintCards(el)
 el.style.left=(b.x+b.width/2-el.offsetWidth/2)+'px'
 el.style.top=(b.y+b.height/2-el.offsetHeight/2)+'px'
 sendCard(el,$('.rail .'+mode),fast?175:350,()=>el.remove())
}
function revealContaminations(deliveries,done){
 const grid=document.createElement('div'),moves=deliveries.flatMap(({id,qty,dest})=>Array.from({length:qty},()=>({id,dest})))
 grid.className='deliveries';grid.setAttribute('aria-hidden','true')
 grid.style.setProperty('--cols',Math.min(5,moves.length))
 grid.innerHTML=moves.map(m=>face(m.id,null)).join('')
 document.body.append(grid);paintCards(grid)
 const rinseCard=$('.hand [data-gene="'+rinse+'"]')
 if(rinseCard)rinseCard.style.visibility='hidden'
 grid.animate([{opacity:0,scale:.85},{}],fast?110:220)
 setTimeout(()=>{
  const finish=()=>{
   grid.remove()
   if(rinseCard)rinseCard.style.visibility=''
   for(const mode of ['pile','spent']){
    const count=$('[data-count="'+mode+'"]')
    if(count)count.textContent=pileIDs(mode).length
   }
   done()
  }
  if(!motion||!$('.rail .pile'))return finish()
  let remaining=moves.length
  Array.from(grid.children).forEach((el,i)=>{
   const {dest,id}=moves[i],target=dest===0?(id===rinse&&rinseCard||$('.hand')):$(dest===2?'.rail .spent':'.rail .pile')
   sendCard(el,target,fast?190:380,()=>{if(!--remaining)finish()})
  })
 },fast?365:730)
}
// Independent lifetimes, with one opacity ceiling per organism. No timers
// or completion callbacks on the combat queue.
const clouds=new Map()
function clearClouds(target){
 for(const [i,layer] of clouds){
  if(target!=null&&target!==i)continue
  layer.remove();clouds.delete(i)
 }
}
function positionCloud(layer){
 const r=layer.portrait.getBoundingClientRect()
 Object.assign(layer.style,{left:r.left+scrollX+'px',top:r.top+scrollY+'px',width:r.width+'px',height:r.height+'px'})
}
function refreshClouds(resized=false){
 for(const [i,layer] of clouds){
  if(!layer.portrait.isConnected||quietMotion()||!S?.hp||S.phase!=='fight'||i>=0&&!(S.group[i]?.eh>0))clearClouds(i)
  else if(resized)positionCloud(layer)
 }
}
window.addEventListener('resize',()=>refreshClouds(true))
function cloud(el,ev){
 if(quietMotion()||ev.amount<=0)return
 const i=ev.target,portrait=el.querySelector('.cell')||el
 let layer=clouds.get(i)
 if(!layer||layer.portrait!==portrait){
  clearClouds(i)
  layer=document.createElement('div')
  layer.className='toxic-haze';layer.setAttribute('aria-hidden','true')
  layer.portrait=portrait
  positionCloud(layer);document.body.append(layer);clouds.set(i,layer)
 }
 const fog=document.createElement('div'),strength=Math.min(1,ev.amount/12)
 const size=.48+.59*strength,opacity=.37+.58*strength
 fog.className='toxic-cloud'
 fog.style.rotate=(layer.childElementCount*65%180)+'deg'
 fog.style.setProperty('--density',strength)
 layer.append(fog)
 const animation=fog.animate([{scale:size*.58,opacity:0},{scale:size,opacity,offset:.07},
  {scale:size*1.05,opacity,offset:2000/2400},{scale:size*1.14,opacity:0,translate:'0 -8px'}],2400)
 animation.onfinish=()=>{
  fog.remove()
  if(!layer.childElementCount&&clouds.get(i)===layer)clearClouds(i)
 }
}
function toxinBadge(el,n){
 const row=el.querySelector('.icons')
 if(!row)return
 row.querySelector('[data-detail^="Toxin ·"]')?.remove()
 row.insertAdjacentHTML('afterbegin',toxinIcon(n))
}
function consume(){
 const [hunter,prey]=document.querySelectorAll('.arena .hero .cell,.arena [data-foe] .cell')
 if(!hunter||!prey)return
 let a=hunter.getBoundingClientRect(),b=prey.getBoundingClientRect()
 sound('feed')
 if(!motion)return
 const speed=fast?1:2
 prey.animate([{}, {filter:'brightness(2.2)',scale:'.68'}, {scale:'.08',translate:(a.x-b.x)+'px 0',rotate:'180deg',opacity:0}],{delay:300*speed,duration:600*speed,fill:'forwards'})
 hunter.animate([{}, {scale:'1.3',filter:'brightness(2)'},{}],{delay:680*speed,duration:390*speed})
 for(let i=0;i<27;i++){
   let bit=document.createElement('i')
   bit.className='bit';bit.style.left=b.x+b.width/2+'px';bit.style.top=b.y+b.height/2+'px';document.body.append(bit)
   bit.animate([{scale:0},{translate:(Math.random()-.5)*220+'px '+(Math.random()-.5)*300+'px',scale:1.4,offset:.26},{translate:a.x-b.x+'px 0',scale:.1}],{duration:(490+Math.random()*170)*speed,delay:315*speed,easing:'ease-in-out',fill:'both'}).onfinish=()=>bit.remove()
 }
}
