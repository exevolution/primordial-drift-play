// Two original 32-bar scores. A row contains bass, four voiced chord tones,
// then a short melodic answer. Both the acoustic and adaptive parts read it.
const voices=['pad','keys','melody','drums','bass','guitar','peril']
const themes=[
 {name:'Sunlit Drift',bpm:72,beats:4,names:['Air pad','Felt piano','Plucked harp','Brush drums','Round bass','Nylon guitar','Tremolo strings'],
  form:[0,1,2,3,4,5,6,7, 0,5,1,3,4,6,2,7, 4,1,5,6,4,1,3,7, 0,1,2,3,4,5,7,0],
  chords:[
   [38,57,61,64,66, 76,81,78,73], // Dmaj9
   [35,54,57,62,64, 73,74,78,76],
   [31,55,59,62,69, 71,74,81,79],
   [33,52,57,62,64, 76,74,69,76],
   [40,55,59,62,66, 71,78,76,74],
   [42,54,57,61,64, 69,73,76,81],
   [31,54,59,62,69, 79,78,74,71],
   [33,55,59,61,64, 76,71,73,69]
  ]},
 {name:'Into the Deep',bpm:62,beats:4,names:['Abyss pad','Glass bells','Breath flute','Frame drums','Sub bass','Echo guitar','Bowed glass'],
  form:[0,1,2,3,0,4,5,6, 0,3,2,7,4,1,5,6, 2,7,4,1,2,5,3,6, 0,1,2,3,4,5,6,0],
  chords:[
   [33,52,55,59,60, 69,71,76,72], // Am9
   [29,48,52,57,60, 69,64,67,72],
   [36,52,55,59,62, 71,74,79,76],
   [31,50,55,57,59, 74,71,69,67],
   [38,53,57,60,64, 65,69,76,74],
   [29,48,52,55,57, 72,67,64,69],
   [40,52,57,59,62, 71,69,64,71],
   [35,50,55,59,62, 67,71,74,79]
  ]}
]
function arrangement(id,bar,play){
 const song=themes[id],deep=id===1,b=bar%song.form.length
 const [root,a,m,h,k,...line]=song.chords[song.form[b]]
 const part=Math.floor(b/8),answer=b%2,bridge=part===2,cadence=b%8===7
 const velocity=bridge?.81:part===3?.93:1
 // Staggered voicing and overlapping releases carry the water bed through bar lines.
 ;[a,m,h,k].forEach((pitch,j)=>play('pad',deep?'swell':'pad',.045*j,pitch,3.92,.056*velocity,[-.52,.24,-.18,.54][j]))
 const keys=deep?[h+12,a+12,k+12]:[root+24,m,h,k+12]
 const times=deep?[.25,1.75,3.25]:[0,.62,1.48,2.75]
 keys.forEach((pitch,j)=>{
  if(j===2&&answer||cadence&&j>1)return
  play('keys',deep?'glass':'piano',times[j],pitch,deep?2.56:2.18,(deep?.075:.119)*velocity*(1-.11*j),-.26+j*.09)
 })
 const rhythm=deep?[[.7,1.42],[2.5,1.3]]:answer?[[.5,.88],[1.5,1.2],[3,1.5]]:[[.22,1.35],[1.75,.62],[2.5,.77],[3.3,.83]]
 rhythm.forEach(([at,d],j)=>{
  if(cadence&&j>0)return
  const index=(j+(bridge?2:answer?1:0)+(deep&&part===1?1:0))%4
  play('melody',deep?'flute':'harp',at,line[index]-(bridge?12:0),cadence?2.65:d,(deep?.082:.125)*velocity*(j===0?1:.8),.24)
 })
 for(const at of deep?[0,2.5]:[0,1.75,2.5])play('drums','drum',at,root+6,.74,at===0?.125:.075,-.07)
 for(const at of deep?[1.5,3.5]:[.5,1,2.25,3,3.5])play('drums','rim',at,0,.36,at%1?.029:.052,.26)
 play('bass','bass',0,root,deep?2.7:1.78,.12,0)
 play('bass','bass',deep?3:2.5,answer?root+7:root+12,1,.082,0)
 const riff=answer?[k,h,m,a]:[a,h,m,k]
 riff.forEach((pitch,j)=>play('guitar','nylonGuitar',[.36,1.25,2,3.25][j],pitch+(deep?0:12),1.14,j===2?.095:.071,-.39))
 for(let j=0;j<8;j++)play('peril',deep?'crystal':'tremolo',j*.5,j%4===3?h+12:k+12,.44,j%2?.048:.073,.12)
}
function setList(seed){
 const random=rng(seed),order=themes.map((_,i)=>i)
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 return order
}

