// Original score. Beats are quarters for the four water themes and eighths
// for battles. Each part plays a 32-bar form with a contrasting middle eight.
const themes=[
 {name:'Light Through Glass',place:'Sunlit Shallows',bpm:66,beats:4},
 {name:'Emerald Canopy',place:'Kelp Labyrinth',bpm:78,beats:3},
 {name:'Ember Bloom',place:'Thermal Vents',bpm:72,beats:4},
 {name:'Below the Light',place:'The Hadal Rift',bpm:54,beats:4},
 {name:'Lantern Hunt',place:'Normal combat',bpm:168,beats:6},
 {name:'The Coil Tightens',place:'Elite combat',bpm:204,beats:8},
 {name:'Crown of the Abyss',place:'Boss battle',bpm:232,beats:8}
]
// Bass, open fifth, two inner voices and a color tone, in MIDI pitches.
const harmony={
 D:[38,45,53,60,64], F:[41,48,57,64,67], B:[34,41,53,57,62],
 C:[36,43,52,55,62], G:[31,38,53,58,62], A:[33,40,52,55,61],
 a:[33,40,48,55,59], c:[36,43,51,58,62], E:[39,46,55,62,65],
 b:[34,41,50,53,60], g:[31,38,50,58,64], X:[37,44,53,60,65],
 d:[38,45,50,53,57], H:[31,38,50,55,59], S:[33,40,50,55,64]
}
const progressions=[
 'FCDBGFBCFCDBGbaCGaBFDBSCFCDBGFBC',
 'gCgFBCgDgCFDBGCDbcFBgDEBgCgFBCgD',
 'ccXcEcGHccbcXcGHXEbcGEGHccXcEcGH',
 'DDBSDEGADDGBEDSSBBGGccEADDGBEDSA',
 'DGDCBGSADEBCBGSAFCDGBGACDGDCBGSA',
 'ccXcEbGHccbcXcGHXEbGccGHccXcEbGH',
 'ddBCdFBAddBCdFBABCFdBGSAddBCdFGA'
]
// Entries in each phrase are [beat, pitch, held beats]. Rests leave room for tails.
const waterMelodies=[
 [
  [[.5,72,1.3],[2,76,.8],[3,79,1.6]],[[1,76,1.6],[3,74,.8]],
  [[0,69,2.2],[2.5,72,.8],[3.5,76,1]],[[1,74,1.8]],
  [[0,70,1.3],[1.5,69,.6],[2.5,67,1.2]],[[1,65,2.2]],
  [[.5,69,1.3],[2,72,1.6]],[[0,67,2.5]]
 ],[
  [[0,67,.8],[1.5,70,.6],[2,74,1]],[[.5,76,1.2],[2,74,.6]],
  [[0,70,1.4],[2,69,.7]],[[0,67,2.1]],
  [[.5,65,.6],[1,69,.7],[2,70,.9]],[[0,67,1.6],[2,64,.7]],
  [[0,62,1.7],[2,65,.8]],[[.25,69,1.9]]
 ],[
  [[0,55,1.6],[2.5,63,.9]],[[1,62,.8],[2,60,1.7]],
  [[.5,61,2.6]],[[0,60,2.7]],[[1,67,.9],[2.5,65,1.2]],
  [[0,63,1.8],[2,60,.8]],[[.5,58,1.4],[2,62,1.4]],[[0,59,2.7]]
 ],[
  [[.5,69,3]],[],[[1,65,2.7]],[[1.5,64,1.8]],
  [[0,62,2.4],[3,65,1.1]],[[1,67,2]],[[0,62,2.8]],[]
 ]
]
const huntLine=[
 [[0,69,2],[2,72,1],[3,74,2.7]],[[0,70,2],[3,67,2]],
 [[0,65,2],[2,69,1],[3,72,1],[4,69,2]],[[0,67,4]],
 [[1,65,1],[2,69,1],[3,70,2.5]],[[0,74,2],[3,77,1],[4,74,1.6]],
 [[0,76,2.6],[3,74,2]],[[0,73,3.6],[5,69,.8]]
]
const eliteLine=[
 [[0,60,2],[3,67,1],[4,66,.9],[5,67,2.6]],[[0,63,3.4],[5,60,2]],
 [[0,61,2.6],[3,65,2],[6,68,1.7]],[[0,67,4],[5,63,1.7]],
 [[0,70,2.6],[3,67,2],[6,65,1.7]],[[0,62,3],[4,65,2.7]],
 [[0,67,2],[3,70,2],[6,74,1.7]],[[0,71,4.6],[6,67,1.8]]
]
const brassLine=[
 [[0,62,2.8],[3,69,.85],[4,74,3.7]],[[0,74,2],[2,72,1],[3,69,3.8]],
 [[0,70,2.8],[3,69,1],[4,65,3.5]],[[0,67,3],[3,64,1],[4,60,2],[6,62,1.8]],
 [[0,65,2.8],[3,69,1],[4,74,2.8],[7,76,.85]],[[0,77,3.5],[4,72,2.6]],
 [[0,74,2.8],[3,72,.9],[4,70,1.7],[6,65,1.7]],[[0,64,3],[3,62,.9],[4,61,3.6]]
]
function scoreBar(id,bar,emit){
 const pos=bar%8,part=Math.floor(bar/8),bridge=part===2,finale=part===3
 const [root,fifth,low,mid,high]=harmony[progressions[id][bar]]
 const {beats}=themes[id]
 const line=(partName,phrase,level,shift=0,pan=0)=>{
  for(const [at,pitch,length] of phrase)emit(partName,at,pitch+shift,length,level,pan)
 }
 if(id<4){
  const deep=id===3,soft=bridge?.72:1
  emit('swell',0,root,beats*1.14,.16)
  for(const [i,pitch] of [low,mid,high].entries())
   emit(deep?'choir':'pad',i*.14,pitch,beats*.98,.093*soft,(i-1)*.58)
  if(!bridge){
   const lead=['glass','flute','reed','whale'][id]
   const phrase=waterMelodies[id][pos]
   line(lead,phrase,.14,0,.2)
   if(finale&&pos%2===0)line('harp',phrase,.067,12,-.42)
  }else{
   // Chord-tone answers replace the lead for the middle eight.
   line('whale',[[.25,mid,beats*.72]],.12,0,-.2)
   emit('glass',beats*.68,high+12,.95,.08,.38)
  }
  if(id===0){
   const roll=pos%2?[low,high,mid]:[fifth,mid,high,low+12,mid]
   roll.forEach((p,i)=>emit('harp',i*.5,p,1.5,.082,-.5+i*.19))
  }else if(id===1){
   ;[fifth,mid,high,low+12,mid].forEach((p,i)=>emit('marimba',[0,.75,1,1.75,2.5][i],p,.75,i?.09:.145,i%2?.37:-.38))
   if(part===1||finale)emit('harp',2,high+12,1.3,.075,.55)
  }else if(id===2){
   for(const at of [0,1.5,2.75])emit('pulse',at,at===0?root:fifth,.82,.133)
   if(pos%2===0)emit('drum',0,root,.95,.14)
   emit('metal',pos%2?1.75:.75,mid+12,2.4,.088,-.48)
  }else if(pos%2===1){
   emit('glass',1,high+12,2.7,.068,.48)
   emit('pulse',3,root,1,.1)
  }
  if(pos%2===0)emit('wash',0,0,beats*1.75,.105,bar%4===0?-.46:.46)
  if(pos%3!==1){
   const side=pos%2?-.6:.6
   emit('bubble',beats*.33,mid,.17,.046,side)
   emit('bubble',beats*.33+.19,high,.22,.034,side*.65)
  }
  if(pos===1||pos===6)emit('sonar',.42,high+12,beats*.74,.047,-.34)
  return
 }
 if(id===4){
  emit('swell',0,root,6,.188)
  emit('pad',0,mid,6,.105,-.42);emit('pad',.12,high,6,.086,.48)
  const arp=bridge?[low,high,mid,high]:[fifth,low,mid,high,mid,low]
  arp.forEach((p,i)=>emit('harp',i,p,1.9,i%3?.108:.157,i%2?.43:-.45))
  if(bridge)emit('choir',0,low+12,5,.15)
  else line(part===1?'glass':'flute',huntLine[pos],.17)
  if(finale)line('bow',huntLine[pos],.073,-12,-.18)
  emit('drum',0,root,1.4,.19)
  if(!bridge)emit('rim',3,0,.4,.085,.2)
  if(pos%2)emit('pulse',4.5,fifth,1.2,.16)
  return
 }
 const boss=id===6
 const level=bridge?.76:finale?1.09:1
 emit('bass',0,root,7.7,.18*level)
 for(const [i,p] of [low,mid,high].entries())
  emit(bridge?'choir':'bow',i*.04,p,7.6,.094*level,(i-1)*.63)
 if(boss){
  // Antiphonal brass, doubled low strings and a high violin answer.
  const melody=bridge?[[0,low+12,3.8],[4,mid+12,3.7]]:brassLine[pos]
  line('horn',melody,.175*level,-12,-.21)
  line('bow',melody,.112*level,0,.36)
  if(part===1||finale)line('horn',melody,.092,0,.09)
  if(bridge||finale)emit('choir',.18,high+12,7.4,.087,.46)
  else emit('choir',.1,low+12,7.7,.075,.57)
  if(pos%2===0)emit('timpani',0,root,4,.35)
  if(!bridge){
   emit('horn',0,fifth,1.7,.13,.25)
   emit('timpani',4,fifth,2.4,.24)
   if(pos%2===1)for(const at of [6,6.5,7,7.5])emit('rim',at,0,.52,(at-5)*.054,.42)
  }
  const ostinato=bridge?[root,fifth,low,mid]:[root,fifth,low,fifth,root,low,fifth,low]
  ostinato.forEach((p,i)=>emit('string',i*(bridge?2:1),p,.83,i%4===0?.195:.123,-.27))
  if(!bridge)for(const at of [0,3,4,6.5,7])emit('string',at,at===3?high:mid,.58,.098,.49)
 }else{
  if(!bridge)line('reed',eliteLine[pos],.16,0,.28)
  else emit('horn',1,high,5,.16)
  for(const at of [0,1,3,4,6,7])emit('pulse',at,at%3===0?root:fifth,.79,at%3===0?.22:.143)
  for(const at of [0,3,6]){
   emit('string',at,low,.88,.165,-.42)
   emit('metal',at+.5,at===3?high:mid,1.24,.084,.47)
  }
 }
 const drums=boss?[0,3,4,6.5]:[0,3,6]
 for(const at of bridge?[0,4]:drums)emit('drum',at,root,1.7,(at===0?.34:.245)*level)
 if(!bridge)for(const at of (boss?[2,6]:[2,5,7]))emit('rim',at,0,.68,.115,-.12)
 if(pos===0||finale&&pos===4)emit('crash',0,0,5,.142,.23)
 if(pos===7){
  emit('wash',4,0,4,.18,-.3)
  for(let i=0;i<6;i++)emit('drum',5+i*.5,fifth,.9,.065+i*.03,i*.1-.3)
 }
}

