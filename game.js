let S,selected=0,busy=false
const root=$('#game'), key='primordial-drift-alpha-030',profileKey=key+'-profile'
function readSave(k){
 try{return JSON.parse(localStorage.getItem(k))}catch{return null}
}
function storeSave(k,value){
 try{localStorage.setItem(k,JSON.stringify(value))}catch{flash('Unable to save on this device')}
}
const profile=readSave(profileKey)||{seen:[],history:[],depth:0}
const saveProfile=()=>storeSave(profileKey,profile)
const cache=()=>readSave(key)
function save(){storeSave(key,S)}
const maxDepth=5
let seedChoice=null,depthChoice=0,lockedDepth=null
const params=new URLSearchParams(location.search)
if(/^\d{1,10}$/.test(params.get('seed'))&&+params.get('seed')<=4294967295){
 seedChoice=+params.get('seed')
 const kind=Number(params.get('kind')),level=Number(params.get('depth'))
 if([0,1,2].includes(kind))selected=kind
 if(Number.isInteger(level)&&level>=0&&level<=maxDepth){
  if(level<=profile.depth)depthChoice=level
  else lockedDepth=level
 }
}
const groupKey=(z,ids)=>z+'_'+ids.slice().sort((a,b)=>a-b).join('_')
function groupCatalog(z){
 const r=regions[z]
 const groups=[...openingForms,...huntForms].map(form=>form.map(i=>r.residents[i]))
 groups.push(alliances[z].ids,...r.elites.map(id=>eliteGroup(r,id)),...r.bosses.map(id=>[id]))
 if(eventPools[z].includes(10))groups.push(...r.elites.map(id=>[id]))
 if(z===3)groups.push(...regions[0].bosses.map(id=>[id]))
 return new Map(groups.map(ids=>[groupKey(z,ids),ids]))
}
function groupList(z){
 const groups=groupCatalog(z),seen=[...groups].filter(([key])=>profile.groups?.includes(key))
 return '<details class="formations"><summary>Encounter groups · '+seen.length+' / '+groups.size+'</summary>'+
  seen.map(([,ids])=>'<div>'+[...new Set(ids)].map(id=>foes[id][0]+' × '+ids.filter(x=>x===id).length).join(' · ')+'</div>').join('')+
  '<small>'+(groups.size-seen.length)+' undiscovered</small></details>'
}
function discover(ids){
 let changed=false
 const key=groupKey(zone(),ids)
 profile.groups??=[]
 if(!profile.groups.includes(key)&&groupCatalog(zone()).has(key)){profile.groups.push(key);changed=true}
 for(const id of ids)if(!profile.seen.includes(id)){profile.seen.push(id);changed=true}
 if(changed)saveProfile()
}
function recordRun(run,result){
 const {runID,seed,kind,n,deck,traits,bossTraits,depth=0,defeated}=run
 const previous=runID&&profile.history.find(h=>h.runID===runID)
 if(previous&&(previous.xp||previous.result!=='Retired'))return previous
 const entry={length:runLength(run),runID,seed,kind,n,deck,traits,bossTraits,depth,defeated,result}
 // History only shows the last 30 runs. Keep payment IDs even after a
 // result rolls off, since a portable save can be restored much later.
 profile.settledRuns??=[]
 if(!profile.settledRuns.includes(runID)){
  const counts={...(run.runXP||emptyRunXP())},before=classXP(kind)
  const after=Math.min(milestones.at(-1),before+earnedXP(counts))
  entry.xp={counts,before,after}
  profile.xp??=[0,0,0]
  profile.xp[kind]=after
  profile.settledRuns.push(runID)
 }
 if(previous)profile.history.splice(profile.history.indexOf(previous),1)
 profile.history.unshift(entry)
 profile.history.length=Math.min(30,profile.history.length)
 if(result==='Victory')profile.depth=Math.max(profile.depth,Math.min(maxDepth,depth+1))
 saveProfile()
 return entry
}
function seedLink(run){
 const url=new URL(location.href)
 url.search=new URLSearchParams({seed:run.seed,kind:run.kind,depth:run.depth||0})
 url.hash=''
 return url.href
}
async function shareSeed(run){
 const link=seedLink(run)
 try{await navigator.clipboard.writeText(link);flash('Run link copied')}
 catch{popup('Share this seed','<p>Copy this link to start the same map and organism.</p><input id="share" readonly>');$('#share').value=link;$('#share').select()}
}
function settings(){
 popup('Set up a drift',`<p>A seed fixes the map. Matching decisions also reproduce the draws and rewards. Leave it blank for new waters.</p>
 <label>Seed <input id="seed" inputmode="numeric" maxlength="10" placeholder="Random" value="${seedChoice??''}"></label>
 <label>Depth <select id="depth">${Array.from({length:maxDepth+1},(_,i)=>'<option '+(i===depthChoice?'selected ':'')+(i>profile.depth?'disabled ':'')+'value="'+i+'">'+i+(i>profile.depth?' · Locked':'')+'</option>').join('')}</select></label>
 <p>Win at your highest depth to unlock the next. Each depth adds 10.5% enemy health and 8.5% attack strength.</p>`+btn('Apply','applySettings()','gold'))
}
function applySettings(){
 const seed=$('#seed').value.trim()
 if(seed&&(!/^\d+$/.test(seed)||Number(seed)>4294967295))return $('#seed').setCustomValidity('Enter 0 to 4294967295')||$('#seed').reportValidity()
 seedChoice=seed===''?null:Number(seed);depthChoice=Number($('#depth').value);lockedDepth=null
 closeBox();choose(selected)
}
function historyView(){
 const items=profile.history.map((h,i)=>{
  const genes=h.deck.map(id=>cardName(id,h.kind))
  const perks=[...(h.traits||[]).map(j=>traits[j][0]),...(h.bossTraits||[]).map(j=>bossAdaptations[j][0])]
  return '<details><summary>'+h.result+' · '+cells[h.kind][0]+' · '+h.n+'/'+(h.length||50)+' · Depth '+h.depth+'</summary><p>Seed '+h.seed+' · '+(h.defeated||0)+' prey</p>'+xpSummary(h)+'<p>'+genes.join(', ')+'</p><p>Adaptations · '+(perks.join(', ')||'None')+'</p>'+btn('Copy run link','shareSeed(profile.history['+i+'])')+'</details>'
 })
 popup('Drift history',items.join('')||'<p>Completed and retired runs will appear here.</p>')
}
function cardName(id,kind){
 const name=card(id,false,kind).name
 return upgraded(id)?'<span class="enhanced-name">'+name+'</span>':name
}
// Browse in small batches to avoid painting 120 animated canvases at once.
function library(kind){
 popup('Gene library',`<div class="filters">
  <select id="species" aria-label="Organism">${cells.map(([name],i)=>'<option value="'+i+'" '+(i===kind?'selected':'')+'>'+name+'</option>').join('')}</select>
  <select id="rarity" aria-label="Rarity"><option value="">All rarities</option>${tiers.map(t=>'<option>'+t.name+'</option>').join('')}</select>
  <select id="role" aria-label="Type"><option value="">All types</option><option>Attack</option><option>Skill</option><option>Power</option></select>
  <label><input type="checkbox" id="enhanced"> Upgraded</label>
  ${btn('Starting deck','starterView()','starter-preview')}${btn('Curses','curseLibrary()')}
 </div><div id="pages"></div><div class="grid" id="catalog-cards"></div>`)
 for(const el of document.querySelectorAll('.filters select,.filters input'))el.onchange=()=>showGenes(0)
 showGenes(0)
}
function starterView(){
 const kind=+$('#species').value
 const {main,shield,core,special}=starters[kind]
 const [strikes,defends]=startingCounts[kind]
 const group=(id,count)=>'<div><small>× '+count+'</small>'+face(id)+'</div>'
 popup(cells[kind][0]+' · Starting deck',
  '<p>'+starterDeck(kind).length+' genes · '+strikes+' Strikes · '+defends+' Defends · 2 signatures</p>'+
  '<div class="grid starters">'+group(main,strikes)+group(shield,defends)+group(core,1)+group(special,1)+'</div>'+
  btn('Back to genes','library('+kind+')'))
}
function curseLibrary(){
 const species=$('#species')
 const back=species?btn('Back to genes','library('+Number(species.value)+')'):btn('Back to trade','closeBox()')
 popup('Curses','<p>Damage hits Guard first. Losing HP bypasses Guard. Exhausted cards return next fight.</p>'+
  back+'<div class="grid">'+curses.map(c=>face(c.id)).join('')+'</div>')
}
function showGenes(page){
 const rarity=$('#rarity').value,type=$('#role').value
 const choices=libraries[+$('#species').value].filter(g=>(!type||type===g.type)&&(!rarity||g.tier.name===rarity))
 const start=page*12,offset=$('#enhanced').checked?upgradeOffset:0
 const batch=choices.slice(start,start+12)
 $('#pages').innerHTML=(page?btn('Previous','showGenes('+(page-1)+')'):'')+
  '<span>'+(batch.length?(start+1)+'–'+(start+batch.length)+' of '+choices.length:'No matching genes')+'</span>'+
  (start+12<choices.length?btn('Next','showGenes('+(page+1)+')'):'')
 $('#catalog-cards').innerHTML=batch.map(g=>face(g.id+offset,'',g.level>classLevel(g.kind)?g.level:0)).join('')
 $('#modal').scrollTop=0;paintCards()
}
// Presentation only. Keep these out of the run, profile and RNG.
const marginalia=[
 'Please stop tapping. I am made of glass.',
 'The hook is for holding hands in strong currents.',
 'I was straight before the whirlpool.',
 'You should see my spring collection.',
 'I knit the little nets you keep finding.',
 'I measured the ocean once. It was one me long.',
 'Front row every night. Huge fan.',
 'We take turns wearing it.',
 'I used to be part of a pair.',
 'We voted on what to say. It was a tie.',
 'I am going to be a sword when I grow up.',
 'I invented the sundial. Nobody down here cares.',
 'I season myself. Saves time.',
 'I do my best thinking in the dark.',
 'Sorry. Could you wind me up again?',
 'I used to work at the Thermal Spring.',
 'The magnet was a mistake.',
 'One sneeze and the whole reef evacuates.',
 'I still check my reflection every morning.',
 'You have a very generous heart.',
 'I leave the light on for the little ones.',
 'Somewhere up there, a goddess is hopping.',
 'Depth perception is a sore subject.',
 'Everyone makes a wish when I go out.',
 'I grew this entire reef out of spite.',
 'My dentist has a summer home.',
 'There is one room I have never opened.',
 'I keep the last coal from the first fire.',
 'I practice your moves when you leave.',
 'We remember every name. Even yours.',
 'That last toll was the dinner bell.',
 'We ordered one of everything. Twice.',
 'Every window was once a grain of sand.',
 'I have been keeping this spot warm for you.',
 'I slept through an ice age. Was it nice?',
 'I jumped once and landed two floors down.',
 'I have never seen the surface. Is it really all bubbles?',
 'The forest looks very different from this height.',
 'I have a little sticker for you after this.',
 'I thought we were all having lunch together.',
 'I am going to be a volcano.',
 'The dark is full of us. Blink back.',
 'Behind me, a very small garden.',
 'My flowers learned to swim before I did.',
 'I promised I would wake them up.',
 'I miss the shine. I like the color.',
 'The trick is to grow between eruptions.',
 'The wind down here is mostly rumors.',
 'I know your footsteps. You have none.',
 'One more turn. I can feel it.',
 'Count them again. There was one more.',
 'You have been humming our part.',
 'I planted a tooth. Look what grew.',
 'I made a cup once. It had too many handles.',
 'I saw you on the first floor.',
 'The crown washed down here. I just picked it up.'
]
function annotation(el,id){
 const note=el.parentNode.querySelector('p')
 const open=el.getAttribute('aria-pressed')!=='true'
 el.setAttribute('aria-pressed',String(open))
 note.textContent=open?'“'+marginalia[id]+'”':foes[id][3]+specialNote(id)
}
function bestiary(){
 const sections=regions.map((r,z)=>'<h3>'+r.name+'</h3>'+groupList(z)+'<div class="catalog">'+
  [...r.residents,...r.elites,...r.bosses].map(id=>profile.seen.includes(id)?
   '<article><button class="plate" aria-label="'+foes[id][0]+'" aria-pressed="false" onclick="annotation(this,'+id+')">'+enemy(id)+'</button><strong>'+foes[id][0]+'</strong><small>'+encounterRank(id)+'</small><p>'+foes[id][3]+specialNote(id)+'</p></article>':
   '<article class="unknown">◇<small>'+encounterRank(id)+'</small></article>').join('')+'</div>')
 popup('Bestiary · '+profile.seen.length+' / '+foes.length,sections.join(''))
}
function background(){
 const scene=root.dataset.scene,water=$('#water')
 if(!S||scene==='menu'||scene==='won'||scene==='lost'||scene==='retired')return paintWater(water,'surface')
 const z=zone(),inCombat=scene==='fight'||scene==='map'
 // Rotate after a win, with a different starting view per floor and seed.
 // No game RNG is consumed and resuming a battle keeps the same view.
 const angle=inCombat?((S.seed>>>(5*z))+Math.max(0,S.kills-(scene==='map'?1:0)))%perspectives.length:0
 paintWater(water,inCombat?'fight':'map',z,angle)
 const inset=$('#modal[open] .map-water')
 if(inset)paintWater(inset,'map',z)
}
let waterFrame=0
window.addEventListener('resize',()=>{
 if(!waterFrame)waterFrame=requestAnimationFrame(()=>{waterFrame=0;background()})
})
const panel=html=>{
 const previous=root.dataset.scene
 const scene=html.includes('class="title"')?'menu':S?.phase
 root.dataset.scene=scene
 soundtrack.follow(sceneTheme(scene,S?zone():0,S?.rank))
 background()
 cancelAim();root.innerHTML=html;paint();centerMap(root)
 if(scene!==previous)window.scrollTo(0,0)
}
const cell=(i,h)=>`<canvas class="cell" data-id="${i}" data-color="${h}"></canvas>`
const btn=(t,fn,cls='')=>`<button class="${cls}" onclick="${fn}">${t}</button>`
const unit=()=>cells[S.kind],zone=()=>regionOf(S.n)
const xpRates={Hunt:1,Elite:2,Boss:3}
const emptyRunXP=()=>({Hunt:0,Elite:0,Boss:0,node:0})
const earnedXP=counts=>Object.entries(xpRates).reduce((sum,[rank,rate])=>sum+counts[rank]*rate,0)
function earnXP(){
 // A pre-0.6 save already banked its earlier fights.
 if(profile.lastXP?.run===S.runID&&profile.lastXP.node>=S.n)return
 const counts=S.runXP??=emptyRunXP()
 if(counts.node>=S.n)return
 counts[S.rank]++
 counts.node=S.n
}
function xpBreakdown(counts){
 return '<div class="xp-breakdown">'+Object.entries(xpRates).map(([rank,rate])=>
  '<div>'+rank+' × '+counts[rank]+'<strong>'+counts[rank]*rate+' XP</strong></div>').join('')+'</div>'
}
function xpSummary({xp,kind},mode='history'){
 if(!xp)return ''
 const {counts,before,after}=xp
 const start=levelAt(before),end=levelAt(after)
 const unlocks=lessons[kind].slice(start,end).map(([title,,names],i)=>{
  const level=start+i+1
  const type=libraries[kind].some(g=>g.level===level)?'Genes':'Adaptations'
  return '<div class="unlock" data-level="'+level+'"><strong>Level '+level+' · '+keywordText(title)+'</strong><br>'+type+' · '+names.join(' · ')+'</div>'
 }).join('')
 const meter='<div class="xp-meter"><div class="xp-label"></div><div class="xp-track"><i></i></div></div>'
 return '<section class="xp-summary"><strong>'+earnedXP(counts)+' XP earned</strong>'+(mode==='quick'?'':xpBreakdown(counts))+
  (mode==='results'?meter:'<div>Level '+end+' · '+after+' XP</div>')+
  (unlocks?'<small>Unlocked for future runs</small>'+unlocks:'')+'</section>'
}
// XP is saved before the first frame. Leaving the screen only stops playback.
function animateXP({before,after}){
 const meter=root.querySelector('.xp-meter')
 const label=meter.querySelector('.xp-label'),fill=meter.querySelector('i')
 const rewards=root.querySelectorAll('.unlock')
 const duration=900+Math.min(750,(after-before)*18)
 let elapsed=0,last=performance.now()
 function frame(now){
  if(!meter.isConnected)return
  elapsed+=(now-last)*(fast?2:1)
  last=now
  const t=motion&&after>before?Math.min(1,elapsed/duration):1
  const xp=before+Math.floor((after-before)*t)
  const level=levelAt(xp),floor=milestones[level-1],next=milestones[level]
  label.textContent='Level '+level+' · '+xp+(next?' / '+next+' XP':' XP · Complete')
  fill.style.transform='scaleX('+(next?(xp-floor)/(next-floor):1)+')'
  for(const reward of rewards)reward.classList.toggle('pending',level<+reward.dataset.level)
  if(t<1)requestAnimationFrame(frame)
 }
 frame(last)
}
function progressLabel(kind){
 const level=classLevel(kind),next=milestones[level]
 return 'Level '+level+(next?' · '+classXP(kind)+'/'+next+' XP':' · Complete')
}
function progression(kind){
 const level=classLevel(kind),xp=classXP(kind),start=milestones[level-1],next=milestones[level]
 const run=cache(),pending=run?.kind===kind&&run.runXP
 const rows=lessons[kind].map(([title,desc,names],i)=>{
  const genes=libraries[kind].filter(g=>g.level===i+1)
  const type=genes.length?'genes':'adaptations'
  return '<details class="lesson '+(level>i?'earned':'')+'" '+(i===Math.min(level,milestones.length-1)?'open':'')+'>'+
   '<summary>'+(i+1)+' · '+keywordText(title)+'　'+(level>i?'✓':milestones[i]+' XP')+'</summary><p>'+desc+'</p>'+
   (i?'<p><strong>'+names.length+' '+type+'</strong> · '+names.join(', ')+'</p>':
    '<p><strong>'+genes.length+' starting genes</strong> · '+genes.map(g=>g.name).join(', ')+'</p>')+'</details>'
 }).join('')
 popup(cells[kind][0]+' · Level '+level+' / '+milestones.length,
  '<div class="growth"><strong>'+xp+' XP · '+(next?(next-xp)+' to level '+(level+1):'Complete')+'</strong>'+
  '<progress aria-label="Level progress" value="'+(next?xp-start:1)+'" max="'+(next?next-start:1)+'"></progress>'+
  (pending?'<section class="xp-summary"><strong>This run · '+earnedXP(pending)+' XP pending</strong>'+xpBreakdown(pending)+'</section>':'')+
  '<p>Earn 1 XP per hunt, 2 per elite and 3 per boss defeated. XP counts when you win, lose or abandon a run. Unlocks enter future runs for this organism.</p>'+
  (profile.imprints?.[kind]?'<p>Victory halo · '+bossAdaptations[profile.imprints[kind]][0]+'</p>':'')+rows+'</div>')
}
let lastSpecimen=-1,specimenTaps=0
const dress=new Set()
function inspectSpecimen(kind){
 if(lastSpecimen!==kind)specimenTaps=0
 lastSpecimen=kind
 if(++specimenTaps===3){
  specimenTaps=0
  if(dress.has(kind))dress.delete(kind)
  else dress.add(kind)
  sound('select')
 }
 choose(kind)
}
function regalia(kind){
 if(!dress.has(kind))return ''
 const shapes=[
  '<path fill="#142937" d="M32 25L28 3Q50 -1 72 3L68 25Z"/><path fill="#e86068" d="M31 16Q50 13 69 16L68 23H32Z"/><path fill="#152332" d="M17 23Q50 18 83 23Q86 32 50 30Q14 32 17 23Z"/>',
  '<path fill="#ffb445" d="M27 28L20 7L38 17L50 3L62 17L80 7L73 28Q50 23 27 28Z"/><path fill="#e65372" d="M50 11L55 17L50 23L45 17Z"/><circle fill="#89ffff" cx="20" cy="7" r="3"/><circle fill="#89ffff" cx="80" cy="7" r="3"/>',
  '<path fill="#733fa3" d="M27 25Q47 -6 73 25Z"/><path fill="#d771bc" d="M27 25Q50 19 73 25L82 30Q59 34 27 25Z"/><path d="M50 14V7M29 3Q47 -2 50 6Q24 11 29 3M71 3Q53 -2 50 6Q76 11 71 3" fill="#82f9e1"/>'
 ]
 return '<svg class="regalia" aria-hidden="true" viewBox="0 -2 100 36" stroke="#fff2c5" stroke-width="1.4" stroke-linejoin="round">'+shapes[kind]+'</svg>'
}
function choose(i=0){
 if(busy)return
 clearEffects();selected=i;let run=cache()
 panel(`<section class="title"><div class="overline">✧　 A microscopic odyssey · v0.6.4 Alpha 　✧</div><h1>Primordial Drift</h1>
 ${lockedDepth>profile.depth?'<p class="depth-notice" role="status">Depth '+lockedDepth+' is locked. A new drift will start at Depth '+depthChoice+'.</p>':''}
 <div class="label">Choose your organism</div></section>
 <div class="species">${cells.map(([name,h,f,stat,desc],k)=>`<button class="specimen ${i==k?'active':''}" style="--h:${h}" onclick="inspectSpecimen(${k})"><div class="halo" style="--imprint:${imprints[profile.imprints?.[k]]||'transparent'}">${cell(k,h)}${regalia(k)}</div><h2>${name}</h2><small>${f} · Lv ${classLevel(k)}</small><p>${desc}</p></button>`).join('')}</div>
 <footer>${btn(run?'New drift':'Begin drift　➝','begin()','gold')}${run?btn('Resume · '+cells[run.kind][0]+' · '+run.n+'/'+runLength(run),'resume()','gold'):''}</footer>
 <nav class="journal">${btn((seedChoice==null?'Random seed':'Seed '+seedChoice)+' · Depth '+depthChoice,'settings()')}${btn(progressLabel(i),'progression(selected)','growth-link')}${btn('Gene library','library(selected)')}${btn('Adaptation library','adaptationLibrary()')}${btn('Bestiary','bestiary()')}${btn('History','historyView()')}${btn('Transfer save','transferSave()')}${run?btn('Abandon run',"confirmRetirement('abandon')",'retire'):''}</nav>`)
}
function resume(){
 S=cache()
 if(!S)return choose()
 if(S.version<8&&!S.visits){
  // Old saves did not record substitutions. Reconstruct what we can from
  // the visited lanes, using the actual discovery for the active node.
  S.visits=S.path.flatMap((lane,i)=>{
   const entry=S.waters[i]?.find(node=>node.lane===lane)
   if(entry?.type!=='find')return []
   return [{n:i+1,floor:regionOf(i+1),id:i+1===S.n?S.event??entry.event:entry.event}]
  })
 }
 // Older saves may already be inside an event they cannot afford.
 if(S.phase==='find'){
  if(eventForRun(S.event)!==S.event){
   const prior=(S.visits||[]).filter(v=>v.n!==S.n)
   const id=selectEvent(zone(),S.n-firstNode(zone())+1,S.event,prior)
   if(id==null)return advance()
   S.event=id;S.visits=[...prior,{floor:zone(),id,n:S.n}]
  }
  if(S.event===undertow.id&&!S.tideResult)return resolveUndertow()
 }
 preview=null;render()
}
function shuffle(cards){let a=cards.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rollRun()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function confirmRetirement(action){
 if(busy)return
 const run=cache()
 if(!run)return
 const replace=action==='replace'
 const title=replace?'Start a new drift?':'Abandon this run?'
 const confirm=replace?'Start new run':'Abandon run'
 popup(title,'<p>'+cells[run.kind][0]+' · Node '+run.n+' · '+earnedXP(run.runXP||emptyRunXP())+' XP earned</p>'+
  '<p>This ends the run and keeps XP from completed fights. You won’t be able to resume it.</p>'+
  '<div class="journal">'+btn('Keep run','closeBox()')+btn(confirm,"retireRun('"+action+"',"+run.runID+")",'retire')+'</div>')
}
function retireRun(action,id){
 const run=cache()
 if(busy||!run||run.runID!==id)return
 closeBox()
 if(action==='quit'){
  S=run;S.phase='retired';render()
  return
 }
 const entry=recordRun(run,'Retired')
 localStorage.removeItem(key)
 if(action==='replace')begin(true)
 else choose(selected)
 popup(cells[run.kind][0]+' · Run abandoned',xpSummary(entry,'quick')+btn('Continue','closeBox()','gold'))
}
function begin(confirmed=false){
 if(busy)return
 if(cache()&&!confirmed)return confirmRetirement('replace')
 if(cache())recordRun(cache(),'Retired')
 lockedDepth=null
 specimenTaps=0
 sound('enter')
 const seed=seedChoice??Math.floor(Math.random()*4294967296)
 S={version:11,runXP:emptyRunXP(),vesicleChance:30,streak:0,floorWins:0,depth:depthChoice,randomState:seed,runID:Date.now(),bag:[],bossTraits:[],rareMeter:rareStart,normal:0,defeated:0,path:[2],seed,kind:selected,n:1,hp:80,max:80,dna:0,deck:starterDeck(selected),traits:[],kills:0}
 S.waters=buildMap(S)
 fight(S.waters[0][0].ids,S.waters[0][0])
}
const battleDefaults=()=>({chloroplast:0,reserved:0,nextEnergy:0,nextDraw:0,nextGuard:0,delay:0,
 log:[],fray:0,brittleTurn:0,lethargyTurn:0,used:0,struck:false,banished:[],rules:{},note:''})
const alive=()=>S.group.filter(e=>e.eh>0),target=()=>S.group[S.target]
// Keep formation scaling fixed after a kill. A returning boss fights at elite strength.
const huntGraceTurns=6,huntGrowth=25
const huntRule=`After turn ${huntGraceTurns} in a normal hunt, enemy attack damage grows by ${huntGrowth}% each turn, compounding before Weak and Guard.`
// Derive the multiplier from the turn so previews and reloads never stack it.
function huntMultiplier(turn){
 if(S.rank!=='Hunt'||turn<=huntGraceTurns)return 1
 return (1+huntGrowth/100)**(turn-huntGraceTurns)
}
function attackDamage(hit,hits,enemy,turn){
 if(!hit)return 0
 const bonus=S.rank==='Boss'?0:Math.round((S.rank==='Hunt'?2:3)/(S.formation*hits))
 const multiplier=S.rank==='Elite'?1.16:huntMultiplier(turn)
 return Math.ceil((hit+enemy.rage+bonus)*multiplier)+3*bossTrait('glass')
}
function aim(i,manual=false){
 if(S.group[i]?.eh<=0||!S.group[i])return
 S.target=i
 if(S.kind===2)S.power=target().toxin
 if(manual){sound('target');render()}
}
function spawn(id,scale,rank,easy=false){
 const plan=localEncounter(id,S.n,rank,easy)
 const hp=Math.round(plan.hp*(.94+rollRun()*.12)*scale)
 const moves=plan.moves.map(([name,hit,hits,code,v])=>{
  const power=hit?Math.max(1,Math.round(hit*scale)):0
  const repeat=power===1?Math.max(1,Math.min(hits,Math.round(hit*hits*scale))):hits
  if(['s','h','p','r','g','a'].includes(code))v=Math.max(1,Math.round(v*scale))
  return [name,power,repeat,code,v]
 })
 const attacks=moves.filter(move=>move[1]>0)
 const openings=S.formation===1&&rank!=='Boss'&&attacks.length?attacks:moves
 const start=moves.indexOf(openings[Math.floor(rollRun()*openings.length)])
 moves.push(...moves.splice(0,start))
 return {id,eh:hp,em:hp,moves,shell:0,rage:0,reflect:0,tun:0,toxin:0}
}
function fight(ids,node={}){
 if(busy)return
 clearEffects()
 S.rank=node.rank||encounterRank(ids[0])
 S.formation=ids.length
 const scale=[0,1,.63,.46,.36,.28][ids.length]
 const group=ids.map((id,i)=>spawn(id,scale*(i===0&&ids.length>1&&S.rank==='Elite'?1.28:1),i?'Hunt':S.rank,node.easy))
 const rules=traitRules()
 const extraGuard=(S.rank!=='Hunt'?rules.apexGuard||0:0)+(ids.length>1?rules.crowdGuard||0:0)
 Object.assign(S,battleDefaults(),{rules,phase:'fight',id:ids[0],group,target:0,turn:0,guard:extraGuard+has(9)*12+18*bossTrait('amber'),power:2*has(0),pile:shuffle(S.deck).sort((a,b)=>Number(a===curse.ballast)-Number(b===curse.ballast)),spent:[],hand:[]})
 if(S.prepared){
  S.guard+=S.prepared.guard;S.nextDraw+=S.prepared.draw;S.nextEnergy+=S.prepared.energy
  delete S.prepared
 }
 discover(ids)
 logEntry(node.link||group.map(e=>foes[e.id][0]).join(' · '))
 draw()
}
function createCards(id,n){
 while(n-->0&&S.hand.length<9)S.hand.push(id)
}
function take(n){
 while(n-->0&&S.hand.length<9){
  if(!S.pile.length&&S.spent.length){
   gainGuard(S.rules.cycle||0)
   mist(S.rules.cycleMist)
   gainStacks((S.rules.reshuffleMass||0)+(S.rules.cycleLight||0))
   S.pile=shuffle(S.spent);S.spent=[]
  }
  if(!S.pile.length)break
  S.hand.push(S.pile.pop())
 }
}
// Direct Toxin can spread once. Area applications and transfers never recurse.
function infect(foe,n){
 if(foe.eh<=0||n<=0)return
 foe.toxin+=n
 if(foe===target())S.power=foe.toxin
}
const toxinAmount=n=>n+(S.rules.toxinAmp||0)
function mist(n){
 if(n>0)for(const foe of alive())infect(foe,toxinAmount(n))
}
function gainStacks(n){
 if(n<=0)return
 if(S.kind===2){
  const gain=toxinAmount(n)
  infect(target(),gain)
  if(S.rules.spread){
   const spores=Math.ceil(gain*S.rules.spread/100)
   for(const foe of alive())if(foe!==target())infect(foe,spores)
  }
 }else{
  S.power+=n
  // Saved gel totals include Stiff Gel. Only its bonus scales with quantity.
  if(S.kind===0)gainGuard((S.rules.gel||0)+(n-1)*has(stiffGel))
 }
}
function draw(energyLoss=0,drawLoss=0){
 S.turn++;S.used=0;S.struck=false;S.skillPlayed=false;S.copied=false
 const r=S.rules,first=S.turn===1
 if(first&&S.kind===2)target().toxin=S.power
 gainStacks((r.regen||0)+4*bossTrait('fusion')+(S.turn===3?r.thirdStacks||0:0))
 mist(r.mistTurn)
 const blast=outgoing(S.delay+(r.lightPulse||0)*S.power)
 if(blast){
  for(const foe of alive())foe.eh-=blast
  logEntry('Turn opening · '+blast+' damage to all')
  settle()
  if(!alive().length)return check()
 }
 const energy=2*bossTrait('furnace')+bossTrait('echo')+bossTrait('hunger')-bossTrait('fusion')-(r.energyTax||0)+
  (S.turn===2?r.secondEnergy||0:S.turn===3?r.thirdEnergy||0:0)
 const cards=bossTrait('echo')-bossTrait('tide')+(alive().length>1?r.crowdDraw||0:0)+
  (first?r.openDraw||0:S.turn===2?r.secondDraw||0:S.turn===3?r.thirdDraw||0:0)
 const light=S.kind===1?Math.floor(S.power/3):0
 const venom=alive().some(e=>e.toxin>=6)?r.poisonEnergy||0:0
 S.energy=3+S.reserved+S.nextEnergy+energy+light+venom+(r.extraEnergy||0)+has(3)+(first?2*has(13):0)-energyLoss
 S.energy=Math.max(1,S.energy-(first?S.scars||0:0))
 gainGuard((S.turn===2?r.secondGuard||0:0)+S.nextGuard+3*has(1)+(r.armor||0)+(light?r.litGuard||0:0)+(S.hp*2<=S.max?6*has(16):0))
 createCards(spineId,r.spawnTurn||0)
 take(5+S.nextDraw+(r.fullDraw||0)+has(2)+cards+(first?2*has(14):0)-drawLoss+Math.floor(S.power/4)*(r.prism||0))
 S.reserved=S.nextDraw=S.nextEnergy=S.nextGuard=S.delay=0
 render();deal()
}
function heal(n){S.hp=Math.min(S.hp+n,S.max)}
// HP loss bypasses Guard. Damage consumes it before reaching HP.
function loseHP(n){
 const loss=Math.min(S.hp,n)
 S.hp-=loss
 return loss
}
function hurt(damage){
 const absorbed=Math.min(S.guard,damage)
 S.guard-=absorbed
 return loseHP(damage-absorbed)
}
const guardGain=n=>S.turn===S.brittleTurn?Math.floor(n*67/100):n
const outgoing=n=>S.turn===S.lethargyTurn?Math.floor(n*67/100):n
function gainGuard(n){S.guard+=guardGain(n)}
const heldCount=id=>S.hand.reduce((count,g)=>count+Number(g===id),0)
const playLimit=()=>S.hand.includes(curse.limit)&&S.used>=3
function intent(offset=0,e=target()){
 let [name,hit,hits,code,val]=e.moves[(S.turn-1+offset)%e.moves.length]
 if(S.turn+offset===e.awaken)return {name:'Awaken',hits:1,damage:0,code:'p',val:4,desc:'+4 strength'}
 const weak=(offset?0:e.weak||0)+(e.toxin>=8?S.rules.venomWeak||0:0)
 const damage=Math.max(0,attackDamage(hit,hits,e,S.turn+offset)-weak)
 if(code==='r'&&S.rank==='Elite')val=Math.ceil(val*1.22)
 let extra=({s:'+'+val+' shell',p:'+'+val+' strength',d:'−1 draw',e:'−1 energy',r:'Reflect '+val,h:'Heal '+val,f:'Halve Guard cards',l:'Drain',g:'Allies +'+val+' shell',a:'Heal group '+val,c:'Consume ally · +'+val+' strength',v:e.revived?'Revive spent':'Revive ally',m:e.called?'Call spent':'Summon',b:'Break Guard first'})[code]
 return {name,hits,damage,code,val,desc:[damage?(damage+(hits>1?' × '+hits:'')+' damage'):hit?'0 damage':'',extra].filter(Boolean).join(' · ')}
}
function logEntry(text){
 S.note=text
 S.log.push('T'+S.turn+' · '+text)
 if(S.log.length>60)S.log.shift()
}
function blocked(c,ignoreEnergy=false){
 if(c.type==='Curse'&&c.id!==curse.rupture)return 'Unplayable curse'
 if(playLimit())return 'Lockjaw · 3 cards already played'
 if(!ignoreEnergy&&c.cost>S.energy)return 'Need more energy'
 if(c.life>=S.hp)return 'Need more health'
 if((c.spend||c.spendAfter)&&!S.power)return 'Build '+stack()+' first'
 if((c.clone||c.recover)&&!S.spent.length)return 'No discard to retrieve'
 return ''
}
// Also runs inside trial() for targeting. No effects, storage or DOM calls here.
function resolveGene(i,c=card(S.hand[i],true)){
 const id=S.hand[i],host=target(),hits=[],r=S.rules
 const firstAttack=c.rawHit&&!S.struck,third=(S.used+1)%3===0
 S.energy-=c.cost;loseHP(c.life+heldCount(curse.bleed));S.hand.splice(i,1);S.used++
 const pain=c.life?guardGain(r.painGuard||0):0
 S.guard+=pain
 if(c.spend){
  S.power=0
  if(S.kind===2)host.toxin=0
 }
 const count=c.hits
 if(c.rawHit)S.struck=true
 for(const foe of c.area?alive():[host]){
  if(S.hp<=0)break
  const before=foe.eh
  if(c.strip)foe.shell=foe.reflect=0
  if(c.rawHit){
   for(let j=0;j<count&&foe.eh>0&&S.hp>0;j++){
    const damage=directDamage(c,foe)
    const bypass=c.pierce?damage:Math.min(damage,r.corrosion||0)
    const absorbed=Math.min(foe.shell,damage-bypass)
    foe.eh-=damage-absorbed
    foe.shell-=absorbed
    if(foe.reflect&&foe.eh>0)hurt(foe.reflect)
   }
   if(r.chain&&foe.eh>0&&S.hp>0)foe.eh-=outgoing(foe.toxin*r.chain)
  }
  if(c.pulse&&foe.eh>0&&S.hp>0)foe.eh-=outgoing(foe.toxin*c.pulse)
  if(c.rawHit||c.pulse)hits.push({foe,damage:before-Math.max(0,foe.eh),count})
  if(S.hp<=0)break
  if(c.finish&&foe.eh<=0)heal(c.finish)
  if(c.weak)foe.weak=(foe.weak||0)+c.weak
  if(c.expose)foe.exposed=(foe.exposed||0)+c.expose
  if(c.sap)foe.rage=Math.max(0,foe.rage-c.sap)
 }
 const guardBefore=S.guard,energyBefore=S.energy,stackBefore=S.power
 let drawn=0
 if(S.hp>0){
  if(c.spendAfter)host.toxin=S.power=0
  if(c.rule)r[c.rule]=(r[c.rule]||0)+c.amount
  if(c.add)gainStacks(c.add+has(6))
  if(c.double)gainStacks(S.power)
  if(c.mist)mist(c.mist)
  if(c.doubleAll)for(const foe of alive())infect(foe,foe.toxin)
  if(c.spreadHost)for(const foe of alive())if(foe!==host)infect(foe,host.toxin)
  if(firstAttack)gainStacks((r.firstMass||0)+(r.firstToxin||0))
  const firstSkill=c.type==='Skill'&&!S.skillPlayed
  if(firstSkill){
   S.skillPlayed=true;gainStacks(r.firstSkillLight||0)
  }
  if(third)gainStacks((r.aurora||0)+(r.thirdMass||0))
  if(c.add||c.double||c.mist||c.doubleAll||c.spreadHost)gainGuard(r.toxinGuard||0)
  if(c.weak||c.sap||c.expose)gainGuard(r.debuffGuard||0)
  if(c.type==='Power')gainGuard(r.powerGuard||0)
  if(!c.cost)gainGuard(r.zeroGuard||0)
  S.guard+=c.block
  gainGuard((c.once?5*has(17):0)+(third?5*has(15):0))
  S.energy+=c.energy
  if(has(8)){
   S.chloroplast=((S.chloroplast||0)+1)%10
   if(!S.chloroplast)S.energy++
  }
  S.nextEnergy+=c.nextEnergy||0
  S.nextDraw+=c.nextDraw||0
  S.nextGuard+=c.nextGuard||0
  S.delay+=c.delay||0
  heal(c.heal+(c.harvest||0)*alive().filter(e=>e.toxin).length)
  if(c.clone||c.recover)S.hand.push(c.clone?S.spent.at(-1):S.spent.pop())
  if(c.spawn)createCards(spineId,c.spawn)
  if(c.rawHit&&r.firstClone&&!S.copied&&!c.once){
   createCards(id,r.firstClone);S.copied=true
  }
  drawn=c.draw+(S.used===3?r.lateDraw||0:0)+(firstSkill?r.skillDraw||0:0)+(c.type==='Power'?r.powerDraw||0:0)
  take(drawn)
 }
 ;(c.once?S.banished:S.spent).push(id)
 // Report grants separately from costs and reflected damage. The view is
 // ephemeral so reading a card can never change its effects on the next play.
 const view=c.printed?{...c,block:S.guard-guardBefore+pain,energy:S.energy-energyBefore,draw:drawn}:c
 if(c.add&&!c.double&&!c.mist&&S.power>stackBefore)view.stackValue=S.power-stackBefore
 return {c,hits,view}
}
function play(i){
 if(busy||S.phase!=='fight'||S.hand[i]==null)return
 const error=blocked(card(S.hand[i],true))
 if(error){sound('error');return flash(error)}
 castCard(i)
 const hp=S.hp,{c,hits}=resolveGene(i)
 let damage=0
 for(const hit of hits){
  damage+=hit.damage
  effect(c.model,hit.damage,true,hit.damage?'-'+hit.damage:'Blocked',false,hit.count,S.group.indexOf(hit.foe))
 }
 if(!hits.length)effect(c.model,0,c.target==='enemy',c.block?'+'+c.block+' Guard':c.name)
 logEntry(c.name+(hits.length?' · '+damage+' damage':'')+(c.block?' · +'+c.block+' Guard':'')+(hp!==S.hp?' · '+(S.hp-hp)+' HP':''))
 check()
}
function phaseChange(e){
 if(e.tun||e.eh>e.em*.5||e.eh<=0)return
 if(e.id===34){
  e.tun=1;e.shell+=32;e.awaken=S.turn+1
  logEntry('Tun formed · +32 shell')
 }else if(transforms.has(e.id)){
  e.tun=1;e.rage+=3
  const power=4+Math.round(S.n*.17)
  e.moves=[['Rend',power,2,'',0],['Darken',power,1,'e',1],['Harden',0,1,'s',power]]
  logEntry(foes[e.id][0]+' transformed · +3 strength')
 }
}
function settle(afterVolley=false){
 const fallen=S.group.filter(e=>e.eh<=0&&!e.fallen)
 const kills=fallen.filter(e=>!e.consumed).length
 if(kills&&S.hp>0){
  gainGuard(kills*(S.rules.killGuard||0))
  heal(kills*(S.rules.killHeal||0))
  mist(kills*(S.rules.deathMist||0))
  const count=kills*(S.rules.killDraw||0)
  if(afterVolley)S.nextDraw+=count
  else take(count)
 }
 for(const e of fallen)e.fallen=true
 for(const e of alive()){
  if(enraged.has(e.id)&&fallen.length)e.rage+=2*fallen.length
  phaseChange(e)
 }
 if(target().eh<=0&&alive().length)aim(S.group.indexOf(alive()[0]))
}
// Enemy damage resolves in formation order. Support and feeding resolve
// after the volley so the visible intent stays accurate.
function heldPenalty(){
 return {damage:2*heldCount(curse.barbs)+7*heldCount(curse.rupture),loss:S.hand.length*heldCount(curse.crowding)}
}
function volley(){
 const moves=[],events=[]
 let drain=0,slow=0
 S.fray=0
 gainGuard(S.energy*(S.rules.bankGuard||0))
 // Count the complete hand before discards, Retain or Exhaust.
 const {damage,loss}=heldPenalty()
 if(damage||loss){
  const hit=hurt(damage)+loseHP(loss)
  logEntry('Curses · '+[damage&&damage+' damage',loss&&'Lose '+loss+' HP'].filter(Boolean).join(' · '))
  events.push([4,hit,false,hit?'−'+hit:'Blocked',false,1,0])
  if(!S.hp)return {moves,events,drain,slow}
 }
 for(const e of alive()){
  e.exposed=0
  const poison=outgoing(e.toxin)
  if(poison){e.eh-=poison;events.push([4,poison,true,'-'+poison,false,1,S.group.indexOf(e)])}
  if(e.eh<=0)continue
  const move=intent(0,e),{damage,hits,code,val,name}=move
  e.weak=0
  if(code==='b')S.guard=0
  const hit=hurt(damage*hits)
  e.shell=code==='s'?val:0;e.reflect=code==='r'?val:0
  if(code==='f')S.fray=1
  if(code==='p')e.rage+=val
  if(code==='h'||code==='l')e.eh=Math.min(e.em,e.eh+(code==='h'?val:hit))
  if(code==='d')slow=1
  if(code==='e')drain=1
  events.push([damage?0:1,hit,false,damage?(hit?'-'+hit:'Blocked'):name,true,hits,S.group.indexOf(e)])
  moves.push({e,move})
 }
 return {moves,events,drain,slow}
}
function support(moves){
 for(const {e,move:{code,val}} of moves){
  if(e.eh<=0)continue
  if(code==='g')for(const other of alive())other.shell+=val
  if(code==='a')for(const other of alive())other.eh=Math.min(other.em,other.eh+val)
  if(code==='c'){
   const meal=alive().filter(o=>o!==e).sort((a,b)=>a.eh-b.eh)[0]
   if(meal){e.eh=Math.min(e.em,e.eh+Math.ceil(meal.eh/2));meal.eh=0;meal.consumed=true;e.rage+=val;logEntry('Consumed '+foes[meal.id][0])}
  }
  if(code==='v'&&!e.revived&&alive().length<5){
   const ally=S.group.find(o=>o.eh<=0&&encounterRank(o.id)==='Hunt')
   if(ally){
    Object.assign(ally,{eh:Math.ceil(ally.em*.4),fallen:false,consumed:false,weak:0,exposed:0,toxin:0,shell:0,reflect:0})
    if(ally===target())S.power=S.kind===2?0:S.power
    e.revived=true;logEntry('Revived '+foes[ally.id][0])
   }
  }
  if(code==='m'&&!e.called&&S.group.length<5){
   const id=regions[zone()].residents[0]
   S.group.push(spawn(id,.29,'Hunt'));e.called=true;discover([id])
   logEntry('Summoned '+foes[id][0])
  }
 }
}
function end(){
 if(busy||S.phase!=='fight')return
 cancelAim();sound('turn')
 if(S.kind===0)S.power=Math.min(S.power,S.rules.keepMass||0)
 S.reserved=Math.min(S.energy,S.rules.reserve||0)
 const hp=S.hp,{moves,events,drain,slow}=volley()
 for(const event of events)effect(...event)
 for(const {e,move} of moves)logEntry(foes[e.id][0]+' · '+move.name+' · '+move.desc)
 support(moves);settle(true)
 logEntry([hp>S.hp?'Lost '+(hp-S.hp)+' HP':'No HP lost',drain?'-1 energy':'',slow?'-1 draw':''].filter(Boolean).join(' · '))
 if(!alive().length||S.hp<=0)return check()
 S.guard=bossTrait('amber')?Math.min(10,S.guard):has(7)?Math.floor(S.guard/2):0
 const retained=[]
 for(const id of S.hand){
  if(id===curse.brittle)S.brittleTurn=S.turn+1
  if(id===curse.lethargy)S.lethargyTurn=S.turn+1
  if(id===curse.husk||id===curse.ballast)S.banished.push(id)
  else (geneOf(id).effects.retain?retained:S.spent).push(id)
 }
 S.hand=retained
 draw(drain,slow)
}
// Resolve once at victory. Taking, swapping or leaving the sample cannot reroll it.
function combatVesicle(){
 const chance=S.vesicleChance??30
 const dropped=S.event===10||rollRun()<chance/100
 S.vesicleChance=S.rank==='Boss'?30:Math.max(0,Math.min(100,chance+(dropped?-10:10)))
 return dropped?randomVesicle():null
}
function check(){
 if(S.hp<=0){S.phase='lost';sound('loss');render();return}
 settle()
 if(alive().length){render();return}
 if(S.rank==='Hunt'){S.normal++;if(S.version>=9)S.floorWins++}
 if(S.version>=9)S.clearedFight=true
 S.defeated+=S.group.length
 S.kills++
 earnXP()
 S.gain=bossTrait('hunger')?0:(S.rank==='Boss'?25:S.rank!=='Hunt'?15:5+zone())+Math.floor(rollRun()*7)+5*has(12)
 S.sample=combatVesicle()
 const feeding=S.rank==='Boss'?18:S.rank==='Elite'?5:3
 S.dna+=S.gain;S.food=bossTrait('echo')?0:Math.min(S.max-S.hp,feeding+has(5)*4);heal(S.food)
 S.choices=S.n===runLength(S)?[]:geneChoices(S.rank)
 S.phase='reward'
 if(S.n===runLength(S)&&S.rank==='Boss'){
  S.phase='evolve';S.bossOffer=true;S.options=adaptationChoices(true)
 }
 busy=true;save();consume();setTimeout(()=>{
   busy=false
   sound(S.phase==='evolve'?'power':hasRare(S.choices)?'rare':'reward')
   render()
 },fast?240:motion?1080:330)
}
function next(i){
 if(S.phase!=='reward'||busy)return
 if(i>=0)S.deck.push(S.choices[i]);else heal(4+(traitRules().skip||0))
 S.sample=null
 if(S.rank!=='Hunt')return offerAdaptation()
 advance()
}
function advance(){
 if(S.version>=9){
  S.streak=S.clearedFight?0:S.streak+1
  if(S.n===floorEnd(zone()))S.floorWins=0
  delete S.clearedFight;delete S.treasureDNA
 }
 preview=null;S.n++;S.phase='map'
 delete S.unlocked;delete S.challenger;delete S.sample;delete S.event;delete S.bargain;delete S.shop;delete S.tideResult;delete S.tideDamage;delete S.tideCurse;delete S.tideTrait
 sound('route');render()
}
const prunePrice=()=>50+15*(S.paidPrunes||0)
function serviceAllowed(mode,price){
 if(busy||S.dna<price)return false
 if(mode==='shed')return S.phase==='find'&&S.event===undertow.id&&S.tideResult==='remove'&&S.deck.length>1&&price===0
 if(mode==='up')return S.phase==='camp'&&price===0&&S.deck.some(canUpgrade)
 if(mode==='copy')return S.phase==='find'&&S.event===4&&price===bloomPrice
 if(mode==='sacrifice')return S.phase==='find'&&S.event===11&&S.deck.length>6&&price===0
 return mode==='cut'&&S.deck.length>6&&(
   S.phase==='shop'&&!S.shop.pruned&&price===prunePrice()||
   S.phase==='find'&&S.event===5&&price===0)
}
function refine(mode,price){
 if(!serviceAllowed(mode,price))return
 const [title,desc]={
   shed:['Undertow','Choose one gene to remove permanently.'],
   sacrifice:['Sacrifice one gene','Two other random genes will be enhanced.'],
   up:['Enhance a gene','Choose a gene to preview its upgrade.'],
   cut:['Prune one gene','This gene leaves your deck for the rest of the run.'],
   copy:['Copy one gene','Add another copy to your deck.']
 }[mode]
 popup(title,'<p>'+desc+(price?'　◇ '+price+' DNA':'')+'</p><div class="grid">'+
   S.deck.map((id,i)=>(mode==='up'&&!canUpgrade(id)||mode==='sacrifice'&&canUpgrade(id)&&S.deck.filter(canUpgrade).length<3)?'':face(mode==='copy'?adaptedGene(id):id,
     mode==='up'?'previewUpgrade('+i+')':"modify("+i+",'"+mode+"',"+price+")")).join('')+'</div>')
}
function previewUpgrade(i){
 const id=S.deck[i]
 if(!serviceAllowed('up',0)||id==null||!canUpgrade(id))return
 popup('Enhance this gene?',`<div class="upgrade-preview">
  <div class="upgrade-pair">
   <section><small>Current</small>${face(id)}</section>
   <svg viewBox="0 0 72 48" aria-hidden="true"><path d="M6 24H63M43 5L63 24 43 43" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>
   <section><small>Upgraded</small>${face(id+upgradeOffset)}</section>
  </div>
  <div class="upgrade-actions">
   ${btn('Cancel',"refine('up',0)")}
   ${btn('Confirm',"modify("+i+",'up',0)",'gold')}
  </div></div>`)
}
function modify(i,mode,price){
 if(!serviceAllowed(mode,price)||S.deck[i]==null||mode==='up'&&!canUpgrade(S.deck[i]))return
 closeBox();S.dna-=price
 if(mode==='up')S.deck[i]+=upgradeOffset
 else if(mode==='copy')S.deck.push(adaptedGene(S.deck[i]))
 else {
  S.deck.splice(i,1)
  if(mode==='sacrifice'){
   const eligible=S.deck.map((id,k)=>k).filter(k=>canUpgrade(S.deck[k]))
   for(const k of shuffle(eligible).slice(0,2))S.deck[k]+=upgradeOffset
  }
 }
 if(S.phase==='shop'){
  S.shop.pruned=true
  S.paidPrunes=(S.paidPrunes||0)+1
  render()
 }else advance()
}
function ancestralPool(){
 S.phase='ancestral'
 S.choices=shuffle(Object.values(starters[S.kind])).map(adaptedGene)
 render()
}
function reclaim(i){
 if(!['ancestral','archive'].includes(S.phase))return
 if(i>=0)S.deck.push(S.choices[i])
 advance()
}
const foeColor=i=>colors[(i+Math.floor(i/6))%colors.length]
const enemy=i=>cell(i+3,foeColor(i))
const artwork=(model,id)=>`<canvas class="art" data-model="${model}" data-id="${id}"></canvas>`
function handText(i,c){
 if(c.type==='Curse')return c.description
 // Use the same isolated resolution as targeting, including triggered Guard,
 // additional draws and energy refunds. Show potential grants even when short on energy.
 const view=blocked(c,true)?c:trial(()=>resolveGene(i,c).view)
 return geneText(view,false,true)
}
function face(id,fn='',locked=0,handIndex=-1){
 let live=fn.startsWith('selectGene('),c=card(id,live),h=({Attack:'#ffab8a',Skill:cells[c.kind]?.[1],Power:'#c7afff',Curse:'#ff879c'})[c.type]
 const dim=live&&blocked(c)
 const combo=live&&!dim&&(c.boosted||c.hits>1&&(S.rules.mouths||has(11)&&!S.struck)||c.hit&&(S.kind===0&&S.power||S.rules.chain&&target().toxin)||c.block&&bossTrait('tide')||c.pulse&&S.power||c.scale&&S.power)
 return `<button data-gene="${id}" data-type="${c.type}" data-tier="${c.tier.name}" class="card ${dim?'dim':combo?'combo':''}" style="--h:${h}" onclick="${fn}">
 <b>${c.cost}</b><em class="rarity"><i aria-hidden="true">${c.tier.symbol}</i> ${c.tier.name}</em>
 <strong${upgraded(id)?' class="enhanced-name"':''}>${c.name}</strong>${artwork(c.model,id)}
 <small>${locked?'Lv '+locked+' · ':''}${c.type==='Curse'?(id===curse.rupture?'Playable':'Unplayable'):c.type}${c.starter==='main'?' · Strike':c.starter==='shield'?' · Defend':c.once&&!c.rule?' · Once':''}</small><span${live?' class="live-text"':''}>${keywordText(live?handText(handIndex,c):c.description??c.text)}</span></button>`
}
function tierCounts(ids){
 const visible=ids.some(curseOf)?[...tiers,curseTier]:tiers
 return '<div class="tier-counts">'+visible.map(t=>{
   const count=ids.filter(id=>geneOf(id).tier===t).length
   return `<span data-tier="${t.name}">${t.symbol} ${count} ${t.name}</span>`
 }).join('')+'</div>'
}
function hpbar(n,max){return `<div class="bar"><i style="width:${100*Math.max(0,n)/max}%"></i><strong>${n} / ${max}</strong></div>`}
function sessionMenu(){
 popup('Drift · Depth '+S.depth,'<p>Seed '+S.seed+' · '+zones[zone()]+' · Boss · '+foes[floorBoss()][0]+'</p><div class="journal">'+btn('Transfer save','transferSave()')+btn('Copy seed link','shareSeed(S)')+btn(progressLabel(S.kind),'progression(S.kind)')+btn('Gene library','library(S.kind)')+btn('Adaptation library','adaptationLibrary()')+btn('Bestiary','bestiary()')+btn('History','historyView()')+btn('Guide','guide()')+btn('Save and exit','closeBox();choose(S.kind)')+btn('Abandon run',"confirmRetirement('quit')",'retire')+'</div>')
}
function header(){return `<header><button class="session" onclick="sessionMenu()">☰ Menu</button><small>${zones[zone()]} · ${S.n}/${runLength(S)} <span class="apex-label">· ${foes[floorBoss()][0]}</span></small>${adaptationBar()}<div>${btn('Map','viewMap()')} ${btn('Vesicles · '+S.bag.length+'/'+capacity,'inventory()','bag')}　♥ ${Math.max(0,S.hp)}/${S.max}　◇ ${S.dna} DNA　${btn('Genome · '+S.deck.length,'deck()')}</div></header>`}
function closeBox(){hideTip();$('#modal').close()}
function popup(title,body){
 cancelAim();hideTip()
 const m=$('#modal')
 m.innerHTML=`<div class="popup-title"><h2 id="popup-heading">${title}</h2>
  <button class="close" aria-label="Close" onclick="closeBox()">×</button></div>`+body
 m.showModal();m.scrollTop=0;paint();centerMap(m)
}
function deck(mode='deck'){
 const ids=mode==='pile'?S.pile.slice().sort((a,b)=>a-b):S[mode]
 popup(({deck:'Your genome',pile:'Draw pile · unordered',spent:'Discard pile',banished:'Used this fight'})[mode],
 `<p>${unit()[0]}　·　${unit()[4]}</p>${tierCounts(ids)}${passives()}<div class="grid">${ids.map(id=>face(id)).join('')||'Empty'}</div>`)
}
// Selection is UI state only. Never spend energy or advance the RNG on hover.
let picked=null,pointer=null,arrowFrame=0
function trial(fn){
 const real=S
 S={...real,group:real.group.map(e=>({...e})),rules:{...real.rules},log:real.log.slice(),
    hand:real.hand.slice(),spent:real.spent.slice(),pile:real.pile.slice(),banished:real.banished.slice()}
 try{return fn()}finally{S=real}
}
function forecastPlay(i,index){
 return trial(()=>{
  aim(index)
  const gene=card(S.hand[i],true)
  if(blocked(gene))return {c:gene,changes:S.group.map(()=>blocked(gene)),invalid:true,guard:S.guard,cost:0,loss:0}
  const before=S.group.map(e=>({...e})),health=S.hp
  const {view:c}=resolveGene(i,gene)
  settle()
  const changes=S.group.map((e,j)=>{
   const prev=before[j],damage=prev.eh-Math.max(0,e.eh)
   return [damage?'−'+damage+' HP':'',prev.shell>e.shell?'−'+(prev.shell-e.shell)+' shell':'',
    e.eh>0&&e.toxin!==prev.toxin?'Toxin '+e.toxin:'',e.weak> (prev.weak||0)?'Weak '+e.weak:'',e.exposed>(prev.exposed||0)?'Expose '+e.exposed:'',e.eh<=0?'Kill':''].filter(Boolean).join(' · ')
  })
  const cost=health-S.hp,guard=S.guard
  if(S.hp>0&&alive().length)volley()
  return {changes,guard,cost,loss:Math.max(0,health-cost-S.hp),c}
 })
}
function cancelAim(){
 if(!picked)return
 const label=$('.raised .live-text')
 if(label)label.innerHTML=picked.original
 picked=null
 root.classList.remove('aiming','targeting')
 for(const el of root.querySelectorAll('.raised')){el.classList.remove('raised');el.setAttribute('aria-pressed','false')}
 for(const el of root.querySelectorAll('.prediction'))el.textContent=''
 $('#trace')?.remove();$('#aim-note')?.remove()
 cancelAnimationFrame(arrowFrame);arrowFrame=0
}
function drawBranches(path,x,y){
 // Only living prey have a portrait. Measure in viewport coordinates so
 // the fork follows both the scrolling hand and the responsive lineup.
 const targets=Array.from(root.querySelectorAll('.lineup .foe .cell'),el=>{
  const r=el.getBoundingClientRect()
  return [r.left+r.width/2,r.top+r.height*.7]
 })
 const center=targets.reduce((sum,[a])=>sum+a,0)/targets.length
 const row=Math.max(...targets.map(([,b])=>b))
 const fork=row+Math.min(102,(y-row)*.4)
 const mid=(y+fork)/2
 path.setAttribute('d',`M${x} ${y} C${x} ${mid} ${center} ${mid} ${center} ${fork}`)
 const branches=path.parentNode.querySelectorAll('.branch')
 targets.forEach(([a,b],i)=>{
  const reach=(fork-b)*.6
  branches[i].setAttribute('d',`M${center} ${fork} C${center} ${fork-reach*.55} ${a} ${b+reach} ${a} ${b}`)
 })
}
function drawArrow(){
 arrowFrame=0
 const el=$('.raised'),path=$('#trace path')
 if(!el||!path)return
 const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+5
 if(picked?.branches)return drawBranches(path,x,y)
 const hero=picked?.type==='self'?$('.hero .cell').getBoundingClientRect():null
 if(!hero&&!pointer)return
 const [a,b]=hero?[hero.left+hero.width/2,hero.top+hero.height*.65]:pointer
 const dx=a-x,dy=b-y
 const bend=Math.min(105,Math.hypot(dx,dy)*.28)
 path.setAttribute('d','M'+x+' '+y+' Q'+(x+dx*.28)+' '+(y+dy*.68-bend)+' '+a+' '+b)
}
function moveArrow(){
 if(picked&&!arrowFrame)arrowFrame=requestAnimationFrame(drawArrow)
}
function suggestTarget(i){
 if(!picked)return
 const p=picked.plans[i]||picked.plans[S.target]
 const note=$('#aim-note span')
 const label=$('.raised .live-text')
 if(label)label.innerHTML=p.c.type==='Curse'?picked.original:geneText(p.c,false,true)
 if(p.invalid){note.textContent='Choose prey with Toxin';return}
 note.innerHTML=p.c.name+' · '+geneText(p.c,true,true)+' · '+(picked.type==='enemy'?'Choose prey':'Tap arena to cast')+
  ' · Guard '+p.guard+(p.cost?' · '+(p.cost>0?'−':'+')+Math.abs(p.cost)+' HP':'')+' · Next volley −'+p.loss+' HP'
}
function selectGene(i){
 if(busy||S.phase!=='fight'||S.hand[i]==null)return
 const same=picked?.i===i
 cancelAim();hideTip()
 if(same)return sound('back')
 const c=card(S.hand[i],true),error=blocked(c)
 const canRetarget=c.target==='enemy'&&(c.spend||c.spendAfter)&&!S.power&&S.energy>=c.cost&&!playLimit()&&alive().some(e=>e.toxin)
 if(error&&!canRetarget){sound('error');return flash(error)}
 sound('select')
 const targeted=c.target==='enemy',el=document.querySelectorAll('.hand .card')[i]
 const plans={}
 const count=c.target==='all'?alive().length:0
 const branches=count>=2?count:0
 picked={i,type:c.target,plans,branches,original:el.querySelector('.live-text').innerHTML}
 root.classList.add('aiming')
 el.getAnimations().forEach(animation=>animation.cancel())
 el.classList.add('raised');el.setAttribute('aria-pressed','true')
 root.insertAdjacentHTML('beforeend','<div id="aim-note" role="status"><span></span>'+btn('Cancel','cancelAim()')+'</div>')
 if(targeted)root.classList.add('targeting')
 if(targeted||c.target==='self'||branches){
  const tip='<path class="branch" marker-end="url(#arrowhead)"/>'
  root.insertAdjacentHTML('beforeend','<svg id="trace" aria-hidden="true"><defs><marker id="arrowhead" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><polygon points="0 0,7 3.5,0 7,2 3.5" fill="#ffe8a9"/></marker></defs>'+(branches?'<path/>'+tip.repeat(branches):tip)+'</svg>')
  moveArrow()
 }
 if(!targeted)plans[S.target]=forecastPlay(i,S.target)
 for(const foe of root.querySelectorAll('.foe')){
  const j=+foe.dataset.foe
  if(targeted)plans[j]=forecastPlay(i,j)
  foe.querySelector('.prediction').textContent=(plans[j]||plans[S.target]).changes[j]||(targeted?'Target':'')
 }
 suggestTarget(S.target)
 if(targeted&&matchMedia('(pointer: coarse), (max-height: 520px)').matches){
  const bounds=$('.lineup').getBoundingClientRect()
  if(bounds.top<75||bounds.bottom>innerHeight)window.scrollBy(0,bounds.top-80)
 }
}
function clickFoe(index){
 if(!picked)return aim(index,true)
 const i=picked.i
 if(picked.plans[index]?.invalid)return flash('Choose prey with Toxin')
 if(picked.type==='enemy')aim(index)
 play(i)
}
document.addEventListener('click',e=>{
 if(!picked||busy||$('#modal').open||picked.type==='enemy')return
 if(e.target.closest('.hero .status')){e.stopPropagation();play(picked.i);return}
 if(e.target.closest('button,dialog,#tools,header'))return
 play(picked.i)
},true)
document.addEventListener('contextmenu',e=>{if(picked){e.preventDefault();cancelAim()}})
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'){pointer=null;return}
 pointer=[e.clientX,e.clientY];if(picked?.type==='enemy')moveArrow()
})
document.addEventListener('pointerdown',e=>{pointer=e.pointerType==='touch'?null:[e.clientX,e.clientY]})
document.addEventListener('pointerover',e=>{
 const foe=e.target.closest('.foe')
 if(picked?.type==='enemy'&&foe&&!foe.contains(e.relatedTarget))suggestTarget(+foe.dataset.foe)
})
document.addEventListener('pointerout',e=>{
 if(picked?.type!=='enemy')return
 const foe=e.target.closest('.foe')
 if(foe&&!foe.contains(e.relatedTarget))suggestTarget(S.target)
})
window.addEventListener('scroll',moveArrow,true)
window.addEventListener('resize',moveArrow)
function combatLog(){
 popup('Combat log','<div class="combatlog">'+S.log.slice().reverse().map(entry=>'<p>'+entry+'</p>').join('')+'</div>')
}
function battleView(){
 let [name,h,,stat]=unit()
 let buffs=[S.brittleTurn===S.turn?'Brittle · −33% Guard':'',S.lethargyTurn===S.turn?'Lethargy · −33% damage':'',
  S.hand.includes(curse.limit)?'Lockjaw · '+Math.max(0,3-S.used)+' plays left':'',S.fray?'Frayed · this turn':'',S.scars&&S.turn===1?'Borrowed heart':'',has(11)&&!S.struck?'Double strike':'',
  S.delay?'Next blast '+S.delay:'',S.nextDraw?'Next draw +'+S.nextDraw:'',S.nextGuard?'Next Guard +'+S.nextGuard:'',S.nextEnergy?'Next energy +'+S.nextEnergy:''].filter(Boolean)
 const activeRules=[...new Set(S.banished.filter(id=>card(id).rule))]
 const pressure=S.rank!=='Hunt'||S.turn<huntGraceTurns?'':S.turn===huntGraceTurns?
  'Enemy damage +'+huntGrowth+'% next turn':'Enemy damage ×'+huntMultiplier(S.turn).toFixed(2)
 const rareBuffs=activeRules.length?'✦ Active powers · '+activeRules.length:''
 const penalty=heldPenalty()
 let total=penalty.damage
 let lineup=alive().map(e=>{
   let i=S.group.indexOf(e),a=intent(0,e),id=e.id
   const poisonedOut=outgoing(e.toxin)>=e.eh
   if(!poisonedOut)total+=a.damage*a.hits
   let effects=[e.shell?'Shell '+e.shell+' (1t)':'',e.reflect?'Reflect '+e.reflect+' (1t)':'',e.rage?'Strength +'+e.rage:'',e.toxin?'Toxin '+e.toxin:'',e.weak?'Weak '+e.weak:'',e.exposed?'Exposed '+e.exposed:''].filter(Boolean)
   return `<button class="foe ${i===S.target?'target':''}" data-foe="${i}" style="--h:${foeColor(id)}" onclick="if(!busy)clickFoe(${i})" title="${foes[id][3]+specialNote(id)}"><span class="prediction"></span>
    <div class="status"><strong>${poisonedOut?'Lethal Toxin':a.name}</strong><div>${poisonedOut?'Falls before acting':a.desc}</div></div>${enemy(id)}<h2>${foes[id][0]}</h2>${hpbar(e.eh,e.em)}
    <div class="sub">${effects.join(' · ')||(i===S.target?'◆ Target':'Select')}</div></button>`
 }).join('')
 const loss=trial(()=>{const hp=S.hp;volley();return Math.max(0,hp-S.hp)})
 const forecast=loss>=S.hp?'Lethal · −'+loss+' HP':loss?'−'+loss+' HP':total?'Fully guarded':'No HP loss'
 return `<div class="arena size${alive().length}"><div class="hero" style="--h:${h}"><button class="status" onclick="guide()">${stat} ${S.power}${S.kind===0?' · this turn':''}　·　Guard ${S.guard}</button>
 ${dress.has(S.kind)?'<div class="dressed">'+cell(S.kind,h)+regalia(S.kind)+'</div>':cell(S.kind,h)}<h2>${name}</h2>${hpbar(S.hp,S.max)}<div class="sub">${buffs.join(' · ')||' '}</div>
 ${rareBuffs?btn(rareBuffs,"deck('banished')",'rule-list'):''}</div>
 <div class="turn"><small>Turn ${S.turn}${pressure?'<span class="pressure">'+pressure+'</span>':''}</small><div aria-live="polite"><strong class="incoming">${total} incoming${penalty.loss?' · Lose '+penalty.loss+' HP':''}</strong><div class="forecast ${loss?'danger':''}">${forecast}</div></div><div class="hint">${S.note||(S.group.length>1?'Select prey to aim.':'Play cards to feed and evolve.')}</div>${btn('Inspect prey','info()')}${btn('Log','combatLog()')}</div>
 <div class="lineup">${lineup}</div></div>
 <div class="rail"><strong>ϟ　${S.energy} Energy</strong><div>${btn('Draw '+S.pile.length,"deck('pile')")}${btn('Discard '+S.spent.length,"deck('spent')")}${S.banished.length?btn('Used '+S.banished.length,"deck('banished')"):''}</div>${btn('End turn　›','end()','gold')}</div>
 <div class="hand" style="--count:${Math.max(5,S.hand.length)}">${S.hand.map((id,i)=>face(id,'selectGene('+i+')',0,i)).join('')||btn('Draw a new hand　›','end()')}</div>`
}
function info(){
 const f=foes[target().id]
 popup(f[0],'<p>'+f[3]+specialNote(target().id)+'</p>'+(S.rank==='Hunt'?'<p>'+huntRule+'</p>':'')+target().moves.map((_,i)=>{let m=intent(i);return '<p><strong>'+(i?'Turn '+(S.turn+i):'Now')+'　'+m.name+'</strong>　'+m.desc+'</p>'}).join('')+'<p>Current strength shown. Shell absorbs hits for one turn. Reflect returns damage per hit. Drain heals for HP lost. Strength adds to every subsequent hit.</p>')
}
function render(){
 cancelAim();hideTip()
 if(S.phase!=='fight')clearEffects()
 if(['lost','won','retired'].includes(S.phase)){
   const win=S.phase==='won',quit=S.phase==='retired'
   const entry=recordRun(S,win?'Victory':quit?'Retired':'Defeat')
   try{localStorage.removeItem(key)}catch{}
   panel(`<small>${win?'The Rift is still':quit?'The drift ends':'The current takes you'}</small><h1>${win?'Life prevails':quit?'Run abandoned':'Dissolved'}</h1>${!quit&&S.tideResult==='hurt'?'<p>The undertow swept you away. You lost '+S.tideDamage+' HP.</p>':''}<p>${unit()[0]}　·　${S.defeated} prey consumed　·　Node ${S.n} / ${runLength(S)}</p>`+xpSummary(entry,'results')+`<nav class="journal">`+btn('New drift','choose()','gold')+btn('Level details','progression(S.kind)','growth-link')+btn('Drift history','historyView()')+btn('Copy seed '+S.seed,'shareSeed(S)')+'</nav>')
   if(entry.xp)animateXP(entry.xp)
   return
 }
 save()
 let ui=header()
 if(S.phase==='fight')ui+=battleView()
 if(S.phase==='map')ui+=mapView()
 if(S.phase==='find')ui+=eventView()
 if(S.phase==='camp')ui+=campView()
 if(S.phase==='shop')ui+=shopView()
 if(S.phase==='reward')ui+=`<small>${S.group?.length>1?S.group.length+" prey":foes[S.id][0]} consumed　·　+${S.gain} DNA　·　+${S.food} HP</small><h2 class="big">Choose a gene</h2>${sampleReward()}<div class="hand loot">${S.choices.map((id,i)=>face(id,'next('+i+')')).join('')}</div>`+btn('Skip gene and heal '+(4+(traitRules().skip||0)),'next(-1)')+(S.rank!=='Hunt'?'<small>Next · '+(S.rank==='Boss'?'Boss':'Elite')+' adaptation</small>':'')
 if(S.phase==='ancestral')ui+=`<small>Rare discovery　·　Ancestral Pool</small><h2 class="big">Recover a starter gene</h2><div class="hand">${S.choices.map((id,i)=>face(id,'reclaim('+i+')')).join('')}</div>`+btn('Leave the pool','reclaim(-1)')
 if(S.phase==='archive')ui+='<small>Rare discovery</small><h2 class="big">Choose a rare gene</h2><div class="hand loot">'+S.choices.map((id,i)=>face(id,'reclaim('+i+')')).join('')+'</div>'+btn('Leave','reclaim(-1)')
 if(S.phase==='evolve')ui+=adaptationView()
 panel(ui)
}

