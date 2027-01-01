// A portable snapshot, never a server-side save. The URL fragment is
// consumed locally. No history, audio preferences or account data travel.
const backupKey=key+'-previous'
const saveLimit=262144
const phaseNames={fight:'Combat',reward:'Gene reward',map:'Map',shop:'Shop',camp:'Thermal Spring',
 find:'Event',evolve:'Adaptation',archive:'Archive',ancestral:'Ancestral pool'}

function snapshot(run){
 return {format:1,run,progress:{xp:cells.map((_,k)=>classXP(k)),depth:profile.depth,
  seen:profile.seen,groups:profile.groups||[],imprints:profile.imprints||{},credited:profile.lastXP?.run===run.runID?profile.lastXP.node:0}}
}
function requireVersion(data){
 if(!compatible(data?.run))throw Error(incompatible)
}
function checkSave(data){
 requireVersion(data)
 const check=valid=>{if(!valid)throw Error('Invalid save')}
 const int=(v,min=0,max=4294967295)=>Number.isSafeInteger(v)&&v>=min&&v<=max
 const list=(a,fn,min=0,max=512)=>Array.isArray(a)&&a.length>=min&&a.length<=max&&a.every(x=>fn(x))
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
 const combatGene=id=>int(id)&&(!retainedTurns(id)||base(id)===voracityId&&retainedTurns(id)<=r.turn)&&
  !!geneOf(id)&&(!remembered(id)||memoryEligible(netDiscount(id)?base(id):id%memoryOffset))
 const gene=id=>!retainedTurns(id)&&!netDiscount(id)&&combatGene(id)&&!contaminant(id)&&!geneOf(id).effects.generated
 const trait=id=>int(id,0,traits.length-1)
 const boss=k=>typeof k==='string'&&Object.hasOwn(bossAdaptations,k)
 const bossOption=k=>boss(k)||k==='replace'&&r.origin===1&&r.n===floorEnd(0,r)&&r.rank==='Boss'
 const prey=id=>int(id,0,foes.length-1)
 const fluid=id=>int(id,0,vesicles.length-1)&&(vesicles[id][6]==null||vesicles[id][6]===r.kind)
 // Save strings include combat log entries and move names displayed in HTML.
 function inspect(value,depth=0){
  check(depth<=12)
  if(typeof value==='string')check(value.length<=2048&&!/[<>&"`\\]/.test(value))
  else if(typeof value==='number')check(Number.isFinite(value)&&Math.abs(value)<=Number.MAX_SAFE_INTEGER)
  else if(value&&typeof value==='object'){
   for(const [name,child] of Object.entries(value)){
    check(/^[a-zA-Z0-9_]+$/.test(name)&&!Object.hasOwn(Object.prototype,name)&&name!=='prototype')
    inspect(child,depth+1)
   }
  }
 }
 inspect(data)
 const {run:r,progress:p}=data
 check(data.format===1&&obj(r)&&obj(p)&&compatible(r))
 const total=runLength(r)
 check(r.paidPrunes==null||int(r.paidPrunes,0,r.n))
 check(r.vesicleChance==null||int(r.vesicleChance,0,100))
 if(r.easyPool!=null)check(typeof r.easyPool==='boolean')
 if(r.version>=9)check(int(r.floorWins,0,13)&&int(r.streak,0,13))
 check(!p.groups||list(p.groups,key=>typeof key==='string'&&/^[0-3]_/.test(key)&&groupCatalog(+key[0],true).has(key)))
 check(int(r.runID,1,Number.MAX_SAFE_INTEGER)&&int(r.seed)&&int(r.randomState)&&int(r.kind,0,2))
 check(int(r.depth,0,maxDepth)&&int(r.n,1,total)&&int(r.max,1)&&int(r.hp,1,r.max)&&int(r.dna))
 if(r.runXP!=null){
  const counts=r.runXP
  check(obj(counts)&&int(counts.node,0,r.n)&&Object.keys(xpRates).every(rank=>int(counts[rank],0,counts.node)))
  check(counts.Hunt+counts.Elite+counts.Boss<=counts.node+(r.depth===10?1:0)&&counts.Boss<=(r.depth===10?5:4))
 }
 check(typeof r.phase==='string'&&Object.hasOwn(phaseNames,r.phase)&&['Hunt','Elite','Boss'].includes(r.rank))
 check(list(p.xp,n=>int(n,0,milestones.at(-1)),3,3)&&int(p.depth,0,maxDepth)&&int(p.credited,0,total))
 check(list(p.seen,prey)&&obj(p.imprints)&&Object.entries(p.imprints).every(([k,v])=>/^[012]$/.test(k)&&boss(v)&&imprints[v]))
 check(list(r.deck,gene,1)&&list(r.traits,trait)&&list(r.bossTraits,boss)&&list(r.bag,fluid,0,r.version===12?3:capacity(r)))
 if(r.version>=13&&r.depth>=5)check(r.deck.filter(id=>id===corruption).length===1)
 const lane=x=>int(x,0,r.version>=15?6:4)
 check(list(r.path,lane,r.n-1,total)&&r.path.length===(r.phase==='map'?r.n-1:r.n))
 check(list(r.waters,col=>list(col,node=>obj(node)&&lane(node.lane)&&list(node.from,lane)&&
  typeof node.x==='number'&&typeof node.y==='number'&&Object.hasOwn(nodeNames,node.type)&&
  (!['hunt','elite','boss'].includes(node.type)&&!(r.version>=9&&node.type==='find')||list(node.ids,prey,1,5))&&
  (node.type!=='find'||r.version>=9||int(node.event,0,19)||Object.hasOwn(encounters,node.event)),1,r.version>=15?6:5),total,total))
 for(const [i,col] of r.waters.entries()){
  check(col.some(node=>(i===0||i>r.path.length||node.from.includes(r.path[i-1]))&&(i>=r.path.length||node.lane===r.path[i])))
 }
 check(regions.every((region,z)=>r.waters[floorEnd(z,r)-1][0].type==='boss'))
 check(!r.visits||list(r.visits,v=>int(v.floor,0,3)&&int(v.id)&&int(v.n,1,total)))
 check(int(r.rareMeter,-5,40))
 if(r.version>=15&&r.n===1&&r.phase==='map')check(r.group==null&&r.sample==null)
 else{
  check(prey(r.id)&&int(r.turn,1)&&int(r.formation,1,5))
  check(['pile','spent','hand','banished'].every(k=>list(r[k],combatGene))&&list(r.log,v=>typeof v==='string'))
  for(const flag of ['sieveTurn','furnaceTurn','reactiveTurn','crackedTurn','fractalTurn'])
   check(r[flag]==null||int(r[flag],0,r.turn))
  for(const flag of ['budUsed','latticeUsed','cystUsed'])check(r[flag]==null||typeof r[flag]==='boolean')
  check(r.lensTypes==null||int(r.lensTypes,0,7))
  check(r.impulse==null||int(r.impulse))
  for(const k of ['spines','swift','loose','quills'])check(r[k]==null||int(r[k],0,k==='quills'?3:120))
  for(const k of ['playerHurt','enemyPhase','engulf','trap'])check(r[k]==null||typeof r[k]==='boolean')
  check(r.attacksPlayed==null||int(r.attacksPlayed))
  check(obj(r.rules)&&Object.values(r.rules).every(Number.isSafeInteger))
  check(list(r.group,e=>obj(e)&&prey(e.id)&&Number.isSafeInteger(e.eh)&&int(e.em,1)&&
   list(e.moves,m=>Array.isArray(m)&&m.length===5&&typeof m[0]==='string'&&Number.isFinite(m[1])&&m[1]>=0&&int(m[2],1,100)&&typeof m[3]==='string'&&int(m[4]),1,24),1,16))
  check(r.activePowers==null||list(r.activePowers,id=>combatGene(id)&&!!card(id).rule&&r.banished.includes(id)))
  check((r.exposure==null||typeof r.exposure==='boolean')&&(r.cleanseTurn==null||int(r.cleanseTurn,0,r.turn)))
  check((r.slots==null||int(r.slots,1,5))&&r.group.every(e=>!e.boss||Object.hasOwn(bossForms,e.id)))
  check(list(r.incomingCards,id=>!!contaminant(id))&&int(r.playerToxin)&&int(r.playerWeak))
  check(list(r.seeds,seed=>obj(seed)&&int(seed.index,0,r.group.length-1)&&int(seed.amount,1,6)))
  for(const {waste} of r.group)if(waste!=null){
   check(obj(waste)&&int(waste.id,970,977)&&int(waste.dest,0,3)&&int(waste.qty,waste.dest===3?2:1,[2,2,5,4][waste.dest]))
  }
  check(int(r.target,0,r.group.length-1)&&(r.sample==null||fluid(r.sample)))
  if(r.committed){
   const seen=new Set()
   check(r.phase==='fight'&&list(r.committed.queue,q=>obj(q)&&int(q.i,0,r.hand.length-1)&&!seen.has(q.i)&&seen.add(q.i)&&(q.target===null||int(q.target,0,r.group.length-1)),1,10))
  }
  if(r.delays)check(list(r.delays,n=>int(n,1))&&r.delays.reduce((a,b)=>a+b,0)===r.delay)
  for(const e of r.group)check(int(e.guard??e.shell??0))
  if(r.phase==='fight')check(r.group[r.target].eh>0&&int(r.energy)&&int(r.guard)&&int(r.power))
 }
 if(r.statusRevision!=null){
  check(r.statusRevision===1)
  for(const key of ['playerDampen','sunder','nextSunder','flatExposure'])check(int(r[key]??0))
  for(const foe of r.group||[])for(const key of ['dampen','weak','exposed','tracer'])check(int(foe[key]??0))
 }
 if(r.eliteBags!=null){
  check(obj(r.eliteBags))
  for(const [z,b] of Object.entries(r.eliteBags)){
   check(/^[0-3]$/.test(z)&&obj(b)&&int(b.round,1))
   const pool=regions[z].elites
   check((b.last===null||pool.includes(b.last))&&list(b.left,id=>pool.includes(id)&&id!==b.last,0,pool.length))
   check(new Set(b.left).size===b.left.length)
   if(r.phase==='find'&&r.event===10&&regionOf(r.n,r)===+z)check(b.left[0]===r.challenger)
  }
 }
 if(r.schools!=null){
  check(obj(r.schools))
  for(const [k,b] of Object.entries(r.schools)){
   const size=+k%2?10:4
   check(/^[0-7]$/.test(k)&&obj(b)&&int(b.round,1)&&int(b.last,0,size-1)&&list(b.left,i=>int(i,0,size-1)&&i!==b.last,0,size-1)&&new Set(b.left).size===b.left.length)
  }
 }
 if(r.rewards?.recovered)check(list(r.rewards.recovered,n=>int(n),0,r.group.length)&&r.rewards.recovered.every((n,i)=>!n||r.group[i].id===12&&n===r.group[i].stolen))
 if(r.origin!=null)check(int(r.origin,1,2))
 if(r.order!=null)check(list(r.order,key=>trait(key)||boss(key)))
 if(['reward','archive','ancestral'].includes(r.phase))check(list(r.choices,gene,r.phase==='reward'&&r.rewards&&!r.rewards.gene?0:1,4))
 if(r.rewards!=null){
  const state=r.rewards
  check(r.phase==='reward'&&obj(state)&&int(state.dna,0,r.gain)&&typeof state.gene==='boolean'&&typeof state.adaptation==='boolean')
  if(state.adaptation)check(list(r.options,r.bossOffer?bossOption:trait,1,3))
 }
 if(r.phase==='evolve')check(list(r.options,r.bossOffer?bossOption:trait,1,3))
 if(r.phase==='shop'){
  if(r.shop.memory!=null){
   const {slot,gene:index}=r.shop.memory
   check(!r.shop.drafts&&!r.traits.includes(memoryPearl)&&int(slot,0,2)&&r.shop.traits?.[slot]===memoryPearl&&r.deck.some(memoryEligible))
   if(index!=null)check(int(index,0,r.deck.length-1)&&memoryEligible(r.deck[index]))
  }
  if(r.shop.drafts!=null)check(r.traits.includes(pearlCache)&&list(r.shop.drafts,ids=>ids===null||list(ids,gene,3,3),5,5)&&r.shop.drafts.some(Boolean))
  check(r.shop.sale==null||int(r.shop.sale,0,5)&&r.shop.genes[r.shop.sale]!=null)
  check(list(r.shop.genes,id=>id===null||gene(id),6,6))
  if(!r.shop.prices)check(!r.shop.traits&&list(r.shop.fluids,id=>id===null||int(id,0,5),2,2))
  else for(const kind of ['fluids','traits']){
   const stock=r.shop[kind],prices=r.shop.prices[kind]
   check(list(prices,n=>int(n,0,254),3,3))
   check(list(stock,id=>id===null||(kind==='fluids'?fluid(id):trait(id)&&(traitInfo[id].kind==null||traitInfo[id].kind===r.kind)),3,3))
   stock.forEach((id,i)=>{
    if(id==null)return
    if(prices[i]===stockPrice(kind,id)||kind==='traits'&&[21,ringId].includes(id)&&prices[i]===45)return
    // Already visited markets retain rolled prices, including Lens at its old tier.
    if(kind==='fluids')check(int(prices[i],...[[24,41],[48,62],[71,86]][vesicles[id][5]]))
    else check(r.version===12&&(id===ringId||traitInfo[id].tier!==3)&&int(prices[i],...[[98,134],[157,182],[216,254]][id===lens||id===ringId?1:traitInfo[id].tier]))
   })
  }
 }
 if(r.phase==='find'){
  check(int(r.event)&&(discoveries[r.event]||bargains[r.event]||encounters[r.event]))
  if([10,13].includes(r.event))check(prey(r.challenger))
  if(r.event===undertow.id)check(undertow.outcomes.includes(r.tideResult)&&(r.tideResult!=='trait'||trait(r.tideTrait)))
 }
 return data
}

// Only omit a map if its saved rules, depth and seed reproduce it exactly.
async function encodeSave(data){
 const run={...data.run}
 if(run.version>=8&&JSON.stringify(run.waters)===JSON.stringify(buildMap(run)))run.waters=null
 const json=JSON.stringify({...data,run})
 if(json.length>saveLimit)throw Error('Save too large')
 const stream=new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))
 const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
 let binary=''
 for(const byte of bytes)binary+=String.fromCharCode(byte)
 return 'PD1-'+btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
async function decodeSave(text){
 if(text.length>saveLimit)throw Error('Save too large')
 text=text.trim().split('#save=').at(-1)
 if(text.startsWith('{'))return checkSave(JSON.parse(text))
 if(!/^PD1-[\w-]+$/.test(text))throw Error('Unknown save')
 const binary=atob(text.slice(4).replaceAll('-','+').replaceAll('_','/'))
 const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0))
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
 const decoder=new TextDecoder('utf-8',{fatal:true})
 let size=0,json=''
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  size+=value.length
  if(size>saveLimit){await reader.cancel();throw Error('Save too large')}
  json+=decoder.decode(value,{stream:true})
 }
 const data=JSON.parse(json+decoder.decode())
 requireVersion(data)
 if(data.run?.version>=8&&data.run.waters===null&&Number.isInteger(data.run.seed))data.run.waters=buildMap(data.run)
 return checkSave(data)
}
function runSummary(r){
 return '<strong>'+cells[r.kind][0]+' · '+r.n+'/'+runLength(r)+' · '+phaseNames[r.phase]+'</strong><br>'+
  r.hp+'/'+r.max+' HP · '+r.dna+' DNA · '+r.deck.length+' genes<br>Depth '+r.depth+' · Seed '+r.seed
}
function transferSave(input=''){
 if(busy)return
 const run=cache()
 const data=compatible(run)?snapshot(run):null
 popup('Transfer save',`<div class="transfer">
 ${run&&!data?incompatible:data?'<section>'+runSummary(run)+'<div class="journal"><button id="send-save" hidden>Share</button><button id="copy-save" disabled>Preparing…</button><button id="download-save">Save file</button></div><p>Anyone with the link or file can play this copy. Devices won’t sync.</p></section>':''}
 <section><label for="save-code">Import a run</label>
 <textarea id="save-code" rows="2" maxlength="${saveLimit}" spellcheck="false" placeholder="Paste a save link or code"></textarea>
 <div class="journal"><button id="check-save">Preview</button><button id="open-save">Open file</button>
 <input type="file" hidden id="save-file" accept=".json,application/json">
 ${readSave(backupKey)?'<button id="previous-save">Previous save</button>':''}</div></section>
 <div id="transfer-status" role="status"></div></div>`)
 const status=$('#transfer-status'),box=$('#save-code'),file=$('#save-file')
 const warn=()=>{status.textContent='Cannot open this save. Check the complete link or file and update the game on both devices.'}
 let request=0
 async function previewSave(source){
  const ticket=++request
  status.textContent='Checking save…'
  try{
   const incoming=await decodeSave(await source)
   if(ticket!==request||!status.isConnected)return
   status.innerHTML='<section>'+runSummary(incoming.run)+
    '<p>Keep the highest organism XP and depth from both devices. Settings and run history stay local.</p>'+
    (run?'<p>Your current run will move to Previous save, replacing the older backup.</p>':'')+
    '<button class="gold" id="import-save">'+(run?'Replace and resume':'Import and resume')+'</button></section>'
   $('#import-save').onclick=()=>importRun(incoming,run,status)
   status.scrollIntoView({block:'nearest'})
  }catch(e){if(ticket===request){if(e.message===incompatible)status.textContent=incompatible;else warn()}}
 }
 box.oninput=()=>{request++;status.textContent=''}
 $('#check-save').onclick=()=>previewSave(box.value)
 $('#open-save').onclick=()=>file.click()
 file.onchange=()=>{
  const selected=file.files[0]
  if(selected)previewSave(selected.size>saveLimit?'':selected.text())
  file.value=''
 }
 if($('#previous-save'))$('#previous-save').onclick=()=>previewSave(JSON.stringify(readSave(backupKey)))
 if(input)previewSave(input)
 if(!data)return
 $('#download-save').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
  link.download='Primordial-Drift-'+cells[run.kind][0]+'-'+run.n+'.json'
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 const copy=$('#copy-save'),send=$('#send-save')
 encodeSave(data).then(code=>{
  if(!copy.isConnected)return
  const online=location.protocol==='https:'
  const value=online?location.origin+location.pathname+'?build=0.7.4#save='+code:code
  copy.disabled=false;copy.textContent=online?'Copy save link':'Copy code'
  copy.onclick=async()=>{
   try{await navigator.clipboard.writeText(value);copy.textContent='Copied ✓'}
   catch{box.value=value;box.focus();box.select();box.oninput();status.textContent='Copy the selected text.'}
  }
  if(navigator.share){
   send.hidden=false
   send.onclick=async()=>{
    try{await navigator.share(online?{title:'Primordial Drift',url:value}:{text:value})}
    catch(e){if(e.name!=='AbortError')status.textContent='Use Copy or Save file instead.'}
   }
  }
 }).catch(()=>{copy.hidden=true})
}

