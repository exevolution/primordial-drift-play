// Dott's scores use quarter-note beats, including the 3/4 waltz.
// Keys are stable across songs so a single bus per lane can span transitions.
const voices=['melody','pad','harp','keys','drums','pulse','bass','guitar','counter','peril']
const programs={
 0:['piano','Piano',.31],73:['flute','Flute',.205],11:['vibes','Vibraphone',.38],
 69:['englishHorn','English horn',.24],89:['pad','Water pad',.103],46:['harp','Harp',.23],
 4:['electric','Electric piano',.20],33:['finger','Finger bass',.114],27:['cleanGuitar','Clean guitar',.235],
 68:['oboe','Oboe',.215],44:['tremolo','Peril strings',.225]
}
const kit={36:['kick',.32],38:['snare',.22],42:['hat',.16],41:['tom',.27]}
const themes=scores.map(score=>{
 const {bpm,beatsPerBar:beats,loopBeats,title:name}=score
 const bars=Array.from({length:loopBeats/beats},()=>[])
 const names=[],stages={}
 for(const [i,[label,lane]] of Object.entries(score.lanes).entries()){
  const key=voices[i],program=programs[lane.preset]
  stages[key]=lane.stage
  names.push(lane.drum?'Drums':key==='pulse'?'Rhythmic pulse':key==='counter'?program[1]+' · Countermelody':program[1])
  for(const [on,pitch,d,velocity] of lane.notes){
   const bar=Math.floor(on/beats)
   const [kind,scale]=lane.drum?kit[pitch]:[program[0],program[2]]
   // The sustained flute carries farther than the double reed in the answering part.
   const trim=key==='counter'&&kind==='flute'?.57:1
   bars[bar].push([key,kind,on-bar*beats,pitch,d,trim*scale*lane.gain*velocity/127,lane.pan,velocity])
  }
 }
 return {name,bpm,beats,loopBeats,bars,names,stages}
})
function arrangement(id,index,play){
 for(const event of themes[id].bars[index])play(...event)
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
 cleanGuitar:[[1,.48,.27,.19,.11,.05,.04],.008,.145,0],
 electric:[[1,.105,.31,.018,.076],.006,.24,0],
 vibes:[[1,.014,.032,.29,.012,.015,.018,.055],.005,.42,0],
 englishHorn:[[.86,1,.62,.45,.29,.075,.041],.046,.145,1],
 oboe:[[.69,.75,1,.38,.54,.2,.09,.062],.037,.12,1],
 tremolo:[[1,.65,.48,.23,.2,.14,.09,.075],.105,.24,1],
 pad:[[1,.39,.19,.09,.062,.038],.38,.56,1],
 finger:[[1,.56,.24,.13,.052,.023],.013,.103,1],
 flute:  [[1,.17,.11,.045,.045,.02],.106,.42,3],
 horn:   [[.65,1,.89,.67,.52,.33,.29,.19,.16,.105,.068,.034],.085,.27,6],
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
  if(kind==='kick'||kind==='tom'){
   const kick=kind==='kick'
   glide(bus,t,kick?140:169,kick?43:91,d,volume,pan)
   noiseHit(bus,t,d*.5,volume*.43,'lowpass',1900,180,.002,pan)
   return
  }
  if(kind==='snare'||kind==='hat'){
   const hat=kind==='hat'
   noiseHit(bus,t,d,volume,hat?'highpass':'bandpass',hat?5750:3100,hat?8200:1100,.002,pan)
   if(!hat)glide(bus,t,225,145,d,volume*.64,pan)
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
  if(pluck){
   g.gain.exponentialRampToValueAtTime(volume*(kind==='vibes'?.29:.092),t+d)
  }else{
   g.gain.linearRampToValueAtTime(volume*.78,t+d*.62)
   g.gain.linearRampToValueAtTime(volume*.68,t+d)
  }
  g.gain.exponentialRampToValueAtTime(.0001,t+d+off)
  let input=g
  if(kind==='horn'||kind==='cleanGuitar'||kind==='finger'){
   const tone=ac.createBiquadFilter()
   tone.type='lowpass';tone.Q.value=.34
   const cutoff=kind==='horn'?2450:kind==='finger'?1150:3900
   tone.frequency.setValueAtTime(cutoff*.28,t)
   tone.frequency.exponentialRampToValueAtTime(cutoff,t+attack*1.26)
   tone.frequency.exponentialRampToValueAtTime(cutoff*.52,t+d)
   tone.connect(g);input=tone
  }
  const o=ac.createOscillator()
  o.setPeriodicWave(waves.get(kind));o.frequency.value=hz(pitch)
  if(kind==='tremolo'||kind==='vibes'){
   // Amplitude modulation only. The score owns pitch and onset.
   const trem=gain(input,.7),mod=ac.createOscillator(),depth=gain(trem.gain,kind==='tremolo'?.3:.085)
   o.connect(trem)
   mod.frequency.value=kind==='tremolo'?7.2:4.8
   mod.connect(depth);mod.start(t);mod.stop(t+d+off+.02)
  }else o.connect(input)
  o.start(t);o.stop(t+d+off+.02)
  if(kind==='glass')glide(bus,t,hz(pitch)*2.704,hz(pitch)*2.697,Math.min(.9,d),volume*.23,pan)
 }
 // Track gain is upstream of both sends, so a fading voice cannot feed a new echo.
 function track(id,level=1){
  const out=gain(hall,level)
  out.layers=Object.fromEntries(voices.map(key=>[key,gain(out,0)]))
  out.connect(echo)
  return out
 }
 function bar(bus,id,index,start,offset=0,seeking=false){
  const beat=60/themes[id].bpm
  const scheduleNote=(key,kind,at,pitch,length,level,pan)=>{
   const delay=beat*at-offset,remaining=beat*length+Math.min(0,delay)
   if(remaining<=.001||delay<0&&key==='drums')return
   note(bus.layers[key],kind,start+Math.max(0,delay),pitch,remaining,delay<0?level*.65:level,pan)
  }
  // Resume held notes crossing a bar line only when seeking into an existing bar.
  if(seeking&&index>0)arrangement(id,index-1,(key,kind,at,...args)=>scheduleNote(key,kind,at-themes[id].beats,...args))
  arrangement(id,index,scheduleNote)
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
   case 'fizzle':air(.24,.16,5600,690);tone(1080,240,.075,.045,.03);tone(720,120,.08,.04,.095);break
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
 const stage=(name,enabled)=>Object.fromEntries(voices.filter(key=>themes[scene].stages[key]===name).map(key=>[key,enabled]))
 const defaults=()=>Object.fromEntries(voices.map(key=>[key,themes[current()].stages[key]==='base']))
 const layers=defaults(),test=defaults()
 function mixLayers(){
  if(!active)return
  const state=preview===null?layers:test
  for(const key of voices){
   const param=active.bus.layers[key].gain
   param.setTargetAtTime(state[key]?1:0,ac.currentTime,60/themes[active.id].bpm*(preview===null?.16:.09))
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
  adjust({peril,...stage('half',level>=1),...stage('quarter',level>=2)})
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
 function leave(){adjust({...stage('combat',false),...stage('half',false),...stage('quarter',false)})}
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
  else adjust(stage('combat',true))
  health(run)
 }
 function duration(id){return themes[id].beats*60/themes[id].bpm}
 function elapsed(){
  if(paused)return pauseTime
  if(!active)return 0
  return Math.max(0,ac.currentTime-active.origin)%(themes[active.id].bars.length*duration(active.id))
 }
 function schedule(){
  if(!active||ac.state!=='running'||document.hidden)return
  const now=ac.currentTime
  if(active.next>now+.42)return
  if(active.bar===themes[active.id].bars.length){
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
  mix.bar(active.bus,active.id,active.bar,at,at-active.next,active.seeking)
  active.seeking=false
  active.bar++;active.next=active.origin+step*active.bar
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
  active={bus,id,bar,origin,next:origin+bar*step,seeking:offset>0}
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