function oddsTable(){
 const meter=cache()?.rareMeter??rareStart
 return `<table class="odds"><caption>Upcoming rolls · Rare meter ${meter}%</caption>
 <thead><tr><th>Slot</th>${tiers.map(t=>`<th data-tier="${t.name}">${t.symbol} ${t.name}</th>`).join('')}</tr></thead>
 <tbody>${['Hunt','Elite','Boss','Shop','Shop Power'].map(rank=>`<tr><th>${rank} · ${rank==='Shop Power'?6:1}</th>${rewardOdds(rank,meter+(rank==='Shop Power'?5*rareStep:0),rank==='Shop Power'?'Power':null).map(n=>'<td>'+n+'%</td>').join('')}</tr>`).join('')}</tbody></table>`
}
function guide(){
 popup('Field guide',`
 <p>Select a gene, then tap its prey. An arrow to your organism marks a self effect. A branching arrow points to all affected prey. Tap anywhere in the arena for self and area effects. Tap the selected gene again or use Escape or right-click to cancel. Green numbers are above the printed value and red numbers are below it. Damage on a gene is per hit before shell. Check each prey for actual HP loss. A gold spark marks a current synergy. Select prey without a gene to inspect it, target a vesicle or choose whose Toxin to spend.</p>
 <p><strong>Guard</strong> absorbs damage first. Losing HP ignores Guard. Exhaust removes a card for this fight. Curses in hand trigger before enemy attacks. Overgrowth counts the entire hand before discards and exhaust. Brittle and Lethargy last one turn and round gains or damage down. Ending a turn discards unretained cards, resolves the enemy’s move and deals a fresh hand. Cards marked Once return next fight.</p>
 <p>Every deck starts with plain Strikes (7 damage), Defends (6 Guard) and one copy each of two signature genes. Find more sources of Mass, Light or Toxin in your rewards.</p>
 <p><strong>Amoeba</strong> gains 1 damage per hit per Mass. Mass expires at End Turn unless preserved. Play Absorb before Split Fang.</p>
 <p><strong>Euglena</strong> gains 1 extra energy each turn for every 3 Light stored. Radiate grants 1 Light once per fight. Solar Flare deals 2 more damage per Light.</p>
 <p><strong>Stentor</strong> deals Toxin damage through shell before the enemy moves. Secrete applies 1 Toxin once per fight. Trigger Toxin with Bloom or double it with Red Tide. Light and Toxin reset after each fight.</p>
 <p>Swipe across a long hand or a map on mobile. The first three normal fights on floor one and first two on later floors use the easy pool. Elites do not count. ${huntRule} New runs have four floors of 13 nodes. Elites and Thermal Springs can first appear at node 6. Eligible rooms have an 8% elite chance at Depth 0 and 12% at higher depths. Elites cannot follow another elite. Every path has treasure at node 7 and a Thermal Spring at node 12. Event rooms start at 10% combat, rising 10 points per peaceful step to 95%. Shops take 3%, treasure 2%, and the rest are local events. Each floor has 12 local events and 3 shared ones. A shared event can return once per later floor. An Echo on the last floor offers a Shallows boss for elite rewards.</p>
 <p>Follow connected nodes on the map. The contents of battles and events stay hidden until you enter. At Thermal Springs, rest or enhance a card. Shops offer six genes, three non-boss adaptations and three vesicles for DNA. Shop pruning costs 50 DNA, rising by 15 after each paid prune this run. Salt Filter removes a gene for free. Ancestral Pools let you recover starter cards.</p>
 <p>Symbiotic bloom requires ${bloomPrice} DNA. You can leave events for free except <strong>Undertow</strong>, which rolls immediately. Each outcome has a 1 in 6 chance. Gain ${undertow.reward} DNA, gain an elite adaptation, remove a gene, lose 10% of maximum HP rounded up, heal fully or receive one of ten equally likely curses. The HP loss can kill you. Prune curses at shops or a Salt filter.</p>
 <p><strong>Curse trades</strong> are optional. A named curse is guaranteed. A random curse is drawn only after you accept, with equal odds for each of the ten. For Glass Molt, selecting a gene confirms the trade. Close the picker to reconsider.</p>
 <p><strong>Vesicles</strong> are single-use items. Carry up to three and use them in battle for no energy. Combat drop chance starts at 30% and resets after each boss. A miss adds 10 percentage points and a drop subtracts 10, even if you leave it. Random vesicles are 65% Common, 25% Uncommon and 10% Rare. Each organism has one exclusive at every rarity. Take it before you leave the gene reward.</p>
 <p><strong>Adaptations</strong> last for the whole drift. After picking or skipping your gene, an elite offers one adaptation. Each boss has its own trio. The final boss offers a cosmetic halo that stays with your organism. Ordinary rolls are 50% Common, 35% Uncommon and 15% Rare. An empty tier passes its odds to the remaining tiers proportionally. You may decline either reward. Review your adaptations in Genome. The fourth boss ends the drift.</p>
 <p><strong>Common</strong> genes cover your basic needs. <strong>Uncommon</strong> genes reward combinations. <strong>Rare</strong> genes can change how your organism fights. A + improves a card and keeps its rarity.</p>
 ${oddsTable()}
 <p>The Rare meter starts at ${rareStart}% and gains ${rareStep} points per gene in a reward or shop. If you see any Rare, it resets after the whole set, even when you skip it. Uncommon stays at 20% until Rare exceeds 80%. Then only the remainder is Uncommon.</p>
 <p>A hunt or elite can offer at most one Power. Boss offers have no Power limit. Shops roll three Attacks, two Skills and one Power in that order. The Power slot turns Common odds into Uncommon. Only the first generation of a shop affects the meter. Discoveries and starter recoveries are separate.</p>
 <p><strong>Flurries</strong> · ${glossary.Flurries} Tap an underlined keyword to see its meaning.</p>
 <p>Powers last until combat ends. Retain keeps an unplayed gene in your hand. Weak reduces each incoming hit this turn. Expose adds damage per hit this turn. Sap removes Strength. Pierce bypasses shell. Created and copied cards stay in this fight only.</p>
 <p>Elites add ${eliteRareBonus} points before the chance is limited to 0–100%. Boss rewards always offer three distinct Rares. Each gene offered after combat has its own ${rewardUpgradePercent}% chance to be upgraded. Shops never roll for upgrades.</p>
 <p>Three elite adaptations guarantee upgrades for new genes. Barbed flagella upgrades Attacks, Neural mesh upgrades Skills and Signal cascade upgrades Powers. This includes purchases and event rewards. Genes already in your deck stay as they are.</p>
 <p>Use keys 1–9 to select a card, arrows to aim, Enter to play, E to end your turn and G to open your genome. Use Menu to copy the seed link, review the bestiary or exit the drift. Your progress saves automatically on this device.</p>`)
}
function soundSettings(){
 const level=(key,label,value)=>`<label>${label}<input id="${key}-level" type="range" min="0" max="100" value="${value}" oninput="setLevel('${key}',this.value)" ${muted?'disabled':''}><output>${value}%</output></label>`
 popup('Sound & music',`<section class="mixer">
  <div class="levels">${level('music','Music',profile.music??55)}${level('effects','Effects',profile.effects??75)}</div>
  ${btn(muted?'Enable sound':'Mute all','toggleSound();soundSettings()')}
  <h3>Soundtrack</h3><div id="listening" role="status"></div>
  <div class="tracks">${themes.map((t,i)=>btn('<span>'+t.name+'</span><small>'+t.place+'</small>','listen('+i+')')).join('')}</div>
 </section>`)
 updateTracks()
}
function updateTracks(){
 const preview=soundtrack.preview(),id=soundtrack.current(),silent=muted||profile.music===0
 $('#listening').textContent=muted?'All sound muted':silent?'Music volume is zero':preview!==null?'Select again to return to the game score':id===null?'Choose a preview':'Now playing · '+themes[id].name
 document.querySelectorAll('.tracks button').forEach((el,i)=>{
  el.disabled=silent
  el.classList.toggle('playing',!silent&&id===i)
  el.setAttribute('aria-pressed',String(preview===i))
 })
}
function listen(i){
 soundtrack.wake()
 soundtrack.audition(soundtrack.preview()===i?null:i)
 updateTracks()
}
function setLevel(key,value){
 profile[key]=Number(value)
 $('#'+key+'-level').nextElementSibling.textContent=value+'%'
 soundtrack.levels();saveProfile();updateTracks()
 if(key==='effects')sound('tap')
}
function toggleSound(){
 muted=!muted
 if(!muted)soundtrack.wake()
 tools();soundtrack.levels()
 if(!muted)sound('tap')
}
$('#modal').addEventListener('close',()=>{if(soundtrack.preview()!==null)soundtrack.audition(null)})
// Unlock audio on a real user gesture, including the first tap on Resume.
function unlockAudio(e){
 if(e.isTrusted&&!e.repeat)soundtrack.wake()
}
document.addEventListener('click',unlockAudio,true)
document.addEventListener('keydown',unlockAudio,true)
document.addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(motion&&button?.matches('.destination .gold'))return
 if(!button||button.disabled||button.matches('.card,.foe,.node,.stock button,.tracks button,[data-audio]'))return
 sound(button.matches('.close')?'back':'tap')
},true)
document.addEventListener('visibilitychange',()=>document.hidden?soundtrack.pause():soundtrack.resume())
window.addEventListener('pagehide',soundtrack.pause)
window.addEventListener('pageshow',soundtrack.resume)
function tools(){
 $('#tools').innerHTML=btn('?', 'guide()', 'info')+btn(muted?'Sound off':'Sound on','toggleSound()')+'<button class="audio-settings" data-audio aria-label="Sound &amp; music settings" title="Sound &amp; music" onclick="soundSettings()">♫</button>'+btn(fast?'Speed 2×':'Speed 1×','fast=!fast;tools()')+btn(motion?'Motion on':'Motion off','motion=!motion;tools()')
 Object.assign(profile,{muted,fast,motion});saveProfile()
 document.body.classList.toggle('still',!motion)
 for(const animation of $('.tide-disc')?.getAnimations({subtree:true})||[]){
  if(!motion)animation.finish()
  else animation.updatePlaybackRate((fast?2:1)*animation.effect.getTiming().duration/2900)
 }
}
document.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||$('#modal').open||busy||!$('.arena'))return
 if(e.key==='Escape')cancelAim()
 if(/^[1-9]$/.test(e.key))selectGene(+e.key-1)
 if(picked&&['ArrowRight','ArrowLeft'].includes(e.key)){
  e.preventDefault()
  const foes=[...root.querySelectorAll('.foe')],step=e.key==='ArrowRight'?1:-1
  const cur=Math.max(0,foes.indexOf(document.activeElement))
  const el=foes[(cur+step+foes.length)%foes.length]
  el.focus();suggestTarget(+el.dataset.foe)
 }
 if(picked&&e.key==='Enter'&&!document.activeElement?.matches('.foe,#aim-note button')){
  e.preventDefault();clickFoe(S.target)
 }
 if(e.key.toLowerCase()==='e')end()
 if(e.key.toLowerCase()==='g')deck()
})