function importRun({run,progress},expected,status){
 if(!compatible(run)){status.textContent=incompatible;return}
 if(busy||!status.isConnected)return
 const old=cache()
 if(JSON.stringify(old)!==JSON.stringify(expected)){
  status.textContent='Your saved run changed. Open Transfer save again.'
  return
 }
 const next={...profile,depth:Math.max(profile.depth,progress.depth),
  groups:[...new Set([...(profile.groups||[]),...(progress.groups||[])])],
  seen:[...new Set([...profile.seen,...progress.seen])],
  imprints:{...progress.imprints,...profile.imprints},
  xp:cells.map((_,k)=>Math.max(classXP(k),progress.xp[k]))}
 const node=Math.max(progress.credited,profile.lastXP?.run===run.runID?profile.lastXP.node:0)
 if(node)next.lastXP={run:run.runID,node}
 // Don't use storeSave here. An unsuccessful write must stop the import.
 const previous=S,oldProfile={...profile},undo=[]
 function write(k,value){
  const prior=localStorage.getItem(k)
  localStorage.setItem(k,JSON.stringify(value))
  undo.push(()=>prior===null?localStorage.removeItem(k):localStorage.setItem(k,prior))
 }
 try{
  if(old)write(backupKey,snapshot(old))
  write(profileKey,next)
  write(key,run)
  Object.assign(profile,next)
  resume()
 }catch{
  for(const restore of undo.reverse())try{restore()}catch{}
  for(const k in profile)delete profile[k]
  Object.assign(profile,oldProfile);S=previous
  status.textContent='Import failed. Check browser storage and save compatibility.'
  return
 }
 // Resume may already have replaced the import dialog with the pending picker.
 if(!run.shop?.memory)closeBox()
}
function receiveSave(){
 if(!location.hash.startsWith('#save='))return
 const code=location.hash.slice(6)
 try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 transferSave(code)
}
window.addEventListener('hashchange',receiveSave)
receiveSave()
