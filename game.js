let S,selected=0,busy=false
const root=$('#game'), key='primordial-drift-v2',profileKey=key+'-profile'
function readSave(k){
 try{return JSON.parse(localStorage.getItem(k))}catch{return null}
}
function storeSave(k,value){
 try{localStorage.setItem(k,JSON.stringify(value))}catch{flash('Unable to save on this device')}
}
const profile=readSave(profileKey)||{seen:[],history:[],depth:0}
const saveProfile=()=>storeSave(profileKey,profile)
const cache=()=>readSave(key)||(!profile.started&&readSave('primordial-drift-v1'))
function save(){
 storeSave(key,S)
 if(!profile.started){profile.started=true;saveProfile()}
}
let seedChoice=null,depthChoice=0
const params=new URLSearchParams(location.search)
if(/^\d{1,10}$/.test(params.get('seed'))&&+params.get('seed')<=4294967295){
 seedChoice=+params.get('seed')
 const kind=Number(params.get('kind')),level=Number(params.get('depth'))
 if([0,1,2].includes(kind))selected=kind
 if(Number.isInteger(level)&&level>=0&&level<=profile.depth)depthChoice=level
}
function discover(ids){
 let changed=false
 for(const id of ids)if(!profile.seen.includes(id)){profile.seen.push(id);changed=true}
 if(changed)saveProfile()
}
function recordRun(run,result){
 if(run.runID&&profile.history.some(h=>h.runID===run.runID))return
 const {runID,seed,kind,n,deck,traits,bossTraits,depth=0,defeated}=run
 profile.history.unshift({runID,seed,kind,n,deck,traits,bossTraits,depth,defeated,result})
 profile.history.length=Math.min(30,profile.history.length)
 if(result==='Victory')profile.depth=Math.max(profile.depth,Math.min(5,depth+1))
 saveProfile()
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
 <label>Depth <select id="depth">${Array.from({length:6},(_,i)=>'<option '+(i===depthChoice?'selected ':'')+(i>profile.depth?'disabled ':'')+'value="'+i+'">'+i+(i>profile.depth?' · Locked':'')+'</option>').join('')}</select></label>
 <p>Win at your highest depth to unlock the next. Each depth adds 10.5% enemy health and 8.5% attack strength.</p>`+btn('Apply','applySettings()','gold'))
}
function applySettings(){
 const seed=$('#seed').value.trim()
 if(seed&&(!/^\d+$/.test(seed)||Number(seed)>4294967295))return $('#seed').setCustomValidity('Enter 0 to 4294967295')||$('#seed').reportValidity()
 seedChoice=seed===''?null:Number(seed);depthChoice=Number($('#depth').value)
 closeBox();choose(selected)
}
function historyView(){
 const items=profile.history.map((h,i)=>{
  const genes=h.deck.map(id=>cardName(id,h.kind))
  const perks=[...(h.traits||[]).map(j=>traits[j][0]),...(h.bossTraits||[]).map(j=>bossAdaptations[j][0])]
  return '<details><summary>'+h.result+' · '+cells[h.kind][0]+' · '+h.n+'/50 · Depth '+h.depth+'</summary><p>Seed '+h.seed+' · '+(h.defeated||0)+' prey</p><p>'+genes.join(', ')+'</p><p>Adaptations · '+(perks.join(', ')||'None')+'</p>'+btn('Copy run link','shareSeed(profile.history['+i+'])')+'</details>'
 })
 popup('Drift history',items.join('')||'<p>Completed and retired runs will appear here.</p>')
}
function cardName(id,kind){
 return card(id,false,kind).name
}
function bestiary(){
 const sections=regions.map(r=>'<h3>'+r.name+'</h3><div class="catalog">'+
  [...r.residents,...r.elites,...r.bosses].map(id=>profile.seen.includes(id)?
   '<article>'+enemy(id)+'<strong>'+foes[id][0]+'</strong><small>'+encounterRank(id)+'</small><p>'+foes[id][3]+specialNote(id)+'</p></article>':
   '<article class="unknown">◇<small>'+encounterRank(id)+'</small></article>').join('')+'</div>')
 popup('Bestiary · '+profile.seen.length+' / '+foes.length,sections.join(''))
}
const panel=html=>{
 const previous=root.dataset.scene
 const scene=html.includes('class="title"')?'menu':S?.phase
 root.dataset.scene=scene
 cancelAim();root.innerHTML=html;paint();centerMap(root)
 if(scene!==previous)window.scrollTo(0,0)
}
const cell=(i,h)=>`<canvas class="cell" data-id="${i}" data-color="${h}"></canvas>`
const btn=(t,fn,cls='')=>`<button class="${cls}" onclick="${fn}">${t}</button>`
const unit=()=>cells[S.kind],zone=()=>regionOf(S.n)
function choose(i=0){
 if(busy)return
 clearEffects();selected=i;let run=cache()
 panel(`<section class="title"><div class="overline">✧　 A microscopic odyssey · 2.0 　✧</div><h1>Primordial Drift</h1><div class="label">Choose your organism</div></section>
 <div class="species">${cells.map(([name,h,f,stat,desc],k)=>`<button class="specimen ${i==k?'active':''}" style="--h:${h}" onclick="choose(${k})"><div class="halo">${cell(k,h)}</div><h2>${name}</h2><small>${f}</small><p>${desc}</p></button>`).join('')}</div>
 <footer>${btn(run?'New drift':'Begin drift　➝','begin()','gold')}${run?btn('Resume · '+cells[run.kind][0]+' · '+run.n+'/50','resume()','gold'):''}</footer>
 <nav class="journal">${btn((seedChoice==null?'Random seed':'Seed '+seedChoice)+' · Depth '+depthChoice,'settings()')}${btn('Bestiary','bestiary()')}${btn('History','historyView()')}</nav>`)
}
function resume(){
 S=cache()
 if(S&&S.version!==6){
  S.seed??=1
  Object.assign(S,{randomState:S.seed,runID:Date.now(),depth:0,log:[],reserved:0,borrowedLight:0,borrowedMass:0,
   formation:S.group?.length||1,rank:encounterRank(S.id)})
  // Preserve active battles and offers. Rebuild only the navigation graph.
  S.waters=buildMap(S)
  S.path=S.waters.slice(0,S.n-Number(S.phase==='map')).map(()=>2)
  delete S.route
  flash('Run imported · future routes use four floors')
 }
 if(!S)return choose()
 if(!S.version){
    if(S.kind===0)S.power=0
    S.version=2
    if(S.phase==='fight'){
      S.id=S.n%10?S.id:floorBoss();S.rank=encounterRank(S.id)
      Object.assign(S,battleDefaults(),{moves:localEncounter(S.id,S.n,S.rank).moves})
    }
    if(S.phase==='reward'){S.gain=8;S.food=5}
 }
 S.normal??=Math.min(3,S.kills)
 S.rules??={}
 S.bag??=[];S.bossTraits??=[];preview=null
 S.rareMeter??=rareStart
 if(!S.path)S.path=Array.from({length:S.n},()=>1)
 if(S.phase==='fight'&&!S.group){
   S.group=[{id:S.id,eh:S.eh,em:S.em,moves:S.moves,shell:S.shell,rage:S.rage,reflect:S.reflect,toxin:S.kind===2?S.power:0,tun:0}]
   S.target=0
 }
 if(S.phase==='reward'){
   S.choices.forEach((id,i)=>{
     if(starterTypes.includes(base(id)))S.choices[i]=rewardGene(rewardOdds(encounterRank(S.id),S.rareMeter),S.choices)+(id>=100?100:0)
   })
 }
 S.defeated??=S.kills
 if(S.phase==='evolve'&&S.bossOffer==null){
   if(S.price===32)S.phase='map'
   else if(S.price===24){S.phase='find';S.event=4}
   else{S.bossOffer=true;S.options=adaptationChoices(true)}
 }
 delete S.price
 S.version=6
 if(S.group)discover(S.group.map(e=>e.id))
 S.waters??=buildMap(S)
 render()
}
function shuffle(cards){let a=cards.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rollRun()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function begin(confirmed=false){
 if(busy)return
 if(cache()&&!confirmed)return popup('Start a new drift?',`<p>Your saved run will be replaced.</p>${btn('Keep run','closeBox()')}${btn('Start new run','closeBox();begin(true)','gold')}`)
 if(cache())recordRun(cache(),'Retired')
 sound(430)
 const seed=seedChoice??Math.floor(Math.random()*4294967296)
 S={version:6,depth:depthChoice,randomState:seed,runID:Date.now(),bag:[],bossTraits:[],rareMeter:rareStart,normal:0,defeated:0,path:[2],seed,kind:selected,n:1,hp:80,max:80,dna:0,deck:starterDeck.slice(),traits:[],kills:0}
 S.waters=buildMap(S)
 fight(S.waters[0][0].ids,S.waters[0][0])
}
const battleDefaults=()=>({borrowedMass:0,borrowedLight:0,reserved:0,log:[],shell:0,rage:0,reflect:0,fray:0,regen:0,tun:0,armor:0,used:0,struck:false,banished:[],rules:{},note:''})
const alive=()=>S.group.filter(e=>e.eh>0),target=()=>S.group[S.target]
// Keep formation scaling fixed after a kill. A returning boss fights at elite strength.
function attackDamage(hit,hits,enemy){
 if(!hit)return 0
 const power=hit+enemy.rage
 const bonus=S.rank==='Boss'?0:Math.round(3/(S.formation*hits))
 return Math.ceil((power+bonus)*(S.rank==='Elite'?1.16:1))+3*bossTrait('glass')
}
function aim(i,manual=false){
 if(S.group[i]?.eh<=0||!S.group[i])return
 S.target=i
 if(S.kind===2)S.power=target().toxin
 if(manual){sound(570,.1,.08,1.45);render()}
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
 Object.assign(S,battleDefaults(),{phase:'fight',id:ids[0],group,target:0,turn:0,guard:has(9)*12+18*bossTrait('amber'),power:2*has(0),pile:shuffle(S.deck),spent:[],hand:[]})
 discover(ids)
 logEntry(node.link||group.map(e=>foes[e.id][0]).join(' · '))
 draw()
}
function take(n){
 while(n-->0&&S.hand.length<9){
   if(!S.pile.length&&S.spent.length){S.guard+=S.rules.cycle||0;S.pile=shuffle(S.spent);S.spent=[]}
   if(!S.pile.length)break
   S.hand.push(S.pile.pop())
 }
}
// Only the original gain triggers effects. Changing targets and spreading
// Toxin never count as new gains, so Contagion cannot feed itself.
function gainStacks(n){
 if(n<=0)return
 S.power+=n
 if(S.kind===0)S.guard+=n*(S.rules.gel||0)
 if(S.kind===2){
   const host=target()
   host.toxin=S.power
   if(S.rules.spread){
     const spores=Math.ceil(n*S.rules.spread/100)
     for(const foe of alive())if(foe!==host)foe.toxin+=spores
   }
 }
}
function draw(energyLoss=0,drawLoss=0){
 S.turn++;S.used=0;S.struck=false
 gainStacks(S.regen+4*bossTrait('fusion'))
 if(S.kind===2)target().toxin=S.power
 const first=S.turn===1
 const energy=2*bossTrait('furnace')+bossTrait('echo')+bossTrait('hunger')-bossTrait('fusion')
 const cards=2*bossTrait('echo')-bossTrait('tide')
 S.energy=S.reserved+Math.floor(S.borrowedLight/3)+3+has(3)+energy+(first?2*has(13):0)+(S.kind==1?Math.floor(S.power/3):0)-energyLoss
 S.energy=Math.max(1,S.energy-(first?S.scars||0:0))
 S.reserved=0
 S.guard+=3*has(1)+S.armor+(S.hp*2<=S.max?6*has(16):0)
 take(5+has(2)+cards+(first?2*has(14):0)-drawLoss+Math.floor(S.power/4)*(S.rules.prism||0))
 render();deal()
}
function heal(n){S.hp=Math.min(S.hp+n,S.max)}
function hurt(d){let loss=Math.max(0,d-S.guard);S.guard=Math.max(0,S.guard-d);S.hp-=loss;return loss}
function intent(offset=0,e=target()){
 let [name,hit,hits,code,val]=e.moves[(S.turn-1+offset)%e.moves.length]
 if(S.turn+offset===e.awaken)return {name:'Awaken',hits:1,damage:0,code:'p',val:4,desc:'+4 strength'}
 const damage=attackDamage(hit,hits,e)
 if(code==='r'&&S.rank==='Elite')val=Math.ceil(val*1.22)
 let extra=({s:'+'+val+' shell',p:'+'+val+' strength',d:'−1 draw',e:'−1 energy',r:'Reflect '+val,h:'Heal '+val,f:'Halve Guard cards',l:'Drain',g:'Allies +'+val+' shell',a:'Heal group '+val,c:'Consume ally · +'+val+' strength',v:e.revived?'Revive spent':'Revive ally',m:e.called?'Call spent':'Summon',b:'Break Guard first'})[code]
 return {name,hits,damage,code,val,desc:[damage?(damage+(hits>1?' × '+hits:'')+' damage'):'',extra].filter(Boolean).join(' · ')}
}
function logEntry(text){
 S.note=text
 S.log.push('T'+S.turn+' · '+text)
 if(S.log.length>60)S.log.shift()
}
function blocked(c){
 return c.spend&&!S.power?'Build '+stack()+' first':c.cost>S.energy?'Need more energy':c.life>=S.hp?'Need more health':''
}
// Resolve on a disposable battle state for previews. No DOM, audio or storage.
function resolveGene(i){
 const id=S.hand[i],c=card(id,true),e=target(),hits=[]
 S.energy-=c.cost;S.hp-=c.life||0;S.hand.splice(i,1);S.used++
 if(c.spend){S.power=0;if(S.kind===2)e.toxin=0}
 if(c.hit){
  const count=c.hits*(!S.struck&&has(11)?2:1)
  S.struck=true
  for(const foe of c.area?alive():[e]){
   const before=foe.eh
   for(let j=0;j<count&&foe.eh>0&&S.hp>0;j++){
    foe.eh-=Math.max(0,c.hit-foe.shell)
    foe.shell=Math.max(0,foe.shell-c.hit)
    if(foe.reflect&&foe.eh>0)hurt(foe.reflect)
   }
   if(S.rules.chain&&foe.eh>0&&S.hp>0)foe.eh-=foe.toxin*S.rules.chain
   hits.push({foe,damage:before-Math.max(0,foe.eh),count})
  }
 }
 if(S.hp>0){
  if(c.pulse&&e.eh>0){
   const damage=Math.min(e.eh,c.pulse*S.power)
   e.eh-=damage
   if(hits.length)hits[0].damage+=damage
   else hits.push({foe:e,damage,count:1})
  }
  if(c.rule)S.rules[c.rule]=(S.rules[c.rule]||0)+c.amount
  if(c.add)gainStacks(c.add+has(6))
  if(c.double)gainStacks(S.power)
  if(c.poison){if(S.kind===2)gainStacks(c.poison);else e.toxin+=c.poison}
  if(c.light){if(S.kind===1)gainStacks(c.light);else S.borrowedLight+=c.light}
  if(c.mass){if(S.kind===0)gainStacks(c.mass);else S.borrowedMass+=c.mass}
  if(S.rules.aurora&&S.used%3===0)gainStacks(S.rules.aurora)
  S.guard+=c.block+(c.once?5*has(17):0)+(S.used%3===0?5*has(15):0)
  S.regen+=c.regen||0;S.armor+=c.armor||0
  S.energy+=c.energy+(S.used%3===0?has(8):0)
  heal(c.heal);take(c.draw)
 }
 ;(c.once?S.banished:S.spent).push(id)
 return {c,hits}
}
function play(i){
 if(busy||S.phase!=='fight'||S.hand[i]==null)return
 const error=blocked(card(S.hand[i],true))
 if(error)return flash(error)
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
function settle(){
 const fallen=S.group.filter(e=>e.eh<=0&&!e.fallen)
 for(const e of fallen)e.fallen=true
 for(const e of alive()){
  if(enraged.has(e.id)&&fallen.length)e.rage+=2*fallen.length
  phaseChange(e)
 }
 if(target().eh<=0&&alive().length)aim(S.group.indexOf(alive()[0]))
}
// Enemy damage resolves in formation order. Support and feeding resolve
// after the volley so the visible intent stays accurate.
function volley(){
 const moves=[],events=[]
 let drain=0,slow=0
 S.fray=0
 for(const e of alive()){
  if(e.toxin){e.eh-=e.toxin;events.push([4,e.toxin,true,'-'+e.toxin,false,1,S.group.indexOf(e)])}
  if(e.eh<=0)continue
  const move=intent(0,e),{damage,hits,code,val,name}=move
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
   if(meal){e.eh=Math.min(e.em,e.eh+Math.ceil(meal.eh/2));meal.eh=0;e.rage+=val;logEntry('Consumed '+foes[meal.id][0])}
  }
  if(code==='v'&&!e.revived&&alive().length<5){
   const ally=S.group.find(o=>o.eh<=0&&encounterRank(o.id)==='Hunt')
   if(ally){
    Object.assign(ally,{eh:Math.ceil(ally.em*.4),fallen:false,toxin:0,shell:0,reflect:0})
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
 cancelAim()
 if(S.kind===0)S.power=0
 S.borrowedMass=0;S.reserved=Math.min(S.energy,S.rules.reserve||0)
 const hp=S.hp,{moves,events,drain,slow}=volley()
 for(const event of events)effect(...event)
 for(const {e,move} of moves)logEntry(foes[e.id][0]+' · '+move.name+' · '+move.desc)
 support(moves);settle()
 logEntry([hp>S.hp?'Lost '+(hp-S.hp)+' HP':'No HP lost',drain?'-1 energy':'',slow?'-1 draw':''].filter(Boolean).join(' · '))
 if(!alive().length||S.hp<=0)return check()
 if(!bossTrait('amber'))S.guard=has(7)?Math.floor(S.guard/2):0
 S.spent.push(...S.hand);S.hand=[]
 draw(drain,slow)
}
function check(){
 if(S.hp<=0){S.phase='lost';render();return}
 settle()
 if(alive().length){render();return}
 if(S.rank==='Hunt')S.normal++
 S.defeated+=S.group.length
 S.kills++
 S.gain=bossTrait('hunger')?0:(S.rank==='Boss'?25:S.rank!=='Hunt'?15:5+zone())+Math.floor(rollRun()*7)+5*has(12)
 S.sample=(S.event===10||rollRun()<.25)?randomVesicle():null
 const feeding=S.rank==='Boss'?18:S.rank==='Elite'?5:3
 S.dna+=S.gain;S.food=bossTrait('echo')?0:Math.min(S.max-S.hp,feeding+has(5)*4);heal(S.food)
 S.choices=geneChoices(S.rank,S.rareMeter)
 // Update once per encounter, before saving the offer. Skips and reloads
 // never adjust the meter again.
 S.rareMeter=hasRare(S.choices)?rareStart:Math.min(100,S.rareMeter+rareStep)
 S.phase=S.n===50?'won':'reward'
 busy=true;save();consume();setTimeout(()=>{
   busy=false
   sound(830)
   if(S.phase==='reward'&&hasRare(S.choices)){
     for(const [i,note] of [523,659,784,1047].entries())sound(note,.62,.08,1,'sine',i*.095)
   }
   render()
 },fast?240:motion?1080:330)
}
function next(i){
 if(S.phase!=='reward'||busy)return
 if(i>=0)S.deck.push(S.choices[i]);else heal(4)
 S.sample=null
 if(S.rank!=='Hunt')return offerAdaptation()
 advance()
}
function advance(){
 preview=null;S.n++;S.phase='map'
 delete S.challenger;delete S.sample;delete S.event;delete S.shop
 sound(420);render()
}
function serviceAllowed(mode,price){
 if(busy||S.dna<price)return false
 if(mode==='up')return S.phase==='camp'&&price===0&&S.deck.some(id=>id<100)
 if(mode==='copy')return S.phase==='find'&&S.event===4&&price===18
 if(mode==='sacrifice')return S.phase==='find'&&S.event===11&&S.deck.length>6&&price===0
 return mode==='cut'&&S.deck.length>6&&(
   S.phase==='shop'&&!S.shop.pruned&&price===10||
   S.phase==='find'&&S.event===5&&price===0)
}
function refine(mode,price){
 if(!serviceAllowed(mode,price))return
 const [title,desc]={
   sacrifice:['Sacrifice one gene','Two other random genes will be enhanced.'],
   up:['Choose a mutation','Cards show their upgraded values.'],
   cut:['Prune one gene','This gene leaves your deck for the rest of the run.'],
   copy:['Copy one gene','Add another copy to your deck.']
 }[mode]
 popup(title,'<p>'+desc+(price?'　◇ '+price+' DNA':'')+'</p><div class="grid">'+
   S.deck.map((id,i)=>(mode==='up'&&id>=100||mode==='sacrifice'&&id<100&&S.deck.filter(v=>v<100).length<3)?'':face(id+(mode==='up'?100:0),
     "modify("+i+",'"+mode+"',"+price+")")).join('')+'</div>')
}
function modify(i,mode,price){
 if(!serviceAllowed(mode,price)||S.deck[i]==null||mode==='up'&&S.deck[i]>=100)return
 closeBox();S.dna-=price
 if(mode==='up')S.deck[i]+=100
 else if(mode==='copy')S.deck.push(S.deck[i])
 else {
  S.deck.splice(i,1)
  if(mode==='sacrifice'){
   const eligible=S.deck.map((id,k)=>k).filter(k=>S.deck[k]<100)
   for(const k of shuffle(eligible).slice(0,2))S.deck[k]+=100
  }
 }
 if(S.phase==='shop'){S.shop.pruned=true;render()}else advance()
}
function ancestralPool(){
 S.phase='ancestral'
 S.choices=shuffle(starterTypes)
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
function face(id,fn=''){
 let live=fn.startsWith('selectGene('),c=card(id,live),h=['#ffb08c',unit()[1],'#dbc2ff'][c.fam]
 const dim=live&&blocked(c)
 const combo=live&&!dim&&(c.hits>1&&(S.rules.mouths||has(11)&&!S.struck)||c.hit&&(S.borrowedMass||S.kind===0&&S.power||S.rules.chain&&target().toxin)||c.block&&bossTrait('tide')||c.pulse&&S.power||c.spend&&S.power||c.id===31&&S.deck.length<=12||c.id===30&&S.spent.length||c.id===32&&S.energy>1)
 const family=[0,1,4,5,6,7,8,9,19,22,25,26].includes(c.id)?['Strike','Defense','Utility'][c.fam]:families[S.kind][c.fam]
 return `<button data-gene="${id}" data-tier="${c.tier.name}" class="card ${dim?'dim':combo?'combo':''}" style="--h:${h}" onclick="${fn}">
 <b>${c.cost}</b><em class="rarity"><i aria-hidden="true">${c.tier.symbol}</i> ${c.tier.name}</em>
 <strong>${c.name}</strong>${artwork(c.model,id)}
 <small>${family}${c.once?' · Once':''}</small><span>${c.text}</span></button>`
}
function tierCounts(ids){
 return '<div class="tier-counts">'+tiers.map(t=>{
   const count=ids.filter(id=>tierByGene.get(base(id))===t).length
   return `<span data-tier="${t.name}">${t.symbol} ${count} ${t.name}</span>`
 }).join('')+'</div>'
}
function hpbar(n,max){return `<div class="bar"><i style="width:${100*Math.max(0,n)/max}%"></i><strong>${n} / ${max}</strong></div>`}
function sessionMenu(){
 popup('Drift · Depth '+S.depth,'<p>Seed '+S.seed+' · '+zones[zone()]+' · Boss · '+foes[floorBoss()][0]+'</p><div class="journal">'+btn('Copy link','shareSeed(S)')+btn('Bestiary','bestiary()')+btn('History','historyView()')+btn('Guide','guide()')+btn('Save and exit','closeBox();choose(S.kind)')+'</div>')
}
function header(){return `<header><button class="session" onclick="sessionMenu()">☰ Menu</button><small>${zones[zone()]} · ${S.n}/50 <span class="apex-label">· ${foes[floorBoss()][0]}</span></small>${adaptationBar()}<div>${btn('Map','viewMap()')} ${btn('Vesicles · '+S.bag.length+'/'+capacity,'inventory()','bag')}　♥ ${Math.max(0,S.hp)}/${S.max}　◇ ${S.dna} DNA　${btn('Genome · '+S.deck.length,'deck()')}</div></header>`}
function closeBox(){hideTip();$('#modal').close()}
function popup(title,body){
 cancelAim();hideTip()
 let m=$('#modal');m.innerHTML=btn('×','closeBox()','close')+'<h2>'+title+'</h2>'+body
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
  const before=S.group.map(e=>({...e})),health=S.hp
  const {c}=resolveGene(i)
  settle()
  const changes=S.group.map((e,j)=>{
   const prev=before[j],damage=prev.eh-Math.max(0,e.eh)
   return [damage?'−'+damage+' HP':'',prev.shell>e.shell?'−'+(prev.shell-e.shell)+' shell':'',
    e.eh>0&&e.toxin!==prev.toxin?'Toxin '+e.toxin:'',e.eh<=0?'Kill':''].filter(Boolean).join(' · ')
  })
  const cost=health-S.hp,guard=S.guard
  if(S.hp>0)volley()
  return {changes,guard,cost,loss:Math.max(0,health-cost-S.hp),c}
 })
}
function cancelAim(){
 if(!picked)return
 picked=null
 root.classList.remove('aiming','targeting')
 for(const el of root.querySelectorAll('.raised')){el.classList.remove('raised');el.setAttribute('aria-pressed','false')}
 for(const el of root.querySelectorAll('.prediction'))el.textContent=''
 $('#trace')?.remove();$('#aim-note')?.remove()
 cancelAnimationFrame(arrowFrame);arrowFrame=0
}
function drawArrow(){
 arrowFrame=0
 const el=$('.raised'),path=$('#trace path')
 if(!el||!path||!pointer)return
 const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+5
 const [a,b]=pointer,dx=a-x,dy=b-y
 const bend=Math.min(105,Math.hypot(dx,dy)*.28)
 path.setAttribute('d','M'+x+' '+y+' Q'+(x+dx*.28)+' '+(y+dy*.68-bend)+' '+a+' '+b)
}
function moveArrow(){
 if(picked?.type==='enemy'&&!arrowFrame)arrowFrame=requestAnimationFrame(drawArrow)
}
function suggestTarget(i){
 if(!picked)return
 const p=picked.plans[i]||picked.plans[S.target]
 const note=$('#aim-note span')
 note.textContent=p.c.name+' · '+p.c.text+' · '+(picked.type==='enemy'?'Choose prey':'Tap arena to cast')+
  ' · Guard '+p.guard+(p.cost?' · '+(p.cost>0?'−':'+')+Math.abs(p.cost)+' HP':'')+' · Next volley −'+p.loss+' HP'
}
function selectGene(i){
 if(busy||S.phase!=='fight'||S.hand[i]==null)return
 const same=picked?.i===i
 cancelAim();hideTip()
 if(same)return
 const c=card(S.hand[i],true),error=blocked(c)
 if(error)return flash(error)
 const targeted=c.target==='enemy',el=document.querySelectorAll('.hand .card')[i]
 const plans={}
 picked={i,type:c.target,plans}
 root.classList.add('aiming')
 el.getAnimations().forEach(animation=>animation.cancel())
 el.classList.add('raised');el.setAttribute('aria-pressed','true')
 root.insertAdjacentHTML('beforeend','<div id="aim-note" role="status"><span></span>'+btn('Cancel','cancelAim()')+'</div>')
 if(targeted){
  root.classList.add('targeting')
  root.insertAdjacentHTML('beforeend','<svg id="trace" aria-hidden="true"><defs><marker id="arrowhead" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><polygon points="0 0,7 3.5,0 7,2 3.5" fill="#ffe8a9"/></marker></defs><path marker-end="url(#arrowhead)"/></svg>')
  moveArrow()
 }else plans[S.target]=forecastPlay(i,S.target)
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
 pointer=[e.clientX,e.clientY];moveArrow()
})
document.addEventListener('pointerdown',e=>{pointer=e.pointerType==='touch'?null:[e.clientX,e.clientY]})
document.addEventListener('pointerover',e=>{
 const foe=e.target.closest('.foe')
 if(picked?.type==='enemy'&&foe)suggestTarget(+foe.dataset.foe)
})
window.addEventListener('scroll',moveArrow,true)
window.addEventListener('resize',moveArrow)
function combatLog(){
 popup('Combat log','<div class="combatlog">'+S.log.slice().reverse().map(entry=>'<p>'+entry+'</p>').join('')+'</div>')
}
function battleView(){
 let [name,h,,stat]=unit()
 let buffs=[S.regen?'+'+S.regen+' '+stat+'/turn':'',S.fray?'Frayed · this turn':'',S.borrowedMass?'Mass +'+S.borrowedMass+' · this turn':'',S.borrowedLight?'Light '+S.borrowedLight:'',S.scars&&S.turn===1?'Borrowed heart':'',S.armor?'+'+S.armor+' Guard/turn':'',has(11)&&!S.struck?'Double strike':''].filter(Boolean)
 const activeRules=[...new Set(S.banished.filter(id=>card(id).rule))]
 const rareBuffs=activeRules.map(id=>'✦ '+card(id).name).join(' · ')
 let total=0
 let lineup=alive().map(e=>{
   let i=S.group.indexOf(e),a=intent(0,e),id=e.id
   const poisonedOut=e.toxin>=e.eh
   if(!poisonedOut)total+=a.damage*a.hits
   let effects=[e.shell?'Shell '+e.shell+' (1t)':'',e.reflect?'Reflect '+e.reflect+' (1t)':'',e.rage?'Strength +'+e.rage:'',e.toxin?'Toxin '+e.toxin:''].filter(Boolean)
   return `<button class="foe ${i===S.target?'target':''}" data-foe="${i}" style="--h:${foeColor(id)}" onclick="if(!busy)clickFoe(${i})" title="${foes[id][3]+specialNote(id)}"><span class="prediction"></span>
    <div class="status"><strong>${poisonedOut?'Lethal Toxin':a.name}</strong><div>${poisonedOut?'Falls before acting':a.desc}</div></div>${enemy(id)}<h2>${foes[id][0]}</h2>${hpbar(e.eh,e.em)}
    <div class="sub">${effects.join(' · ')||(i===S.target?'◆ Target':'Select')}</div></button>`
 }).join('')
 const loss=trial(()=>{const hp=S.hp;volley();return hp-S.hp})
 const forecast=loss>=S.hp?'Lethal · −'+loss+' HP':loss?'−'+loss+' HP':total?'Fully guarded':'No HP loss'
 return `<div class="arena size${alive().length}"><div class="hero" style="--h:${h}"><button class="status" onclick="guide()">${stat} ${S.power}${S.kind===0?' · this turn':''}　·　Guard ${S.guard}</button>
 ${cell(S.kind,h)}<h2>${name}</h2>${hpbar(S.hp,S.max)}<div class="sub">${buffs.join(' · ')||' '}</div>
 ${rareBuffs?btn(rareBuffs,"deck('banished')",'rule-list'):''}</div>
 <div class="turn"><small>Turn ${S.turn}</small><div aria-live="polite"><strong class="incoming">${total} incoming</strong><div class="forecast ${loss?'danger':''}">${forecast}</div></div><div class="hint">${S.note||(S.group.length>1?'Select prey to aim.':'Play cards to feed and evolve.')}</div>${btn('Inspect prey','info()')}${btn('Log','combatLog()')}</div>
 <div class="lineup">${lineup}</div></div>
 <div class="rail"><strong>ϟ　${S.energy} Energy</strong><div>${btn('Draw '+S.pile.length,"deck('pile')")}${btn('Discard '+S.spent.length,"deck('spent')")}${S.banished.length?btn('Used '+S.banished.length,"deck('banished')"):''}</div>${btn('End turn　›','end()','gold')}</div>
 <div class="hand" style="--count:${Math.max(5,S.hand.length)}">${S.hand.map((id,i)=>face(id,'selectGene('+i+')')).join('')||btn('Draw a new hand　›','end()')}</div>`
}
function info(){
 const f=foes[target().id]
 popup(f[0],'<p>'+f[3]+specialNote(target().id)+'</p>'+target().moves.map((_,i)=>{let m=intent(i);return '<p><strong>'+(i?'Turn '+(S.turn+i):'Now')+'　'+m.name+'</strong>　'+m.desc+'</p>'}).join('')+'<p>Current strength shown. Shell absorbs hits for one turn. Reflect returns damage per hit. Drain heals for HP lost. Strength adds to every subsequent hit.</p>')
}
function render(){
 cancelAim();hideTip()
 if(S.phase!=='fight')clearEffects()
 if(['lost','won'].includes(S.phase)){
   try{localStorage.removeItem(key)}catch{}
   let win=S.phase==='won'
   recordRun(S,win?'Victory':'Defeat')
   panel(`<small>${win?'The Rift is still':'The current takes you'}</small><h1>${win?'Life prevails':'Dissolved'}</h1><p>${unit()[0]}　·　${S.defeated} prey consumed　·　Node ${S.n} / 50　·　${S.traits.length} traits</p>`+btn('New drift','choose()','gold')+btn('Drift history','historyView()')+btn('Copy seed '+S.seed,'shareSeed(S)'));return
 }
 save()
 let ui=header()
 if(S.phase==='fight')ui+=battleView()
 if(S.phase==='map')ui+=mapView()
 if(S.phase==='find')ui+=eventView()
 if(S.phase==='camp')ui+=campView()
 if(S.phase==='shop')ui+=shopView()
 if(S.phase==='reward')ui+=`<small>${S.group?.length>1?S.group.length+" prey":foes[S.id][0]} consumed　·　+${S.gain} DNA　·　+${S.food} HP</small><h2 class="big">Choose a gene</h2>${sampleReward()}<div class="hand loot">${S.choices.map((id,i)=>face(id,'next('+i+')')).join('')}</div>`+btn('Skip gene and heal 4','next(-1)')+(S.rank!=='Hunt'?'<small>Next · '+(S.rank==='Boss'?'Boss':'Elite')+' adaptation</small>':'')
 if(S.phase==='ancestral')ui+=`<small>Rare discovery　·　Ancestral Pool</small><h2 class="big">Recover a starter gene</h2><div class="hand">${S.choices.map((id,i)=>face(id,'reclaim('+i+')')).join('')}</div>`+btn('Leave the pool','reclaim(-1)')
 if(S.phase==='archive')ui+='<small>Rare discovery</small><h2 class="big">Choose a rare gene</h2><div class="hand loot">'+S.choices.map((id,i)=>face(id,'reclaim('+i+')')).join('')+'</div>'+btn('Leave','reclaim(-1)')
 if(S.phase==='evolve')ui+=adaptationView()
 panel(ui)
}

function oddsTable(){
 const meter=S?.rareMeter??cache()?.rareMeter??rareStart
 return `<table class="odds"><caption>Next reward · Rare meter ${meter}%</caption>
 <thead><tr><th>Fight</th>${tiers.map(t=>`<th data-tier="${t.name}">${t.symbol} ${t.name}</th>`).join('')}</tr></thead>
 <tbody>${['Hunt','Elite','Boss'].map(rank=>`<tr><th>${rank}</th>${rewardOdds(rank,meter).map(n=>'<td>'+n+'%</td>').join('')}</tr>`).join('')}</tbody></table>`
}
function guide(){
 popup('Field guide',`
 <p>Select a gene, then tap its prey. Tap anywhere in the arena for self and area effects. Tap the selected gene again or use Escape or right-click to cancel. A gold spark marks a current synergy. Select prey without a gene to inspect it, target a vesicle or choose whose Toxin to spend.</p>
 <p><strong>Guard</strong> absorbs incoming damage for one turn. Ending a turn discards your hand, resolves the enemy’s move and deals a fresh hand. Cards marked Once return next fight.</p>
 <p><strong>Amoeba</strong> gains 1 damage per hit per Mass. All Mass expires at End Turn. Play Absorb before Split Fang.</p>
 <p><strong>Euglena</strong> gains 1 extra energy each turn for every 3 Light stored. Use Solar Flare to turn that Light into damage.</p>
 <p><strong>Stentor</strong> deals Toxin damage through shell before the enemy moves. Trigger Toxin with Bloom or double it with Red Tide. Light and Toxin reset after each fight.</p>
 <p>Swipe across a long hand or a map on mobile. The first two battles on every floor use the easy pool. The four bosses guard nodes 12, 24, 37 and 50. A rare discovery grants a choice of rare genes. An Echo on the last floor offers a Shallows boss for elite rewards.</p>
 <p>Follow connected nodes on the map. The contents of battles and events stay hidden until you enter. At campfires, rest or enhance a card. Each path has at most six. Shops sell genes and vesicles for DNA. Prune at a shop or a Salt Filter. Ancestral Pools let you recover starter cards.</p>
 <p><strong>Vesicles</strong> are single-use items. Carry up to three and use them in battle for no energy. A battle has a 25% chance of offering one. Take it before you leave the gene reward.</p>
 <p><strong>Adaptations</strong> last for the whole drift. After picking or skipping your gene, an elite offers one adaptation. A regional boss offers three powerful boss adaptations, some with a cost. You may decline either reward. Review your adaptations in Genome. The fourth boss ends the drift.</p>
 <p><strong>Common</strong> genes cover your basic needs. <strong>Uncommon</strong> genes reward combinations. <strong>Rare</strong> genes can change how your organism fights. A + improves a card and keeps its rarity.</p>
 ${oddsTable()}
 <p>Each card rolls separately. The Rare meter starts at ${rareStart}% and rises ${rareStep} points after each fight that offers no Rare. Seeing a Rare resets the meter, even if you skip it.</p>
 <p>Elites add ${eliteRareBonus} points before the chance is limited to 0–100%. Boss rewards always offer three distinct Rares. Elite and boss rewards come upgraded.</p>
 <p>Use keys 1–9 to play cards, E to end your turn and G to open your genome. Use Menu to copy the seed link, review the bestiary or exit the drift. Your progress saves automatically on this device.</p>`)
}
function tools(){
 $('#tools').innerHTML=btn('?', 'guide()', 'info')+btn(muted?'Sound off':'Sound on','muted=!muted;tools();sound(620)')+btn(fast?'Speed 2×':'Speed 1×','fast=!fast;tools()')+btn(motion?'Motion on':'Motion off','motion=!motion;tools()')
 Object.assign(profile,{muted,fast,motion});saveProfile()
 document.body.classList.toggle('still',!motion)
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

const glossary={
 Mass:'Each stack adds 1 damage to every hit this turn. All Mass vanishes at End Turn.',
 Guard:'Absorbs 1 incoming damage per point, including reflected hits. Unused Guard expires after the enemy acts unless you have Magnetite.',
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
function showTip(el){
 if(!el||owner===el||picked||matchMedia("(pointer: coarse)").matches)return
 hideTip();owner=el
 let c=card(+el.dataset.gene),words=c.text+(c.once?' Once':'')
 if(c.hit&&S.kind===0)words+=' Mass'
 const terms=Object.keys(glossary).filter(k=>new RegExp('\\b'+k+'\\b','i').test(words))
 if(!terms.length&&!c.rule)return
 timer=setTimeout(()=>{
   if(!el.isConnected)return hideTip()
   let tip=document.createElement('div');tip.id='tip';tip.role='tooltip'
   tip.innerHTML=terms.map(k=>'<div><strong>'+k+'</strong>'+glossary[k]+'</div>').join('')
   if(c.rule)tip.innerHTML+='<div><strong>Ongoing effect</strong>Lasts until combat ends. Playing another copy stacks the effect.</div>'
   if(c.spend)tip.innerHTML+='<div><strong>Spend all</strong>Requires at least one stack. Uses '+(S.kind===2?'the selected prey’s Toxin':'your '+stack())+' to hit every enemy.</div>'
   if(c.hits>1)tip.innerHTML+='<div><strong>Flurry</strong>Each hit gets its own damage bonus and can trigger Reflect.</div>'
   el.setAttribute('aria-describedby','tip')
   ;(el.closest('dialog')||document.body).append(tip)
   let r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight
   let left=r.left+(r.width-w)/2,top=r.top-h-16
   if(top<8){top=r.top;left=r.right+16;if(left+w>innerWidth)left=r.left-w-16}
   tip.style.left=Math.max(8,Math.min(innerWidth-w-8,left))+'px'
   tip.style.top=Math.max(8,Math.min(innerHeight-h-8,top))+'px'
 },170)
}
for(let evt of ['pointerover','focusin'])document.addEventListener(evt,e=>showTip(e.target.closest?.('[data-gene]')))
for(let evt of ['pointerout','focusout'])document.addEventListener(evt,e=>{if(owner&&owner.contains(e.target)&&!owner.contains(e.relatedTarget))hideTip()})
document.addEventListener('scroll',hideTip,true)
document.addEventListener('pointerdown',hideTip,true)
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()})
window.addEventListener('resize',hideTip)
muted=profile.muted??false;motion=profile.motion??true;fast=profile.fast??false
tools()
choose(selected)