function keywordText(text){
 return text.replace(/\bFlurries\b/g,'<u data-keyword="Flurries" tabindex="0">Flurries</u>')
}
const glossary={
 Flurries:'Attacks that hit the same prey at least twice before bonuses, like 3 × 2. Each hit gets damage bonuses and can trigger Reflect.',
 Retain:'Stays in your hand between turns until played.',
 Weak:'Reduces each hit from this enemy for this turn.',
 Expose:'Hits deal extra damage to this enemy this turn.',
 Sap:'Permanently reduces accumulated enemy Strength, down to zero.',
 Mass:'Each stack adds 1 damage to every hit this turn. Mass vanishes at End Turn unless preserved.',
 Guard:'Absorbs 1 incoming damage per point, including reflected hits. Unused Guard expires after enemies act. Magnetite keeps half. Amber cyst keeps up to 10 instead, even with Magnetite.',
 Light:'Every 3 Light grants 1 additional energy at the start of each turn. Stored Light lasts until this fight ends.',
 Toxin:'Deals its full stack count as damage before the enemy acts, ignoring shell. It lasts until this fight ends.',
 Once:'Removed from your draw cycle after use. Returns next fight.',
 Draw:'Take cards from your draw pile. Discards reshuffle when needed. Your hand holds up to 9 cards.',
 Energy:'Pay the gold cost to play a card. Leftover energy is lost when you end the turn.',
 Heal:'Restore health up to your maximum. Health carries over between fights.'
}
let timer,owner
function hideTip(){
 clearTimeout(timer);$('#tip')?.remove()
 owner?.removeAttribute('aria-describedby');owner=null
}
function showTip(el,tapped=false){
 if(!el||owner===el||picked||!tapped&&matchMedia("(pointer: coarse)").matches)return
 hideTip()
 const keyword=el.dataset.keyword,c=keyword?{}:card(+el.dataset.gene)
 let words=keyword||c.text+(c.once?' Once':'')
 if(c.hits>1)words+=' Flurries'
 if(c.hit&&c.kind===0)words+=' Mass'
 const terms=Object.keys(glossary).filter(k=>new RegExp('\\b'+k+'\\b','i').test(words))
 const current=el.querySelector('.live-text')
 const changed=current&&current.textContent!==c.text&&c.type!=='Curse'
 if(!changed&&!terms.length&&!c.rule&&!c.spend&&!c.spendAfter)return
 owner=el
 timer=setTimeout(()=>{
   if(!el.isConnected)return hideTip()
   let tip=document.createElement('div');tip.id='tip';tip.role='tooltip'
   tip.innerHTML=terms.map(k=>'<div><strong>'+k+'</strong>'+glossary[k]+'</div>').join('')
   if(changed)tip.innerHTML='<div><strong>Printed</strong>'+c.text+'</div>'+tip.innerHTML
   if(c.rule)tip.innerHTML+='<div><strong>Ongoing effect</strong>Lasts until combat ends. Playing another copy stacks the effect.</div>'
   if(c.spend||c.spendAfter)tip.innerHTML+='<div><strong>Spend all</strong>Requires at least one stack. Consumes '+(c.kind===2?'the selected prey’s Toxin':'your '+cells[c.kind][3])+'.</div>'
   el.setAttribute('aria-describedby','tip')
   ;(el.closest('dialog')||document.body).append(tip)
   let r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight
   let left=r.left+(r.width-w)/2,top=r.top-h-16
   const header=el.closest('dialog')?.querySelector('.popup-title')?.getBoundingClientRect()
   if(top<(header?.bottom||0)+8&&r.bottom+h+24<=innerHeight)top=r.bottom+16
   else if(top<8){top=r.top;left=r.right+16;if(left+w>innerWidth)left=r.left-w-16}
   tip.style.left=Math.max(8,Math.min(innerWidth-w-8,left))+'px'
   tip.style.top=Math.max(8,Math.min(innerHeight-h-8,top))+'px'
 },tapped?0:170)
}
for(let evt of ['pointerover','focusin'])document.addEventListener(evt,e=>showTip(e.target.closest?.('[data-keyword],[data-gene]')))
// Reading a keyword inside an offer must never take it or play the card.
document.addEventListener('click',e=>{
 const word=e.target.closest('[data-keyword]')
 if(word){
  e.preventDefault();e.stopPropagation()
  showTip(word,true)
 }else{
  const card=e.target.closest('[data-gene][onclick=""]')
  if(card)showTip(card,true)
 }
},true)
for(let evt of ['pointerout','focusout'])document.addEventListener(evt,e=>{if(owner&&owner.contains(e.target)&&!owner.contains(e.relatedTarget))hideTip()})
document.addEventListener('scroll',hideTip,true)
document.addEventListener('pointerdown',hideTip,true)
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()})
window.addEventListener('resize',hideTip)
muted=profile.muted??false;motion=profile.motion??true;fast=profile.fast??false
tools()
choose(selected)
