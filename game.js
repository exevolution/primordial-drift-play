const runVersion=15
const incompatible='This save is incompatible with the current version of Primordial Drift. Please start a new run.'
const compatible=r=>r?.version===runVersion||r?.version===14||r?.version===13||r?.version===12
let S,selected=0,busy=false
const root=$('#game'), key='primordial-drift-alpha-030',profileKey=key+'-profile'
function readSave(k){
 try{return JSON.parse(localStorage.getItem(k))}catch{return null}
}
function storeSave(k,value){
 try{localStorage.setItem(k,JSON.stringify(value));return true}catch{flash('Unable to save on this device')}
}
const profile=readSave(profileKey)||{seen:[],history:[],depth:0}
const saveProfile=()=>storeSave(profileKey,profile)
const cache=()=>readSave(key)
function save(){
 if(choiceActive)return true
 if(S.phase==='fight'&&manual.length)return storeSave(key,{...S,committed:{queue:manual,end:endPending}})
 return storeSave(key,S)
}
const depthRules=['Restore full HP after each floor','60% more Elite rooms','Restore 80% of missing HP after each floor','25% less DNA from drops','Carry two Vesicles','Start with permanent Corruption','Pruning starts at 75 DNA','Half the random Rare and upgrade chances','Enemy max HP increases by 5–10%','Attacks gain 10% damage, or 15% for Elites and bosses','Two consecutive final bosses without floor healing between them']
const maxDepth=depthRules.length-1
const depthSummary=d=>depthRules.flatMap((rule,i)=>i>d||i===0&&d>=2?[]:[i+' · '+rule]).join('<br>')
const dnaDrop=n=>n>0&&(S?.depth??depthChoice)>=3?Math.floor(n*.75):n
const floorHeal=()=>Math.ceil((S.max-S.hp)*(S.depth>=2?4:5)/5)
const finalePending=()=>S.depth>=10&&S.n===runLength(S)&&!S.secondBoss
const hpBase=(hp,depth)=>hp*(depth<8?1:1.05+.05*Math.min(1,hp/400))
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
function groupCatalog(z,legacy=false){
 const r=regions[z]
 const groups=schools[z].flat()
 // Previously discovered Shallows trios remain valid in transfer codes.
 if(legacy)groups.push(...r.elites.map(id=>legacyEliteGroup(r,id)))
 if(legacy&&!z)groups.push([36,35,37],[2,3,35])
 if(legacy)groups.push(...[...openingForms,...huntForms].map(form=>form.map(i=>r.residents[i])))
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
 if(!profile.groups.includes(key)&&groupCatalog(zone(),!S.schools).has(key)){profile.groups.push(key);changed=true}
 for(const id of ids)if(!profile.seen.includes(id)){profile.seen.push(id);changed=true}
 if(changed)saveProfile()
}
function recordRun(run,result){
 const {runID,seed,kind,n,deck,traits,bossTraits,depth=0,defeated}=run
 const previous=runID&&profile.history.find(h=>h.runID===runID)
 if(previous&&(previous.xp||previous.result!=='Retired'))return previous
 const entry={version:runVersion,length:runLength(run),runID,seed,kind,n,deck,traits,bossTraits,depth,defeated,result}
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
 <label>Seed <input id="seed" inputmode="numeric" oninput="this.setCustomValidity('')" placeholder="Random" value="${seedChoice??''}"></label>
 <label>Depth <select id="depth" onchange="document.getElementById('depth-info').innerHTML=depthSummary(+this.value)">${Array.from({length:maxDepth+1},(_,i)=>'<option '+(i===depthChoice?'selected ':'')+(i>profile.depth?'disabled ':'')+'value="'+i+'">'+i+(i>profile.depth?' · Locked':'')+'</option>').join('')}</select></label>
 <p>Win at your highest depth to unlock the next. Penalties accumulate.</p><p id="depth-info">${depthSummary(depthChoice)}</p>`+btn('Apply','applySettings()','gold'))
}
function applySettings(){
 const seed=$('#seed').value.trim()
 if(seed&&(!/^\d+$/.test(seed)||Number(seed)>4294967295))return $('#seed').setCustomValidity('Enter 0 to 4294967295')||$('#seed').reportValidity()
 seedChoice=seed===''?null:Number(seed);depthChoice=Number($('#depth').value);lockedDepth=null
 closeBox();choose(selected)
}
function historyView(){
 const items=profile.history.map((h,i)=>{
  if(!compatible(h))return '<p>'+h.result+' · '+cells[h.kind][0]+' · Node '+h.n+' · Seed '+h.seed+'</p>'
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
 const filters=(name,items)=>items.map((item,i)=>'<label><input type="checkbox" name="'+name+'" value="'+i+'" '+(name==='organism'&&i===kind?'checked':'')+'>'+item+'</label>').join('')
 popup('Gene library','<div class="gene-browser"><aside><input type="hidden" id="species" value="'+kind+'">'+
 filters('organism',cells.map(([name,h],i)=>cell(i,h)+name))+
 '<hr>'+filters('rarity',tiers.map(t=>t.symbol+' '+t.name))+'<hr>'+filters('role',['Attack','Skill','Power'])+
 '<hr><label><input id="enhanced" type="checkbox">Upgraded</label><label class="sort-genes" for="order">Sort<select id="order"><option>Rarity</option><option>Name</option><option>Energy</option></select></label>'+
 btn('Starting deck','starterView()','starter-preview')+btn('Contaminations','contaminationLibrary()','contamination-link')+btn('Curses','curseLibrary()')+'</aside><section id="catalog-cards"></section></div>')
 $('.gene-browser').onchange=showGenes
 showGenes()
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
 popup('Curses','<p>Curses stay in your genome between fights. Damage hits Guard first. Losing HP bypasses Guard. Exhausted cards return next fight.</p>'+
  back+'<div class="grid">'+curses.map(c=>face(c.id)).join('')+'</div>')
}
function contaminationLibrary(){
 const libraryView=$('.gene-browser'),sidebar=libraryView.querySelector('aside'),list=$('#catalog-cards')
 const offsets=[sidebar.scrollTop,list.scrollTop]
 popup('Contaminations','<p>These temporary genes disappear after combat. Rinse helps you clear Toxin and Venom Exposure.</p>'+
  '<button class="back-genes">Back to genes</button><div class="grid contamination-list">'+
  pollutants.map(g=>face(g.id,'',1,-1,true)).join('')+'</div>')
 $('.back-genes').onclick=()=>{
  popup('Gene library','')
  $('#modal').append(libraryView)
  sidebar.scrollTop=offsets[0];list.scrollTop=offsets[1]
  $('.contamination-link').focus({preventScroll:true})
 }
}
function showGenes(){
 const checked=name=>Array.from(document.querySelectorAll('.gene-browser [name="'+name+'"]:checked'),el=>+el.value)
 const kinds=checked('organism'),types=checked('role'),rarities=checked('rarity')
 const offset=$('#enhanced').checked?upgradeOffset:0,order=$('#order').selectedIndex
 $('#species').value=kinds[0]??selected
 const catalog=$('#catalog-cards')
 catalog.innerHTML=kinds.map(k=>{
  const list=libraries[k].filter(g=>(!types.length||types.includes(['Attack','Skill','Power'].indexOf(g.type)))&&
    (!rarities.length||rarities.includes(tiers.indexOf(g.tier))))
  list.sort((a,b)=>(order===2?card(a.id+offset).cost-card(b.id+offset).cost:order===0?tiers.indexOf(a.tier)-tiers.indexOf(b.tier):0)||a.name.localeCompare(b.name))
  return '<h3>'+cell(k,cells[k][1])+cells[k][0]+' · '+list.length+'</h3><div class="grid">'+list.map(g=>face(g.id+offset)).join('')+'</div>'
 }).join('')||'Select an organism'
 catalog.scrollTop=0;paint()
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
 'The crown washed down here. I just picked it up.',
 'We take turns.',
 'It was my turn.',
 'I came when the water rang.',
 'I remember the first pot.',
 'Three little sparks.',
 'I can count one higher.',
 'A very small tooth in a very large smile.',
 'I thought I was carrying a lantern.'
]
function annotation(el,id){
 const note=el.parentNode.querySelector('p')
 const open=el.getAttribute('aria-pressed')!=='true'
 el.setAttribute('aria-pressed',String(open))
 note.textContent=open?'“'+marginalia[id]+'”':foes[id][3]+specialNote(id)
}
function bestiary(){
 const sections=regions.map((r,z)=>'<h3>'+r.name+'</h3>'+groupList(z)+'<div class="catalog">'+
  [...r.residents,...r.elites,...new Set(r.elites.flatMap(id=>formations[id]||[])),...r.bosses].map(id=>profile.seen.includes(id)?
   '<article><button class="plate" aria-label="'+foes[id][0]+'" aria-pressed="false" onclick="annotation(this,'+id+')">'+enemy(id)+'</button><strong>'+foes[id][0]+'</strong><small>'+(id>=56?'Elite companion':encounterRank(id))+'</small><p>'+foes[id][3]+specialNote(id)+'</p></article>':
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
// Reconcile only the live combat surface. The resolver still produces the
// same view; canvas backing stores, focus, scroll and animations stay in place.
function patchCombat(node,next){
 if(node.isEqualNode(next))return
 if(node.nodeName!==next.nodeName){node.replaceWith(next);return}
 if(node.nodeType===3){node.data=next.data;return}
 if(node.localName==='canvas'){
  if(node.dataset.id!==next.dataset.id||node.dataset.model!==next.dataset.model||node.dataset.color!==next.dataset.color)node.replaceWith(next)
  return
 }
 if(node.classList.contains('hand-scroll')||node.classList.contains('vial-menu'))return
 if(node.classList.contains('light-swarm')&&node.dataset.light===next.dataset.light)return
 if(node.classList.contains('hand')){
  if(node.dataset.turn!==next.dataset.turn)node.scrollLeft=0
  if(node.dataset.turn!==next.dataset.turn)node.dataset.turn=next.dataset.turn
  patchHand(node,next)
  return
 }
 for(const key of node.getAttributeNames())if(!next.hasAttribute(key))node.removeAttribute(key)
 for(const key of next.getAttributeNames()){
  const value=next.getAttribute(key)
  if(node.getAttribute(key)!==value)node.setAttribute(key,value)
 }
 const children=Array.from(next.childNodes)
 while(node.childNodes.length>children.length)node.lastChild.remove()
 children.forEach((child,i)=>{
  const old=node.childNodes[i]
  if(old)patchCombat(old,child)
  else node.append(child)
 })
}
function patchHand(row,next){
 // Preserve the actual remaining cards when an earlier hand slot disappears.
 const pool=Array.from(row.children)
 const cards=Array.from(next.children).map(card=>{
  const match=pool.findIndex(el=>el.dataset.gene===card.dataset.gene&&el.querySelector('.live-text'))
  return {card,old:match<0?null:pool.splice(match,1)[0]}
 })
 for(const el of pool)el.remove()
 for(const [i,{card,old}] of cards.entries()){
  if(old)patchCombat(old,card)
  if(!old||old!==row.children[i])row.insertBefore(old||card,row.children[i]||null)
 }
}
function updateBattle(bar,html){
 const temp=document.createElement('template')
 temp.innerHTML=html
 const [next,arena,dock]=temp.content.children
 // The strip owns its own scrolling viewport and active glows.
 for(const [i,part] of Array.from(next.children).entries())patchCombat(bar.children[i],part)
 const resized=updateStrip(bar)
 const field=root.querySelector('.arena')
 field.querySelector('.play-strip')?.remove()
 patchCombat(field,arena)
 patchCombat(root.querySelector('.combat-dock'),dock)
 if(resized)fitStrip()
}
const panel=(html,bar=null)=>{
 const previous=root.dataset.scene
 const scene=html.includes('class="title"')?'menu':S?.phase==='shop'&&S.shop?.drafts?'reward':S?.phase
 if(previous!==scene)root.dataset.scene=scene
 soundtrack.visit(scene,S,S?zone():0)
 syncInjury(scene)
 background()
 cancelAim()
 if(bar)updateBattle(bar,html)
 else{root.innerHTML=html;fitStrip();centerMap(root)}
 paint(root)
 if(typeof refreshClouds==='function')refreshClouds()
 if(scene==='fight')fitHand()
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
 if(counts.node>=S.n&&!(S.secondBoss&&!S.secondCredited))return
 if(S.secondBoss)S.secondCredited=true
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
function menuIcon(key){
 const paths={
  home:'M3 11l9-8 9 8M5 10v11h5v-7h4v7h5V10',
  exit:'M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5',
  abandon:'M5 22V3c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  guide:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  settings:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9M7 4h4v4H7zM14 10h4v4h-4zM8 16h4v4H8z',
  gene:'M5 2c0 11 14 9 14 20M19 2C19 13 5 11 5 22M6 5h12M8 9h8M8 15h8M6 19h12',
  library:'M4 4v16h4V4zM11 4v16M15 5l5 14M4 8h4',
  bestiary:'M3 12Q12 -2 21 12Q12 26 3 12zm6 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  adaptation:'M12 3C5 3 2 8 3 14S11 23 17 20 22 8 18 6 8 5 7 11 15 19 16 13 10 9 11 13',
  transfer:'M4 8h16l-4-4m4 12H4l4 4',
  history:'M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v6l4 2',
  seed:'M3 5l8-2 5 3 5-2v15l-5 2-6-3-7 2zM10 4v14m6-12v14'
 }
 return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
}
function choose(i=0){
 if(busy)return
 clearEffects();selected=i;let run=cache()
 const open=(icon,label,action,cls='')=>btn(menuIcon(icon)+label,action,cls)
 const resumeLabel=compatible(run)?'Resume · '+cells[run.kind][0]+' · '+run.n+'/'+runLength(run):'Resume'
 panel(`<div class="menu-top"><span>${menuIcon('gene')} Alpha · v0.7.27</span>
 ${open('guide','Guide','guide()')}${open('settings','Settings','soundSettings()','audio-settings')}</div>
 <section class="title"><h1>Primordial <em>Drift</em></h1>
 ${lockedDepth>profile.depth?'<p class="depth-notice" role="status">Depth '+lockedDepth+' is locked. A new drift will start at Depth '+depthChoice+'.</p>':''}
 <div class="organism-label">Choose your organism</div></section>
 <div class="species">${cells.map(([name,h,f,stat,desc],k)=>`<button aria-pressed="${i===k}" class="specimen ${i===k?'active':''}" style="--h:${h}" onclick="inspectSpecimen(${k})"><div class="halo" style="--imprint:${imprints[profile.imprints?.[k]]||'transparent'}">${cell(k,h)}${regalia(k)}</div><h2>${name}</h2><small>${f} · Lv ${classLevel(k)}</small><p>${desc}</p></button>`).join('')}</div>
 <footer>${btn(run?'New drift':'Begin drift　➝','begin()','gold')}${run?btn(resumeLabel,'resume()','resume-drift'):''}</footer>
 <div class="run-setup">${open('seed',(seedChoice==null?'Random seed':'Seed '+seedChoice)+' · Depth '+depthChoice,'settings()')}${open('gene',progressLabel(i),'progression(selected)','growth-link')}</div>
 <nav class="journal">${open('library','Gene library','library(selected)')}${open('adaptation','Adaptation library','adaptationLibrary()')}${open('bestiary','Bestiary','bestiary()')}${open('history','History','historyView()')}${open('guide','Changelog','changelog()','release-link')}${open('transfer','Transfer save','transferSave()')}${compatible(run)?btn('Abandon run',"confirmRetirement('abandon')",'retire'):''}</nav>`)

}
function changelog(){
 popup('Changelog','<section class="release-list"></section>')
 const list=$('.release-list')
 for(const block of JSON.parse($('#release-notes').textContent).split(/^## /m).slice(1)){
  const [title,...lines]=block.trim().split('\n')
  const section=document.createElement('details')
  section.open=!list.childElementCount
  section.append(document.createElement('summary'),document.createElement('ul'))
  section.firstChild.textContent=title.replace(/^\[([^\]]+)\]\([^)]+\)/,'$1')
  for(const line of lines.filter(Boolean)){
   const item=document.createElement('li')
   item.textContent=line.replace(/^- /,'')
   section.lastChild.append(item)
  }
  list.append(section)
 }
}
function restoreProtection(run){
 // Before 0.7.27 both debuffs were flat, single-phase adjustments.
 if(run.phase==='fight'&&!run.statusRevision){
  run.statusRevision=1
  run.playerDampen=run.playerWeak||0
  run.playerWeak=0
  run.flatExposure=run.sunder||0
  run.sunder=0
  for(const e of run.group){
   e.dampen=e.weak||0
   e.tracer=e.exposed||0
   e.weak=e.exposed=0
  }
  const r=run.rules
  if(r.reactive)r.reactive=1
  if(r.fracture)r.fracture=1
  if(r.weakBonus>=3)r.weakBonus-=2
  for(const id of run.activePowers||[])if(card(id).rule==='neuro'){
   r.venomWeak=Math.max(0,(r.venomWeak||0)-(upgraded(id)?3:2))
   r.neuro=(r.neuro||0)+1
  }
 }
 // Replace only active Slime Trail copies. Keep Mineral Pores and Nursery Tide.
 if(run.phase==='fight'&&run.kind===0&&!run.spineRevision){
  for(const id of run.activePowers||[]){
   const c=card(id)
   if(c.rule!=='calcified')continue
   run.rules.zeroGuard=Math.max(0,(run.rules.zeroGuard||0)-c.amount/2)
   run.rules.calcified=(run.rules.calcified||0)+c.amount
  }
  run.spines=run.swift=run.loose=run.quills=0
  run.spineRevision=1
 }
 for(const e of run.group||[]){
  e.guard??=e.shell||0
  delete e.shell
 }
 if(run.phase==='fight'&&run.kind===1&&!run.lightRevision){
  // Rebuild changed Power contributions while keeping passive adaptations.
  const old={battery:[1,2],memory:[1,2],litGuard:[3,5],heatSink:[2,3],cycleLight:[2,4],prismEye:[1,2],aurora:[2,4],furnacePulse:[1,2],midnight:[1,2]}
  for(const id of run.activePowers||[]){
   const {rule,amount}=card(id)
   if(!old[rule])continue
   const prior=({battery:'reserve',memory:'lateDraw',heatSink:'bankGuard',prismEye:'prism',midnight:'lightPulse',furnacePulse:'extraEnergy'})[rule]||rule
   run.rules[prior]=Math.max(0,(run.rules[prior]||0)-old[rule][+upgraded(id)])
   run.rules[rule]=(run.rules[rule]||0)+amount
  }
  run.lightRevision=1
 }
 // Green Mirror and Fractal Membrane occupy the same saved slot.
 if(run.phase==='fight'&&run.kind===1&&run.traits.some(i=>traitInfo[i]?.rules.fractal)){
  run.rules.fractal=5
  delete run.rules.prism
 }
}
function resume(){
 const run=cache()
 if(!run)return choose()
 if(!compatible(run))return popup('Resume','<p>'+incompatible+'</p>')
 restoreProtection(run)
 S=run;preview=null
 // Before the pool was saved, ordinary wins still recorded which bag was in use.
 if(S.phase==='fight')S.easyPool??=S.rank==='Hunt'&&isOpening()
 const pending=S.committed
 if(pending){
  manual=pending.queue
  endPending=!!pending.end
  delete S.committed
 }
 render()
 if(pending)drainPlays()
}
function shuffle(cards){let a=cards.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rollRun()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function confirmRetirement(action){
 if(busy)return
 const run=cache()
 if(!run)return
 if(!compatible(run))return popup('Start a new drift?', '<p>'+incompatible+'</p><p>Replace the old save?</p>'+btn('Keep save','closeBox()')+btn('Start new run','closeBox();begin(true)','gold'))
 const replace=action==='replace'
 const title=replace?'Start a new drift?':'Abandon this run?'
 const confirm=replace?'Start new run':'Abandon run'
 popup(title,'<p>'+cells[run.kind][0]+' · Node '+run.n+' · '+earnedXP(run.runXP||emptyRunXP())+' XP earned</p>'+
  '<p>This ends the run and keeps XP from completed fights. You won’t be able to resume it.</p>'+
  '<div class="journal">'+btn('Keep run','closeBox()')+btn(confirm,"retireRun('"+action+"',"+run.runID+")",'retire')+'</div>')
}
function retireRun(action,id){
 const run=cache()
 if(busy||!compatible(run)||run.runID!==id)return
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
 if(compatible(cache()))recordRun(cache(),'Retired')
 lockedDepth=null
 specimenTaps=0;stripOffset=0
 sound('enter')
 const seed=seedChoice??Math.floor(Math.random()*4294967296)
 S={version:runVersion,origin:1,order:[],runXP:emptyRunXP(),vesicleChance:30,streak:0,floorWins:0,depth:depthChoice,randomState:seed,runID:Date.now(),bag:[],bossTraits:[],rareMeter:rareStart,normal:0,defeated:0,phase:'map',rank:'Hunt',path:[],seed,kind:selected,n:1,hp:80,max:80,dna:15,schools:{},deck:starterDeck(selected),traits:[],kills:0}
 if(S.depth>=5)S.deck.push(corruption)
 S.waters=buildMap(S)
 preview=null;render()
}
const battleDefaults=()=>({
 spineRevision:1, playerHurt:false,enemyPhase:false,spines:0,swift:0,loose:0,engulf:false,trap:false,quills:0,
 sieveTurn:0,furnaceTurn:0,reactiveTurn:0,crackedTurn:0,fractalTurn:0,
 lensTypes:0,cystUsed:false,latticeUsed:false,budUsed:false,freeAttack:0,expiredExhaust:0,staticDraw:0,corroded:0,scorched:0,statusRevision:1,sunder:0,nextSunder:0,flatExposure:0,playerDampen:0,lightRevision:1,delays:[],lightSpent:false,largeSpend:false,impulse:0,chloroplast:0,reserved:0,nextEnergy:0,nextDraw:0,nextGuard:0,delay:0,
 log:[],fray:0,brittleTurn:0,lethargyTurn:0,used:0,struck:false,banished:[],rules:{},note:''})
const alive=()=>S.group.filter(e=>e.eh>0),target=()=>S.group[S.target]
// Keep formation scaling fixed after a kill. A returning boss fights at elite strength.
const huntRule='Prey grow through individual moves. Inspect their signature under the HP bar.'
// Boss profile: one bar before Depth adjustments, phase, purge cadence.
const bossForms={
 30:[230,'enrage',6],49:[217],50:[255,null,7],
 31:[220,'enrage'],51:[315,null,6],52:[275],
 32:[345,null,5],33:[217,'return'],53:[285,'enrage',7],
 34:[465,'tun'],54:[410,'eye',6],55:[350,'return',7]
}
// Durations switch multipliers on or off. Flat mitigation follows them.
function modifiedHit(raw,weak,expose,dampen=0,lethargy=false){
 const scaled=raw*(weak?67:100)*(expose?150:100)*(lethargy?67:100)
 return Math.max(0,Math.floor(scaled/1000000-dampen))
}
function preyHit(e,hit,hits,offset,advance=0){
 if(!hit)return 0
 const raw=attackDamage(hit,hits,e,S.turn+offset,true)+advance
 const breach=!S.enemyPhase&&!offset&&heldCount(974)
 const toxin=e.toxin-Number(!S.enemyPhase)-offset
 const flat=(offset?0:e.dampen||0)+(toxin>=8?S.rules.venomWeak||0:0)
 return modifiedHit(raw,e.weak>offset,S.sunder>offset||breach,flat)+(offset?0:S.flatExposure||0)
}
function attackDamage(hit,hits,enemy,turn,precise=false){
 if(!hit)return 0
 const bonus=enemy.signature||S.rank==='Boss'?0:(S.rank==='Hunt'?2:3)/(S.formation*hits)
 const multiplier=!enemy.signature&&S.rank==='Elite'?116:100
 const percent=S.depth>=9?((enemy.rank??S.rank)==='Hunt'?110:115):100
 const raw=((hit+bonus)*percent+enemy.rage*100)*multiplier/10000+3*bossTrait('glass')
 return precise?raw:Math.floor(raw)
}
function aim(i,manual=false){
 if(manual&&choiceActive)return
 if(S.group[i]?.eh<=0||!S.group[i])return
 S.target=i
 if(S.kind===2)S.power=target().toxin
 if(manual){sound('target');render()}
}
// Signature handlers replace these legacy move effects instead of stacking.
const replacedMoveEffects={1:'p',3:'p',6:'d',7:'p',15:'f',17:'ph',19:'f',20:'p',25:'p',27:'p',29:'p',37:'p',40:'p',41:'e',43:'m',45:'f',46:'p'}
function spawnUnit(id){
 const script=scripts[id],hp=Math.max(1,Math.floor(hpBase(script.hp,S.depth)*(.925+rollRun()*.15)))
 return {id,rank:'Elite',scripted:true,signature:true,actions:0,extraHits:0,eh:hp,em:hp,
  moves:script.moves.map(m=>m.slice()),guard:0,rage:0,reflect:0,tun:0,toxin:0}
}
// Only rotate existing moves. Prefer moderate openings without eliminating setup turns.
function staggerShallows(group){
 const choices=[]
 function visit(i,total,steps){
  if(total>21)return
  if(i===group.length){
   const weight=total>=13&&total<=16?6:total>=8&&total<=18?2:1
   for(let n=0;n<weight;n++)choices.push(steps)
   return
  }
  group[i].moves.forEach(([,hit,hits],k)=>visit(i+1,total+hit*hits,steps.concat(k)))
 }
 visit(0,0,[])
 const pick=choices[Math.floor(rng(Math.imul(S.seed^S.n,174763))()*choices.length)]
 if(pick)group.forEach((e,i)=>e.moves.push(...e.moves.splice(0,pick[i])))
}
function scriptMove(e,offset=0){
 const n=e.actions+offset,loop=e.id===47&&e.tun?1:scripts[e.id].loop
 return e.moves[n<loop?n:loop+(n-loop)%(e.moves.length-loop)]
}
// Commit conditional choices just once at turn opening. Inspection is read-only.
function planElite(e){
 if(e.planned===e.actions)return
 e.planned=e.actions
 const code=scriptMove(e)[3]
 if(code==='order'){
  e.commandRoll=rng(Math.imul(S.seed^S.n,31711)^Math.imul(S.turn,2654435761))()
  e.order=command(e)||'fallback'
  e.chance=alive().length===1?80:50
 }
 if(code==='hunt')e.feed=!!mealFor(e)
}
function eliteIntent(e,offset){
 const {id}=e,step=e.actions+offset+1,leader=S.group[0],ally=S.group[1]
 let [name,hit,hits,code,val]=scriptMove(e,offset)
 let growth=0,charges=0
 const notes=[]
 if(id===25)notes.push('HP hit adds 1 Silt to discard')
 if(id===42&&step%6===0)growth=1
 if(id===45&&name==='Shear')growth=2
 if(id===29&&name==='Teeth')hits+=e.extraHits
 if(id===47&&e.tun){
  if(name==='Strobe')notes.push('HP hit adds 1 Weak next turn')
  if(name==='Dark Sail'&&(step-1)%4===0)growth=2
 }
 if(id===48&&name==='Crushing Lunge')hit+=e.charged||0
 if(id===60||id===61)notes.push(code==='explode'?'Dies':'Detonates in '+(e.moves.length-step))
 if(!offset&&!S.enemyPhase&&(id===58||id===63)&&leader.toxin>=leader.eh&&leader.eh)return {name:'Flee',code:'flee',val:0,damage:0,hits:1,desc:'Leader falls to Toxin'}
 if(code==='reinforce'&&(!leader.eh||!offset&&leader.toxin>=leader.eh&&e!==leader&&leader.eh&&!S.enemyPhase)){code='';name=id===62?'Bite':'Nip';hit=id===62?8:6}
 if(code==='order'){
  if(offset){hit=0;notes.push('Summon, fortify or attack for '+attackDamage(16,1,e,S.turn))}
  else{
   code=e.order
   if(code!=='fallback')hit=0
   else name='Command strike'
   notes.push((code==='fallback'?100-e.chance:e.chance)+'% roll committed')
  }
 }
 if(code==='hunt'){
  if(offset){notes.push('or Feed if Fry below 35%')}
  else if(e.feed){
   hit=0
   name=ally.eh?'Feed':'Feed interrupted'
   code=ally.eh?'feed':'failed'
   notes.push(ally.eh?'Consume Fry · heal '+Math.ceil(ally.eh/2)+' · +3 Strength · +12 Crushing Lunge':'No effect')
  }
 }
 if(code==='stitch'){
  if(ally.eh)notes.push('Sprout +10 Guard')
  else if(e.revived)notes.push('Self +10 Guard')
  else notes.push('Revive Sprout at 25% with 12 Guard')
 }
 if(code==='shelter')notes.push(alive().length>1?'Shelllings +6 Guard':'No allies')
 if(code==='reinforce')notes.push(foes[leader.id][0]+' +'+val+' Guard')
 if(code==='s'){
  notes.push('+'+val+' Guard')
  if(name==='Vent Charge'||name==='Charge')notes.push('Next Eruption '+attackDamage(id===27?18:13,3,e,S.turn)+' × 3')
 }
 if(code==='r'){
  charges=val===2?3:2
  notes.push((name==='Gather'?'+12 Guard · ':'')+'Reflect '+val+' for '+charges+' hits')
 }
 if(code==='d')notes.push('−1 draw next turn')
 if(code==='scorch')notes.push('Scorched · −3 Guard on 2 genes next turn')
 if(code==='corrode')notes.push('Corrosion · −33% Guard on 2 genes next turn')
 if(code==='l')notes.push('Drain up to '+val)
 if(code==='pair')notes.push('Summon 2 Brood Mites')
 if(code==='fortify')notes.push('All +10 Guard and +5 Strength')
 if(code==='p'){growth=val;code=''}
 if(growth)notes.push('+'+growth+' Strength after')
 const damage=preyHit(e,hit,hits,offset)
 if(hit)notes.unshift(damage*hits+' damage'+(hits>1?' ('+damage+' × '+hits+')':''))
 return {name,hits,damage,code,val,growth,charges,attack:hit>0,desc:notes.join(' · ')}
}
function spawn(id,scale,rank,easy=false){
 const plan=localEncounter(id,S.n,rank,easy)
 const form=rank==='Boss'?bossForms[id]:null
 const baseHP=hpBase(form?form[0]:plan.hp*scale,S.depth)
 const hp=Math.max(1,Math.floor(baseHP*(.925+rollRun()*.15)))
 const openingPrey=rank==='Hunt'&&regions.some(r=>r.residents.slice(0,3).includes(id))
 const strongest=plan.moves.reduce((a,b)=>a[1]*a[2]>=b[1]*b[2]?a:b)
 const profile=signatures[id]?.[0]
 // Give the Bell Keeper a recovery window after Shock. The Elite rematch
 // keeps its original rotation and scale. Values below are per hit.
 if(form&&id===30)[plan.moves[1],plan.moves[2]]=[plan.moves[2],plan.moves[1]]
 const bossHits=form&&({
  30:[15,17,0,40,0],49:[21,0,10,17],50:[10,14,23,10],
  31:[12,43,0,12,0],51:[22,25,13,0],52:[18,23,17,33],
  32:[42,29,0,58,0],33:[36,48,0,14,0],53:[28,10,0,53],
  34:[24,0,8,55,0],54:[38,30,0,52],55:[24,13,20,16,44]
 })[id]
 const moves=plan.moves.map((move,i)=>{
  let [name,hit,hits,code,v]=move
  if(profile){
   if(id===10&&!i){name='Sunder';code='sunder'}
   if(replacedMoveEffects[id]?.includes(code)&&code)code=''
   if(id===16&&code==='g')code='s'
   if(id===11&&code==='r')code='sun'
   return [name,profile[i],hits,code,Math.floor(v)]
  }
  const floor=openingPrey&&move===strongest?Math.ceil(7/hits):1
  // Keep base precision until intent applies formation, rank and Depth.
  const power=hit?Math.max(floor,hit*scale):0
  const repeat=power===1?Math.max(1,Math.min(hits,Math.floor(hit*hits*scale))):hits
  if(form&&code==='p'&&id===30)v=4
  if(form&&code==='p'&&id===49)v=3
  if(code==='r'&&S.rank==='Elite')v*=1.22
  if(['s','h','p','r','g','a'].includes(code))v=Math.max(1,(code==='h'||code==='a'?Math.ceil:Math.floor)(v*scale))
  return [name,bossHits?bossHits[i]:power,repeat,code,v]
 })
 const attacks=moves.filter(move=>move[1]>0)
 const openings=S.formation===1&&rank!=='Boss'&&attacks.length?attacks:moves
 let start=moves.indexOf(openings[Math.floor(rollRun()*openings.length)])
 if(id===1)start=2
 if(id===23)start=1
 if(id===40)start=1
 if(id===10&&S.formation===1)start=1
 moves.push(...moves.splice(0,start))
 return {id,rank,signature:!!profile,actions:0,extraHits:0,...(form?{boss:true}:{}),venom:[35,37,40,41].includes(id),eh:hp,em:hp,moves,guard:0,rage:0,reflect:0,tun:0,toxin:0}
}
function formationSlots(){
 if(S.group[0].id===43)return 4
 return Math.min(5,S.group.length+S.group.filter(e=>!e.called&&e.moves.some(m=>m[3]==='m')).length)
}
function fight(ids,node={}){
 if(busy)return
 clearEffects()
 S.rank=node.rank||encounterRank(ids[0])
 S.easyPool=S.rank==='Hunt'&&!!node.easy
 const scripted=S.rank==='Elite'&&!!scripts[ids[0]]
 if(scripted)ids=eliteGroup(regions[zone()],ids[0])
 S.formation=ids.length
 const scale=[0,1,.63,.46,.36,.28][ids.length]
 const group=scripted?ids.map(spawnUnit):ids.map((id,i)=>spawn(id,scale*(i===0&&ids.length>1&&S.rank==='Elite'?1.28:1),i?'Hunt':S.rank,node.easy))
 for(const [i,e] of group.entries()){
  if(scripted)break
  const roll=rng(Math.imul(S.seed^S.n^(i<<12),1847359))
  if(e.id===0)e.crystal=Math.floor((7+Math.floor(roll()*6))*(S.depth>=8?1.5:1))
  if(e.id===12)e.limit=2+Math.floor(roll()*2)
  if(i&&e.id===group[0].id&&e.id!==1&&e.moves[0][0]===group[0].moves[0][0])e.moves.push(e.moves.shift())
 }
 // Stagger large attacks by rotating a cycle, never scale the move by pool.
 if(S.rank==='Hunt'&&!S.easyPool&&!zone()&&!S.depth&&group.length>1)staggerShallows(group)
 else if(group.length>1&&S.rank==='Hunt'){
  const ceiling=[26,38,46,51][zone()]
  const total=m=>m[1]*m[2]
  const pressure=()=>group.reduce((a,e)=>a+total(e.moves[0]),0)
  for(const e of group.slice().reverse()){
   if(pressure()<=ceiling)break
   if([1,23,40].includes(e.id))continue
   const index=e.moves.findIndex(m=>total(m)<total(e.moves[0])&&pressure()-total(e.moves[0])+total(m)>=ceiling*.63)
   if(index>0)e.moves.push(...e.moves.splice(0,index))
  }
 }
 const rules=traitRules()
 Object.assign(S,{activePowers:[],exposure:false,cleanseTurn:0,playerWeak:0,playerToxin:0,seeds:[],incomingCards:[],reshuffled:false,polluted:false})

 delete S.rewards;delete S.options;delete S.bossOffer
 Object.assign(S,battleDefaults(),{rules,phase:'fight',id:ids[0],group,target:0,turn:0,guard:0,power:0,pile:shuffle(S.deck).sort((a,b)=>Number(isInnate(a))-Number(isInnate(b))),spent:[],hand:[]})
 if(S.prepared){
  S.guard+=S.prepared.guard;S.nextDraw+=S.prepared.draw;S.nextEnergy+=S.prepared.energy
  delete S.prepared
 }
 S.slots=formationSlots()
 discover(ids)
 logEntry(node.link||group.map(e=>foes[e.id][0]).join(' · '))
 draw();phaseBanner("Player")
}
const handLimit=10
// Adding a gene can overflow. Drawing stops before touching either pile.
function addToHand(id){
 if(S.hand.length<handLimit){S.hand.push(id);return true}
 S.spent.push(id)
 emit('Hand full · '+card(id).name+' to discard',1,null,{transfer:id})
 return false
}
// A new copy keeps its upgrade and Memory Pearl, but has never been Retained.
const copiedId=id=>id%retainStep
function createCards(id,n){
 while(n-->0)if(addToHand(id))emit('Create '+card(id).name,1)
}
function take(n){
 const before=S.hand.length
 while(n-->0&&S.hand.length<handLimit){
  if(!S.pile.length&&S.spent.length){
   S.pile=shuffle(S.spent);S.spent=[]
   const first=!S.reshuffled;S.reshuffled=true
   trigger({lattice:onEffect(extra=>{S.latticeUsed=true;n+=extra},!S.latticeUsed),cycle:onEffect(gainGuard),cycleMist:onEffect(mist),reshuffleMass:onEffect(gainStacks,first),cycleLight:onEffect(gainStacks,first)})
  }
  if(!S.pile.length)break
  const id=S.pile.pop()
  // Only the number of unknown draws is public before a queued play commits.
  S.hand.push(previewing?starters[S.kind].main:id)
  emit('Draw '+card(id).name,1,null,{drawn:id})
 }
 return S.hand.length-before
}
// Direct Toxin can spread once. Area applications and transfers never recurse.
function infect(foe,n,wave){
 if(foe.eh<=0||n<=0)return
 if(!S.venomUsed&&S.kind===2&&S.origin){
  S.venomUsed=true
  emit('Adaptation',1,null,{slot:0})
  n+=S.origin
 }
 if(S.rules.weakToxin&&foe.weak)n*=2
 foe.toxin+=n;emit('Toxin',n,foe,{stacks:foe.toxin,wave})
 if(S.kind===2&&foe===target())S.power=foe.toxin
 if(S.rules.neuro)trigger({neuro:onEffect(amount=>applyWeak(foe,amount))})
}
function applyWeak(foe,n){
 if(foe.eh<=0)return
 foe.weak=(foe.weak||0)+n
 emit('Weak',n,foe)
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
   const spores=Math.floor(gain*S.rules.spread/100)
   for(const foe of alive())if(foe!==target())infect(foe,spores)
  }
 }else{
  S.power+=n;emit(stack(),n,null,S.kind===1?{lightAfter:S.power}:{})
  // Saved gel totals include Stiff Gel. Only its bonus scales with quantity.
  if(S.kind===0&&S.rules.gel)trigger({gel:(amount,mark)=>{mark();gainGuard(amount*(amount===1&&has(stiffGel)?n:1))}})
 }
}
function changeImpulse(amount){
 if(!amount)return
 S.impulse=(S.impulse||0)+amount
 emit('Impulse',amount)
}
const baseEnergy=3
const recurringEnergy=add=>({energyTax:onEffect(n=>add(-n)),extraEnergy:onEffect(add)})
function energyReadout(){
 const light=S.kind!==1?0:manual.length?afterQueue(-1,()=>S.power):S.power
 let rate=baseEnergy+Math.floor(light/3)
 trigger(recurringEnergy(n=>rate+=n),false)
 rate=Math.max(1,rate)
 const current=availableEnergy()
 return {value:current+'/'+rate,tip:'Energy · '+current+' available · '+rate+' per turn'}
}
function queueDelay(n){
 if(!n)return
 if(!S.delays?.length)S.delays=S.delay?[S.delay]:[]
 S.delays.push(n);S.delay+=n
}
function blastAll(n,source){
 for(const foe of alive())applyLoss(foe,outgoing(n),'Lose HP',{source})
}
function spendLight(n){
 if(!n||S.power<n)return false
 S.power-=n;emit('Light',-n,null,{lightAfter:S.power,infused:n})
 const first=!S.lightSpent,large=n>=3&&!S.largeSpend
 S.lightSpent=true
 if(large)S.largeSpend=true
 trigger({
  heatSink:onEffect(gainGuard,first),
  memory:onEffect(take,first),
  furnacePulse:onEffect(v=>blastAll(v,'Solar Furnace'),large)
 })
 return true
}
function draw(energyLoss=0,drawLoss=0){
 const opening=journal===null
 if(opening)journal=[]
 S.playerHurt=false;S.enemyPhase=false;S.spines=S.swift=S.loose=0
 S.turn++;S.lightSpent=S.largeSpend=false;S.reshuffled=false;S.used=0;S.attacksPlayed=0;S.struck=false;S.skillPlayed=false;S.copied=false
 const r=S.rules,first=S.turn===1
 S.venomUsed=false
 planThreats()
 let blast=0,extra=0,cards=0
 const energy=n=>extra+=n,drawMore=n=>cards+=n,second=S.turn===2,third=S.turn===3
 trigger({
  egg:onEffect(n=>{energy(n);drawMore(n)},S.turn===5),
  bounty:onEffect(()=>{r.strength=(r.strength||0)+2;emit('Strength',2)},first&&S.rank==='Elite'),
  vacant:(n,mark)=>{
   if(!first)return
   const choices=S.pile.flatMap((id,i)=>['main','shield'].includes(geneOf(id).effects.starter)?[i]:[])
   if(!choices.length)return
   mark()
   const [id]=S.pile.splice(choices[Math.floor(rollRun()*choices.length)],1)
   S.banished.push(id);emit('Exhaust '+card(id).name,1,null,{transfer:id,fromDraw:true});onExhaust(id)
  },
  startStacks:onEffect(gainStacks,first),startGuard:onEffect(gainGuard,first),
  apexGuard:onEffect(gainGuard,first&&S.rank!=='Hunt'),crowdGuard:onEffect(gainGuard,first&&alive().length>1),
  regen:onEffect(gainStacks),impulseTurn:onEffect(changeImpulse),
  incubate:onEffect(n=>{const pool=alive();infect(pool[Math.floor(rollRun()*pool.length)],toxinAmount(n))}),
  thirdStacks:onEffect(gainStacks,third),mistTurn:onEffect(mist),
  lightPulse:(n,mark)=>{if(S.power){mark();blast+=n*S.power}},
  ...recurringEnergy(energy),openingEnergy:onEffect(energy,first),
  secondEnergy:onEffect(energy,second),thirdEnergy:onEffect(energy,third),
  armor:onEffect(gainGuard),lowGuard:onEffect(gainGuard,S.hp*2<=S.max),secondGuard:onEffect(gainGuard,second),
  litGuard:(n,mark)=>{if(S.power>=3){mark();gainGuard(n)}},
  fullDraw:onEffect(drawMore),crowdDraw:onEffect(drawMore,alive().length>1),openDraw:onEffect(drawMore,first),
  secondDraw:onEffect(drawMore,second),thirdDraw:onEffect(drawMore,third),
  prismEye:n=>{if(S.power>=4)cards+=n},
  midnight:n=>{if(spendLight(2)){blastAll(n,'Midnight Sun');gainGuard(n)}},
  spawnTurn:onEffect(n=>createCards(spineId,n))
 })
 if(blast)blastAll(blast,'Heliostat')
 const delayed=S.delays?.length?S.delays:S.delay?[S.delay]:[]
 for(const [i,n] of delayed.entries()){
  blastAll(n,'Blast')
  if(!i)trigger({echoDelay:()=>blastAll(n,'Twin Stars')})
 }
 S.delays=[]
 if(blast||delayed.length||r.midnight){
  settle()
  if(!alive().length){
    S.delay=0
    if(opening){const batch=journal;journal=null;busy=true;return present(batch,()=>{busy=false;check()})}
    return check()
   }
 }
 const light=S.kind===1?Math.floor(S.power/3):0
 const venom=alive().some(e=>e.toxin>=6)?r.poisonEnergy||0:0
 S.energy=baseEnergy+S.reserved+S.nextEnergy+extra+light+venom-energyLoss
 S.energy=Math.max(1,S.energy-(first?S.scars||0:0));emit('Start energy',S.energy)
 gainGuard(S.nextGuard)
 if(S.exposure&&S.cleanseTurn!==S.turn){
  S.cleanseTurn=S.turn
  if(addToHand(rinse))emit('Contamination · Rinse',1,null,{delivery:{id:rinse,qty:1,dest:0}})
 }
 if(S.quills){createCards(spineId,S.quills);S.quills=0}
 const normal=5+S.nextDraw+cards-drawLoss
 const innates=first?S.pile.filter(isInnate).length:0
 const count=Math.max(normal,innates)
 take(count)
 S.reserved=S.nextDraw=S.nextEnergy=S.nextGuard=S.delay=0
 if(opening){
   const batch=journal;journal=null
   // The hand fan already shows opening draws. Keep individual entries in the log.
   describe(batch)
   render();deal()
   present(batch.filter(e=>!e.kind.startsWith('Draw ')&&e.kind!=='Start energy'),()=>{},false)
 }else{render();deal()}
}
let choiceActive=false
let journal=null,playing=null,previewing=false,resolving=false,endPending=false,manual=[],serial=0
function emit(kind,amount,foe=null,details={}){
 if(!previewing&&(details.hpLoss||kind==='Heal'||kind==='Resurrection'))soundtrack.health(S,foe,kind==='Heal'&&amount>0)
 if(previewing&&forecastLog&&details.hpLoss)forecastLog.push({kind,source:playing?.id??'phase',target:foe?S.group.indexOf(foe):-1,...details})
 if(!previewing&&!journal&&!foe&&details.hpLoss)showWound(details)
 if(!journal||previewing||(!amount&&kind!=='Purge'))return
 if(kind==='Guard'||kind==='Tun · Guard')details.guardAfter=foe?foe.guard:S.guard
 journal.push({seq:journal.length+1,kind,amount,target:foe?S.group.indexOf(foe):-1,
   source:playing?.id??'phase',play:playing?.number,parent:playing?.parent,...details})
}
function impact(damage,guardBefore,guardAfter,hpLoss,foe,source){
 const meta={guardBefore,guardAfter,hpLoss,source}
 if(guardBefore>guardAfter)emit(guardAfter?'Blocked':'Guard break',guardBefore-guardAfter,foe,{...meta,hpLoss:0})
 if(hpLoss)emit('Damage',hpLoss,foe,{...meta,hpBefore:(foe?foe.eh:S.hp)+hpLoss})
}
function heal(n){if(S.hp>S.max)loseHP(S.hp-S.max)
 const before=S.hp;S.hp=Math.min(S.hp+Math.ceil(n),S.max);emit('Heal',S.hp-before)}
// HP loss bypasses Guard. Damage consumes it before reaching HP.
function applyLoss(foe,n,kind,details={}){
 const entity=foe||S,key=foe?'eh':'hp',before=entity[key]
 const loss=Math.min(before,Math.max(0,Math.floor(n)))
 if(loss<=0)return 0
 entity[key]-=loss
 if(!foe&&S.phase==='fight'&&!S.enemyPhase)S.playerHurt=true
 if(kind)emit(kind,loss,foe,{...details,hpLoss:loss,hpBefore:before})
 if(kind&&foe)wounded(foe,before)
 return loss
}
function loseHP(n,kind='Lose HP'){
 return applyLoss(null,n,kind,kind==='Toxin tick'?{stacks:S.playerToxin-1}:{})
}
function damageHit(foe,damage,source,pierce=false,bypass=0,attack=false){
 const entity=foe||S,before=entity.guard
 if(!pierce)entity.guard-=Math.min(before,Math.max(0,damage-bypass))
 const loss=applyLoss(foe,damage-(before-entity.guard),null)
 impact(damage,before,entity.guard,loss,foe,source)
 if(attack&&before&&!entity.guard){
  if(foe&&foe.eh)trigger({fracture:onEffect(n=>{foe.exposed=(foe.exposed||0)+n;emit('Expose',n,foe)})})
  if(!foe)trigger({carapaceBreak:onEffect(n=>{S.crackedTurn=S.turn;changeImpulse(n)},S.crackedTurn!==S.turn)})
 }
 if(foe?.id===11&&!foe.guard)foe.reflect=0
 if(foe&&loss)wounded(foe,foe.eh+loss)
 return loss
}
function protect(e,n){e.guard+=n;emit('Guard',n,e)}
function boost(e,n){e.rage+=n;emit('Strength',n,e)}
function mend(e,n){n=Math.min(n,e.em-e.eh);e.eh+=n;emit('Heal',n,e)}
function attackReaction(e){
 if(e.eh&&e.crystal){protect(e,e.crystal);e.crystal=0}
}
function wounded(e,before){
 if(!e.eh){
  if(e.scripted&&(e.id===43||e.id===48))for(const o of alive()){
   o.consumed=true;o.eh=0;emit('Fled',1,o)
  }
  return
 }
 const crossed=e.eh*2<e.em&&before*2>=e.em
 for(const ally of alive())if(ally!==e){
  if(!ally.scripted&&ally.id===42&&ally.relay!==S.turn){ally.relay=S.turn;protect(e,6)}
  if(ally.id===38&&crossed&&!ally.triage){ally.triage=true;protect(e,10)}
 }
 if(e.tun||e.eh*2>e.em)return
 if(e.id===17&&crossed){e.tun=1;mend(e,12);e.extraHits=1}
 if(e.id===18&&crossed){e.tun=1;protect(e,8);e.skewer=true}
 if(e.id===21){e.tun=1;e.guard=0;e.extraHits=1}
 if(e.id===47){
  e.tun=1;boost(e,3)
  if(e.scripted){e.moves=darkness.map(m=>m.slice());e.actions=0;emit('Metamorphosis',1,e)}
 }
}
function hurt(damage,attacker,pierce=false,attack=false){
 return damageHit(null,damage,attacker?'prey '+S.group.indexOf(attacker):playing?.id??'self',pierce,0,attack)
}
const guardGain=n=>S.turn===S.brittleTurn?Math.floor(n*67/100):Math.floor(n)
const outgoing=n=>Math.max(0,Math.floor(S.turn===S.lethargyTurn?n*67/100:n))
function gainGuard(n){S.guard+=guardGain(n);emit('Guard',guardGain(n))}
const heldCount=id=>S.hand.reduce((count,g)=>count+Number(g%memoryOffset===id),0)
const playLimit=()=>S.hand.includes(curse.limit)&&S.used>=3
// Each encounter can have one contaminator. A separate deterministic stream
// keeps intent planning independent from draw, targeting and preview RNG.
// Destination 0 bypasses the normal draw. Foam and Silt must occupy a draw instead.
const pileOnly=id=>id===970||id===971
const wasteDestination=(id,dest)=>pileOnly(id)&&dest===0?1:dest
function planThreats(){
 if(S.group[0].scripted){for(const e of alive())planElite(e);return}
 const z=zone(),rngPlan=rng(Math.imul(S.seed^S.n,31711)+S.turn)
 const odds=S.rank==='Hunt'?[.06,.58,.80,.92]:[.62,.85,.95,1]
 const enabled=rng(Math.imul(S.seed+S.n*6113,2654435761))()<odds[z]
 const host=alive().slice().sort((a,b)=>intentBase(a)-intentBase(b))[0]
 for(const e of alive()){
  if(e.id===43)e.commandRoll=rngPlan()
  const cadence=e.boss&&bossForms[e.id]?.[2]
  e.purge=e.id!==40&&!!(e.venom&&e.toxin&&rngPlan()<.5||cadence&&S.turn%cadence===0)
  delete e.waste
  if((e.id===12&&e.thefts>=e.limit)||(e.id===40&&S.turn===3))continue
  if(!enabled||e!==host||e.purge||S.turn%3!==1)continue
  const id=970+Math.floor(rngPlan()*(z?8:3))
  const dest=pileOnly(id)?1+Math.floor(rngPlan()*3):Math.floor(rngPlan()*4)
  const min=dest===3?2:1,limit=[2,2,5,4][dest]
  const high=S.formation<=2&&intentBase(e)<12+z*3&&z>=2
  const qty=high?min+Math.floor(rngPlan()*(limit-min+1)):min
  e.waste={id,qty,dest}
 }
 function intentBase(e){const m=e.moves[(S.turn-1)%e.moves.length];return m[1]*m[2]}
}
function contaminate({id,qty,dest}){
 dest=wasteDestination(id,dest) // Honor older saved intents without bypassing the draw.
 const list=[S.incomingCards,S.pile,S.spent,S.pile][dest]
 for(let i=0;i<qty;i++){
  if(dest===3)list.splice(Math.floor(rollRun()*(list.length+1)),0,id)
  else list.push(id)
 }
 S.polluted=true
 emit('Contamination · '+contaminant(id).name,qty,null,{delivery:{id,qty,dest}})
}
function triggerToxin(e,count=1){
 for(let i=0;i<count&&e.eh>0&&e.toxin>0;i++){
  const amount=e.toxin
  e.toxin--
  applyLoss(e,amount,'Toxin tick',{stacks:e.toxin})
  if(e.eh<=0)e.poisonKill=true
  if(S.kind===2&&target()===e)S.power=e.toxin
 }
}
function mealFor(e){
 return alive().filter(o=>o!==e&&(![39,48].includes(e.id)||o.eh*100<35*o.em)).sort((a,b)=>a.eh-b.eh)[0]
}
function hazy(){
 const pool=S.spent.concat(S.pile)
 return !pool.length||pool.filter(id=>id===970).length*2<pool.length
}
function command(e){
 const n=alive().length-1
 return e.commandRoll<(n===0?.8:.5)?(n>=2?'fortify':'pair'):''
}
function signatureText(id){
 if(id===2&&S.easyPool)return 'Coil only deals damage in this opening fight.'
 return signatures[id][2]
}
function preyNotes(id){
 const script=S.group?.find(e=>e.id===id)?.scripted&&scripts[id]
 if(script)return script.title+' · '+script.hint
 const text=signatures[id]?signatures[id][1]+' · '+signatureText(id):foes[id][3]
 return text+specialNote(id)
}
function intent(offset=0,e=target()){
 if(e.scripted)return eliteIntent(e,offset)
 const cadence=e.boss&&bossForms[e.id]?.[2]
 if(offset?cadence&&(S.turn+offset)%cadence===0:e.purge){
  // These hunters convert a quiet purge into pressure on their next cycle.
  const growth=e.boss&&({30:3,53:8,54:9})[e.id]||0
  const desc=e.boss?'Purge Toxin, Toxic Seed, Weak, Expose and Dampen':'Clear Toxin · heal '+Math.ceil(Math.max(0,e.toxin-1)/2)
  return {name:'Purge',hits:1,damage:0,code:'purge',val:0,growth,desc:desc+(growth?' · +'+growth+' Strength':'')}
 }

 const turn=S.turn+offset,action=(e.actions??(S.turn-1))+offset+1
 let [name,hit,hits,code,val]=e.moves[(turn-1)%e.moves.length]
 const notes=[],id=e.id
 let growth=0,advance=0
 if(id===18&&e.skewer&&!offset)[name,hit,hits,code,val]=e.moves.find(m=>m[0]==='Skewer')||e.moves[0]
 if(id===40&&turn===3)[name,hit,hits,code]=['Self-Destruct',30,1,'explode']
 if(id===12&&e.thefts>=e.limit)[name,hit,hits,code]=['Escape',0,1,'escape']
 if(id===43&&name==='Signal'&&!offset&&command(e)){
  code=command(e);name='Command';hit=0
 }
 // Filter after move overrides, including summons and saved move arrays.
 if(S.easyPool&&code==='e'){code='';val=0}
 if((id===22&&S.energy>=2)||(id===26&&e.guard))advance=2
 if(e.boss){
  if(id===52&&name==='Coil')growth=4
  if(id===53&&name==='Ash')growth=1
  if(id===54&&(name==='Veil'||name==='Harden'))growth=2
 }
 if(id===37&&action%2===0)growth=2
 if(id===27&&action%3===0)growth=4
 if(id===1&&action%3===0)notes.push('+1 Barbs hit')
 if(id===46&&e.guard&&(e.extraHits||0)<3)notes.push('+1 Spray hit')
 if(id===9&&turn>=(S.depth>=8?1:2)&&!e.fever)notes.push('Spore Fever · 1 Foam per non-Attack until killed')
 if(id===25&&hit)notes.push('HP hit adds 1 Silt to discard')
 if(id===12&&hit)notes.push('Steal up to 5 DNA'+((e.thefts||0)+1>=e.limit?' · escapes next turn':''))
 if(id===47&&name==='Strobe'&&e.tun)notes.push('HP hit · 1 Weak next turn')
 if(name===({1:'Barbs',4:'Spines',7:'Snap',17:'Sear',21:'Snap',29:'Teeth',46:'Spray'})[id])hits+=(e.extraHits||0)+(id===46&&e.guard&&(e.extraHits||0)<3?1:0)
 if(name==='Burst'||id===48&&name==='Lunge')hit+=e.charged||0
 if(name==='Spring'&&e.charged)hit*=1.5
 if(id===20&&name==='Flash')hit+=6*(e.charged||0)
 const label=({Inflate:'+5 next Burst',Crest:hazy()?'Shuffle 2 Foam into draw':'Foam ≥50% · no shuffle',Whirl:'1 Weak next turn',Scald:'Next turn −3 Guard on first 2 genes',Shear:'Next 2 Guard genes −33%',Smelt:'Most wounded ally +'+Math.floor(val/2)+' Guard',Sap:'First gene draw −1 next turn',Latch:'Gain 2 Guard per Guard gene next turn (max 6)',Contract:'Next Spring +50%',Charge:'Store '+(turn>=7?2:1)+' Flash charge(s)'})[name]
 if(label)notes.push(label)
 if(id===7&&name==='Bud')notes.push('+1 Snap hit')
 if(advance)notes.push('+2 Strength now')
 if(code==='b')val=id===45?12:id===27?8:id===53?10:0
 if(S.turn+offset===e.awaken)return {name:'Awaken',hits:1,damage:0,code:'p',val:4,desc:'+4 strength'}
 const damage=preyHit(e,hit,hits,offset,advance)
 const pierce=e.id===4&&name==='Impale'
 if(name==='Pierce')name='Lunge'
 if(name==='Shell')name='Guard'
 const meal=code==='c'&&mealFor(e)
 let extra=({s:'+'+val+' Guard',p:'+'+val+' Strength',d:'−1 draw next turn',e:'−1 energy next turn',r:'Reflect '+val+(id===28?' twice':''),h:'Heal '+val,f:'½ gene Guard next turn',l:id===5?'Drain up to 6':'Heal HP damage',g:'Group +'+val+' Guard',a:'Heal group '+val,c:meal?'Consume '+foes[meal.id][0]+' · heal '+Math.ceil(meal.eh/2)+' · +'+([39,48].includes(id)?3:val)+' Strength'+(id===48?' · +20 Lunge':''):id===39?'+2 Strength':'No meal',v:e.revived?'':id===44?'Revive at 25% +12 Guard':id===24?'Revive at 25%':'Revive ally',m:e.called?'Summon already used':'Summon '+foes[regions[zone()].residents[0]][0],b:val?'Strip up to '+val+' Guard':'Break Guard first',sunder:'1 Expose next enemy phase',sun:'+6 Guard · Reflect 2 while guarded',explode:'Dies',escape:'Leaves with '+(e.stolen||0)+' DNA',pair:'Summon 2 Kelp Mites',fortify:'Group +10 Guard and +5 Strength'})[code]
 if(code==='m'&&name==='Call'){name=extra;extra=''}
 extra=[extra,...notes].filter(Boolean).join(' · ')
 if(!offset&&e.waste){
  const {id,qty,dest}=e.waste
  extra=[extra,'Add '+qty+' '+contaminant(id).name+' contamination to '+['your hand','the top of your draw pile','your discard pile','your draw pile (shuffle)'][wasteDestination(id,dest)]].filter(Boolean).join(' · ')
 }
 extra=[pierce?'Pierce · ignores Guard':'',extra,growth?'+'+growth+' lasting Strength after action':'',e.venom&&damage?'2 Toxin per unblocked hit'+(S.exposure?'':' · first wound also applies Venom Exposure') : ''].filter(Boolean).join(' · ')
 return {name,hits,damage,pierce,code,val,growth,advance,attack:hit>0,desc:[damage?(damage*hits+' damage'+(hits>1?' ('+damage+' × '+hits+')':'')):hit?'0 damage':'',extra].filter(Boolean).join(' · ')}
}
function logEntry(text){
 S.note=text
 S.log.push('T'+S.turn+' · '+text)
 if(S.log.length>60)S.log.shift()
}
function blocked(c,ignoreEnergy=false){
 if(c.pollution&&c.pollution<4&&!c.filtered)return 'Unplayable Contamination'
 if(c.type==='Curse'&&c.id!==curse.rupture)return 'Unplayable curse'
 if(S.used>=60)return "Turn play limit"
 if(playLimit())return 'Lockjaw · 3 cards already played'
 if(!ignoreEnergy&&c.cost>S.energy)return 'Need more energy'
 if(c.life>=S.hp)return 'Need more health'
 if((c.spend||c.spendAfter)&&!S.power)return 'Build '+stack()+' first'
 if((c.clone||c.recover)&&!S.spent.length)return 'No discard to retrieve'
 return ''
}
// Also runs inside trial() for targeting. No effects, storage or DOM calls here.
// An aim can span multiple queued plays. Track the hand slot, even for duplicate genes.
let carryAim=null
// Track the original forced targets across nested auto-plays and bonus draws.
const forcedHands=new Set()
function removeHand(i){
 for(const pending of forcedHands)if(pending.hand===S.hand){
  pending.indices=pending.indices.filter(j=>j!==i).map(j=>j>i?j-1:j)
 }
 if(!previewing&&carryAim!=null){
  if(i===carryAim)carryAim=null
  else if(i<carryAim)carryAim--
 }
 const queue=previewing?forecastQueue:manual
 if(queue)for(let j=queue.length-1;j>=0;j--){
  if(queue[j].i===i)queue.splice(j,1)
  else if(queue[j].i>i)queue[j].i--
 }
 return S.hand.splice(i,1)[0]
}
function* discardRequired(count,depth){
 while(count>0&&S.hand.length&&S.hp){
  if(S.hand.length>count){
   const i=yield {action:'Discard',count}
   if(!Number.isInteger(i)||S.hand[i]==null)continue
   yield* dispose(i,false,depth);count--
  }else{
   const pending={hand:S.hand,indices:S.hand.map((_,i)=>i)}
   forcedHands.add(pending)
   try{
    while(pending.indices.length&&S.hp)yield* dispose(pending.indices[0],false,depth)
   }finally{forcedHands.delete(pending)}
   return
  }
 }
}
function exhaustHooks(){
 const r=S.rules
 return r.sieve||r.sporeFurnace||r.mantle||r.shrapnel
}
function onExhaust(id,cleanup=false){
 if(!exhaustHooks())return 0
 let drawn=0
 trigger({
  mantle:onEffect(gainGuard),
  shrapnel:(n,mark)=>{
   const prey=alive()
   if(!prey.length)return
   mark()
   const index=Math.floor(rollRun()*prey.length)
   // Never reveal a random target. A sole survivor is deterministic.
   if(!previewing||prey.length===1)damageHit(prey[index],n,'Chitin Shrapnel')
  },
  sieve:onEffect(n=>{
   S.sieveTurn=S.turn
   // A cleanup draw belongs in the incoming hand, never in the outgoing discard.
   if(cleanup){S.nextDraw+=n;emit('Next draw',n)}else drawn=take(n)
  },S.sieveTurn!==S.turn),
  sporeFurnace:onEffect(n=>{S.furnaceTurn=S.turn;mist(n)},!!contaminant(id)&&S.furnaceTurn!==S.turn)
 })
 return drawn
}
const expiresHeld=id=>id===corruption||id===970||contaminant(id)?.once||id===curse.husk||id===curse.ballast||card(id).ethereal
function onDiscard(){
 if(!S.rules.fractal)return
 trigger({fractal:onEffect(n=>{S.fractalTurn=S.turn;gainGuard(n)},S.fractalTurn!==S.turn)})
}
function* dispose(i,burn,depth){
 const id=S.hand[i],c=card(id,true)
 if(!burn&&c.auto&&S.power>=c.auto&&depth<8&&!blocked(c,true)&&S.hp&&alive().length){
   emit('Discard '+c.name,1,null,{discarded:id})
   onDiscard()
   yield* resolveSteps(i,c,true,depth+1)
   return
 }
 removeHand(i)
 const paid=!burn&&(c.refund||c.redraw)
 ;(burn||paid?S.banished:S.spent).push(id)
 emit((burn||paid?'Exhaust ':'Discard ')+c.name,1,null,{transfer:id})
 if(!burn)onDiscard()
 if(burn||paid)onExhaust(id)
 if(paid&&c.refund){S.energy+=c.refund;emit('Energy',c.refund)}
 if(paid&&c.redraw)take(c.redraw)
}
function resolveGene(i,c=card(S.hand[i],true),choices=[]){
 const iter=resolveSteps(i,c)
 let step=iter.next()
 while(!step.done)step=iter.next(choices.shift()??0)
 return step.value
}
// Repeats have no hand instance or destination. Hit multipliers and
// deliberate discard are independent mechanics.
const dynamicAttack=c=>c.xCost||c.perSpine||c.predation||c.voracity||c.id===spineId
const catalystReady=()=>!S.struck&&has(11)
function* repeatPlay(id,original,depth=0){
 if(playing?.repeat||depth>=8||!alive().length)return
 const c=card(id,true,original)
 if(c.life>=S.hp||S.used>=60||playLimit())return
 return yield* resolveSteps(-1,c,true,depth+1,id)
}
function* resolveSteps(i,c=card(S.hand[i],true),automatic=false,depth=0,repeatID=null){
 const repeat=repeatID!=null
 const id=repeatID??S.hand[i],host=target(),hits=[],r=S.rules
 const spine=base(id)===spineId
 const fork=spine&&!S.spines&&r.fork
 const catalyst=c.type==='Attack'&&catalystReady()
 const firstAttack=c.rawHit&&!S.struck,third=(S.used+1)%3===0
 const parent=playing
 playing={id,repeat,number:previewing?0:++serial,parent:parent?.number}
 emit('Play',1,null,{repeat,display:dynamicAttack(c)?c:null})
 for(const slot of new Set(c.modifiers))emit('Adaptation',1,null,{slot})
 if(!repeat)removeHand(i)
 S.used++
 const typeBit=({Attack:1,Skill:2,Power:4})[c.type]
 const firstType=!!typeBit&&!(S.lensTypes&typeBit)
 if(typeBit)S.lensTypes|=typeBit
 if(c.filtered||c.type==='Power'&&r.bud)trigger({
  bud:onEffect(()=>{S.budUsed=true},c.type==='Power'&&!S.budUsed),
  microfilter:onEffect(()=>{},!!c.filtered)
 })
 if(!automatic&&c.type==='Attack'&&S.freeAttack)S.freeAttack--
 if(c.coil){S.freeAttack++;emit('Free Attack',1)}
 if(c.reducedDraw)S.staticDraw=0
 if(c.type!=='Attack'&&alive().some(e=>e.fever))contaminate({id:970,qty:1,dest:3})
 // Live damage already includes this charge for every hit and target.
 if(c.type==='Attack')S.attacksPlayed=(S.attacksPlayed||0)+1
 const thirdAttack=c.type==='Attack'&&S.attacksPlayed%3===0
 const impulse=c.type==='Attack'?(S.impulse||0):0
 if(!repeat)changeImpulse(-impulse)
 if(!automatic){S.energy-=c.cost;emit('Energy',-c.cost)}
 if(!repeat&&automatic&&c.auto)spendLight(c.auto)
 if(!repeat&&c.payment&&!c.discardFirst)spendLight(c.payment)
 loseHP(c.life+heldCount(curse.bleed))
 if(c.purgeHand&&S.hand.length&&(!previewing||!c.randomBurn||S.hand.length===1)){
   const index=c.randomBurn?Math.floor(rollRun()*S.hand.length):S.hand.length===1?0:yield 'Exhaust'
   yield* dispose(index,true,depth)
 }
 if(c.sweep){
   let total=0
   for(let j=S.hand.length-1;j>=0;j--)if(card(S.hand[j]).type!=='Attack'){yield* dispose(j,true,depth);total++}
   gainGuard(c.per*total);c.swept=total
 }
 const beforePain=S.guard
 if(c.life)trigger({painGuard:onEffect(gainGuard)})
 const pain=S.guard-beforePain
 if(!repeat&&c.spend){
  c.spentStacks=S.power
  emit(stack(),-S.power,S.kind===2?host:null,S.kind===2?{stacks:0}:S.kind===1?{lightAfter:0}:{})
  S.power=0
  if(S.kind===2)host.toxin=0
 }
 const count=c.hits
 let drained=0
 let applied=false
 if(c.rawHit)S.struck=true
 if(c.block||c.printed?.block){
  if(S.scorched)S.scorched--
  if(S.corroded)S.corroded--
  S.guard+=c.block;emit('Guard',c.block)
  for(const e of alive())if(e.leech>0){e.leech--;protect(e,2)}
 }
 const targets=c.area?alive():c.bend?S.group.slice(S.target).filter(e=>e.eh>0).slice(0,c.bend+1):[host]
 if(c.strip)for(const foe of targets){
  const before=foe.guard
  foe.guard=c.strip===true?0:Math.max(0,before-c.strip)
  if(c.strip===true&&!c.area||foe.id===11&&!foe.guard){foe.reflect=0;if(foe.mirror)foe.mirror=0}
  emit('Guard removed',before-foe.guard,foe,{guardBefore:before,guardAfter:foe.guard})
 }
 for(const foe of targets){
  if(S.hp<=0)break
  if(foe.eh<=0)continue
  const before=foe.eh,priorToxin=foe.toxin
  if(c.rawHit){
   let unblocked=false,unblockedBonus=false
   for(let j=0;j<count&&foe.eh>0&&S.hp>0;j++){
    const bend=targets.indexOf(foe)
    if(c.bend&&bend&&!j)emit('Refraction',bend,foe,{fromIndex:S.group.indexOf(targets[bend-1])})
    const damage=directDamage(c.bend?{...c,rawHit:c.rawHit/2**bend}:c,foe)
    const loss=damageHit(foe,damage,id,c.pierce,r.corrosion||0,c.type==='Attack')
    if(c.drainHP)drained+=loss
    if(loss&&c.type==='Attack'){unblocked=true;attackReaction(foe)}
    if(c.onHit&&loss){
     if(!unblockedBonus&&has(venomHelix))emit('Adaptation',1,null,{slot:acquisitionOrder().indexOf(venomHelix)})
     infect(foe,toxinAmount(c.onHit+(!unblockedBonus?has(venomHelix):0)),j);unblockedBonus=true}
    if(foe.reflect&&foe.eh>0){
     hurt(foe.reflect,foe)
     if(foe.id===28){foe.mirror=(foe.mirror??2)-1;if(!foe.mirror)foe.reflect=0}
    }
   }
   if(r.chain&&unblocked&&foe.eh>0&&S.hp>0&&foe.toxin){
    emit('Chain Reaction',r.chain,foe);triggerToxin(foe,r.chain)
   }
  }
  if(c.pulse&&foe.eh>0&&S.hp>0)triggerToxin(foe,c.pulse)
  if(c.rawHit||c.pulse)hits.push({foe,damage:before-Math.max(0,foe.eh),count})
  if(S.hp<=0)break
  if(foe.eh<=0&&!canReturn(foe)){
   if(c.killEnergy){S.energy+=c.killEnergy;emit('Energy',c.killEnergy)}
   if(c.killMax){S.max+=c.killMax;emit('Max HP',c.killMax);heal(c.killMax)}
  }
  if(c.finish&&foe.eh<=0)heal(c.finish)
  if(c.clean&&!priorToxin)infect(foe,toxinAmount(c.clean))
  if(foe.toxin>priorToxin)applied=true
  if(c.seed){S.seeds.push({index:S.group.indexOf(foe),amount:c.seed});emit('Toxic Seed',c.seed,foe)}
  if(c.weak&&!c.add)applyWeak(foe,c.weak)
  if(c.dampen&&!c.add&&!c.mist)dampen(foe,c.dampen)
  if(c.expose&&!c.exposeAll&&foe.eh>0){foe.exposed=(foe.exposed||0)+c.expose;emit('Expose',c.expose,foe)}
  if(c.sap){emit('Sap',Math.min(foe.rage,c.sap),foe);foe.rage=Math.max(0,foe.rage-c.sap)}
 }
 if(c.exposeAll&&S.hp)for(const foe of alive()){
  foe.exposed=(foe.exposed||0)+c.expose;emit('Expose',c.expose,foe)
 }
 if(drained&&S.hp)heal(drained)
 const guardBefore=S.guard,energyBefore=S.energy,stackBefore=S.power
 let drawn=0
 if(S.hp>0){
  if(!repeat&&c.spendAfter){emit('Toxin cleared',host.toxin,host);host.toxin=S.power=0}
  if(id===rinse){emit('Cleansed',S.playerToxin);S.playerToxin=0;S.exposure=false}
  const firstSkill=c.type==='Skill'&&!S.skillPlayed
  if(firstSkill)S.skillPlayed=true
  const extraDraw=n=>{drawn+=take(n)}
  // Post-play triggers follow confirmed hits and costs. A Power being
  // installed cannot react to its own play.
  trigger({
   prismatic:onEffect(extraDraw,firstType),
   firstMass:onEffect(gainStacks,firstAttack),firstToxin:onEffect(gainStacks,firstAttack),
   firstSkillLight:onEffect(gainStacks,firstSkill),thirdMass:onEffect(gainStacks,third),
   aurora:onEffect(gainStacks,S.used===3),thirdGuard:onEffect(gainGuard,third),
   powerGuard:onEffect(gainGuard,c.type==='Power'),zeroGuard:onEffect(gainGuard,!c.cost),
   onceGuard:onEffect(gainGuard,c.once),lateDraw:onEffect(extraDraw,S.used===3),
   skillDraw:onEffect(extraDraw,firstSkill),powerDraw:onEffect(extraDraw,c.type==='Power'),
   firstClone:onEffect(n=>createCards(copiedId(id),n),c.rawHit&&!S.copied&&!c.once),
   chloroplast:(n,mark)=>{
    S.chloroplast=((S.chloroplast||0)+1)%10
    if(!S.chloroplast){mark();S.energy++;emit('Energy',1)}
   },
   frenzy:onEffect(n=>{r.strength=(r.strength||0)+n;emit('Strength',n)},thirdAttack)
  })
  if(c.rawHit&&r.firstClone&&!c.once)S.copied=true
  if(c.rule){
   S.activePowers??=activePowers()
   S.activePowers.push(id)
   r[c.rule]=(r[c.rule]||0)+c.amount
   if(c.rule==='strength'||c.rule==='dexterity')emit(c.rule==='strength'?'Strength':'Dexterity',c.amount)
  }
  changeImpulse(c.refundImpulse?(repeat?0:impulse):c.impulse)
  if(c.add){
   gainStacks(c.add+has(c.kind===2?venomHelix:6))
   if(c.weak)applyWeak(host,c.weak)
   if(c.dampen)dampen(host,c.dampen)
  }
  if(c.engulf){S.engulf=true;emit('Keep Mass',1)}
  if(c.trap){S.trap=true;emit('Quill Trap',1)}
  if(c.double)gainStacks(S.power)
  if(c.mist){
   const living=alive(),before=living.map(f=>f.toxin)
   mist(c.mist+has(venomHelix))
   const gains=living.map((f,i)=>f.toxin-before[i])
   if(gains.length){
    c.mistValue=Math.min(...gains)
    if(c.mistValue!==Math.max(...gains))c.mistRange=[c.mistValue,Math.max(...gains)]
   }
   if(c.dampen)for(const foe of alive())dampen(foe,c.dampen)
  }
  if(c.doubleAll)for(const foe of alive())infect(foe,foe.toxin)
  if(c.spreadHost)for(const foe of alive())if(foe!==host)infect(foe,host.toxin)
  trigger({
   toxinGuard:onEffect(gainGuard,c.add||c.double||c.mist||c.doubleAll||c.spreadHost||applied||false),
   debuffGuard:onEffect(gainGuard,!!(c.weak||c.dampen||c.sap||c.expose))
  })
  S.energy+=c.energy;emit('Energy',c.energy)
  emit('Next energy',c.nextEnergy);emit('Next draw',c.nextDraw);emit('Next Guard',c.nextGuard);emit('Next turn HP loss to all prey',c.delay)
  S.nextEnergy+=c.nextEnergy||0
  S.nextDraw+=c.nextDraw||0
  S.nextGuard+=c.nextGuard||0
  queueDelay(c.delay)
  heal(c.heal+(c.harvest||0)*alive().filter(e=>e.toxin).length)
  if((c.clone||c.recover)&&S.spent.length){
   const retrieved=c.clone?copiedId(S.spent.at(-1)):S.spent.pop()
   if(retrieved!=null&&addToHand(retrieved))emit('Retrieve '+card(retrieved).name,1,null,{drawn:retrieved})
  }
  if(c.spawn)createCards(spineId,c.spawn)
  if(c.swift){S.swift=(S.swift||0)+c.swift;emit('Swift Bud',c.swift)}
  if(c.loose){S.loose=(S.loose||0)+c.loose;emit('Loose Strand',c.loose)}
  if(spine){
   S.spines=(S.spines||0)+1
   if(S.swift)gainStacks(S.swift)
   if(S.loose){const n=S.loose;S.loose=0;extraDraw(n)}
  }
  if(!c.discardFirst)extraDraw(c.draw)
  if(c.discard)yield* discardRequired(c.discard,depth)
  if(c.discardFirst){
   if(!repeat)c.payment=spendLight(c.pay)?c.pay:0
   if(c.payment){extraDraw(c.plusDraw-(S.staticDraw||0));S.staticDraw=0}
  }
  if(c.afterLight)gainStacks(c.afterLight)
 }
 // Capture one play's values before a repeat adds more Guard, draws or resources.
 // The forecast still uses the final state of the complete sequence.
 function onePlay(guard=S.guard){
  const view=c.printed?{...c,block:c.block+guard-guardBefore+pain,energy:S.energy-energyBefore,draw:drawn}:
   c.pollution&&drawn?{...c,draw:drawn,text:c.text+' Draw '+drawn+'.'}:c
  if(c.add&&!c.double&&!c.mist&&S.power>stackBefore)view.stackValue=S.power-stackBefore
  return view
 }
 let single,plays=1
 // An area Attack can replay even when the focused prey fell on the first pass.
 const canReplay=()=>S.hp>0&&(c.area?alive().length>0:host.eh>0)
 if(!repeat&&(catalyst||fork||r.repeatGene)&&canReplay()){
  single=onePlay()
  let copies=0
  const addCopy=n=>copies+=n
  trigger({repeatFirstAttack:onEffect(addCopy,catalyst),fork:onEffect(addCopy,fork),repeatGene:onEffect(addCopy)})
  for(let j=0;j<Math.min(copies,8)&&canReplay();j++){
   if(yield* repeatPlay(id,c,depth))plays++
  }
 }
 if(!repeat){
  const result=c.net?id-id%upgradeOffset+900+Math.min(3,netDiscount(id)+1):id
  ;(c.once?S.banished:S.spent).push(result)
 }
 if(repeat)emit('Repeat resolved',1)
 else emit(c.rule?'Active power':c.once?'Exhaust':'Discard',1)
 // Exhaust reactions follow the gene itself. Do not print their Guard as a pre-hit block.
 const beforeExhaust=S.guard
 if(!repeat&&c.once&&!c.rule)drawn+=onExhaust(id)
 playing=parent
 const view=plays>1?{...single,plays}:onePlay(beforeExhaust)
 return {c,hits,view}
}
const quietMotion=()=>!motion||typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
const pace=ms=>quietMotion()?0:ms/(fast?2:1)
const woundRatio=(loss,before)=>before>0?Math.min(1,Math.max(0,3*loss/before)):0
let woundPulse
function syncInjury(scene){
 if(!document.createElement)return
 const edge=$('#injury')
 const active=S&&!['menu','won','retired','lost'].includes(scene)
 edge.style.opacity=active&&S.hp*4<S.max?'.5':'0'
 if(!active||quietMotion())woundPulse?.cancel()
}
function showWound(ev){
 if(!document.createElement||!ev.hpLoss)return 0
 const edge=$('#injury'),ratio=woundRatio(ev.hpLoss,ev.hpBefore)
 const baseline=(ev.hpBefore-ev.hpLoss)*4<S.max?.5:0
 edge.style.opacity=S.hp*4<S.max?.5:0
 if(quietMotion()){
  edge.dataset.hurt='true'
  clearTimeout(showWound.timer)
  showWound.timer=setTimeout(()=>delete edge.dataset.hurt,550)
  return 0
 }
 // One animated opacity. A new wound takes over without adding another layer.
 const peak=Math.max(baseline,ratio)
 woundPulse?.cancel()
 const hold=pace(28+65*ratio)
 const duration=pace(240+320*ratio)
 woundPulse=edge.animate([{opacity:peak},{opacity:peak,offset:hold/duration},{opacity:baseline}],{duration,easing:'ease-out'})
 return hold
}
function phaseBanner(name){
 if(quietMotion()||!document.createElement)return
 const el=document.createElement('div')
 el.className='phase-banner';el.textContent=name+' · Turn '+S.turn
 document.body.append(el)
 el.animate([{opacity:0},{opacity:1,offset:.22},{opacity:1,offset:.65},{opacity:0}],pace(1180)).onfinish=()=>el.remove()
}
function queueView(freshHand=false){
 if(!document.createElement)return
 refreshForecast()
 const repeats=[]
 document.querySelectorAll('.hand .live-text').forEach((el,i)=>{
  if(S.hand[i]==null)return
  const button=el.closest('.card')
  if(freshHand)repeats[i]=Number(button.querySelector('.repeat-ribbon')?.textContent.slice(1))
  else{
   const {c,error}=queuedCheck(i)
   const cost=button.querySelector('b')
   const value=costLabel(c)
   if(cost.textContent!==String(value))cost.textContent=value
   button.classList.toggle('dim',!!error)
   const view=handView(i,c)
   repeats[i]=view.plays
   setRibbon(button,view.plays)
   const text=keywordText(handText(i,c,view))
   if(el.innerHTML!==text)el.innerHTML=text
  }
 })
 const label=$('#pending')
 if(label){
  const gap=Math.min(21,74/Math.max(1,manual.length-1))
  label.innerHTML=manual.map(({i,target},n)=>{
   const angle=Math.min(6,20/Math.max(1,manual.length-1))*(n-(manual.length-1)/2)
   const title=card(S.hand[i]).name+(target==null?'':' → '+foes[S.group[target].id][0])
   return '<div class="waiting" style="left:'+gap*n+'%;rotate:'+angle+'deg;z-index:'+(manual.length-n)+'" aria-label="'+(n+1)+'. '+title+'">'+face(S.hand[i],null,repeats[i],-1,false,dynamicAttack(card(S.hand[i]))?queuedCheck(i).c:null)+'<i>'+(n+1)+'</i></div>'
  }).join('')
  paintCards(label)
 }
 document.querySelectorAll('.hand .card').forEach((el,i)=>el.classList.toggle('queued',manual.some(q=>q.i===i)))
}
function describe(batch){
 for(const ev of batch){
   if(ev.kind==='Adaptation')continue
   const who=ev.target<0?'You':foes[S.group[ev.target].id][0]
   const from=ev.target<0&&['Venom Exposure','Toxin'].includes(ev.kind)&&String(ev.source).startsWith('prey ')?' from '+foes[S.group[+ev.source.slice(5)].id][0]:''
   if(ev.kind==='Lose HP'||ev.kind==='Toxin tick'){
    const via=ev.kind==='Toxin tick'?'Toxin':typeof ev.source==='string'&&ev.source!=='phase'?ev.source:''
    logEntry((ev.target<0?'Lose ':who+' loses ')+ev.hpLoss+' HP'+(via?' · '+via:''))
    continue
   }
   logEntry((ev.kind==='Play'?card(ev.source).name:who)+' · '+ev.kind+from+(ev.play&&['Play','Discard','Exhaust','Active power'].includes(ev.kind)?'':' '+ev.amount))
 }
}
function bendRay(ev){
 const center=i=>document.querySelector('[data-foe="'+i+'"] .cell')?.getBoundingClientRect()
 const a=center(ev.fromIndex),b=center(ev.target)
 if(!a||!b)return
 const ray=document.createElement('div'),x=a.x+a.width/2,y=a.y+a.height/2,dx=b.x+b.width/2-x,dy=b.y+b.height/2-y
 ray.style.cssText='position:fixed;z-index:111;pointer-events:none;background:#eaffff;box-shadow:0 0 12px cyan;transform-origin:left;left:'+x+'px;top:'+y+'px;width:'+Math.hypot(dx,dy)+'px;height:'+6/ev.amount+'px;rotate:'+Math.atan2(dy,dx)+'rad'
 document.body.append(ray)
 ray.animate([{scale:'0 1'},{scale:'1 1',opacity:1/ev.amount},{opacity:0}],pace(350)).finished.then(()=>ray.remove())
}
function resolutionFace(batch,ev){
 const play=ev.kind==='Play'?ev:batch.find(e=>e.play===ev.play&&e.kind==='Play')||ev
 const parent=play.repeat?play.parent:play.play
 const repeats=batch.filter(e=>e.repeat&&e.parent===parent).length
 return face(play.source,null,1+repeats,-1,false,play.display)
}
function present(batch,done,log=true,enemyTurn=false){
 if(log)describe(batch)
 if(!document.createElement)return done()
 if(!motion){
  for(const ev of batch)if(ev.target<0&&ev.hpLoss)showWound(ev)
  return done()
 }
 // Turn opening renders after drawing. Replay its committed Light changes from
 // their actual starting value, without consulting a pending play or preview.
 const swarm=S.kind===1?$('.light-swarm'):null
 const firstLight=swarm&&batch.find(e=>e.lightAfter!=null)
 if(firstLight&&!quietMotion())showLight(swarm,firstLight.lightAfter-firstLight.amount,false)
 const transition=enemyTurn&&S.hp>0&&alive().length?pace(280):0
 let i=0,last,delivered=false
 const grouped=new Set()
 function remainingBurns(){
  return batch.slice(i).filter(ev=>ev.kind==='Exhaust'||ev.transfer!=null&&ev.kind.startsWith('Exhaust')).length
 }
 function step(){
   const ev=batch[i++]
   if(!ev||!motion)return transition&&motion?setTimeout(done,transition):done()
   if(ev.actionGap&&transition)return setTimeout(()=>show(ev),pace(200))
   show(ev)
 }
 function show(ev){
   if(swarm?.isConnected&&ev.lightAfter!=null)showLight(swarm,ev.lightAfter,!quietMotion(),ev.infused)
   if(ev.kind==='Refraction'){
    if(!quietMotion())bendRay(ev)
    return setTimeout(step,pace(150))
   }
   const hold=ev.target<0&&ev.hpLoss?showWound(ev):0
   if(ev.hpLoss&&ev.hpLoss>=ev.hpBefore&&typeof clearClouds==='function')clearClouds(ev.target)
   if(ev.kind==='Adaptation')return glowTrait(ev.slot,step)
   if(ev.delivery){
     if(delivered)return step()
     delivered=true
     return revealContaminations(batch.filter(e=>e.delivery).map(e=>e.delivery),step)
   }
   if(grouped.has(ev))return step()
   const slot=ev.play?$('#resolving'):null,finish=['Discard','Exhaust','Active power'].includes(ev.kind)
   const ms=fast?145:290
   if(slot&&ev.play&&last!==ev.play){
     slot.style.opacity='';slot.innerHTML=resolutionFace(batch,ev);last=ev.play;paintCards(slot)
     if(ev.parent)fromPile(slot,'.hand')
   }
   const el=$(ev.target<0?'.hero':'[data-foe="'+ev.target+'"]')
   if(finish&&slot&&ev.kind==='Exhaust'){
     smolder(ev.source,slot.getBoundingClientRect(),remainingBurns());slot.style.opacity=0
   }else if(finish&&slot){
     const to=$(ev.kind==='Active power'?'.hero .icons':'.rail .spent')
     sendCard(slot,to,ms,()=>{slot.style.opacity=0;slot.getAnimations().forEach(a=>a.cancel())})
   }
   if(ev.kind==='Damage'||ev.kind==='Lose HP'&&ev.target>=0||ev.kind==='Guard break'||ev.kind==='Blocked'){
     const incoming=typeof ev.source==='string'&&ev.source.startsWith('prey ')
     if(incoming||ev.target>=0)effect(ev.play&&!incoming&&Number.isInteger(ev.source)?card(ev.source).model:0,ev.amount,ev.target>=0,'',incoming,1,incoming?Number(ev.source.slice(5)):ev.target)
   }else if(ev.kind==='Guard')sound('guard')
   else if(ev.kind==='Play')sound('cast')
   if(ev.transfer!=null)transferCard(ev.transfer,ev.kind.startsWith('Exhaust')?'banished':'spent',ev.fromDraw?$('.rail .pile').getBoundingClientRect():ev.from,remainingBurns())
   if(ev.drawn!=null){
     const matches=document.querySelectorAll('.hand [data-gene="'+ev.drawn+'"]')
     const drawn=matches[matches.length-1]
     if(drawn)fromPile(drawn,ev.kind.startsWith('Draw')?'.rail .pile':'.rail .spent')
   }
   if(el&&ev.kind!=='Play'&&ev.kind!=='Discard')showImpact(el,ev)
   // One pass per application, spanning all prey hit by the same wave.
   if(ev.kind==='Toxin'&&ev.amount>0&&ev.stacks!=null&&ev.target>=0){
    const seen=new Set([ev.target])
    for(let j=i;j<batch.length;j++){
     const next=batch[j]
     if(next.play!==ev.play)break
     if(ev.wave!=null&&next.wave!==ev.wave)continue
     if(next.kind!=='Toxin'||next.target<0||seen.has(next.target)||next.wave!==ev.wave)break
     const prey=$('[data-foe="'+next.target+'"]')
     if(prey)showImpact(prey,next)
     seen.add(next.target);grouped.add(next)
    }
   }
   setTimeout(step,ms+hold)
   function showImpact(el,ev){
     const node=document.createElement('b'),rect=el.getBoundingClientRect()
     const strength=Math.min(1,Math.sqrt(Math.abs(ev.amount)/24))
     node.className='impact'
     node.textContent=ev.kind+(finish?'':' '+ev.amount)
     node.style.cssText='left:'+Math.max(60,Math.min(innerWidth-60,rect.left+rect.width/2))+'px;top:'+(rect.top+rect.height*.53)+'px;color:'+(/Damage|Lose HP|break/.test(ev.kind)?'#ff988c':/Toxin|Purge/.test(ev.kind)?'#a5ff75':'#a1f7ff')
     if(ev.hpLoss){
      node.innerHTML=dropIcon+' −'+ev.hpLoss
      node.classList.add('wound')
      if(ev.kind==='Toxin tick')node.classList.add('poisoned')
     }
     if(ev.guardAfter!=null){
      const row=el.querySelector('.icons'),bar=el.querySelector('.bar')
      row.querySelector('[data-detail^="Guard ·"]')?.remove()
      row.insertAdjacentHTML('afterbegin',guardIcon(ev.guardAfter,ev.target>=0))
      bar.classList.toggle('guarded',ev.guardAfter>0)
      bar.querySelector('strong').textContent=bar.querySelector('strong').textContent.split(' ⬡')[0]+(ev.guardAfter?' ⬡'+ev.guardAfter:'')
     }
     if(ev.stacks!=null)toxinBadge(el,ev.stacks)
     if(ev.kind==='Toxin'&&ev.amount>0){cloud(el,ev);node.textContent='+'+ev.amount+' Toxin'}
     if(ev.kind==='Purge'||ev.kind==='Cleansed'||ev.kind==='Toxin cleared'||ev.kind==='Resurrection')toxinBadge(el,0)
     if(/Resurrection|Enrage|Metamorphosis|Tun ·/.test(ev.kind)){
       node.classList.add('transformation')
       el.animate([{}, {filter:'brightness(2.5) drop-shadow(0 0 20px #ffbd60)'},{}],ms*2)
     }
     document.body.append(node)
     node.animate([{scale:.78},{scale:1+strength*.45,offset:.24},{translate:'0 -38px',opacity:0}],ms*1.65).onfinish=()=>node.remove()
     const body=el.querySelector('.cell')||el
     if(!quietMotion()){
      const frame={scale:1+strength*.16,filter:'brightness('+(1.4+strength)+')'}
      body.animate([{}, {...frame,offset:.16},{...frame,offset:.16+hold/(ms+hold)},{}],ms+hold)
     }
     if(ev.kind==='Purge')el.classList.add('purging')
   }
 }
 if(transition)setTimeout(step,transition)
 else step()
}
// Only the resolver changes pile arrays. Move the actual hand buttons.
function chooseHand(request,accept){
 const {action,count}=typeof request==='string'?{action:request,count:1}:request
 hideTip();choiceActive=busy=true
 const row=$('.hand'),selected=[]
 row.innerHTML=S.hand.map(id=>face(id)).join('')
 const cards=[...row.children]
 const tray=document.createElement('section')
 tray.className='discard-tray'
 tray.innerHTML='<strong aria-live="polite"></strong><div></div><button class="gold" disabled>Confirm</button>'
 const slots=tray.querySelector('div'),confirm=tray.lastElementChild
 document.body.append(tray)
 const locked=[...root.querySelectorAll('button')].filter(b=>!row.contains(b)&&!b.disabled)
 locked.forEach(b=>b.disabled=true)
 function update(){
  tray.firstElementChild.textContent=action+' · '+selected.length+'/'+count
  const left=count-selected.length
  confirm.disabled=left!==0
  confirm.textContent=left?'Choose '+left+' card'+(left===1?'':'s')+' to '+action.toLowerCase():'Confirm'
  confirm.setAttribute('aria-live','polite')
  // The first discard can spend the Light that the second one needs.
  if(action==='Discard'&&S.kind===1)trial(()=>{
   const indices=cards.map((_,i)=>i)
   function show(i){
    const c=card(S.hand[indices.indexOf(i)],true)
    if(c.auto)cards[i].querySelector('span').innerHTML=geneText(c,false,true)
   }
   for(const i of selected){
    show(i)
    const slot=indices.indexOf(i)
    dispose(slot,false,0).next()
    indices.splice(slot,1)
   }
   indices.forEach(show)
  })
  fitHand()
 }
 cards.forEach((el,i)=>{
  el.onclick=()=>{
   hideTip()
   const at=selected.indexOf(i)
   if(at<0&&selected.length===count)return
   const before=el.getBoundingClientRect()
   if(at<0){selected.push(i);slots.append(el)}
   else{
    selected.splice(at,1)
    row.insertBefore(el,cards.slice(i+1).find(n=>n.parentNode===row)||null)
   }
   update()
   const after=el.getBoundingClientRect()
   if(!quietMotion())el.animate([{translate:(before.left-after.left)+'px '+(before.top-after.top)+'px'},{}],pace(230))
  }
 })
 confirm.onclick=()=>{
  if(selected.length!==count||!choiceActive)return
  const positions=selected.map(i=>cards[i].getBoundingClientRect())
  tray.remove()
  locked.forEach(b=>b.disabled=false)
  choiceActive=busy=false
  accept(selected,positions)
 }
 update();paintCards()
}
function play(i){
 if(busy||endPending||S.phase!=='fight'||S.hand[i]==null||manual.some(q=>q.i===i))return
 const {c,error}=queuedCheck(i)
 if(error){sound('error');return flash(error)}
 cancelAim()
 manual.push({i,target:c.target==='enemy'?S.target:null})
 if(save()===false){manual.pop();return}
 if(resolving)return queueView()
 drainPlays()
}
// Keep the clicked DOM node alive until the browser dispatches the tap.
let combatPointer=null,afterTap=null
document.addEventListener('pointerdown',e=>{
 if(resolving&&!endPending&&e.target.closest('.hand,.arena,.end-turn'))combatPointer=e.pointerId
},true)
function finishTap(e){
 if(combatPointer!==e.pointerId)return
 combatPointer=null
 if(afterTap){
  const finish=afterTap;afterTap=null
  setTimeout(finish,0)
 }
}
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,finishTap,true)
window.addEventListener('blur',()=>finishTap({pointerId:combatPointer}))
function restoreAim(){
 const i=carryAim
 carryAim=null
 if(i!=null&&S.phase==='fight'&&S.hp&&alive().length&&S.hand[i]!=null&&!blocked(card(S.hand[i],true)))selectGene(i,true)
}
function drainPlays(){
 const q=manual.shift()
 if(!q){
  if(!endPending)return restoreAim()
  // Consume the request before calling the ordinary turn resolver, even in instant mode.
  endPending=false
  return end()
 }
 const {i,target:index}=q
 if(index!=null&&S.group[index]?.eh>0)aim(index)
 if(S.hand[i]==null||index!=null&&!(S.group[index]?.eh>0)||blocked(card(S.hand[i],true))){
   logEntry('Queued play cancelled · no cost');render();return drainPlays()
 }
 resolving=true
 cancelAim()
 const c=card(S.hand[i],true)
 const source=document.querySelectorAll?.('.hand .card')[i]?.getBoundingClientRect()
 const steps=resolveSteps(i,c)
 function accept(indices,positions){
   let step
   const remaining=S.hand.map((_,j)=>j)
   for(const [n,index] of indices.entries()){
    const offset=remaining.indexOf(index),start=journal.length
    remaining.splice(offset,1)
    step=steps.next(offset)
    const flight=journal.slice(start).find(e=>e.transfer!=null)
    if(flight)flight.from=positions[n]
   }
   resumeStep(step)
 }
 journal=[]
 function resumeStep(step=steps.next()){
   if(!step.done){
     if(!document.createElement)return resumeStep(steps.next(0))
     return chooseHand(step.value,accept)
   }
   settle()
   const batch=journal;journal=null
   if(S.hp&&alive().length)save()
   if(document.createElement){
     root.classList.add('resolving')
     const row=$('.hand')
     const next=document.createElement('template')
     next.innerHTML=handMarkup()
     patchHand(row,next.content)
     paintCards(row)
     $('.arena').insertAdjacentHTML('beforeend','<section class="play-strip" aria-hidden="true"><div id="resolving"></div><div id="pending"></div></section>')
     queueView(true)
     fitHand()
     restoreAim()
     if(motion&&source){
      const slot=$('#resolving');slot.innerHTML=resolutionFace(batch,batch[0])
      const to=slot.getBoundingClientRect()
      const dx=source.x+source.width/2-to.x-to.width/2,dy=source.y+source.height/2-to.y-to.height/2
      fly(slot,[{translate:dx+'px '+dy+'px',scale:Math.min(1.8,source.width/to.width)},{}],{duration:fast?130:260,easing:'ease-out'})
     }
   }
   function finish(){
     carryAim=picked?.i??null
     resolving=false
     if(document.createElement)root.classList.remove('resolving')
     if(!S.hp||!alive().length){manual=[];endPending=false}
     check()
     drainPlays()
   }
   present(batch,()=>{
     if(combatPointer==null)finish()
     else afterTap=finish
   })
 }
 resumeStep()
}
function phaseChange(e){
 if(e.tun||e.eh>e.em*.5||e.eh<=0)return
 if(e.boss&&bossForms[e.id][1]==='enrage'){
  e.tun=1;e.rage+=4
  emit('Enrage · Strength',4,e)
 }else if(e.id===34){
  e.tun=1;e.guard+=32;emit('Tun · Guard',32,e);e.awaken=S.turn+1
  logEntry('Tun formed · +32 Guard')
 }else if(transforms.has(e.id)){
  e.tun=1;e.rage+=3;emit('Metamorphosis · Strength',3,e)
  const guard=4+Math.floor(S.n*.17)
  e.moves=[['Rend',17,2,'',0],['Darken',40,1,'e',1],['Harden',0,1,'s',guard]]
  logEntry(foes[e.id][0]+' transformed · +3 strength')
 }
}
function canReturn(e){return e.boss&&!e.returned&&bossForms[e.id]?.[1]==='return'}
function settle(afterVolley=false){
 for(const e of S.group)if(e.eh<=0&&canReturn(e)&&S.hp>0){
  Object.assign(e,{returned:true,eh:e.em,fallen:false,poisonKill:false,toxin:0,dampen:0,tracer:0,exposed:0,weak:0,purge:false})
  S.seeds=S.seeds.filter(s=>S.group[s.index]!==e)
  if(e===target()&&S.kind===2)S.power=0
  emit('Resurrection',e.em,e)
  logEntry(foes[e.id][0]+' returned · last life')
 }
 const fallen=S.group.filter(e=>e.eh<=0&&!e.fallen)
 const kills=fallen.filter(e=>!e.consumed).length
 if(kills&&S.hp>0){
  const poisoned=fallen.filter(e=>!e.consumed&&(e.toxin>0||e.poisonKill)).length
  trigger({
   killGuard:onEffect(n=>gainGuard(kills*n)),killHeal:onEffect(n=>heal(kills*n)),
   toxinHeal:onEffect(n=>heal(poisoned*n),poisoned),deathMist:onEffect(n=>mist(kills*n)),
   killDraw:onEffect(n=>{if(afterVolley)S.nextDraw+=kills*n;else take(kills*n)})
  })
 }
 for(const e of fallen)e.fallen=true
 for(const e of alive()){
  if(e.scripted&&e.id===29){
   const heads=fallen.filter(o=>o.id===62&&!o.consumed).length
   if(heads){e.extraHits=Math.min(2,e.extraHits+heads);emit('Extra Teeth hit',heads,e)}
  }else if(e.id===4||e.id===29)e.extraHits=(e.extraHits||0)+(e.id===4?fallen.length:kills)
  phaseChange(e)
 }
 if(target().eh<=0&&alive().length)aim(S.group.indexOf(alive()[0]))
}
// Enemy damage resolves in formation order. Support and feeding resolve
// after the volley so the visible intent stays accurate.
function heldPenalty(){
 return {damage:2*heldCount(972)+5*heldCount(977)+2*heldCount(curse.barbs)+7*heldCount(curse.rupture),loss:S.hand.length*heldCount(curse.crowding)}
}
function volley(){
 S.enemyPhase=true
 const moves=[]
 let drain=0,slow=0
 let retained=0,stored=0
 trigger({
  keepMass:onEffect(n=>retained+=n,S.kind===0&&S.power),
  battery:onEffect(n=>gainGuard(Math.min(n*S.power,n===1?8:12)),!S.lightSpent&&S.power>0),
  reserve:onEffect(n=>stored+=n,S.energy),
  bankGuard:onEffect(n=>gainGuard(S.energy*n),S.energy)
 })
 if(S.kind===0&&!S.engulf)S.power=Math.min(S.power,retained)
 S.engulf=false
 S.reserved=Math.min(S.energy,stored)
 if(S.playerToxin){loseHP(S.playerToxin,'Toxin tick');S.playerToxin--}
 S.fray=0

 // Commit held effects in hand order after the turn-ending statuses.
 S.playerWeak=Math.max(0,(S.playerWeak||0)-1)
 S.playerDampen=0
 S.staticDraw=S.scorched=0
 if(S.group[0].scripted)S.corroded=0
 for(const e of alive())e.leech=0
 for(const id of S.hand){
  if(!S.hp)break
  if(id===974){S.sunder=(S.sunder||0)+1;emit('Expose',1)}
  if(id===973){S.playerWeak++;emit('Next Weak',1)}
  if(id===975||id===curse.brittle){S.brittleTurn=S.turn+1;emit('Brittle',1)}
  if(id===curse.lethargy){S.lethargyTurn=S.turn+1;emit('Lethargy',1)}
  if(id===976){const fee=Math.min(S.dna,5);S.dna-=fee;emit('DNA lost',fee)}
  if(id===curse.crowding)loseHP(S.hand.length)
  if(id===972||id===curse.barbs)hurt(2)
  if(id===977)hurt(5)
  if(base(id)===curse.rupture)hurt(7)
 }
 if(!S.hp)return {moves,drain,slow}
 // Resolve held Exhaust hooks after held penalties, before prey act. The
 // actual pile transfers follow the animation, without firing a second time.
 if(exhaustHooks()){
  for(const id of S.hand)if(expiresHeld(id))onExhaust(id,true)
  if([S.pile,S.spent,S.incomingCards].some(p=>p?.includes(rinse)))onExhaust(rinse,true)
 }
 let previousAction=false
 for(const e of alive()){
  if(e.eh<=0)continue
  const start=journal?.length
  e.exposed=Math.max(0,(e.exposed||0)-1)
  e.tracer=0
  triggerToxin(e)
  if(e.eh<=0){
   if(!previewing&&journal?.[start]){if(previousAction)journal[start].actionGap=true;previousAction=true}
   continue
  }
  const move=intent(0,e),{damage,hits,code,val,name}=move
  if(damage||move.attack)trigger({incoming:onEffect(()=>{}),venomWeak:onEffect(()=>{},e.toxin>=8)})
  // Keep Weak active through on-hit reactions. Newly applied stacks
  // (for example Toxic Wall with Neurotoxin) belong to the next phase.
  const usedWeak=e.weak>0
  if(code==='purge'){
   if(e.boss)e.weak=e.exposed=0
   const amount=e.toxin
   if(e.boss)S.seeds=S.seeds.filter(s=>S.group[s.index]!==e)
   e.toxin=0
   if(S.kind===2&&target()===e)S.power=0
   const restore=e.boss?0:Math.min(e.em-e.eh,Math.ceil(amount/2))
   e.eh+=restore;emit('Purge',amount,e);if(restore)emit('Heal',restore,e)
  }
  e.actions=(e.actions??(S.turn-1))+1
  if(move.advance)boost(e,move.advance)
  if(!e.scripted&&e.id===46&&e.guard)e.extraHits=Math.min(3,(e.extraHits||0)+1)
  if(code==='b'){
   const before=S.guard;S.guard=Math.max(0,S.guard-(val||before))
   emit('Guard removed',before-S.guard,null,{guardBefore:before,guardAfter:S.guard})
  }
  const strike=damage
  let hit=0,shield=0
  if(S.hp&&!S.cystUsed&&strike*hits-(move.pierce?0:S.guard)>=15){
   trigger({cyst:onEffect(n=>{S.cystUsed=true;shield=n})})
  }
  for(let j=0;j<hits&&damage&&S.hp>0;j++){
   const through=Math.max(0,strike-(move.pierce?0:S.guard))
   const saved=Math.min(through,shield)
   shield-=saved
   const loss=hurt(strike-saved,e,move.pierce,true)
   if(saved)emit('Prevented',saved)
   hit+=loss
   if(!through&&S.rules.wall)trigger({wall:onEffect(n=>infect(e,toxinAmount(n)))})
   if(loss&&e.venom){
    const source='prey '+S.group.indexOf(e)
    if(!S.exposure){S.exposure=true;emit('Venom Exposure',1,null,{source})}
    S.playerToxin+=2
    emit('Toxin',2,null,{source,stacks:S.playerToxin});reactToDebuff(e)
   }
  }
  if(S.trap&&strike>0&&!hit&&S.quills<3){S.quills++;emit('Next Spine',1)}
  if(move.growth){e.rage+=move.growth;emit('Strength',move.growth,e)}
  if(e.waste&&S.hp>0)contaminate(e.waste)
  e.guard=code==='s'?val:0
  if(e.scripted&&e.id===28)e.mirror=move.charges
  e.reflect=code==='r'?val:e.id===28&&e.mirror?e.reflect:0
  if(code==='f')S.fray=1
  if(code==='p'){e.rage+=val;emit('Strength',val,e)}
  if(e.guard)emit('Guard',e.guard,e)
  if(e.reflect)emit('Reflect',e.reflect,e)
  if(code==='h'||code==='l'){
    const n=Math.min(e.em-e.eh,code==='h'?val:e.scripted?Math.min(hit,val):e.id===5?Math.min(hit,6):hit)
    e.eh+=n;emit('Heal',n,e)
  }
  if(code==='sunder'){S.nextSunder=(S.nextSunder||0)+1;emit('Next Expose',1)}
  if(code==='sun'){protect(e,6);e.reflect=2}
  if(code==='explode'||code==='escape'){
   e.eh=0;e.consumed=true;e.escaped=code==='escape'
   emit(name,1,e)
  }
  if(code!=='purge'){
   if(['d','e','f','sunder'].includes(code))reactToDebuff(e)
   signatureAction(e,name,hit,move)
  }
  if(usedWeak&&e.weak)e.weak--
  e.dampen=0
  if(code==='d')slow=1
  if(code==='e')drain=1
  if(!previewing&&journal?.[start]){if(previousAction)journal[start].actionGap=true;previousAction=true}
  moves.push({e,move})
 }
 S.sunder=Math.max(0,(S.sunder||0)-1)+(S.nextSunder||0);S.nextSunder=S.flatExposure=0
 for(const seed of S.seeds||[]){
  const living=alive()
  if(!living.length)break
  let carrier=S.group[seed.index]
  const pick=list=>list[Math.floor(rollRun()*list.length)]
  if(carrier.eh<=0)carrier=pick(living)
  infect(carrier,toxinAmount(seed.amount))
  seed.index=S.group.indexOf(living.length>1?pick(living.filter(e=>e!==carrier)):carrier)
 }
 S.trap=false
 return {moves,drain,slow}
}
function reactToDebuff(e){
 if(S.rules.reactive&&e.eh&&S.reactiveTurn!==S.turn)
  trigger({reactive:onEffect(n=>{S.reactiveTurn=S.turn;e.weak=(e.weak||0)+n;emit('Weak',n,e)})})
}
function signatureAction(e,name,hit,move){
 if(e.scripted){
  if(move.code==='scorch'){S.scorched=2;reactToDebuff(e)}
  if(move.code==='corrode'){S.corroded=2;reactToDebuff(e)}
  if(name==='Gather')protect(e,12)
  if(name==='Crushing Lunge')e.charged=0
  if(![25,47].includes(e.id))return
 }
 const grow=()=>{e.extraHits=(e.extraHits||0)+1;emit('Extra hit',1,e)}
 switch(e.id){
 case 1:if(e.actions%3===0)grow();break
 case 3:if(name==='Inflate')e.charged=(e.charged||0)+5;if(name==='Burst')e.charged=0;break
 case 36:if(name==='Crest'&&hazy())contaminate({id:970,dest:3,qty:2});break
 case 25:if(hit)contaminate({id:971,dest:2,qty:1});break
 case 6:if(name==='Whirl'){S.playerWeak++;emit('Next Weak',1);reactToDebuff(e)}break
 case 9:if(!e.fever&&S.turn>=(S.depth>=8?1:2)){e.fever=true;reactToDebuff(e)};break
 case 7:if(name==='Bud')grow();break
 case 28:if(name==='Mirror')e.mirror=2;break
 case 15:if(name==='Scald'){S.scorched=2;reactToDebuff(e)}break
 case 12:if(move.attack){
   const n=Math.min(S.dna,5)
   S.dna-=n;e.stolen=(e.stolen||0)+n;e.thefts=(e.thefts||0)+1
   emit('DNA stolen',n)
  }break
 case 14:if(name==='Contract')e.charged=1;if(name==='Spring')e.charged=0;break
 case 41:if(name==='Sap'){S.staticDraw=1;reactToDebuff(e)}break
 case 18:e.skewer=false;break
 case 19:if(name==='Latch'){e.leech=3;reactToDebuff(e)}break
 case 20:if(name==='Charge')e.charged=(e.charged||0)+(S.turn>=7?2:1);if(name==='Flash')e.charged=0;break
 case 45:if(name==='Shear'){S.corroded=2;reactToDebuff(e)}break
 case 47:if(e.tun&&name==='Strobe'&&hit){S.playerWeak++;emit('Next Weak',1);reactToDebuff(e)}break
 case 48:if(name==='Lunge')e.charged=0;break
 }
}
function support(moves){
 // Settle kills before a replacement or resurrection reuses a fallen slot.
 if(S.group[0].scripted&&S.group.some(e=>!e.eh&&!e.fallen))settle(true)
 for(const {e,move:{code,val}} of moves){
  if(e.eh<=0)continue
  if(code==='shelter')for(const o of alive())if(o!==e)protect(o,val)
  if(code==='reinforce'&&S.group[0].eh)protect(S.group[0],val)
  if(code==='stitch'){
   const sprout=S.group[1]
   if(sprout.eh||e.revived)protect(sprout.eh?sprout:e,10)
   else{
    e.revived=true
    Object.assign(sprout,{eh:Math.ceil(sprout.em/4),guard:0,dampen:0,tracer:0,exposed:0,weak:0,toxin:0,fallen:false,poisonKill:false})
    emit('Resurrection',sprout.eh,sprout);protect(sprout,12)
   }
  }
  if(code==='feed'&&S.group[1].eh){
   const fry=S.group[1]
   mend(e,Math.ceil(fry.eh/2));fry.eh=0;fry.consumed=true
   boost(e,3);e.charged=12;emit('Consumed',1,fry)
  }
  if(code==='pair')for(let i=0;i<2&&alive().length<4;i++){
   const mite=e.scripted?spawnUnit(58):spawn(37,.2,'Hunt')
   if(!e.scripted)mite.moves=[['Clip',5,1,'',0],['Rally',3,1,'',0]]
   const gap=S.group.findIndex(o=>o.eh<=0)
   if(gap<0)S.group.push(mite)
   else S.group[gap]=mite
   if(!previewing)discover([mite.id])
  }
  if(code==='fortify')for(const other of alive()){protect(other,10);boost(other,5)}
  if(e.id===16&&code==='s'){
   const ally=alive().filter(o=>o!==e).sort((a,b)=>a.eh/a.em-b.eh/b.em)[0]
   if(ally)protect(ally,Math.floor(val/2))
  }
  if(code==='g')for(const other of alive()){other.guard+=val;emit('Guard',val,other)}
  if(code==='a')for(const other of alive()){const n=Math.min(other.em-other.eh,val);other.eh+=n;emit('Heal',n,other)}
  if(code==='c'){
   const meal=mealFor(e)
   if(meal){
    mend(e,Math.ceil(meal.eh/2));meal.eh=0;meal.consumed=true;boost(e,[39,48].includes(e.id)?3:val)
    if(e.id===48)e.charged=20
    if(!previewing)soundtrack.health(S);logEntry('Consumed '+foes[meal.id][0])
   }else if(e.id===39)boost(e,2)
  }
  if(code==='v'&&!e.revived&&alive().length<5){
   const ally=S.group.find(o=>o.eh<=0&&!o.consumed&&encounterRank(o.id)==='Hunt')
   if(ally){
    Object.assign(ally,{eh:Math.ceil(ally.em*([44,24].includes(e.id)?.25:.4)),fallen:false,consumed:false,poisonKill:false,dampen:0,tracer:0,exposed:0,weak:0,toxin:0,guard:0,reflect:0})
    if(e.id===44)protect(ally,12)
    if(ally===target())S.power=S.kind===2?0:S.power
    e.revived=true;logEntry('Revived '+foes[ally.id][0])
   }
  }
  if(code==='m'&&!e.called&&S.group.length<5){
   const id=regions[zone()].residents[0]
   S.group.push(spawn(id,.29,'Hunt'));e.called=true;if(!previewing)discover([id])
   logEntry('Summoned '+foes[id][0])
  }
 }
}
function expireRinse(){
 S.expiredExhaust=(S.expiredExhaust||0)+S.banished.filter(id=>id===rinse).length
 for(const pile of ['hand','spent','pile','banished','incomingCards'])S[pile]=S[pile].filter(id=>id!==rinse)
}
function end(){
 if(endPending||busy||S.phase!=='fight'||!S.hp||!alive().length)return
 if(resolving){
  endPending=true
  carryAim=null
  cancelAim()
 }
 const button=document.createElement&&$('.end-turn')
 if(button){
  button.disabled=true
  button.textContent=endPending?'End pending':'Enemy turn'
 }
 if(endPending)return
 busy=true;journal=[];phaseBanner('Enemy')
 cancelAim();sound('turn')
 const hp=S.hp,{moves,drain,slow}=volley()

 for(const {e,move} of moves)logEntry(foes[e.id][0]+' · '+move.name+' · '+move.desc)
 support(moves);settle(true)
 logEntry([hp>S.hp?'Lost '+(hp-S.hp)+' HP':'No HP lost',drain?'-1 energy':'',slow?'-1 draw':''].filter(Boolean).join(' · '))
 const carry=alive().length&&S.hp>0?remainingGuard():0
 const batch=journal;journal=null
 present(batch,()=>{
 busy=false
 if(!alive().length||S.hp<=0)return check()
 S.guard=carry
 const retained=[]
 const cards=motion&&document.createElement?document.querySelectorAll('.hand .card'):[]
 for(const [i,id] of S.hand.entries()){
  const exhaust=expiresHeld(id)
  const pile=exhaust?S.banished:card(id).retain?retained:S.spent
  const grows=pile===retained&&base(id)===voracityId
  pile.push(grows?id+retainStep:id)
  if(cards[i]&&pile!==retained)transferCard(id,exhaust?'banished':'spent',cards[i].getBoundingClientRect())
 }
 S.hand=retained
 for(const id of S.incomingCards.splice(0)){
  if(pileOnly(id))S.pile.push(id)
  else addToHand(id)
 }
 if(document.createElement&&!quietMotion())for(const key of ['pile','spent']){
  if(S[key].includes(rinse))smolder(rinse,$('.rail .'+key).getBoundingClientRect())
 }
 expireRinse()
 draw(drain,slow);phaseBanner('Player')
 },true,true)
}
// Resolve once at victory. Taking or leaving the sample cannot reroll it.
function combatVesicle(){
 const chance=S.vesicleChance??30
 const dropped=S.event===10||rollRun()<chance/100
 S.vesicleChance=S.rank==='Boss'?30:Math.max(0,Math.min(100,chance+(dropped?-10:10)))
 return dropped?randomVesicle():null
}
function check(){
 if(S.phase!=='fight')return
 settle()
 if(!S.hp||!alive().length){
  if(typeof clearClouds==='function')clearClouds()
  soundtrack.leave()
  S.exposure=false;S.playerToxin=0
  for(const pile of ['hand','pile','spent','banished','incomingCards'])S[pile]=(S[pile]||[]).filter(id=>!contaminant(id))
 }
 if(S.hp<=0){S.phase='lost';sound('loss');render();return}
 if(alive().length){render();return}
 if(S.rank==='Hunt'){S.normal++;if(S.version>=9)S.floorWins++}
 if(S.version>=9)S.clearedFight=true
 S.defeated+=S.group.filter(e=>!e.consumed).length
 S.kills++
 earnXP()
 S.gain=bossTrait('hunger')?0:(S.rank==='Boss'?25:S.rank!=='Hunt'?15:5+zone())+Math.floor(rollRun()*7)+5*has(12)
 S.sample=combatVesicle()
 const feeding=S.rank==='Elite'?5:3
 const bounty=S.rank==='Elite'&&!bossTrait('hunger')&&S.rules.bounty
 S.gain=dnaDrop(S.gain)
 // Split the rolled whole-fight award into stable shares. Only fugitives forfeit theirs.
 const gross=S.gain
 S.group.forEach((e,i)=>{if(e.escaped)S.gain-=Math.floor(gross/S.group.length)+Number(i<gross%S.group.length)})
 if(bounty)S.gain+=dnaDrop(20)
 S.food=S.rank==='Boss'||bossTrait('echo')?0:Math.min(S.max-S.hp,feeding+has(5)*4);heal(S.food)
 if(S.rank==='Boss')S.rareMeter=rareStart
 S.choices=S.n===runLength(S)&&!finalePending()?[]:geneChoices(S.rank)
 S.phase='reward'
 prepareRewards(S.gain)
 if(!bossTrait('hunger'))S.rewards.recovered=S.group.map(e=>e.consumed?0:e.stolen||0)
 busy=true;save();consume();setTimeout(()=>{
   busy=false
   sound(S.phase==='evolve'?'power':hasRare(S.choices)?'rare':'reward')
   render()
   if(bounty)glowRule('bounty')
   if(S.rank==='Boss'&&S.choices.length===4)glowRule('deepArchive')
 },!motion?0:fast?1080:2160)
}
// Pre-0.7.6 rewards have already credited their DNA. New ones store the
// unclaimed amount here. Opening or closing a picker never rolls an offer.
function prepareRewards(dna=0){
 if(S.rewards)return
 S.bossOffer=S.rank==='Boss'
 if(S.rank!=='Hunt')S.options=adaptationChoices(S.bossOffer)
 S.rewards={dna,gene:S.choices.length>0,adaptation:!!S.options?.length}
}
function afterReward(){
 const r=S.rewards
 if(!r||r.recovered?.some(Boolean)||r.dna||r.gene||r.adaptation||S.sample!=null)return render()
 finishRewards()
}
function finishRewards(){
 if(S.phase!=='reward'||busy||!S.rewards)return
 delete S.rewards;delete S.options;delete S.bossOffer
 S.sample=null;S.choices=[]
 finishNode()
}
function recoverLoot(i){
 const r=S.rewards
 if(busy||S.phase!=='reward'||!r?.recovered?.[i])return
 S.dna+=r.recovered[i];r.recovered[i]=0;afterReward()
}
function claimDNA(){
 if(S.phase!=='reward'||busy||!S.rewards?.dna)return
 S.dna+=S.rewards.dna;S.rewards.dna=0
 sound('buy');afterReward()
}
function tradeGene(action){
 const {exchange,salvage}=traitRules()
 if(action==='exchange'&&exchange)heal(exchange)
 else if(action==='salvage'&&salvage&&!bossTrait('hunger'))S.dna+=salvage
 else return false
 return true
}
function claimGene(i,slot=0){
 if(S.phase==='shop')return pearlReward(slot,i)
 if(S.phase!=='reward'||busy||!S.rewards?.gene)return
 if(Number.isInteger(i)&&S.choices[i]!=null)S.deck.push(S.choices[i])
 else if(!tradeGene(i))return
 S.rewards.gene=false
 closeBox();afterReward()
 if(typeof i==='string')glowRule(i)
}
function geneDraft(ids,action,title='Choose a gene',back='Skip',slot=0){
 const {exchange,salvage}=traitRules()
 let actions=btn(back,'closeBox()','skip-draft')
 if(S.phase==='reward'||S.shop?.drafts){
  if(exchange)actions+=btn('Skip and heal 7',"claimGene('exchange',"+slot+")",'heal-draft')
  if(salvage&&!bossTrait('hunger'))actions+=btn('Skip and gain 5 DNA',"claimGene('salvage',"+slot+")",'salvage-draft')
 }
 popup(title,'<div class="hand loot reward-picks">'+ids.map((id,i)=>face(id,action(i))).join('')+'</div><div class="draft-actions">'+actions+'</div>')
}
function pearlReward(slot,i){
 const drafts=S.shop?.drafts
 if(S.phase!=='shop'||busy||!drafts)return
 if(slot===-1){delete S.shop.drafts;render();return}
 const ids=drafts[slot]
 if(!ids)return
 if(i===undefined)return geneDraft(ids,j=>'pearlReward('+slot+','+j+')','Choose a gene · '+(slot+1)+'/5','Skip',slot)
 if(Number.isInteger(i)&&ids[i]!=null)S.deck.push(ids[i])
 else if(!tradeGene(i))return
 drafts[slot]=null
 if(!drafts.some(Boolean))delete S.shop.drafts
 closeBox();render()
 if(typeof i==='string')glowRule(i)
}
function openReward(kind){
 if(busy||S.phase!=='reward'||!S.rewards?.[kind])return
 if(kind==='gene')geneDraft(S.choices,i=>'claimGene('+i+')')
 if(kind==='adaptation')popup('Adaptation','<div class="reward-adapt">'+adaptationView()+'</div>')
}
function rewardWindow(){
 const r=S.rewards
 const row=(art,text,fn)=>btn('<i>'+art+'</i><span>'+text+'</span>',fn,'reward-line')
 const drafts=S.phase==='shop'&&S.shop.drafts
 const label=S.bossOffer?(finalePending()?'First boss · ':'Boss · '):S.rank==='Elite'?'Elite · ':''
 const offers=drafts||(r?.gene?[S.choices]:[])
 return `<section class="rewards"><small>${drafts?'Pearl Cache':label+'Combat complete'+(S.food?' · Fed +'+S.food+' HP':'')}</small><h2>Rewards</h2>
 ${r?.dna?row('◇',r.dna+' DNA','claimDNA()'):''}
 ${r?.recovered?.map((n,i)=>n?row('◇','Recover '+n+' stolen DNA','recoverLoot('+i+')'):'').join('')||''}
 ${offers.map((ids,k)=>ids?row(pileArt('pile'),drafts?'Choose a card reward · '+(k+1):'Gene reward',drafts?'pearlReward('+k+')':"openReward('gene')"):'').join('')}
 ${S.sample!=null?sampleReward():''}
 ${r?.adaptation?row('✦',S.bossOffer?'Boss adaptation':'Elite adaptation',"openReward('adaptation')"):''}
 <button class="skip-all" onclick="${drafts?'pearlReward(-1)':'finishRewards()'}"><svg viewBox="0 0 48 30" aria-hidden="true"><path d="M4 26Q6 7 37 11L30 3M37 11L27 21" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>${drafts?"Skip remaining · Return to shop":"Skip rewards"}</button></section>`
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
const prunePrice=(extra=0)=>shopPrice((S.depth>=6?75:50)+15*((S.paidPrunes||0)+extra))
const canCopy=id=>!curseOf(id)&&!geneOf(id).effects.basic
function serviceAllowed(mode,price){
 if(busy||S.dna<price)return false
 if(mode==='shed')return S.phase==='find'&&S.event===undertow.id&&S.tideResult==='remove'&&S.deck.some(id=>id!==corruption)&&S.deck.length>1&&price===0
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
   sacrifice:['Enhance two random genes',eventCost('Choose one gene to remove.')],
   up:['Enhance a gene','Choose a gene to preview its upgrade.'],
   cut:[S.phase==='shop'?'Purge one gene':'Prune one gene','This gene leaves your deck for the rest of the run.'],
   copy:['Copy one gene','Add another copy to your deck.']
 }[mode]
 popup(title,'<p>'+desc+(price?mode==='copy'?' '+eventCost('Pay '+price+' DNA'):'　◇ '+price+' DNA':'')+'</p><div class="grid">'+
   S.deck.map((id,i)=>(id===corruption||mode==='copy'&&!canCopy(id)||mode==='up'&&!canUpgrade(id)||mode==='sacrifice'&&canUpgrade(id)&&S.deck.filter(canUpgrade).length<3)?'':face(mode==='copy'?adaptedGene(id):id,
     mode==='up'?'previewUpgrade('+i+')':mode==='copy'?'confirmBloom('+i+','+price+')':"modify("+i+",'"+mode+"',"+price+")")).join('')+'</div>')
}
function confirmBloom(i,price){
 if(serviceAllowed('copy',price))popup('Copy '+card(S.deck[i]).name+'?',btn('Confirm · '+eventCost('Pay '+price+' DNA'),"modify("+i+",'copy',"+price+")",'gold')+btn('Cancel','closeBox()'))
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
 if(!serviceAllowed(mode,price)||S.deck[i]==null||S.deck[i]===corruption||mode==='copy'&&!canCopy(S.deck[i])||mode==='up'&&!canUpgrade(S.deck[i]))return
 closeBox();S.dna-=price
 if(mode==='up')S.deck[i]+=upgradeOffset
 else if(mode==='copy'){copying=true;S.deck.push(adaptedGene(S.deck[i]))}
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
 if(i>=0&&S.choices[i]!=null){
  if(S.phase==='ancestral'){S.max+=7;heal(7)}
  S.deck.push(S.choices[i])
 }
 advance()
}
const foeColor=i=>colors[(i+Math.floor(i/6))%colors.length]
const enemy=i=>cell(i+3,foeColor(i))
const artwork=(model,id)=>`<canvas class="art" data-model="${model}" data-id="${id}"></canvas>`
function uncertainDiscard(i,c){
 return c.discardFirst&&S.hand.length>2&&S.hand.some((id,j)=>j!==i&&card(id).auto)
}
function handView(i,c){
 if(c.type==='Curse'||c.pollution&&!c.filtered)return c
 // Use the same isolated resolution as targeting, including triggered Guard,
 // additional draws and energy refunds. Show potential grants even when short on energy.
 const queued=manual.find(q=>q.i===i)
 return afterQueue(i,(index,pending,removed)=>{
  if(removed)return c
  if(queued?.target!=null){
   if(!(S.group[queued.target]?.eh>0))return c
   aim(queued.target)
  }
  const live=card(S.hand[index],true)
  if(infuseCost(live))live.pendingLight=pending||uncertainDiscard(index,live)
  if(blocked(live,true)||live.pendingLight)return live
  if(live.discard&&!live.discardFirst){
   // Show the repeat without treating a future discard choice as known.
   if(live.type==='Attack'&&catalystReady()&&!pending&&!blocked(live))live.plays=resolveGene(index,{...live}).view.plays
   return live
  }
  const playable=!pending&&!blocked(live)
  const view=resolveGene(index,live).view
  if(!playable&&view.plays)return {...view,plays:1}
  return view
 })
}
function handText(i,c,view=handView(i,c)){
 if(c.type==='Curse'||c.pollution&&!c.filtered)return c.description
 return geneText(view,false,true)
}
function ribbon(plays){
 return plays>1?'<em class="repeat-ribbon" aria-label="Plays '+plays+' times">x'+plays+'</em>':''
}
function setRibbon(el,plays){
 const current=el.querySelector('.repeat-ribbon')
 if(current?.textContent==='x'+plays)return
 current?.remove()
 if(plays>1)el.insertAdjacentHTML('afterbegin',ribbon(plays))
}
const costLabel=c=>c.xCost&&!c.printed?'X':c.cost
function face(id,fn='',plays=1,handIndex=-1,catalog=false,display){
 // null actions are decorative copies, never interactive controls.
 const visual=fn===null,tag=visual?'div':'button',live=!visual&&fn.startsWith('selectGene(')
 let c=card(id,live||!!(!catalog&&contaminant(id)&&S?.phase==='fight')),h=({Attack:'#ffab8a',Skill:cells[c.kind]?.[1],Power:'#c7afff',Curse:'#ff879c',Contamination:'#adf483'})[c.type]
 if(live&&manual.length)c=queuedCheck(handIndex).c
 if(display)c=display
 const dim=live&&(manual.length?queuedCheck(handIndex).error:blocked(c))
 const combo=live&&!dim&&(c.boosted||c.hits>1&&S.rules.mouths||c.hit&&(S.kind===0&&S.power||S.rules.chain&&target().toxin)||c.block&&bossTrait('tide')||c.pulse&&S.power||c.scale&&S.power)
 const view=live?handView(handIndex,c):null
 return `<${tag} data-gene="${id}" data-type="${c.type}" data-tier="${c.tier.name}" class="card ${dim?'dim':combo?'combo':''}" style="--h:${h}" ${visual?'aria-hidden="true"':'onclick="'+fn+'"'}>${ribbon(view?.plays??plays)}
 <b>${costLabel(c)}</b><em class="rarity"><i aria-hidden="true">${c.tier.symbol}</i> ${c.tier.name}</em>
 <strong${upgraded(id)?' class="enhanced-name"':''}>${c.name}</strong>${artwork(c.model,id)}
 <small>${c.basic?'Basic · ':''}${c.type==='Curse'?(base(id)===curse.rupture?'Playable':'Unplayable'):c.type}${c.starter==='main'?' · Strike':c.starter==='shield'?' · Defend':c.once&&!c.rule?' · Once':''}</small><span${live?' class="live-text"':''}>${keywordText(live?handText(handIndex,c,view):c.description??c.text,visual)}</span></${tag}>`
}
function tierCounts(ids){
 const visible=ids.some(curseOf)?[...tiers,curseTier]:tiers
 return '<div class="tier-counts">'+visible.map(t=>{
   const count=ids.filter(id=>geneOf(id).tier===t).length
   return `<span data-tier="${t.name}">${t.symbol} ${count} ${t.name}</span>`
 }).join('')+'</div>'
}
// A forecast uses the real resolver on trial's private copy. Stop at hidden choices.
let forecastLog=null,forecastQueue=null
function projection(){
 return trial(()=>{
  const events=[],pending=manual.map(q=>({...q}))
  forecastLog=events;forecastQueue=pending
  try{
   while(pending.length&&S.hp&&alive().length){
    const {i,target:index}=pending.shift()
    if(index!=null){
     if(!(S.group[index]?.eh>0))continue
     aim(index)
    }
    if(S.hand[i]==null)continue
    const c=card(S.hand[i],true)
    if(blocked(c))continue
    if(c.purgeHand&&S.hand.length>2||c.discard)break
    resolveGene(i,c);settle()
    if(c.randomBurn&&S.hand.length>1)break
   }
   if(S.hp&&alive().length){
    const {moves}=volley()
    support(moves);settle(true)
   }
   if(S.quills)events.quills=S.quills
   return events
  }finally{forecastLog=forecastQueue=null}
 })
}
function queuedCheck(i){
 return afterQueue(i,(j,pending,removed)=>{const c=card(S.hand[j],true);return {c,error:removed?'Queued for Exhaust':blocked(c)}})
}
const availableEnergy=()=>Math.max(0,S.energy-manual.reduce((n,q)=>n+queuedCheck(q.i).c.cost,0))
const dropIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1C10 6 4 11 4 15a8 8 0 0 0 16 0C20 11 14 6 12 1Z"/><path stroke="white" fill="none" stroke-linecap="round" d="M7 15q0 4 4 5"/></svg>'
const cloudIcon='<svg viewBox="0 0 28 24"><path fill="currentColor" stroke="#b8cdd8" d="M6 18a5 5 0 0 1 0-10 7 7 0 0 1 13-2 6 6 0 1 1 3 12Z"/><path stroke="currentColor" stroke-width="2" d="M8 20v2m6-2v4m6-4v2"/></svg>'
const blades=[
 'M10 5L12 1 14 5V14H10Z','M10 3L12 0 14 3V16H10Z','M8 3L12 0 16 3 15 16H9Z',
 'M11 2H13V15H11ZM13 4Q18 4 21 1L22 11Q16 9 13 10Z',
 'M6 4L12 0 18 4 15 16H9ZM5 14H19V17H5Z',
 'M11 1H13V16H11ZM11 5Q7 5 3 1L1 13 11 10ZM13 5Q17 5 21 1L23 13 13 10Z',
 'M6 2H8V23H6ZM2 5Q18 -6 23 13Q15 4 2 8Z'
]
const attackTier=n=>Math.min(7,1+Math.floor(n/5))
function weapon(n){
 const tier=attackTier(n)
 return '<svg class="weapon" data-tier-attack="'+tier+'" viewBox="0 0 24 24" style="color:'+['#cedbe8','#fff1c4','#ffd07a','#ffa65b','#ff845c','#ff654e','#ff526a'][tier-1]+'"><g fill="currentColor" transform="rotate(32 12 12)"><path d="'+blades[tier-1]+'"/>'+(tier===7?'':'<path d="M6 15H18V17H13V23H11V17H6Z"/><path stroke="#fff" d="M12 4V14"/>')+'</g></svg>'
}
const attribute=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
function badge(symbol,name,n,desc,color='#adeafa'){
 if(!n)return ''
 const title=attribute(name+' · '+n+' — '+desc)
 return '<span class="badge" role="img" tabindex="0" data-detail="'+title+'" aria-label="'+title+'" style="color:'+color+'">'+symbol+'<sub>'+n+'</sub></span>'
}
const powerSigns={neuro:'☣↘',fork:'✳²',calcified:'✳+',mantle:'⬡✳',bloom:'✳◎',battery:'▣☼',heatSink:'♨',memory:'☼▤',prismEye:'◉▤',midnight:'☾',furnacePulse:'☼⚔',frenzy:'Ⅲ⚔',impulseTurn:'↻ϟ',strength:'▲',dexterity:'⬡+',painGuard:'♥⬡',spawnTurn:'✳',killGuard:'☠⬡',reshuffleMass:'↻●',keepMass:'⊙',regen:'●+',firstMass:'Ⅰ●',zeroGuard:'⓪',gel:'◉',mouths:'≋',killHeal:'☠♥',firstClone:'⚔²',armor:'▣',reserve:'ϟ▣',litGuard:'☼⬡',bankGuard:'ϟ⬡',delayBoost:'◴+',lateDraw:'Ⅲ▤',rayBoost:'☀↗',cycleLight:'↻☀',prism:'△',aurora:'Ⅲ☼',extraEnergy:'ϟ+',lightPulse:'☼✷',echoDelay:'◴²',incubate:'◍',toxinGuard:'☣⬡',mistTurn:'☁',debuffGuard:'↓⬡',firstToxin:'Ⅰ☣',huntWeak:'↓⚔',cycleMist:'↻☣',wall:'⬡☣',spread:'⇶',chain:'⛓',toxinAmp:'☣+',poisonEnergy:'☣ϟ',deathMist:'☠☣',venomWeak:'☣↓',toxinHeal:'☣♥',weakToxin:'☣²'}
const massIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="#218478" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="15" r="6"/><circle cx="16" cy="15" r="6"/><circle cx="12" cy="8" r="6"/></g><circle cx="11" cy="7" r="2.4" fill="#c1fff0"/></svg>'
const shieldIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="#bfeaff" stroke-linejoin="round" d="M12 2 22 6C22 15 19 19 12 22 5 19 2 15 2 6Z"/><path fill="#134aa1" d="M12 5 19 8Q19 15 12 19Z"/></svg>'
const guardIcon=(n,prey)=>badge(shieldIcon,'Guard',n,glossary.Guard,'#55baff')
const toxinIcon=n=>badge(dropIcon,'Toxin',n,'Bypasses Guard and loses one stack after each trigger.','#d98aff')
function statuses(e=null,quills=0){
 let html=''
 const add=(...args)=>{html+=badge(...args)}
 html+=toxinIcon(e?e.toxin:S.playerToxin)+guardIcon(e?e.guard:S.guard,e)
 if(e){
  add('⇄','Reflect',e.reflect,'Returns damage per hit.')
  add('▲','Strength',e.rage,'Adds damage to each hit.','#ffbe80')
  add('↘','Weak',e.weak,glossary.Weak)
  add('◎','Expose',e.exposed,glossary.Expose)
  add('≋','Dampen',e.dampen,glossary.Dampen)
  add('⊕','Marked',e.tracer,'Extra damage per card hit this turn.')
  add('☣','Venom',e.venom?2:0,'Each hit that damages HP applies 2 Toxin. The first also applies Venom Exposure.')
  if(e.scripted){
   const s=scripts[e.id],fuse=e.id===60||e.id===61
   const icons={25:'⚙',26:'◈',42:'⊞',43:'♛',44:'♻',28:'⇄',27:'♨',45:'◩',46:'✹',29:'✣',47:'◐',48:'◒',56:'◁',57:'▷',58:'✧',59:'♧',60:'⌛',61:'⌛',62:'✣',63:'☼'}
   const count=fuse?e.moves.length-e.actions:e.mirror||e.extraHits||e.charged||1
   add(icons[e.id],s.title,count,s.hint+(fuse?' Actions until detonation: '+count+'.':'')+(e.revived?' Revival spent.':'')+(e.mirror?' Reflect charges left: '+e.mirror+'.':''))
  }else if(signatures[e.id]){
   const [,name]=signatures[e.id],text=signatureText(e.id)
   const sign=['◇','⋮','∞','✹','↟','♥','≋','♆','◩','✣','⚑','☼','↯','❂','⇈','⌁','⬡','♨','◌','⇢','ϟ','◐','⚡','☀','♻','⚙','◈','♨','⇄','✣']
   add(sign[e.id]||['☣','≋','⚑','✚','◒','✸','ϟ','⊞','♛','♻','◩','◉','◐','◒'][e.id-35],name,e.charged||e.extraHits||e.stolen||e.mirror||1,text+(e.stolen?' Holding '+e.stolen+' DNA.':''))
  }
  add('✿','Toxic Seed',S.seeds.filter(s=>S.group[s.index]===e).reduce((n,s)=>n+s.amount,0),'Applies Toxin then jumps to living prey.')
  add('∞','Rebirth',+!!canReturn(e),'Returns to full health once.')
  add('✹','Phase change',+(!!e.boss&&!e.tun&&['eye','tun','enrage'].includes(bossForms[e.id][1])),'At half HP, transforms or gains a lasting buff.')
 }else{
  if(S.kind!==2)add(S.kind?'☀':massIcon,stack(),S.power,S.kind?'Every 3 Light grants extra energy at turn start.':glossary.Mass,S.kind?'#ffd66d':'#74f5d6')
  add('⚡','Impulse',S.impulse||0,glossary.Impulse,'#ffc469')
  add('☣','Venom Exposure',+!!S.exposure,glossary['Venom Exposure'],'#b1ff93')
  add('↘','Weak',S.playerWeak,glossary.Weak)
  add('◩','Brittle',+(S.brittleTurn===S.turn),'Gain 33% less Guard.')
  add('◷','Lethargy',+(S.lethargyTurn===S.turn),'Deal 33% less damage.')
  add('⛓','Lockjaw',heldCount(curse.limit),'Only three plays allowed this turn.')
  add('⚔⁰','Free Attack',S.freeAttack,'Next Attack costs 0 energy. Carries across turns.')
  add('☼','Scorched',S.scorched,glossary.Scorched)
  add('◈','Corrosion',S.corroded,glossary.Corrosion)
  add('◎','Expose',S.sunder,glossary.Expose)
  add('≋','Dampen',S.playerDampen,glossary.Dampen)
  add('⊕','Marked',S.flatExposure,'Extra incoming damage per attack hit this enemy phase.')
  add('ϟ','Rift Static',S.staticDraw,glossary['Rift Static'])
  add('✣','Spore Fever',+alive().some(o=>o.fever),glossary['Spore Fever'])
  add('↝','Leech Mark',alive().find(o=>o.leech)?.leech||0,glossary['Leech Mark'])
  add('◫','Frayed',S.fray,glossary.Frayed)
  add('♡','Borrowed heart',S.turn===1&&S.scars,'Reduced opening energy.')
  add('✳','Spines played',S.spines,'Spines played this turn, including repeats.')
  add('✳●','Swift Bud',S.swift,'Mass gained after each Spine this turn.')
  add('✳▤','Loose Strand',S.loose,'Genes drawn by the next Spine this turn.')
  add('◉','Engulf',+S.engulf,'All remaining Mass carries into next turn.')
  add('✳⬡','Quill Trap',S.trap&&quills+'/3','Projected Spines next turn. One per fully blocked attack action, up to 3.')
  add('♥','HP lost this turn',S.kind===0&&+S.playerHurt,'You lost HP during this player turn.')
  add('⚔',traits[11][0],catalystReady(),traits[11][1])
  add('◴','Delayed blast',S.delay,'All prey lose HP next turn. Ignores Guard.')
  add('▤','Next draw',S.nextDraw,'Extra genes next turn.')
  add('⬡','Next Guard',S.nextGuard,'Guard next turn.')
  add('ϟ','Next energy',S.nextEnergy,'Energy next turn.')
  let batteryCap=0
  const active=new Map()
  for(const id of activePowers()){
   const c=card(id)
   if(c.rule==='battery')batteryCap+=c.amount===1?8:12
   if(c.rule)active.set(c.rule,(active.get(c.rule)||0)+c.amount)
  }
  for(const key of ['strength','dexterity'])if(S.rules[key])active.set(key,S.rules[key])
  add('◆','Pearl Dust',(S.rules.armor||0)-(active.get('armor')||0),glossary['Pearl Dust'])
  for(const [rule,n] of active){
   const g=genes.find(g=>g.effects.rule===rule)
   const stat=rule==='strength'?'Strength':rule==='dexterity'?'Dexterity':null
   add(powerSigns[rule],stat||g.name,n,stat?glossary[stat]:powerTexts[rule](n,stack(),batteryCap)+(rule==='fork'?(S.spines?' Used this turn.':' Ready.'):'')+(rule==='frenzy'?' Progress this turn · '+((S.attacksPlayed||0)%3)+'/3.':''),'#ffd487')
  }
 }
 return html
}
function intentIcons(e,a){
 const {code,hits,damage}=a,per=damage
 const signs={shelter:shieldIcon,reinforce:shieldIcon,feed:'◒',stitch:'♻',sun:shieldIcon+'⇄',pair:'✚²',fortify:shieldIcon+'▲',escape:'⇥',explode:'✹',s:shieldIcon,g:shieldIcon+'+',p:'▲',h:'♥',l:'♥↙',a:'♥+',r:'⇄',c:'◒',v:'♻',m:'✚',b:'◩',purge:'✧'}
 const attack=a.attack?(a.pierce?'<b class="piercing">Pierce</b>':'')+weapon(per*hits)+'<b>'+per+(hits>1?' × '+hits:'')+'</b>':''
 const status=['e','d','f','sunder','scorch','corrode'].includes(code)||!e.scripted&&['Whirl','Scald','Shear','Sap','Latch'].includes(a.name)?'<i style="color:#7de87b">'+cloudIcon+'</i>':signs[code]||''
 const waste=e.waste||a.name==='Crest'&&hazy()||a.desc.includes('Silt')?'<i style="color:#394559">'+cloudIcon+'</i>':''
 const summary=a.name+' · '+(e.toxin>=e.eh?'Lethal Toxin':a.desc.replace(/^\d+ damage( \(\d+ × \d+\))?/,per*hits+' damage'+(hits>1?' ('+per+' × '+hits+')':'')))
 const compact=summary.replace('2 Toxin per unblocked hit · first wound also applies Venom Exposure','HP hit: 2 Toxin + Exposure').replace('2 Toxin per unblocked hit','HP hit: 2 Toxin').replace('First gene draw −1 next turn','−1 first gene draw next turn').replace('Add 1 Leech contamination to the top of your draw pile','Put 1 Leech atop draw pile').replace(/Add (\d+) (\w+) contamination to (the top of )?your /,(_,n,t,top)=>'Add '+n+' '+t+(top?' atop ':' to '))
 const detail=attribute(summary+(e.waste?' · '+contaminant(e.waste.id).text:''))
 return '<div class="status intent-icons" tabindex="0" data-detail="'+detail+'" aria-label="'+detail+'">'+(e.toxin>=e.eh?'☠':attack+status+waste+(a.growth?'▲':'')+(e.venom&&damage?'☣':'')||'◌')+'</div><span class="move-label">'+attribute(compact)+'</span>'
}
function hpbar(n,max,guard,plan,index){
 let cursor=Math.max(0,n),segments=''
 // Aggregate only the preview. Keep every hit and Guard break in the journal.
 const losses=[]
 let physical
 for(const ev of plan){
  if(ev.target!==index||!ev.hpLoss)continue
  if(index===-1&&ev.kind==='Damage'&&String(ev.source).startsWith('prey ')){
   if(!physical){physical={tone:'physical',loss:0};losses.push(physical)}
   physical.loss+=ev.hpLoss
  }else losses.push({tone:ev.kind==='Toxin tick'?'toxic':ev.kind==='Lose HP'?'paid':'direct',loss:ev.hpLoss})
 }
 for(const part of losses){
  if(!cursor)break
  const loss=Math.min(cursor,part.loss)
  cursor-=loss
  segments+='<span class="predicted '+part.tone+'" data-loss="'+loss+'" style="left:'+100*cursor/max+'%;width:'+100*loss/max+'%"></span>'
 }
 return '<div class="bar '+(guard?'guarded ':'')+(!cursor&&n>0?'fatal':'')+'"><i style="width:'+100*Math.max(0,n)/max+'%"></i>'+segments+'<strong>'+(!cursor&&n>0?'☠ ':'')+Math.max(0,n)+'/'+max+(guard?' ⬡'+guard:'')+'</strong></div>'
}
function refreshForecast(){
 const energy=$('#energy')
 if(!energy)return
 const {value,tip}=energyReadout()
 if(energy.textContent!==value)energy.textContent=value
 if(energy.dataset.detail!==tip)energy.dataset.detail=tip
 const plan=projection(),loss=plan.reduce((sum,ev)=>sum+(ev.target===-1?ev.hpLoss:0),0)
 if(!manual.length&&!resolving)soundtrack.forecast(S,plan)
 const forecast=$('.forecast')
 const message=(loss>=S.hp?'Lethal · ':'')+(loss?'−'+loss+' HP':'No HP loss')
 if(forecast.textContent!==message)forecast.textContent=message
 forecast.classList.toggle('danger',loss>0)
 const temp=document.createElement('template')
 for(const el of root.querySelectorAll('.arena .hero,.arena [data-foe]')){
  const i=el.dataset.foe==null?-1:+el.dataset.foe,e=S.group[i]
  temp.innerHTML=e?hpbar(e.eh,e.em,e.guard,plan,i):hpbar(S.hp,S.max,S.guard,plan,-1)
  patchCombat(el.querySelector('.bar'),temp.content.firstElementChild)
  const icons=el.querySelector('.icons')
  const toxin=icons.querySelector('[data-detail^="Toxin ·"]')
  const next=document.createElement('div')
  next.className='icons';next.innerHTML=statuses(e,plan.quills)
  next.querySelector('[data-detail^="Toxin ·"]')?.remove()
  if(toxin)next.prepend(toxin.cloneNode(true))
  patchCombat(icons,next)
 }
}

// Previously, played Powers and Powers exhausted by other effects shared one pile.
function activePowers(){
 if(S.activePowers)return S.activePowers
 const left={...S.rules}
 return S.banished.filter(id=>{
  const {rule,amount}=card(id)
  if(!rule||!(left[rule]>=amount))return false
  left[rule]-=amount
  return true
 })
}
function pileIDs(mode){
 if(mode!=='banished')return S[mode]
 const ids=S.banished.slice()
 for(const id of activePowers()){
  const i=ids.indexOf(id)
  if(i!==-1)ids.splice(i,1)
 }
 return ids
}
function pileArt(mode){
 const bonds=Array.from({length:12},(_,j)=>{
  const w=Math.abs(Math.cos(j*Math.PI/5.5))*10
  return '<path d="M'+(22-w)+' '+(8+j*4)+'h'+2*w+'"/>'
 }).join('')
 const back='<rect x="3" y="2" width="38" height="52" rx="5" fill="#13354f" stroke="#82f2ec"/><rect x="6" y="5" width="32" height="46" rx="3" fill="#071934" stroke="#396b8a"/><g stroke="#63b6cb">'+bonds+'</g><g fill="none" stroke-width="3" stroke-linecap="round"><path d="M12 8C12 18 32 18 32 30S12 40 12 50" stroke="#ffd488"/><path d="M32 8C32 18 12 18 12 30S32 40 32 50" stroke="#62efe4"/></g>'
 const front='<rect x="3" y="2" width="38" height="52" rx="5" stroke="#fff1cb" fill="#285358"/><path fill="#fbce91" d="M22 8L34 20 22 32 10 20Z"/><circle cx="22" cy="20" r="6" fill="#a55741"/><path stroke="#fff1cb" stroke-width="2" d="M9 37h26M9 42h26M13 47h18"/>'
 if(mode==='purge')return '<svg aria-hidden="true" viewBox="0 0 44 56">'+back+'</svg>'
 const card=mode==='spent'?front:back
 const cuts=['0,0 44,0 44,15 28,21 20,16 0,23','0,23 20,16 28,21 44,15 44,34 27,41 13,34 0,40','0,40 13,34 27,41 44,34 44,56 0,56']
 const art=mode==='banished'?cuts.map((points,i)=>'<g transform="'+['translate(-4 -6) rotate(-10 22 10)','translate(5 0) rotate(9 22 26)','translate(-2 8) rotate(-5 22 46)'][i]+'"><clipPath id="rip'+i+'"><polygon points="'+points+'"/></clipPath><g clip-path="url(#rip'+i+')">'+back+'</g></g>').join(''):'<g transform="translate(-6 -3) rotate(-9 22 28)">'+card+'</g><g transform="translate(5 -2) rotate(7 22 28)">'+card+'</g>'+card
 return '<svg aria-hidden="true" viewBox="-9 -10 62 76">'+art+'</svg>'
}
function pileButton(mode,name){
 return btn(pileArt(mode)+'<span>'+name+'</span><b data-count="'+mode+'">'+(mode==='banished'&&typeof visibleExhaust==='function'?visibleExhaust():pileIDs(mode).length)+'</b>',"deck('"+mode+"')",'pile-button '+mode)
}

function leaveSession(exit=false){
 if(resolving||busy)return
 if(!save())return popup('Unable to save','<p>Keep this tab open and transfer your run before leaving.</p>'+btn('Transfer save','transferSave()'))
 if(!exit){closeBox();choose(S.kind);return}
 popup('Run saved','<p>You can close this tab now. Choose Resume to continue your drift when you return.</p><br>'+btn('Return to game','closeBox()'))
 if(window.self===window.top)window.close()
}
function sessionMenu(){
 if(resolving||busy)return
 const option=(icon,label,action,cls='')=>btn(menuIcon(icon)+label,action,cls)
 const [name,hue]=unit()
 popup('Drift menu',`<section class="drift-menu">
  <div class="run-portrait" style="--h:${hue}">${cell(S.kind,hue)}
   <div><strong>${name}</strong><span>${zones[zone()]} · Depth ${S.depth}</span></div>
   <div><small>Node</small>${S.n} / ${runLength(S)}</div>
  </div>
  <nav class="drift-links">
   ${option('settings','Settings','soundSettings()','audio-settings')}
   ${option('guide','Guide','guide()')}
   ${option('library','Gene library','library(S.kind)')}
   ${option('bestiary','Bestiary','bestiary()')}
   ${option('adaptation','Adaptation library','adaptationLibrary()')}
   ${option('history','History','historyView()')}
   ${option('transfer','Transfer save','transferSave()')}
   ${option('gene',progressLabel(S.kind),'progression(S.kind)')}
  </nav>
  <details><summary>Seed ${S.seed} · Run details</summary>
   <p>${name} · ${unit()[4]}</p>
   <p>Boss · ${foes[floorBoss()][0]}</p><p>${depthSummary(S.depth)}</p>
   ${option('seed','Copy seed link','shareSeed(S)')}
  </details>
  <div class="drift-leave">
   ${option('home','Quit to main menu','leaveSession()','go-home')}
   ${option('exit','Exit','leaveSession(true)','exit-game')}
  </div>
  ${option('abandon','Abandon run',"confirmRetirement('quit')",'retire')}
 </section>`)
 $('#modal .close').setAttribute('aria-label','Return to game')
}
function header(includeStrip=true){
 const hp=Math.max(0,S.hp)
 return `<header class="run-bar">
  <button class="session" aria-label="Menu" onclick="sessionMenu()"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5h18M3 12h18M3 19h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Menu</span></button>
  <span class="run-hp" aria-label="${hp} of ${S.max} HP"><i aria-hidden="true">♥</i>${hp}/${S.max}</span>
  <span class="run-dna" aria-label="${S.dna} DNA">${menuIcon('gene')}${S.dna}<span> DNA</span></span>
  ${vesicleBar()}
  <span class="run-location">${zones[zone()]} <span>Node ${S.n}</span></span>
  <button class="route-icon" aria-label="Map" data-detail="Map · View routes on this floor" onclick="viewMap()">
   <svg aria-hidden="true" viewBox="0 0 40 36" fill="none" stroke-linejoin="round"><path d="M2 7L14 3L26 7L38 3V29L26 33L14 29L2 33Z" fill="#f0d89f" stroke="#ffedc6"/><path d="M14 3L26 7V33L14 29Z" fill="#c4a370"/><path d="M6 26Q10 16 17 21T31 12" stroke="#125257" stroke-width="2" stroke-dasharray="3 2"/><path d="M28 9l6 6m0-6-6 6" stroke="#a53428" stroke-width="2.5"/><circle cx="6" cy="26" r="2" fill="#125257"/></svg>
  </button>
  <button class="genome-icon" aria-label="Genome · ${S.deck.length} genes" data-detail="Genome · Inspect your genes" onclick="deck()">${pileArt('pile')}<span>${S.deck.length}</span></button>
  ${includeStrip?adaptationBar():''}
 </header>`
}
function closeBox(){cancelMemory();hideTip();if(soundtrack.preview()!==null)soundtrack.audition(null);$('#modal').close()}
function popup(title,body){
 cancelAim();hideTip()
 const m=$('#modal')
 m.innerHTML=`<div class="popup-title"><h2 id="popup-heading">${title}</h2>
  <button class="close" aria-label="Close" onclick="closeBox()">×</button></div>`+body
 m.showModal();m.scrollTop=0;paint();centerMap(m)
}
function deck(mode='deck'){
 const ids=mode==='pile'?S.pile.slice().sort((a,b)=>a-b):pileIDs(mode)
 popup(({deck:'Your genome',pile:'Draw pile · unordered',spent:'Discard pile',banished:'Exhaust pile'})[mode],
 `${mode==='deck'?'':'<p>'+unit()[0]+'　·　'+unit()[4]+'</p>'}${tierCounts(ids)}<div class="grid">${ids.map(id=>face(id)).join('')||'Empty'}</div>`)
}
// Selection is UI state only. Never spend energy or advance the RNG on hover.
let picked=null,pointer=null,arrowFrame=0
function trial(fn){
 const real=S,prior=previewing;previewing=true
 S={...real,delays:[...(real.delays||[])],activePowers:activePowers().slice(),seeds:(real.seeds||[]).map(x=>({...x})),incomingCards:[...(real.incomingCards||[])],group:real.group.map(e=>({...e})),rules:{...real.rules},log:real.log.slice(),
    hand:real.hand.slice(),spent:real.spent.slice(),pile:real.pile.slice(),banished:real.banished.slice()}
 try{return fn()}finally{S=real;previewing=prior}
}
// Stop before any unknown discard or exhaust choice.
function afterQueue(i,fn){
 return trial(()=>{
  let pendingLight=false
  if(manual.length){
   const follow={i},own=manual.findIndex(q=>q.i===i)
   const prior=own<0?manual:manual.slice(0,own)
   forecastQueue=[...prior.map(q=>({...q})),follow]
   try{
    while(forecastQueue.length>1&&S.hp&&alive().length){
     const q=forecastQueue.shift()
     if(q.target!=null){
      if(!(S.group[q.target]?.eh>0))continue
      aim(q.target)
     }
     const c=card(S.hand[q.i],true)
     if(blocked(c))continue
     if(c.purgeHand&&S.hand.length===2)return fn(follow.i,true,true)
     if(c.discard||c.purgeHand){pendingLight=true;break}
     resolveGene(q.i,c);settle()
    }
    i=follow.i
   }finally{forecastQueue=null}
  }
  return fn(i,pendingLight)
 })
}
function forecastPlay(i,index){
 return afterQueue(i,(i,pending)=>{
  aim(index)
  const gene=card(S.hand[i],true)
  if(infuseCost(gene))gene.pendingLight=pending||uncertainDiscard(i,gene)
  if(blocked(gene))return {c:gene,changes:S.group.map(()=>blocked(gene)),invalid:true,guard:S.guard,cost:0,loss:0}
  if(gene.pendingLight)return {c:gene,changes:S.group.map(()=>''),pending:true}
  const before=S.group.map(e=>({...e})),health=S.hp,max=S.max,delayed=S.delay
  const {view:c}=resolveGene(i,gene)
  settle()
  const changes=S.group.map((e,j)=>{
   if(e.consumed&&before[j].eh>0&&[58,63].includes(e.id))return 'Flees'
   const prev=before[j],damage=prev.eh-Math.max(0,e.eh)
   return [damage?'−'+damage+' HP':'',prev.guard>e.guard?'−'+(prev.guard-e.guard)+' Guard':'',
    e.eh>0&&S.delay>delayed?'−'+(S.delay-delayed)+' HP next turn':'',
    e.eh>0&&e.toxin!==prev.toxin?'Toxin '+e.toxin:'',e.weak> (prev.weak||0)?'Weak '+e.weak:'',e.dampen>(prev.dampen||0)?'Dampen '+e.dampen:'',e.exposed>(prev.exposed||0)?'Expose '+e.exposed:'',e.eh<=0?'Kill':''].filter(Boolean).join(' · ')
  })
  const cost=health-S.hp,guard=S.guard,maxGain=S.max-max
  const randomShard=S.rules.shrapnel&&gene.once&&!gene.rule&&alive().length>1
  if(S.hp>0&&alive().length)volley()
  return {changes,guard,cost,maxGain,randomShard,quills:gene.trap?S.quills:null,loss:Math.max(0,health-cost-S.hp),c}
 })
}
function cancelAim(){
 if(picked)root.querySelectorAll('.swept').forEach(el=>el.classList.remove('swept'))
 if(!picked)return
 const label=$('.raised .live-text')
 if(label){
  if(label.innerHTML!==picked.original)label.innerHTML=picked.original
  setRibbon(label.closest('.card'),picked.plays)
 }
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
 const targets=Array.from(root.querySelectorAll('.lineup [data-foe] .cell')).filter(el=>S.group[+el.closest('.foe').dataset.foe].eh>0).map(el=>{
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
 if(picked?.scrollTarget){
  picked.scrollTarget=false
  const bounds=$('.lineup').getBoundingClientRect()
  if(bounds.top<75||bounds.bottom>innerHeight)window.scrollBy(0,bounds.top-80)
 }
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
 if(!picked||!S.group[i]?.eh||S.group[i].eh<0)return
 const p=picked.plans[i]||picked.plans[S.target]
 if(picked.currentPlan===p)return
 picked.currentPlan=p
 const note=$('#aim-note span')
 if(p.c.bend||p.c.exposeAll)for(const el of root.querySelectorAll('[data-foe]'))el.querySelector('.prediction').textContent=p.changes[+el.dataset.foe]||''
 const label=$('.raised .live-text')
 if(label){
  const text=p.c.type==='Curse'?picked.original:keywordText(geneText(p.c,false,true))
  if(label.innerHTML!==text)label.innerHTML=text
  setRibbon(label.closest('.card'),p.c.plays)
 }
 if(p.pending){note.innerHTML=keywordText(geneText(p.c,true,true))+' · Light depends on the preceding choice.';return}
 if(p.invalid){note.textContent='Choose prey with Toxin';return}
 const c=p.c,by=c.by||c.guardBy
 const reason=by&&!c.perExhaust?' · Base '+(c.by?c.printed.hit:c.printed.block)+' + '+c.bonusValue+' ('+bonuses[by][0]+')':''
 note.innerHTML=c.name+' · '+keywordText(geneText(c,true,true))+reason+(c.lightAvailable!=null?' · '+c.lightAvailable+' Light':'')+' · '+(picked.type==='enemy'?'Choose prey':!S.kills&&picked.type==='self'?'Tap your organism or the arena to confirm':'Tap arena to cast')+
  ' · Guard '+p.guard+(p.cost?' · '+(p.cost>0?'−':'+')+Math.abs(p.cost)+' HP':'')+(p.maxGain?' · +'+p.maxGain+' Max HP':'')+
  (p.randomShard?' · Shrapnel hits random prey':'')+(p.quills!=null?' · Next Spines '+p.quills+'/3':'')+' · Next volley −'+p.loss+' HP'
}
function selectGene(i,restored=false){
 if(busy||endPending||S.phase!=='fight'||S.hand[i]==null||S.hp<=0||!alive().length||manual.some(q=>q.i===i))return
 const same=picked?.i===i
 cancelAim();hideTip()
 if(same)return sound('back')
 const {c,error}=queuedCheck(i)
 const canRetarget=error!=='Queued for Exhaust'&&c.target==='enemy'&&(c.spend||c.spendAfter)&&!S.power&&availableEnergy()>=c.cost&&!playLimit()&&alive().some(e=>e.toxin)
 if(error&&!canRetarget){sound('error');return flash(error)}
 if(!restored)sound('select')
 const targeted=c.target==='enemy',el=document.querySelectorAll('.hand .card')[i]
 const plans={}
 const count=c.target==='all'?alive().length:0
 const branches=count>=2?count:0
 picked={i,type:c.target,plans,branches,original:el.querySelector('.live-text').innerHTML,plays:Number(el.querySelector('.repeat-ribbon')?.textContent.slice(1))}
 root.classList.add('aiming')
 el.arrival?.cancel()
 el.classList.add('raised');el.setAttribute('aria-pressed','true')
 root.insertAdjacentHTML('beforeend','<div id="aim-note" role="status"><span></span>'+btn('Cancel','cancelAim()')+'</div>')
 if(targeted)root.classList.add('targeting')
 if(targeted||c.target==='self'||branches){
  const tip='<path class="branch" marker-end="url(#arrowhead)"/>'
  root.insertAdjacentHTML('beforeend','<svg id="trace" aria-hidden="true"><defs><marker id="arrowhead" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><polygon points="0 0,7 3.5,0 7,2 3.5" fill="#ffe8a9"/></marker></defs>'+(branches?'<path/>'+tip.repeat(branches):tip)+'</svg>')
  moveArrow()
 }
 if(c.sweep)document.querySelectorAll('.hand .card').forEach((node,j)=>node.classList.toggle('swept',j!==i&&card(S.hand[j]).type!=='Attack'))
 if(!targeted)plans[S.target]=forecastPlay(i,S.target)
 for(const foe of root.querySelectorAll('[data-foe]')){
  const j=+foe.dataset.foe
  if(targeted&&S.group[j]?.eh<=0)continue
  if(targeted)plans[j]=forecastPlay(i,j)
  foe.querySelector('.prediction').textContent=(plans[j]||plans[S.target]).changes[j]||(targeted?'Target':'')
 }
 suggestTarget(S.target)
 picked.scrollTarget=!restored&&targeted&&matchMedia('(pointer: coarse), (max-height: 520px)').matches
}
function clickFoe(index){
 if(S.group[index]?.eh<=0)return
 if(!picked)return resolving?null:aim(index,true)
 const i=picked.i
 if(picked.plans[index]?.invalid)return flash('Choose prey with Toxin')
 if(picked.type==='enemy')aim(index)
 play(i)
}
document.addEventListener('click',e=>{
 if(!picked||busy||$('#modal').open||picked.type==='enemy')return
 if(e.target.closest('button,dialog,header,[data-keyword]'))return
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
function fitHand(){
 const row=$('.combat-dock .hand')
 if(!row)return
 const nav=$('.hand-scroll')
 const count=Math.max(5,row.children.length)
 if(+row.style.getPropertyValue('--count')!==count)row.style.setProperty('--count',count)
 const max=row.scrollWidth-row.clientWidth
 const x=row.scrollLeft
 if(nav.hidden!==(max<=1))nav.hidden=max<=1
 if(!nav.hidden){
  if(nav.firstElementChild.disabled!==(x<=1))nav.firstElementChild.disabled=x<=1
  if(nav.lastElementChild.disabled!==(x>=max-1))nav.lastElementChild.disabled=x>=max-1
  const label=nav.querySelector('span'),text='Swipe · '+row.children.length
  if(label.textContent!==text)label.textContent=text
 }
}
function scrollHand(dir){
 const row=$('.combat-dock .hand')
 row.scrollBy({left:dir*row.clientWidth*.83,behavior:motion?'smooth':'instant'})
}
window.addEventListener('resize',fitHand)
// Light is counted in units, groups of five and groups of twenty-five.
function lightPoints(value){
 const large=Math.floor(value/25),medium=Math.floor(value/5)%5,small=value%5
 const points=[]
 let radius=0,band=0
 for(const [unit,count] of [[25,large],[5,medium],[1,small]]){
  if(!count)continue
  const copies=unit===25&&count>5?1:count
  // Equal stars share one ring and velocity. A lone largest star stays central.
  if(!band)radius=copies===1?0:unit===25?3:unit===5?2:1.65
  else radius+=unit===5||points[0].unit===25&&band===1?3:2.25
  for(let i=0;i<copies;i++)points.push({unit,count:copies===1?count:1,radius,angle:i/copies+band*.13,period:9+4*band})
  band++
 }
 return points
}
function moteMarkup(points){
 // Keep the phase through HUD redraws without consulting the run's clock or RNG.
 const time=document.timeline?.currentTime||0
 return points.map(({unit,count,angle,radius,period})=>
  '<i class="light-mote" data-unit="'+unit+'" style="--angle:'+angle+'turn;--radius:'+radius+';--orbit:'+period+'s;--lag:-'+time%(period*1000)+'ms">'+
  (count>1?'<b>×'+count+'</b>':'')+'</i>').join('')
}
// Spend singles first. Break only the denominations needed for this payment.
// The temporary sparks never become part of the displayed balance.
function infuseSparks(host,old,next,amount){
 const box=host.getBoundingClientRect()
 const radius=Math.min(17,box.height*.36)
 const reserves=old.slice()
 function burst(p,delay){
  const dot=document.createElement('i')
  dot.className='light-pop'
  dot.style.left=p.x+'%';dot.style.top=p.y+'%'
  host.append(dot)
  dot.animate([{scale:1,opacity:delay?0:1},{scale:2,opacity:1,filter:'brightness(2)',offset:.49},{scale:0,opacity:0}],
   {duration:pace(122),delay,fill:'backwards'}).onfinish=()=>dot.remove()
  for(let i=0;i<6;i++){
   const ray=document.createElement('i'),angle=i*Math.PI/3
   ray.className='light-fragment';dot.after(ray)
   ray.style.left=dot.style.left;ray.style.top=dot.style.top
   ray.animate([{opacity:0},{opacity:1,offset:.15},{opacity:0,transform:'translate('+Math.cos(angle)*radius+'px,'+Math.sin(angle)*radius+'px)'}],
    {duration:pace(97),delay:delay+pace(52),fill:'backwards'}).onfinish=()=>ray.remove()
  }
 }
 while(amount>0&&reserves.length){
  const point=reserves.pop(),delay=point.delay||0
  if(point.unit===1){burst(point,delay);amount--;continue}
  if(point.count>1)reserves.push({...point,count:point.count-1})
  const pulse=document.createElement('i')
  pulse.className='light-pulse';pulse.style.left=point.x+'%';pulse.style.top=point.y+'%'
  host.append(pulse)
  const ms=pace(62)
  pulse.animate([{scale:.6,opacity:0},{opacity:.85,offset:.35},{scale:1.4,opacity:0}],{duration:ms,delay,fill:'backwards'}).onfinish=()=>pulse.remove()
  for(let i=0;i<5;i++){
   const a=2*Math.PI*i/5,r=point.unit===25?radius:radius*.7
   const child={unit:point.unit/5,x:point.x+100*r*Math.cos(a)/box.width,y:point.y+100*r*Math.sin(a)/box.height,delay:delay+ms}
   reserves.push(child)
   const dot=document.createElement('i')
   dot.className='light-spark';dot.dataset.unit=child.unit;host.append(dot)
   dot.style.opacity=0
   dot.animate([point,child].map(p=>({left:p.x+'%',top:p.y+'%',opacity:1})),{duration:ms,delay}).onfinish=()=>dot.remove()
  }
 }
 // Keep each unspent star, including change from a split, on its new orbit.
 host.querySelectorAll('.light-mote').forEach((dot,i)=>{
  const p=next[i],from=reserves.find(q=>q.unit===p.unit)
  if(!from)return
  if(!(from.count>1))reserves.splice(reserves.indexOf(from),1)
  dot.animate([{left:50+from.x-p.x+'%',top:50+from.y-p.y+'%',opacity:from.delay?0:1},{left:'50%',top:'50%',opacity:1}],
   {duration:pace(150),delay:from.delay||0,easing:'ease-out',fill:'backwards'})
 })
}
function showLight(host,value,animate,infused=0){
 const prior=Number(host.dataset.light)
 if(prior===value)return
 const old=lightPoints(prior),next=lightPoints(value)
 // Merge and split from the stars' actual locations, including mid-orbit.
 function positions(points){
  const box=host.getBoundingClientRect()
  host.querySelectorAll('.light-mote').forEach((dot,i)=>{
   const r=dot.getBoundingClientRect()
   points[i].x=100*(r.left+r.width/2-box.left)/box.width
   points[i].y=100*(r.top+r.height/2-box.top)/box.height
  })
 }
 if(animate&&host.animate)positions(old)
 host.dataset.light=value
 host.innerHTML=moteMarkup(next)
 if(!animate||!host.animate)return
 positions(next)
 if(infused)return infuseSparks(host,old,next,infused)
 const gain=value>prior,low=gain?old:next,high=gain?next:old
 // A 24→25 carry cascades from the units into the fives first. Reverse
 // the same paths for spending. Sparks never count as additional Light.
 const steps=[5,25].filter(unit=>Math.floor(prior/unit)!==Math.floor(value/unit))
 if(!gain)steps.reverse()
 const ms=pace(268)/Math.max(1,steps.length)
 function spark(unit,from,to,delay){
  const dot=document.createElement('i')
  dot.className='light-spark';dot.dataset.unit=unit;host.append(dot)
  const at=(p,opacity)=>({left:p.x+'%',top:p.y+'%',opacity})
  const path=[at(from,1),at(to,.12)]
  dot.animate(gain?path:path.reverse(),{duration:ms,delay,easing:'ease-in-out',fill:'backwards'}).onfinish=()=>dot.remove()
 }
 const center={x:50,y:50}
 steps.forEach((unit,step)=>{
  const target=high.findLast(p=>p.unit===unit)||center
  const source=low.filter(p=>p.unit===unit/5)
  for(let i=0;i<5;i++){
   const point=source[i]||(i===4&&steps.length===2?center:{x:32+i*9,y:74-i%2*46})
   spark(unit/5,point,target,step*ms)
  }
  const pulse=document.createElement('i')
  pulse.className='light-pulse';pulse.style.left=target.x+'%';pulse.style.top=target.y+'%'
  host.append(pulse)
  pulse.animate([{scale:.3,opacity:0},{scale:1,opacity:gain?1:.52,offset:.36},{scale:1.8,opacity:0}],
   {delay:(step+(gain ? .48 : 0))*ms,duration:.75*ms,fill:'backwards'}).onfinish=()=>pulse.remove()
 })
 if(!steps.length&&!gain)for(const point of old.slice(next.length)){
  const dot=document.createElement('i')
  dot.className='light-spark';dot.dataset.unit=point.unit
  dot.style.left=point.x+'%';dot.style.top=point.y+'%';host.append(dot)
  dot.animate([{}, {translate:'-50% 12px',scale:0,opacity:0}],pace(190)).onfinish=()=>dot.remove()
 }
 for(const [i,dot] of [...host.querySelectorAll('.light-mote')].entries()){
  const p=next[i],index=next.slice(0,i).filter(q=>q.unit===p.unit).length
  const before=old.filter(q=>q.unit===p.unit)[index]
  if(!before)dot.animate([{scale:0,opacity:0},{scale:1.35,opacity:1,offset:.68},{scale:1}],{duration:pace(160),delay:steps.length?pace(100):0,fill:'backwards'})
  else dot.animate([{left:50+before.x-p.x+'%',top:50+before.y-p.y+'%'},{left:'50%',top:'50%'}],{duration:pace(210),easing:'ease-out'})
 }
}
const handMarkup=()=>S.hand.map((id,i)=>face(id,'selectGene('+i+')',0,i)).join('')
function battleView(){
 const energy=energyReadout()
 const [name,h]=unit()
 const plan=projection(),slots=Math.max(S.slots||formationSlots(),S.group.length)
 if(!manual.length)soundtrack.forecast(S,plan)
 const penalty=heldPenalty()
 let total=penalty.damage
 let lineup=Array.from({length:slots},(_,slot)=>{
   const e=S.group[slot]
   if(!e||e.eh<=0)return '<div class="foe vacant" aria-hidden="true"><div class="status intent-icons"></div>'+enemy(e?.id??0)+'<h2>'+(e?foes[e.id][0]:'—')+'</h2><div class="bar">0</div><div class="icons"></div></div>'
   let i=S.group.indexOf(e),a=intent(0,e),id=e.id
   const poisonedOut=e.toxin>=e.eh
   if(!poisonedOut)total+=a.damage*a.hits
   return `<button class="foe ${e.venom?'venom':''} ${i===S.target?'target':''}" data-foe="${i}" style="--h:${foeColor(id)}" onclick="if(!busy)clickFoe(${i})" data-hint="${foes[id][0]} · ${preyNotes(id)}"><span class="prediction"></span>
    ${intentIcons(e,a)}${e.venom?'<div class="vesicle-membrane">'+enemy(id)+'</div>':enemy(id)}<h2>${foes[id][0]}</h2>${hpbar(e.eh,e.em,e.guard,plan,i)}
    <div class="icons">${statuses(e)}</div></button>`
 }).join('')
 const loss=plan.reduce((n,ev)=>n+(ev.target===-1?ev.hpLoss:0),0)
 const forecast=loss>=S.hp?'Lethal · −'+loss+' HP':loss?'−'+loss+' HP':total?'Fully guarded':'No HP loss'
 return `<div class="arena size${slots}"><div class="hero" style="--h:${h}">
 ${S.kind===1?'<div aria-hidden="true" class="light-swarm" data-light="'+S.power+'">'+moteMarkup(lightPoints(S.power))+'</div>':''}
 ${dress.has(S.kind)?'<div class="dressed">'+cell(S.kind,h)+regalia(S.kind)+'</div>':cell(S.kind,h)}<h2>${name}</h2>${hpbar(S.hp,S.max,S.guard,plan,-1)}<div class="icons">${statuses(null,plan.quills)}</div></div>
 <div class="turn"><small>Turn ${S.turn}</small><div aria-live="polite"><strong class="incoming">${total} incoming${penalty.loss?' · Lose '+penalty.loss+' HP':''}</strong><div class="forecast ${loss?'danger':''}">${forecast}</div></div><div class="hint">${S.note||(S.group.length>1?'Select prey to aim.':'Play cards to feed and evolve.')}</div>${btn('Inspect prey','info()')}${btn('Log','combatLog()')}</div>
 <div class="lineup">${lineup}</div></div>
 <div class="combat-dock"><div class="rail">
 <aside class="draw-side"><button id="energy" data-detail="${energy.tip}">${energy.value}</button>${pileButton('pile','Draw')}</aside>
 <aside class="discard-side">${pileButton('banished','Exhaust')}${pileButton('spent','Discard')}<button class="gold end-turn" aria-live="polite" onclick="end()" ${endPending?'disabled':''}>${endPending?'End pending':'End turn'}</button></aside>
 <nav class="hand-scroll" aria-label="Scroll genes" hidden><button aria-label="Previous genes" onclick="scrollHand(-1)">‹</button><span></span><button aria-label="Next genes" onclick="scrollHand(1)">›</button></nav></div>
 <div class="hand" onscroll="fitHand()" data-turn="${S.runID}-${S.n}-${S.turn}" style="--count:${Math.max(5,S.hand.length)}">${handMarkup()}</div></div>`
}
function info(){
 const f=foes[target().id]
 popup(f[0],'<p>'+preyNotes(target().id)+'</p>'+(S.rank==='Hunt'?'<p>'+huntRule+'</p>':'')+target().moves.map((_,i)=>{let m=intent(i);return '<p><strong>'+(i?'Turn '+(S.turn+i):'Now')+'　'+m.name+'</strong>　'+m.desc+'</p>'}).join('')+'<p>Current strength shown. Guard absorbs damage until the prey acts. Pierce ignores Guard. Reflect returns damage per hit. Drain heals for HP lost. Strength adds to every subsequent hit.</p>')
}
// Observe the committed genome. The display owns no gameplay selections.
let lastGenome,copying=false
function mutations(before,after,copy=false){
 const removed=before.slice(),added=[],changes=[]
 for(const id of after){
  const i=removed.indexOf(id)
  if(i<0)added.push(id)
  else removed.splice(i,1)
 }
 for(const id of removed){
  const i=added.findIndex(g=>base(g)===base(id))
  if(i<0)changes.push(['Removed',id,id])
  else{
   const result=added.splice(i,1)[0]
   changes.push([remembered(result)&&!remembered(id)?'Imprinted':upgraded(result)?'Upgraded':'Downgraded',id,result])
  }
 }
 for(const id of added)changes.push([copy?'Copied':'Added',id,id])
 return changes
}
function showChanges(){
 const before=lastGenome
 lastGenome={run:S,deck:S.deck.slice()}
 const changes=before?.run===S?mutations(before.deck,S.deck,copying):[]
 copying=false
 if(!changes.length||!document.createElement)return
 $('.modifications')?.remove()
 const tray=document.createElement('div')
 tray.className='modifications';tray.role='status'
 // Each randomized slot has space for a whole card, including both daughters.
 for(let i=changes.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[changes[i],changes[j]]=[changes[j],changes[i]]
 }
 tray.innerHTML=changes.map(([op,old,id])=>'<section class="'+op+'"><strong>'+op+' · '+card(id).name+'</strong>'+
   (motion?'<div aria-hidden="true">'+face(old,null)+(op==='Added'||op==='Removed'?'':face(id,null))+'</div>':'')+'</section>').join('')
 document.body.append(tray)
 if(motion){
  paintCards()
  const rects=Array.from(tray.children,el=>el.getBoundingClientRect())
  const marginX=Math.min(...rects.map(b=>Math.min(b.left,innerWidth-b.right)))
  const marginY=Math.min(...rects.map(b=>Math.min(b.top,innerHeight-b.bottom)))
  const x=(Math.random()-.5)*Math.max(0,marginX-12)
  const y=(Math.random()-.5)*Math.max(0,marginY-12)
  for(const el of tray.children){
   if(el.classList.contains('Added'))continue
   if(!el.classList.contains('Upgraded'))el.style.transform='translate('+(x+Math.random()*6-3)+'px,'+(y+Math.random()*6-3)+'px)'
   const b=el.getBoundingClientRect()
   fly(el,[{translate:(innerWidth/2-b.x-b.width/2)+'px '+(innerHeight/2-b.y-b.height/2)+'px',scale:.45,opacity:0},{}],{duration:450})
  }
 }
 setTimeout(()=>tray.remove(),motion?2450:3200)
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
 if(S.phase==='reward')prepareRewards()
 if(S.phase!=='fight')save()
 const bar=S.phase==='fight'&&document.createElement&&root.dataset.scene==='fight'&&root.querySelector('.run-bar')
 let ui=header(!bar)
 if(S.phase==='fight'){ui+=battleView();save()}
 if(S.phase==='map')ui+=mapView()
 if(S.phase==='find')ui+=eventView()
 if(S.phase==='camp')ui+=campView()
 if(S.phase==='shop')ui+=S.shop.drafts?rewardWindow():shopView()
 if(S.phase==='reward')ui+=rewardWindow()
 if(S.phase==='ancestral')ui+=`<small>Rare discovery　·　Ancestral Pool</small><h2 class="big">+7 max HP · <em class="event-cost">Add a Basic</em></h2><div class="hand">${S.choices.map((id,i)=>face(id,'reclaim('+i+')')).join('')}</div>`+btn('Leave the pool','reclaim(-1)')
 if(S.phase==='archive')ui+='<small>Rare discovery</small><h2 class="big">Choose a rare gene</h2><div class="hand loot">'+S.choices.map((id,i)=>face(id,'reclaim('+i+')')).join('')+'</div>'+btn('Leave','reclaim(-1)')
 if(S.phase==='evolve')ui+=adaptationView()
 panel(ui,bar);showChanges()
 if(S.phase==='shop'){
  welcomeMember()
  if(S.shop.memory)memoryPicker()
 }
}

function oddsTable(){
 const meter=cache()?.rareMeter??rareStart
 return `<table class="odds"><caption>Upcoming rolls · Rare meter ${meter}%</caption>
 <thead><tr><th>Slot</th>${tiers.map(t=>`<th data-tier="${t.name}">${t.symbol} ${t.name}</th>`).join('')}</tr></thead>
 <tbody>${['Hunt','Elite','Boss','Shop','Shop Power'].map(rank=>`<tr><th>${rank} · ${rank==='Shop Power'?6:1}</th>${rewardOdds(rank.startsWith("Shop")?"Shop":rank,meter,rank==='Shop Power'?'Power':null,cache()?.depth??depthChoice).map(n=>'<td>'+n+'%</td>').join('')}</tr>`).join('')}</tbody></table>`
}
function guide(advanced=false){
 const content=`
 <p>Select a gene, then tap its prey. An arrow to your organism marks a self effect. A branching arrow points to all affected prey. Tap anywhere in the arena for self and area effects. Tap the selected gene again or use Escape or right-click to cancel. Green numbers are above the printed value and red numbers are below it. Damage on a gene is per hit before Guard. Check each prey for actual HP loss. A gold spark marks a current synergy. Select prey without a gene to inspect it, target a vesicle or choose whose Toxin to spend.</p>
 <p><strong>Guard</strong> absorbs damage first. Losing HP ignores Guard. Exhaust removes a card for this fight. Curses in hand trigger before enemy attacks. Overgrowth counts the entire hand before discards and exhaust. Brittle and Lethargy last one turn. Ending a turn discards unretained cards, resolves the enemy’s move and deals a fresh hand. Cards marked Once return next fight.</p>
 <p>Every deck starts with plain Strikes (7 damage), Defends (6 Guard) and one copy each of two signature genes. New runs also start with a unique adaptation. Tap its icon below the header to read its effect.</p>
 <p><strong>Amoeba</strong> gains 1 damage per hit per Mass. Mass expires at End Turn. Play Absorb before Split Fang.</p>
 <p><strong>Euglena</strong> gains 1 extra energy each turn for every 3 Light stored. Radiate costs 2 energy, grants 8 Guard (12 upgraded) and 1 Light, and can be played again after a reshuffle. Solar Flare deals 8 damage (11 upgraded) and spends 1 Light if available for 1 Weak.</p>
 <p><strong>${keywordText('Infuse')} X</strong> automatically spends X Light for the listed bonus. With too little Light, the base effect still works. “Up to” uses as much as you have, to the stated limit. ✓ means enough Light, × means too little, and Pending means a choice can change the result. An arrow shows the total including bonuses.</p>
 <p><strong>Stentor</strong> makes poisoned prey lose HP before the enemy moves. Secrete grants 4 Guard and applies 3 Toxin. Each trigger deals current Toxin then removes 1. Bloom triggers it immediately. Light and Toxin reset after each fight.</p>
 <!--advanced--><p>Depth ${S?.depth??depthChoice}<br>${depthSummary(S?.depth??depthChoice)}</p><p>Swipe across a long hand or a map on mobile. The first three normal fights on floor one and first two on later floors use the easy pool. Prey in these fights cannot reduce your Energy. Elites do not count. ${huntRule} New runs have four floors of 14 nodes. Choose an opening fight on each floor. Elites and Thermal Springs can first appear at node 5. Depth 1 adds about 60% more Elites. Elites cannot follow another elite. Every path has treasure at node 7 and a Thermal Spring at node 13. Event rooms start at 10% combat, rising 10 points per peaceful step to 95%. Shops take 3%, treasure 2%, and the rest are local events. Each floor has 13 local events and 5 shared ones. A shared event can return once per later floor. An Echo on the last floor offers a Shallows boss for elite rewards.</p>
 <p>Follow connected nodes on the map. The contents of battles and events stay hidden until you enter. At Thermal Springs, rest or enhance a card. Tap the crab to browse six genes, three adaptations and three vesicles. Tap an item to inspect it. Leave Shop returns you to the crab. Browse Shop reopens the same stock. Choose Leave Shop at the entrance to move on. One gene is half price. Common, Uncommon and Rare vesicles cost ${fluidPrices.join(", ")} DNA respectively before discounts. Purging starts at 50 DNA (75 at Depth 6+) and rises by 15 per use before discounts. Salt Filter removes a gene for free. Ancestral Pools give 7 max HP for taking a Basic.</p>
 <p>Symbiotic bloom copies a non-Basic, non-curse gene for ${bloomPrice} DNA. You can leave events for free except <strong>Undertow</strong>, which rolls immediately. Each outcome has a 1 in 6 chance. Gain ${dnaDrop(undertow.reward)} DNA, gain an elite adaptation, remove a gene, lose 10% of maximum HP, heal fully or receive one of ten equally likely curses. The HP loss can kill you. Prune curses at shops or a Salt filter.</p>
 <p><strong>Curse trades</strong> are optional. A named curse is guaranteed. A random curse is drawn only after you accept, with equal odds for each of the ten. For Glass Molt, selecting a gene confirms the trade. Close the picker to reconsider.</p>
 <p><strong>Vesicles</strong> are single-use items. Carry up to three (two at Depth 4+) and use them in battle for no energy. Tap a filled slot to use or discard its vesicle. Healing vesicles also work between battles, even at full HP. Combat drop chance starts at 30% and resets after each boss. A miss adds 10 percentage points and a drop subtracts 10, even if you leave it. Random vesicles are 65% Common, 25% Uncommon and 10% Rare. Each organism has one exclusive at every rarity.</p>
 <p><strong>Adaptations</strong> last for the whole drift. Claim combat rewards in any order. Skip returns to the rewards window without taking the gene. Skip rewards forfeits what remains. Neither heals you. Sugar Capsule lets you exchange a single gene offer for 7 HP. Salvage Rights offers 5 DNA instead. You can only take one trade per offer. The third adaptation slot has a 50% chance to offer a random unowned shop exclusive. <button onclick="adaptationLibrary();$('#grade').value='Shop exclusive';$('#grade').oninput()">Shop exclusives</button> Elites offer one adaptation. The first boss can offer a replacement for your starter among its three choices. Adaptations trigger in acquisition order before Powers and card effects. The final boss offers a cosmetic halo that stays with your organism. Ordinary rolls are 50% Common, 35% Uncommon and 15% Rare. An empty tier passes its odds to the remaining tiers proportionally. You may decline either reward. Open Adaptations to review them. Depth 10 adds a second final boss.</p>
 <p><strong>Common</strong> genes cover your basic needs. <strong>Uncommon</strong> genes reward combinations. <strong>Rare</strong> genes can change how your organism fights. A + improves a card and keeps its rarity.</p>
 ${oddsTable()}
 <p>The Rare offset starts at −5. Common combat rolls add one up to +40. Rare combat rolls reset it immediately. Shops read the offset without changing it. Random upgrades on non-Rare combat rewards occur at 0%, 22.5%, 45% and 67.5% by floor. Depth 7+ halves both random Rare and upgrade rates after the offset. Boss genes stay Rare.</p>
 <p>A hunt or elite can offer at most one Power. Boss offers have no Power limit. Shops roll three Attacks, two Skills and one Power in that order. The Power slot turns Common odds into Uncommon. Discoveries and starter recoveries are separate.</p>
 <p><strong>Flurries</strong> · ${glossary.Flurries} Tap an underlined keyword to see its meaning.</p>
 <p>Impulse carries between turns. Each stack adds 2 damage per hit to your next Attack, then is consumed. Strength adds damage to every Attack hit. Dexterity increases direct Guard from genes.</p>
 <p>Powers last until combat ends. Retain keeps an unplayed gene in your hand. Weak reduces outgoing attack damage by 33%. Expose increases incoming attack damage by 50%. Each stack lasts one attack phase, even if no attack occurs. Dampen then subtracts 1 per stack per hit for one phase. Sap removes Strength. Lose HP ignores Guard. Created and copied cards stay in this fight only.</p>
 <p>Shops never randomly upgrade genes. Innate genes start on top in random order. The first draw expands to include every Innate gene. Ethereal genes Exhaust if held at turn end. Corruption is a permanent, unplayable Ethereal curse.</p>
 <p>Three Rare adaptations guarantee upgrades for new genes. Barbed flagella upgrades Attacks, Neural mesh upgrades Skills and Signal cascade upgrades Powers. This includes purchases and event rewards. Genes already in your deck stay as they are.</p>
 <p>Use keys 1–9 and 0 to select genes, arrows to aim, Enter to play, E to end your turn and G to open your genome. Use Menu to copy the seed link, review the bestiary or exit the drift. Your progress saves automatically on this device.</p>`
 popup(advanced?"Advanced":"How to Play",btn(advanced?"How to Play":"Advanced","guide("+!advanced+")")+btn('Keyword index','referenceGuide()')+btn('Power index','referenceGuide(true)')+content.split("<!--advanced-->")[+advanced])
}
function referenceGuide(powers=false){
 const entries=powers?genes.filter(g=>g.type==='Power'&&!g.effects.legacy).map(g=>[g.name,cells[g.kind][0]+' · '+card(g.id).text+' / Upgraded · '+card(g.id+1000).text]):Object.entries(glossary)
 popup(powers?'Powers':'Keywords',btn('Back to Guide','guide()')+'<div class="rule-index">'+entries.sort(([a],[b])=>a.localeCompare(b)).map(([name,info])=>'<details><summary data-hint="'+attribute(info)+'">'+name+'</summary>'+info+'</details>').join('')+'</div>')
}
function soundSettings(){
 const level=(key,label,value)=>`<label>${label}<input id="${key}-level" type="range" min="0" max="100" value="${value}" oninput="setLevel('${key}',this.value)" ${muted?'disabled':''}><output>${value}%</output></label>`
 popup('Settings',`<section class="mixer">
  <div class="levels">${level('music','Music',profile.music??55)}${level('effects','Effects',profile.effects??75)}</div>
  ${btn(muted?'Enable sound':'Mute all','toggleSound();soundSettings()')}
  <div class="play-options">${btn(fast?'Speed 2×':'Speed 1×','fast=!fast;tools();soundSettings()')}${btn(motion?'Motion on':'Motion off','motion=!motion;tools();soundSettings()')}</div>
  <div class="sound-lab">
   <div id="listening" role="status"></div>
   ${btn('Sound Test','openSoundTest()','open-test')}
  </div>
 </section>`)
 if(soundtrack.preview()!==null)openSoundTest()
 else updateTracks()
}
function openSoundTest(){
 soundtrack.wake()
 soundtrack.audition(soundtrack.current())
 $('.sound-lab').innerHTML=`<h3>Sound Test</h3>
  <div class="tracks">${themes.map((t,i)=>btn(t.name,'soundtrack.audition('+i+');updateTracks()')).join('')}</div>
  <div class="transport">${btn('▶ Play','soundtrack.wake();soundtrack.transport(true);updateTracks()','play-score')}${btn('Ⅱ Pause','soundtrack.transport(false);updateTracks()','pause-score')}</div>
  <div id="listening" role="status"></div>
  <div class="lanes">${voices.map(key=>'<label><input type="checkbox" data-lane="'+key+'" onchange="soundtrack.testVoice(this.dataset.lane,this.checked);updateTracks()"><span></span></label>').join('')}</div>
  ${btn('Return to game music','soundtrack.audition(null);soundSettings()','return-score')}`
 updateTracks()
}
function updateTracks(){
 if(!$('#listening'))return
 const preview=soundtrack.preview(),id=soundtrack.current(),silent=muted||profile.music===0
 const paused=soundtrack.paused()
 $('#listening').textContent=muted?'All sound muted':silent?'Music volume is zero':(paused?'Paused':'Playing')+' · '+themes[id].name
 if(preview===null)return
 document.querySelectorAll('.tracks button').forEach((el,i)=>{
  el.classList.toggle('playing',id===i)
  el.setAttribute('aria-pressed',String(id===i))
 })
 $('.play-score').disabled=!paused||silent
 $('.pause-score').disabled=paused
 const enabled=soundtrack.test()
 document.querySelectorAll('.lanes input').forEach((el,i)=>{
  el.checked=enabled[el.dataset.lane]
  el.nextElementSibling.textContent=themes[id].names[i]
 })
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
$('#modal').addEventListener('close',()=>{if(!$('#modal').open&&soundtrack.preview()!==null)soundtrack.audition(null)})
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
function tools(persist=true){
 if(persist){Object.assign(profile,{muted,fast,motion});saveProfile()}
 document.body.classList.toggle('still',!motion)
 if(typeof refreshClouds==='function')refreshClouds()
 for(const animation of $('.tide-disc')?.getAnimations({subtree:true})||[]){
  if(!motion)animation.finish()
  else animation.updatePlaybackRate((fast?2:1)*animation.effect.getTiming().duration/2900)
 }
}
document.addEventListener('keydown',e=>{
 if(e.target.closest?.('[data-keyword]')&&['Enter',' '].includes(e.key)){
  e.preventDefault();showTip(e.target,true);return
 }
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||$('#modal').open||busy||!$('.arena'))return
 if(e.key==='Escape')cancelAim()
 if(/^[0-9]$/.test(e.key))selectGene(e.key==='0'?9:+e.key-1)
 if(picked&&['ArrowRight','ArrowLeft'].includes(e.key)){
  e.preventDefault()
  const foes=[...root.querySelectorAll('[data-foe]')],step=e.key==='ArrowRight'?1:-1
  const cur=Math.max(0,foes.indexOf(document.activeElement))
  const el=foes[(cur+step+foes.length)%foes.length]
  el.focus();suggestTarget(+el.dataset.foe)
 }
 if(picked&&e.key==='Enter'&&!document.activeElement?.matches('.foe,#aim-note button')){
  e.preventDefault();clickFoe(S.target)
 }
 if(e.key.toLowerCase()==='e')end()
 if(!resolving&&e.key.toLowerCase()==='g')deck()
})

function keywordText(text,visual=false){
 return text.replace(/\b(Flurries|Pierce|Infuse|Spine)\b/g,visual?'<u data-keyword="$1">$1</u>':'<u data-keyword="$1" tabindex="0" role="button">$1</u>')
}
const glossary={
 'Venom Exposure':'Add 1 Rinse to your hand at the start of each turn.',
 Rinse:'Clear all Toxin and Venom Exposure from yourself. Exhaust on use or at turn end.',
 Scorched:'Each charge reduces Guard from one gene by 3 this turn. Minimum 0.',
 Corrosion:'Each charge reduces Guard from one gene by 33% this turn.',
 'Rift Static':'Draw 1 fewer gene on the first gene-based draw this turn. Minimum 0.',
 'Spore Fever':'Each non-Attack played shuffles 1 Foam into your draw pile while the source prey lives.',
 'Leech Mark':'Each Guard gene grants the source prey 2 Guard this turn, up to 6.',
 'Pearl Dust':'Gain 1 Guard per stack at the start of each turn.',
 Spine:'A generated 0 Energy Attack. Deal 4 damage (6 upgraded), then Exhaust.',
 Stack:'One unit of a buff, debuff or resource such as Mass, Light, Toxin or Weak. Guard is protection and does not count for stack bonuses.',
 Infuse:'Automatically spend the listed Light for the bonus. If short, only the base effect resolves. Up to spends available Light to the limit. ✓ ready · × short · Pending depends on a choice.',
 Pierce:'Attacks ignore Guard.',
 Innate:'Shuffled to the top at combat start. Innate genes are drawn first, up to the 10-gene hand limit.',
 Ethereal:'Exhaust at turn end if still held.',
 Exhaust:'Removed for the rest of combat.',
 Flurries:'Attacks that hit the same prey at least twice before bonuses.',
 Retain:'Stays in your hand between turns until played.',
 'Lose HP':'Direct HP loss ignores Guard and does not trigger Attack effects.',
 Frayed:'Halves direct Guard from genes this turn. Does not stack.',
 Weak:'Deal 33% less attack damage. Lose one stack after each of your action phases, even without attacking.',
 Expose:'Take 50% more attack damage. Lose one stack after each opposing action phase, even without attacks.',
 Dampen:'Deal 1 less attack damage per stack per hit after percentage modifiers. All stacks expire after your action phase.',
 Sap:'Permanently reduces accumulated enemy Strength, down to zero.',
 Impulse:'Each stack adds 2 damage per hit to your next Attack. Carries between turns. Consumed on use.',
 Strength:'Adds 1 damage per stack to every Attack hit for this fight.',
 Dexterity:'Adds 1 Guard per stack to direct Guard from genes for this fight.',
 Mass:'Each stack adds 1 damage per Attack hit. Expires at turn end.',
 Guard:'Absorbs damage point for point. Player Guard expires after enemies act. Prey Guard expires when that prey acts.',
 Light:'Every 3 Light grants 1 additional energy at the start of each turn. Stored Light lasts until this fight ends.',
 Toxin:'Lose HP equal to the stack count before the enemy acts. Each trigger removes 1 Toxin.',
 Once:'Removed from your draw cycle after use. Returns next fight.',
 Draw:'Take cards from your draw pile. Discards reshuffle when needed. Your hand holds 10 genes. At capacity, draws stop and added genes go to discard.',
 Energy:'Pay the gold cost to play a card. Leftover energy is lost when you end the turn.',
 Heal:'Restore health up to your maximum. Health carries over between fights.'
}
let timer,owner
function hideTip(){
 clearTimeout(timer);$('#tip')?.remove()
 owner?.removeAttribute('aria-describedby');owner=null
}
function buttonHint(el){
 if(el.matches('summary[data-hint]'))return el.dataset.hint
 if(!el.matches('button'))return ''
 const name=el.dataset.hint||el.getAttribute('aria-label')||el.querySelector(':scope > h2,:scope > strong,:scope.pile-button > span')?.textContent||(el.childElementCount&&el.innerText)||el.textContent
 return name.trim().replace(/\s+/g,' ')
}
function showTip(el,tapped=false){
 if(choiceActive)return hideTip()
 if(!el||owner===el||picked&&!el.dataset.keyword||!tapped&&matchMedia("(pointer: coarse)").matches)return
 hideTip()
 const label=buttonHint(el)
 const keyword=el.dataset.detail||el.dataset.keyword,id=+el.dataset.gene
 const c=keyword||!el.hasAttribute('data-gene')?{}:card(id,!!(contaminant(id)&&S?.phase==='fight'&&!el.closest('.contamination-list')))
 let words=keyword||(c.text||'')+(c.once?' Once':'')
 if(c.hits>1)words+=' Flurries'
 if(c.hit&&c.kind===0)words+=' Mass'
 if(/\bSpines\b/.test(words))words+=' Spine'
 const terms=Object.keys(glossary).filter(k=>new RegExp('\\b'+k+'\\b','i').test(words))
 const current=el.querySelector('.live-text')
 const changed=current&&current.textContent!==c.text&&c.type!=='Curse'
 if(!label&&!el.dataset.detail&&!changed&&!terms.length&&!c.rule&&!c.spend&&!c.spendAfter)return
 owner=el
 timer=setTimeout(()=>{
   if(!el.isConnected)return hideTip()
   let tip=document.createElement('div');tip.id='tip';tip.role='tooltip'
   tip.innerHTML=terms.map(k=>'<div><strong>'+k+'</strong>'+glossary[k]+'</div>').join('')
   if(el.dataset.keyword==='Infuse'){
    const cardEl=el.closest('[data-gene]')
    if(cardEl){
     const printed=card(+cardEl.dataset.gene)
     tip.innerHTML='<div><strong>'+printed.name+'</strong>'+printed.text+'</div>'+tip.innerHTML
    }
   }
   if(changed)tip.innerHTML='<div><strong>Printed</strong>'+c.text+'</div>'+tip.innerHTML
   if(c.rule)tip.innerHTML+='<div><strong>Ongoing effect</strong>Lasts until combat ends. Playing another copy stacks the effect.</div>'
   if(c.spend||c.spendAfter)tip.innerHTML+='<div><strong>Spend all</strong>Requires at least one stack. Consumes '+(c.kind===2?'the selected prey’s Toxin':'your '+cells[c.kind][3])+'.</div>'
   if(el.dataset.detail)tip.textContent=el.dataset.detail
   if(el.matches('.sold.ledger'))tip.classList.add('crab-quote')
   else if(label&&!el.dataset.detail){
    if(!tip.childElementCount)tip.textContent=label
    else{
     const heading=document.createElement('strong')
     heading.textContent=label
     tip.prepend(heading)
    }
   }
   if(!tip.childElementCount&&tip.textContent.length<=55)tip.className='brief-tip'
   el.setAttribute('aria-describedby','tip')
   ;(el.closest('[popover],dialog')||document.body).append(tip)
   let r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight
   let left=r.left+(r.width-w)/2,top=r.top-h-16
   const header=el.closest('dialog')?.querySelector('.popup-title')?.getBoundingClientRect()
   if(top<(header?.bottom||0)+8&&r.bottom+h+24<=innerHeight)top=r.bottom+16
   else if(top<8){top=r.top;left=r.right+16;if(left+w>innerWidth)left=r.left-w-16}
   tip.style.left=Math.max(8,Math.min(innerWidth-w-8,left))+'px'
   tip.style.top=Math.max(8,Math.min(innerHeight-h-8,top))+'px'
 },tapped?0:170)
}
for(let evt of ['pointerover','focusin'])document.addEventListener(evt,e=>{
 const target=e.target.closest?.('[data-detail],[data-keyword],button,[data-gene],summary[data-hint]')
 if(evt==='focusin'&&target?.matches('button')&&!target.matches(':focus-visible'))return
 showTip(target,evt==='focusin'&&!!target?.dataset.keyword)
})
// Reading a keyword inside an offer must never take it or play the card.
document.addEventListener('click',e=>{
 if(choiceActive)return
 const word=e.target.closest(picked?'[data-keyword]':'[data-keyword],[data-detail]')
 if(word?.matches('.merch,.adaptations,.vial-slot,.route-icon,.genome-icon'))return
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
tools(false)
choose(selected)