const instruments={
 piano:[[1,.48,.23,.115,.05,.034,.018],.009,.53,0],
 nylonGuitar:[[1,.58,.36,.17,.25,.1,.069,.031],.012,.29,0],
 tremolo:[[1,.65,.48,.23,.2,.14,.09,.075],.085,.18,4],
 crystal:[[1,.06,.33,.05,.18,.018],.081,.29,3],
 pad:    [[1,.39,.19,.09,.062,.038],.78,1.45,8],
 swell:  [[1,.52,.24,.06],.41,.93,4],
 flute:  [[1,.17,.11,.045,.045,.02],.106,.42,3],
 horn:   [[.65,1,.89,.67,.52,.33,.29,.19,.16,.105,.068,.034],.085,.27,6],
 bass:   [[1,.66,.47,.41,.21,.14,.08,.04],.046,.23,5],
 harp:   [[1,.52,.23,.22,.09,.1,.04],.008,.38,0],
 glass:  [[1,.18,.31,.12,.09,.07],.013,.7,0],
}
const hz=midi=>440*2**((midi-69)/12)
function createMixer(ac){
 const gain=(out,value=1)=>{
  const g=ac.createGain();g.gain.value=value;g.connect(out);return g
 }
 const limit=ac.createDynamicsCompressor()
 limit.threshold.value=-13;limit.knee.value=9;limit.ratio.value=5
 limit.attack.value=.004;limit.release.value=.22
 limit.connect(ac.destination)
 const master=gain(limit),music=gain(master),fx=gain(master)
 // Separate wet returns keep each volume control effective on sustained tails.
 const R=rng(7718),rate=ac.sampleRate
 const noise=ac.createBuffer(1,rate*2,rate)
 const wave=noise.getChannelData(0)
 for(let i=0;i<wave.length;i++)wave[i]=R()*2-1
 const impulse=ac.createBuffer(2,Math.floor(rate*2.3),rate)
 for(let channel=0;channel<2;channel++){
  const a=impulse.getChannelData(channel)
  let previous=0
  for(let i=Math.floor(rate*.024);i<a.length;i++){
   previous=.68*previous+.32*(2*R()-1)
   a[i]=previous*(1-i/a.length)**4
  }
 }
 const room=ac.createConvolver()
 room.buffer=impulse
 room.connect(gain(music,.6))
 const hall=gain(music,.91)
 hall.connect(room)
 const echo=ac.createDelay()
 echo.delayTime.value=.246
 echo.connect(gain(hall,.28))
 const reflect=gain(fx,.12),slap=ac.createDelay()
 slap.delayTime.value=.087;slap.connect(reflect)
 const effects=gain(fx);effects.connect(slap)
 const waves=new Map()
 function route(bus,pan){
  if(!pan||!ac.createStereoPanner)return bus
  const node=ac.createStereoPanner()
  node.pan.value=pan;node.connect(bus);return node
 }
 function noiseHit(bus,t,duration,volume,filterType,freq,end,attack=.003,pan=0){
  const src=ac.createBufferSource(),filter=ac.createBiquadFilter()
  src.buffer=noise;src.loop=true;filter.type=filterType
  filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(end,t+duration)
  const g=gain(route(bus,pan),0)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+attack)
  g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  src.connect(filter).connect(g);src.start(t,R());src.stop(t+duration+.01)
 }
 function glide(bus,t,from,to,duration,volume,pan=0,type='sine'){
  const o=ac.createOscillator(),g=gain(route(bus,pan),0)
  o.type=type;o.frequency.setValueAtTime(from,t)
  o.frequency.exponentialRampToValueAtTime(to,t+duration)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.007)
  g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  o.connect(g);o.start(t);o.stop(t+duration+.01)
 }
 function note(bus,kind,t,pitch,d,volume,pan=0){
  if(kind==='wash'||kind==='crash'||kind==='rim'){
   const wash=kind==='wash',rim=kind==='rim'
   noiseHit(bus,t,d,volume,wash?'lowpass':rim?'bandpass':'highpass',
    wash?370:rim?2900:5300,wash?1400:rim?610:9300,wash?d*.82:.005,pan)
   if(rim)glide(bus,t,212,119,.16,volume*.58,pan)
   return
  }
  if(kind==='bubble'){
   glide(bus,t,hz(pitch)*.78,hz(pitch)*2.2,d,volume,pan)
   return
  }
  if(kind==='sonar'){
   glide(bus,t,hz(pitch),hz(pitch)*.989,d,volume,pan)
   glide(bus,t+.42,hz(pitch)*.99,hz(pitch)*.971,d,volume*.46,-pan)
   return
  }
  if(kind==='timpani'){
   const f=hz(pitch)
   glide(bus,t,f*.9,f*.67,d,volume,pan)
   glide(bus,t,f*1.59,f*1.45,d*.71,volume*.53,-.29)
   noiseHit(bus,t,.31,volume,'lowpass',3700,230,.008,.25)
   return
  }
  if(kind==='drum'){
   const base=hz(pitch)
   glide(bus,t,base*1.76,base,d*.91,volume,pan)
   glide(bus,t,base*2.26,base*1.52,d*.72,volume*.54,pan,'triangle')
   noiseHit(bus,t,.18,volume*.79,'lowpass',1900,150,.004,pan)
   return
  }
  const [partials,on,off,spread]=instruments[kind],pluck=!spread
  if(!waves.has(kind)){
   const imag=Float32Array.from([0,...partials])
   waves.set(kind,ac.createPeriodicWave(new Float32Array(imag.length),imag))
  }
  const attack=Math.min(on,d*.42),g=gain(route(bus,pan),0)
  g.gain.setValueAtTime(0,t)
  g.gain.linearRampToValueAtTime(volume,t+attack)
  if(pluck||kind==='string'){
   g.gain.exponentialRampToValueAtTime(volume*(kind==='pulse'?.13:.032),t+d)
  }else{
   g.gain.linearRampToValueAtTime(volume*.78,t+d*.62)
   g.gain.linearRampToValueAtTime(volume*.68,t+d)
  }
  g.gain.exponentialRampToValueAtTime(.0001,t+d+off)
  let input=g
  if(kind==='horn'||kind==='bow'||kind==='string'||kind.endsWith('Guitar')){
   const tone=ac.createBiquadFilter()
   tone.type='lowpass';tone.Q.value=.34
   const cutoff=kind==='horn'?2450:3900
   tone.frequency.setValueAtTime(cutoff*.28,t)
   tone.frequency.exponentialRampToValueAtTime(cutoff,t+attack*1.26)
   tone.frequency.exponentialRampToValueAtTime(cutoff*.52,t+d)
   tone.connect(g);input=tone
  }
  const voices=spread?2:1
  for(let v=0;v<voices;v++){
   const o=ac.createOscillator(),shift=(v?1:-1)*spread
   o.setPeriodicWave(waves.get(kind));o.frequency.value=hz(pitch)
   const start=t+(v?.009:0)
   if(d>.29&&spread){
    const bend=new Float32Array(Math.ceil(d*32)+1),speed=4.4+R()*1.15
    for(let i=0;i<bend.length;i++){
     const s=d*i/(bend.length-1)
     bend[i]=shift+Math.min(s*2,1)*Math.sin(s*speed*2*Math.PI)*(kind==='whale'?22:5)
      -(kind==='whale'?180:kind==='horn'?32:9)*Math.exp(-s*22)
    }
    o.detune.setValueCurveAtTime(bend,start,d)
   }else o.detune.value=shift
   o.connect(spread?gain(input,.64):input)
   o.start(start);o.stop(t+d+off+.02)
  }
  if(kind==='glass'||kind==='metal')glide(bus,t,hz(pitch)*2.704,hz(pitch)*2.697,Math.min(.9,d),volume*.23,pan)
 }
 // Track gain is upstream of both sends, so a fading voice cannot feed a new echo.
 function track(id,level=1){
  const out=gain(hall,level)
  out.layers=Object.fromEntries(voices.map(key=>[key,gain(out,0)]))
  out.connect(echo)
  return out
 }
 function bar(bus,id,index,start,offset=0){
  const beat=60/themes[id].bpm
  arrangement(id,index,(key,kind,at,pitch,length,level,pan)=>{
   const delay=beat*at-offset,remaining=beat*length+Math.min(0,delay)
   if(remaining<.06||delay<0&&key==='drums')return
   note(bus.layers[key],kind,start+Math.max(0,delay),pitch,remaining,delay<0?level*.65:level,pan)
  })
 }
 function cue(name,param=0,t=ac.currentTime+.008){
  const tone=(a,b,d,v,delay=0,pan=0)=>glide(effects,t+delay,a,b,d,v,pan)
  const ripple=(pitches,v=.16,pace=.067)=>{
   pitches.forEach((p,i)=>note(effects,'glass',t+pace*i,p,.29,v*(1-i*.09),(i-1)*.12))
  }
  const air=(duration,amount,from,to)=>noiseHit(effects,t,duration,amount,'bandpass',from,to,.013)
  switch(name){
   case 'tap':tone(430,710,.095,.115);tone(955,1220,.083,.045,.018);break
   case 'back':tone(585,282,.127,.127);break
   case 'select':tone(315,712,.132,.154);note(effects,'harp',t+.02,72,.22,.12);air(.114,.086,2600,910);break
   case 'target':tone(710,536,.095,.107);tone(1090,1100,.145,.058);break
   case 'route':ripple([67,74],.133);tone(240,600,.19,.093);break
   case 'travel':{
    const travel=param/1000
    // Rising pitch sweeps trace small air bubbles. A larger pair surfaces on arrival.
    const bubble=(at,hz,size,level,pan)=>{
     tone(hz,hz*2.25,size,level,at,pan)
     tone(hz*1.95,hz*3.9,size*.58,level*.18,at+.006,pan)
    }
    bubble(0,245,.105,.12,-.22)
    bubble(travel*.31,350,.083,.10,-.1)
    bubble(travel*.63,465,.075,.09,.06)
    if(travel>.3)bubble(travel*.82,560,.064,.075,.15)
    bubble(travel,185,.185,.17,.21)
    bubble(travel+.115,380,.12,.085,.24)
    break
   }
   case 'enter':air(.51,.19,1500,260);tone(192,80,.55,.19);ripple([62,69,72],.095);break
   case 'buy':ripple([76,83,88],.12,.054);tone(560,1300,.13,.076,.065);break
   case 'turn':air(.33,.23,2400,340);tone(240,110,.32,.17);break
   case 'deal':air(.16,.109,870,3700);tone(182,392,.12,.063);break
   case 'error':tone(180,134,.18,.123);tone(194,137,.18,.083,.051);break
   case 'cast':air(.28,.21,350,3600);tone(param?140:202,param?62:570,.21,.094);break
   case 'impact':
    if(!param){ripple([69,76],.118,.04);break}
    tone(172,48,.38,.32);tone(111,68,.21,.17)
    air(.15+Math.min(.16,param/180),.34,2300,117);break
   case 'guard':ripple([62,69,74],.146,.049);break
   case 'power':ripple([65,72,76,81],.136);break
   case 'feed':for(let i=0;i<4;i++)tone(138+i*62,397+i*167,.22,.092,i*.06);break
   case 'reward':ripple([69,76,81],.135,.092);break
   case 'rare':ripple([62,69,74,77,81,88],.168,.089);break
   case 'win':ripple([53,60,65,69,72,77],.202,.13);note(effects,'horn',t,53,1.52,.18);break
   case 'loss':air(1,.13,770,82);tone(196,62,1.5,.2);tone(293,93,1.52,.131,.083);break
  }
 }
 return {master,music,fx,track,bar,cue}
}