// Spectra, attack and release in seconds. The wide voices are two players
// with slightly different intonation, articulations and vibrato.
// Each voice shares the base score's transport, chord and 8-bar phrasing.
const voices=['drums','bass','lead','rhythm','percussion','orchestra']
function arrangement(id,bar,play){
 const {beats}=themes[id],cadence=bar%8===7,bridge=bar>=16&&bar<24
 const [root,fifth,low,mid,high]=harmony[progressions[id][bar]]
 const step=beats/(beats===3||beats===6?3:4)
 const climb=bridge?[mid,low,high,mid]:[low,mid,high,mid]
 for(let j=0;j<Math.round(beats/step);j++){
  const at=j*step,accent=j===0||cadence
  play('drums',j%2?'rim':'drum',at,root,step*.62,accent?.092:.065,.08)
  play('percussion','rim',at+step*.5,root,step*.33,.061,j%2?.47:-.47)
  if(cadence||j%2)play('percussion','drum',at+step*.75,fifth,step*.23,.069,-.22)
  play('bass','bass',at,j===2?fifth:root,step*(j%2?.54:.89),accent?.082:.064,-.12)
  const pitch=climb[(j+(id+bar)%4)%4]
  if(j!==1||cadence)play('lead','leadGuitar',at,pitch+12,step*(j===0&&!cadence?1.64:.8),.057,.24)
  for(const p of [root+12,fifth+12])play('rhythm','rhythmGuitar',at+step*(j%2?.35:0),p,step*.58,.052,-.38)
 }
 play('orchestra','horn',0,low,beats*.86,.061,-.3)
 play('orchestra','bow',0,mid,beats*.92,.058,.43)
 play('orchestra','choir',step*.5,high,beats*.86,.05,.28)
 play('orchestra','timpani',0,root,step*1.5,.081,0)
 if(cadence)play('orchestra','crash',beats-step,root,step,.043,.42)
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
 leadGuitar:[[1,.73,.58,.24,.51,.19,.23,.08,.11,.06,.08,.03],.016,.18,4],
 rhythmGuitar:[[1,.45,.62,.41,.28,.15,.21,.15,.07,.06,.04,.032],.008,.12,0],
 pad:    [[1,.39,.19,.09,.062,.038],.78,1.45,8],
 swell:  [[1,.52,.24,.06],.41,.93,4],
 choir:  [[1,.3,.54,.42,.14,.07,.13,.1,.04],.54,1.14,10],
 whale:  [[1,.19,.23,.028,.07],.55,1.48,5],
 flute:  [[1,.17,.11,.045,.045,.02],.106,.42,3],
 reed:   [[1,.32,.43,.08,.15,.06,.047],.064,.33,5],
 horn:   [[.65,1,.89,.67,.52,.33,.29,.19,.16,.105,.068,.034],.085,.27,6],
 bow:    [[1,.68,.57,.41,.27,.25,.22,.19,.105,.095,.08,.08,.06,.05,.04,.032],.19,.38,9],
 bass:   [[1,.66,.47,.41,.21,.14,.08,.04],.046,.23,5],
 string: [[.85,.78,.62,.43,.38,.27,.26,.12,.08,.11,.058,.04],.024,.105,5],
 pulse:  [[1,.45,.13,.085],.012,.13,0],
 harp:   [[1,.52,.23,.22,.09,.1,.04],.008,.38,0],
 marimba:[[1,.028,.04,.27,.01,.012,.014,.04],.006,.27,0],
 glass:  [[1,.18,.31,.12,.09,.07],.013,.7,0],
 metal:  [[1,.19,.67,.12,.41,.06,.19,.08],.009,.54,0]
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
  if(id<=4)out.connect(echo)
  return out
 }
 function bar(bus,id,index,start){
  const beat=60/themes[id].bpm
  scoreBar(id,index%32,(kind,at,pitch,length,level,pan)=>{
   note(bus,kind,start+beat*at,pitch,beat*length,level,pan)
  })
  arrangement(id,index%32,(key,kind,at,pitch,length,level,pan)=>{
   note(bus.layers[key],kind,start+beat*at,pitch,beat*length,level,pan)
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
 let ac,mix,active,timer,scene=0,preview=null
 const cursors=themes.map(()=>0),lastCue=new Map()
 const current=()=>preview??scene
 let playlist=null,floorKey='',position=0,encounter=null
 const layers=Object.fromEntries(voices.map(key=>[key,false]))
 function mixLayers(bus,at){
  for(const key of voices)bus.layers[key].gain.setTargetAtTime(preview===null&&layers[key]?1:0,at,.14)
 }
 function adjust(values){
  if(!Object.keys(values).some(k=>layers[k]!==values[k]))return
  Object.assign(layers,values)
  if(active)mixLayers(active.bus,ac.currentTime)
 }
 function health(run,foe){
  if(encounter===null)return
  const low=foe?foe.eh/foe.em:1
  adjust({bass:layers.bass||low<.5,lead:layers.lead||low<.2,
   rhythm:run.hp<run.max*.5,percussion:run.hp<run.max*.2})
 }
 function leave(){
  encounter=null
  adjust(Object.fromEntries(voices.map(key=>[key,false])))
 }
 function visit(view,run,floor){
  if(!run||['menu','retired','won','lost'].includes(view)){
   leave();floorKey=''
   return follow(view==='menu'?0:null)
  }
  const key=run.runID+'/'+floor
  if(key!==floorKey){
   playlist=setList((run.runID^run.seed^Math.imul(floor+1,7919))>>>0)
   position=0;floorKey=key
   cursors.fill(0)
  }
  if(view!=='fight')leave()
  else{
   const fight=key+'/'+run.n
   if(encounter!==fight){leave();encounter=fight}
   adjust({drums:true,orchestra:run.rank==='Boss'})
   for(const foe of run.group)health(run,foe)
  }
  follow(playlist[position])
 }
 function schedule(){
  if(!active||ac.state!=='running'||document.hidden)return
  const now=ac.currentTime
  if(active.next>now+.42)return
  active.next=Math.max(active.next,now+.014)
  if(active.bar===32){
   active.bar=0
   if(playlist&&!active.preview&&scene===playlist[position]&&floorKey){
    position=(position+1)%playlist.length
    const old=active.bus,at=active.next
    scene=playlist[position]
    const {beats,bpm}=themes[scene],bus=mix.track(scene,0)
    old.gain.setTargetAtTime(0,at,.17)
    setTimeout(()=>old.disconnect(),1800)
    bus.gain.setTargetAtTime(1,at,.035)
    mixLayers(bus,at)
    active={bus,id:scene,preview:false,bar:0,duration:60*beats/bpm,next:at}
    if(document.getElementById('listening'))updateTracks()
   }
  }
  mix.bar(active.bus,active.id,active.bar,active.next)
  active.started=active.next
  active.next+=active.duration
  active.bar++
 }
 function sync(){
  if(!mix)return
  const id=muted||profile.music===0?null:current()
  if(id===null&&!active)return
  if(id===active?.id&&active.preview===(preview!==null))return
  const now=ac.currentTime
  if(active){
   const old=active
   if(!old.preview)cursors[old.id]=(old.bar+(old.started>now?31:0))%32
   old.bus.gain.setTargetAtTime(0,now,.116)
   setTimeout(()=>old.bus.disconnect(),850)
   active=null
  }
  clearInterval(timer)
  if(id===null)return
  const {beats,bpm}=themes[id],bus=mix.track(id,0)
  mixLayers(bus,now)
  bus.gain.setTargetAtTime(1,now,.105)
  active={bus,id,preview:preview!==null,bar:preview!==null?0:cursors[id],duration:60*beats/bpm,next:now+.04}
  schedule()
  timer=setInterval(schedule,100)
 }
 function levels(){
  if(!mix)return
  const now=ac.currentTime
  mix.master.gain.setTargetAtTime(muted?0:.91,now,.012)
  mix.music.gain.setTargetAtTime((profile.music??55)/100,now,profile.music===0?.006:.03)
  mix.fx.gain.setTargetAtTime((profile.effects??75)/100,now,profile.effects===0?.006:.025)
  sync()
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
    levels()
   }
   if(ac.state!=='running')ac.resume().catch(()=>{})
  }catch{
   // Sound is optional in embedded browsers without full Web Audio support.
   if(!mix){ac?.close().catch(()=>{});ac=null}
  }
 }
 function pause(){
  if(ac&&ac.state==='running')ac.suspend().catch(()=>{})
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
 function follow(id){
  if(scene===id)return
  scene=id
  sync()
 }
 function audition(id){
  preview=id
  sync()
 }
 return {wake,pause,resume,levels,play,visit,health,leave,layers:()=>({...layers}),follow,audition,current,preview:()=>preview}
})()
function sound(name,param){soundtrack.play(name,param)}