// Schedule one bar at a time against the audio clock. Nothing runs on the
// animation loop, and no sound is made until a browser gesture unlocks audio.
const soundtrack=(()=>{
 let ac,mix,active,timer,scene=0,preview=null,paused=false
 let playlist=themes.map((_,i)=>i),runKey=null,position=0,returnTime=0,pauseTime=0
 const lastCue=new Map(),current=()=>preview??scene
 const defaults=()=>Object.fromEntries(voices.map((key,i)=>[key,i<3]))
 const layers=defaults(),test=defaults()
 function mixLayers(){
  if(!active)return
  const state=preview===null?layers:test
  for(const key of voices){
   const param=active.bus.layers[key].gain
   param.setTargetAtTime(state[key]?1:0,ac.currentTime,preview===null?.135:.062)
  }
 }
 function adjust(values){
  if(!Object.keys(values).some(k=>layers[k]!==values[k]))return
  Object.assign(layers,values)
  if(preview===null)mixLayers()
 }
 // Only forecasts and defeated enemies can contribute beyond their current HP.
 const tier=(hp,max)=>hp*4<=max?2:hp*2<=max?1:0
 const prior=new WeakMap()
 function health(run,foe,healed=false){
  const peril=run.hp*4<run.max
  if(!layers.drums)return adjust({peril})
  let level=0
  for(const e of run.group){
   const actual=tier(e.eh,e.em)
   // Returning from zero is a new life, not a living foe's heal.
   const before=prior.get(e)
   if(e.eh<=0||before<=0)e.soundPeak=2
   if(e.eh>0&&(healed&&e===foe||before>0&&before<e.eh))delete e.soundPeak
   prior.set(e,e.eh)
   level=Math.max(level,actual,e.soundPeak||0)
  }
  adjust({peril,bass:level>=1,guitar:level>=2})
 }
 function forecast(run,plan){
  const hp=run.group.map(e=>e.eh)
  for(const {target:i,hpLoss} of plan){
   if(i<0||!run.group[i])continue
   const e=run.group[i],next=tier(hp[i]-=hpLoss,e.em)
   if(next>Math.max(e.soundPeak||0,tier(e.eh,e.em)))e.soundPeak=next
  }
  if(layers.drums)health(run)
 }
 function leave(){adjust({drums:false,bass:false,guitar:false})}
 function visit(view,run,floor){
  if(!run||['menu','retired','won','lost'].includes(view)){
   leave();adjust({peril:false});runKey=null
   return
  }
  const key=run.runID+'/'+floor
  if(runKey!==key){
   playlist=setList((run.runID^run.seed^Math.imul(floor+1,7919))>>>0)
   position=playlist.indexOf(scene);runKey=key
  }
  if(view!=='fight')leave()
  else adjust({drums:true})
  health(run)
 }
 function duration(id){return themes[id].beats*60/themes[id].bpm}
 function elapsed(){
  if(paused)return pauseTime
  if(!active)return 0
  return Math.max(0,ac.currentTime-active.origin)%(themes[active.id].form.length*duration(active.id))
 }
 function schedule(){
  if(!active||ac.state!=='running'||document.hidden)return
  const now=ac.currentTime
  if(active.next>now+.42)return
  if(active.bar===themes[active.id].form.length){
   active.bar=0
   if(preview===null){
    position=(position+1)%playlist.length
    scene=playlist[position]
    active.id=scene
    if(document.getElementById('listening'))updateTracks()
   }
   active.origin=active.next
  }
  // Late callbacks seek into the current measure instead of advancing the clock.
  const step=duration(active.id),at=Math.max(active.next,now+.012)
  mix.bar(active.bus,active.id,active.bar,at,at-active.next)
  active.next+=step;active.bar++
 }
 function sync(offset=0){
  if(!mix)return
  const now=ac.currentTime
  if(active){
   const old=active.bus
   old.gain.setTargetAtTime(0,now,.034)
   setTimeout(()=>old.disconnect(),380)
   active=null
  }
  clearInterval(timer)
  if(paused)return
  const id=current(),bus=mix.track(id,0),step=duration(id)
  const bar=Math.floor(offset/step),origin=now+.025-offset
  active={bus,id,bar,origin,next:origin+bar*step}
  mixLayers()
  bus.gain.setTargetAtTime(1,now,.064)
  schedule()
  timer=setInterval(schedule,90)
 }
 function audition(id){
  if(preview===id)return
  const old=current(),time=elapsed()
  if(preview===null){
   returnTime=time
   Object.assign(test,defaults())
  }
  preview=id
  if(id===null)Object.assign(test,defaults())
  const restart=old!==current()||paused
  paused=false
  if(restart)sync(id===null?returnTime:0)
  else mixLayers()
 }
 function testVoice(key,on){
  if(preview===null)audition(scene)
  if(voices.includes(key)){test[key]=on;mixLayers()}
 }
 function transport(play){
  if(preview===null)audition(scene)
  if(play!==paused)return
  if(!play)pauseTime=elapsed()
  paused=!play
  sync(pauseTime)
 }
 function levels(){
  if(!mix)return
  const now=ac.currentTime
  mix.master.gain.setTargetAtTime(muted?0:.91,now,.012)
  mix.music.gain.setTargetAtTime((profile.music??55)/100,now,profile.music===0?.006:.03)
  mix.fx.gain.setTargetAtTime((profile.effects??75)/100,now,profile.effects===0?.006:.025)
 }
 function wake(){
  if(muted||document.hidden)return
  try{
   if(!ac){
    const Context=window.AudioContext||window.webkitAudioContext
    if(!Context)return
    ac=new Context()
    mix=createMixer(ac)
    ac.onstatechange=schedule
    levels();sync()
   }
   if(ac.state!=='running')ac.resume().catch(()=>{})
  }catch{
   // Sound is optional in embedded browsers without full Web Audio support.
   if(!mix){ac?.close().catch(()=>{});ac=null}
  }
 }
 function pause(){
  if(ac&&ac.state!=='closed')ac.suspend().catch(()=>{})
 }
 function resume(){
  if(ac)wake()
 }
 function play(name,param){
  if(!mix||muted||profile.effects===0||document.hidden)return
  const now=ac.currentTime
  // A single area attack can trigger five visual hits on the same frame.
  if(now-(lastCue.get(name)??-1)<.044)return
  lastCue.set(name,now)
  mix.cue(name,param)
 }
 return {wake,pause,resume,levels,play,visit,health,forecast,leave,elapsed,
  layers:()=>({...layers}),audition,current,preview:()=>preview,testVoice,transport,
  test:()=>({...test}),paused:()=>paused}
})()
function sound(name,param){soundtrack.play(name,param)}
