// Stable numeric IDs for v0.3 saves. Rules are added to the same combat
// counters as Powers, so previews, live play and reshuffles agree.
const traitInfo=traits.map((_,i)=>{
 const tier=[3,11,19,20,21].includes(i)?2:[1,2,4,6,7,8].includes(i)?1:0
 return {tier,kind:null,level:1,rules:{}}
})
function addTraits(kind,tier,rows){
 for(const [name,text,rules] of rows){
  traits.push([name,text])
  traitInfo.push({tier,kind,rules,level:kind==null?1:unlockLevel(kind,name)})
 }
}
addTraits(null,0,[
 ['Iron granules','Gain 3 Guard on each reshuffle.',{cycle:3}],
 ['Filter hairs','Draw a gene for each prey killed.',{killDraw:1}],
 ['Chalk scales','Gain 4 Guard per kill.',{killGuard:4}],
 ['Spare membrane','Gain 2 Guard per unused energy before prey attack.',{bankGuard:2}],
 ['Tail vane','Your third card each turn draws a gene.',{lateDraw:1}],
 ['Needle tips','Hits bypass 2 Guard.',{corrosion:2}],
 ['Float bladder','Gain 7 Guard on turn two.',{secondGuard:7}],
 ['Lipid droplet','Gain 1 energy on turn two.',{secondEnergy:1}],
 ['Brood sensor','Draw an extra gene each turn while facing several prey.',{crowdDraw:1}],
 ['Clear lens','Your first direct attack each turn deals +2 per hit.',{firstHit:2}],
 ['Mineral pores','Gain 2 Guard per zero-cost gene played.',{zeroGuard:2}],
 ['Feeding groove','Gain 4 Guard when you play a Power.',{powerGuard:4}],
 ['Shell ridges','Genes that grant Guard directly grant 1 more.',{blockBonus:1}],
 ['Thermal blanket','Resting at a Thermal Spring heals 9 extra HP.',{camp:9}],
 ['Sugar capsule','Exchange an unclaimed gene reward to heal 7 HP.',{exchange:7}]
])
addTraits(null,1,[
 ['Hunting eyes','Hits on weakened prey deal +3 damage.',{huntWeak:3}],
 ['Contractile Ring','Carry up to 1 unused energy into the next turn.',{reserve:1}],
 ['Blood sieve','Heal 2 HP per kill.',{killHeal:2}],
 ['Symmetric fins','Flurries hit one more time.',{mouths:1}],
 ['Vacuole lens','20% off all shop prices. Replace purchased merchandise in the same slot.',{}],
 ['Hardened bud','Begin elite and boss fights with 20 extra Guard.',{apexGuard:20}],
 ['Calcium knots','Gain 5 extra Guard on every reshuffle and 5 on turn two.',{cycle:5,secondGuard:5}],
 ['Pore channels','The first Skill you play each turn draws a gene.',{skillDraw:1}],
 ['Hooked teeth','Direct attacks costing 2 or more deal +4 per hit.',{heavyHit:4}],
 ['Acid mantle','Genes that apply Weak, Dampen, Sap or Expose grant 4 Guard once per play.',{debuffGuard:4}],
 ['Dawn spore','On turn three, gain 2 extra stacks and draw a gene.',{thirdStacks:2,thirdDraw:1}]
])
addTraits(null,2,[
 ['Dormant core','Gain 2 energy on turn two and on turn three.',{secondEnergy:2,thirdEnergy:2}],
 ['Phosphor veil','Draw a gene and gain 8 Guard per Power played.',{powerDraw:1,powerGuard:8}],
 ['Split nucleus','Copy the first reusable direct attack each turn into your hand.',{firstClone:1}],
 ['Ancient shell','Genes that grant Guard directly grant 4 more.',{blockBonus:4}]
])
const fangs=traits.length
addTraits(null,0,[
 ['Adaptive Fangs','Upgrade two random unupgraded Attacks now.',{}],
 ['Adaptive Cortex','Upgrade two random unupgraded Skills now.',{}]
])
addTraits(0,0,[
 ['Sticky foot','Gain 1 Mass on reshuffle.',{reshuffleMass:1}],
 ['Stiff gel','Gain 1 Guard per Mass gained after setup.',{gel:1}],
 ['Scab','Genes that cost HP grant 4 Guard.',{painGuard:4}]
])
addTraits(0,1,[
 ['Barbed skin','Create a Spine at the start of each turn.',{spawnTurn:1}],
 ['Clinging film','Preserve up to 2 Mass between turns.',{keepMass:2}]
])
addTraits(0,2,[['Colony mind','Gain 2 Mass after your first attack each turn.',{firstMass:2}]])
addTraits(1,0,[
 ['Sun cup','At 3+ Light gain 4 Guard each turn.',{litGuard:4}],
 ['Sunfleck','Gain 1 Light on reshuffle.',{cycleLight:1}],
 ['Slow lens','Delayed attacks deal 5 more damage.',{delayBoost:5}]
])
addTraits(1,1,[
 ['Fractal Membrane','The first time you deliberately discard a gene each turn, gain 5 Guard.',{fractal:5}],
 ['Dusk prism','At 6+ Light, hits deal 3 more damage.',{rayBoost:3}]
])
addTraits(1,2,[['Heliostat','Deal 1 damage per Light to all prey each turn.',{lightPulse:1}]])
addTraits(2,0,[
 ['Bitter coat','Gain 3 Guard when applying Toxin with a gene.',{toxinGuard:3}],
 ['Foul wake','Each reshuffle gives all prey 1 Toxin.',{cycleMist:1}],
 ['Numbing fringe','Genes that apply Weak add 1 extra Weak.',{weakBonus:1}]
])
addTraits(2,1,[
 ['Spore sac','Give each survivor 4 Toxin when prey dies.',{deathMist:4}],
 ['Paralytic sac','Prey with 8+ Toxin deal 3 less damage per hit.',{venomWeak:3}]
])
addTraits(2,2,[['Venom gland','Apply 1 extra Toxin with each application.',{toxinAmp:1}]])

// Boss keys remain strings, including the original seven. A reward belongs
// to the defeated boss, even when another species joined its formation.
const bossPools={},bossRules={},imprints={}
function bossPool(id,...rows){
 bossPools[id]=rows.map(row=>{
  if(typeof row==='string')return row
  const [key,name,up,rules,cost]=row
  bossAdaptations[key]=[name,up,cost].filter(Boolean)
  bossRules[key]=rules
  return key
 })
}
bossPool(30,'echo',
 ['gong','Bell pulse','Each third card in a turn grants 1 stack. The third also draws 2 genes.',{lateDraw:2,thirdMass:1,openDraw:-1},'Draw one fewer gene on turn one.'],
 ['chime','Silent chime','Start turn two with 3 extra energy and 2 extra draws.',{secondEnergy:3,secondDraw:2}])
bossPool(49,'hunger',
 ['gullet','Deep gullet','Heal 6 HP per kill.',{killHeal:6,openDraw:-1},'Draw one fewer gene on turn one.'],
 ['breach','Breach','Your first attack each turn deals +6 per hit.',{firstHit:6,blockBonus:-1},'Direct Guard grants drop by 1.'])
bossPool(50,'amber',
 ['rim','Opal rim','Gain 5 Guard for each unused energy and bank up to 2 energy.',{bankGuard:5,reserve:2}],
 ['spindle','Opal spindle','Draw 3 genes and gain 2 stacks on turn three. Gain 10 Guard on reshuffle.',{thirdDraw:3,thirdStacks:2,cycle:10}])
bossPool(31,
 ['fangs','Many maws','Flurries hit twice more.',{mouths:2,energyTax:1},'Lose 1 energy per turn.'],
 ['gulp','Endless throat','Gain 9 Guard, 3 HP and a draw per kill.',{killGuard:9,killHeal:3,killDraw:1}],
 ['tongue','Forked tongue','Copy the first reusable direct attack each turn. It and other direct attacks bypass 4 Guard.',{firstClone:1,corrosion:4}])
bossPool(51,'tide',
 ['nursery','Nursery tide','Gain 9 Guard per Power played and 5 Guard per zero-cost gene.',{powerGuard:9,zeroGuard:5}],
 ['brood','Brood pouch','Draw 2 extra genes per turn against groups. Start group fights with 15 Guard. Gain 1 stack every turn.',{crowdDraw:2,crowdGuard:15,regen:1}])
bossPool(52,
 ['harmony','Choral harmony','The first Skill each turn draws 2 genes. Gain 1 stack every turn.',{skillDraw:2,regen:1}],
 ['chorus','Rising chorus','Each third card in a turn grants 2 stacks. The third also draws 2 genes.',{thirdMass:2,lateDraw:2}],
 ['hush','Dissonance','Genes that apply Weak add 1 extra Weak. Each hit on weakened prey deals +5 damage.',{weakBonus:1,huntWeak:5}])
bossPool(32,'glass',
 ['spire','Crystal spire','Gain 5 extra Guard per direct Guard grant and 12 Guard on reshuffle.',{blockBonus:5,cycle:12,openDraw:-2},'Draw 2 fewer genes on turn one.'],
 ['vault','Salt vault','Start elite and boss fights with 40 Guard. Heal 4 HP per kill.',{apexGuard:40,killHeal:4}])
bossPool(33,'furnace','fusion',
 ['vent','Steam vent','Gain 4 extra energy on turn two and 4 extra stacks on turn three.',{secondEnergy:4,thirdStacks:4}])
bossPool(53,
 ['needle','Obsidian needles','Direct hits bypass 20 Guard. Flurries hit once more.',{corrosion:20,mouths:1}],
 ['cinder','Cinder barb','Attacks costing 2 or more deal +12 per hit. Bank up to 2 energy.',{heavyHit:12,reserve:2}],
 ['ash','Ash blanket','Gain 10 Guard per turn and draw a gene for each Power played.',{armor:10,powerDraw:1,openDraw:-1},'Draw one fewer gene on turn one.'])

// No fight follows the last node. The final trios are lasting cosmetic adaptations.
// A choice is kept per organism and recorded in the winning drift.
function imprintPool(id,rows){
 bossPool(id,...rows.map(([key,name,hue,color])=>{
  imprints[key]=hue
  return [key,name,'Grow a '+color+' halo around this organism on the selection screen.',{}]
 }))
}
imprintPool(34,[['moss','Moss mantle','#91ed88','moss green'],['dew','Dew shell','#70ffea','sea glass'],['lichen','Lichen bloom','#e7f58f','chartreuse']])
imprintPool(54,[['iris','Sunken iris','#bc8fff','violet'],['pupil','Midnight pupil','#679eff','sapphire'],['ray','Last glimmer','#ff8ced','rose']])
imprintPool(55,[['crown','Pale crown','#fff3c5','pearl'],['ruby','Regent’s seal','#ff655c','crimson'],['gilt','Golden train','#ffa852','golden']])

const lens=traits.findIndex(t=>t[0]==='Vacuole lens')
traitInfo[lens].tier=0
const member=traits.length
addTraits(null,3,[['Valued Member','50% off all shop prices, including purging.',{}]])
const pearlCache=traits.length
addTraits(null,3,[['Pearl Cache','Upon pickup, gain 5 card rewards',{}]])
const venomHelix=traits.length
addTraits(null,1,[['Venom Helix','Whenever you play a gene that applies a debuff, add 1 additional stack.',{}]])
// Keep legacy numeric slots intact, including Contractile Ring and Green Mirror.
const ringId=traitInfo.findIndex(t=>t.rules.reserve)
traitInfo[ringId].tier=3
addTraits(null,3,[
 ['Salvage Rights','Exchange a gene reward for 5 DNA instead of drafting.',{salvage:5}],
 ['Silt Sieve','The first time you Exhaust a gene each turn, draw 1.',{sieve:1}],
 ['Microfilter','Play unplayable Contaminations for 0 energy to Exhaust them. Held effects still apply.',{microfilter:1}],
 ['Symbiotic Bud','The first Power you play each combat costs 0 energy.',{bud:1}],
 ['Cracked Carapace','The first enemy attack to break your Guard each turn grants 2 Impulse.',{carapaceBreak:2}],
 ['Prismatic Lens','Draw 1 on your first Attack, first Skill and first Power each combat.',{prismatic:1}],
 ['Emergency Cyst','The first enemy attack each combat with at least 15 damage past Guard deals 8 less. Counts all hits together.',{cyst:8}],
 ['Dormant Egg','At the start of turn 5, gain 2 energy and draw 2.',{egg:2}],
 ['Reef Compass','Heal 6 HP when arriving at a Thermal Spring.',{compass:6}],
 ['Fracture Cilia','When an Attack breaks prey Guard, apply 1 Expose to that prey.',{fracture:1}],
 ['Memory Pearl','Choose one gene in your genome. It permanently gains Innate and Retain.',{memoryPearl:1}],
 ['Vacant Shell','Before the opening draw, Exhaust one random Basic Strike or Defend for this combat.',{vacant:1}],
 ['Prism Lattice','Draw 2 extra genes on the first reshuffle each combat.',{lattice:2}],
 ['Deep Archive','Boss gene rewards offer four distinct Rare genes.',{deepArchive:1}],
 ['Reactive Membrane','The first time a prey debuffs you each turn, apply 1 Weak to it.',{reactive:1}],
 ['Spore Furnace','The first time you Exhaust a Contamination each turn, apply 3 Toxin to all prey.',{sporeFurnace:3}],
 ['Bounty Marker','Start every Elite fight with 2 Strength. Earn 20 extra DNA for each Elite victory.',{bounty:1}]
])
addTraits(0,2,[['Chitin Shrapnel','Whenever you Exhaust a gene, deal 3 damage to a random living prey.',{shrapnel:3}]])
const memoryPearl=traitInfo.findIndex(t=>t.rules.memoryPearl)
const traitGrade=t=>t===3?'Shop exclusive':tiers[t].name
const origins=[
 ['Contractile core','Gain 1 Mass at the start of each turn.','Gain 2 Mass at the start of each turn.','<path d="M4 11Q2 2 12 6T24 12Q29 19 20 22T7 22Q1 20 4 11Z" fill="#58cbbc"/><circle cx="13" cy="14" r="5" fill="#133856"/>'],
 ['Solar stigma','Begin combat with 2 Light.','Begin combat with 2 Light. Every 2 current Light adds 1 damage per Attack hit.','<path d="M14 1l3 7 8-2-4 8 5 7-9-1-3 7-3-7-9 1 5-7-4-8 8 2Z" fill="#ffcf60"/><circle cx="14" cy="14" r="4" fill="#933c12"/>'],
 ['Venom pore','The first Toxin application each turn adds 1 extra Toxin.','The first Toxin application each turn adds 2 extra Toxin.','<path d="M14 2Q-5 23 14 26Q33 23 14 2Z" fill="#c587ff"/><path d="M9 16q-1 5 4 6" stroke="white" fill="none"/>']
]
function originRow(kind,level){
 const o=origins[kind]
 return '<article class="trait-row"><div>'+originArt(kind)+'</div><section><strong>'+o[0]+(level===2?'+':'')+'</strong> · '+cells[kind][0]+'<div>'+o[level]+'</div><small>'+(level===1?'Starting adaptation':'Floor 1 boss · Replaces '+o[0])+'</small></section></article>'
}
const originArt=kind=>'<svg viewBox="0 0 28 28" aria-hidden="true">'+origins[kind][3]+'</svg>'
// Saves without a timeline use the old boss-first display order. Match
// individual occurrences so that repeatable Polyploidy keeps its place.
function acquisitionOrder(run=S){
 const left=[...run.bossTraits,...run.traits],keys=run.origin?['origin']:[]
 for(const key of run.order||[]){
  const index=left.indexOf(key)
  if(index>=0)keys.push(...left.splice(index,1))
 }
 return keys.concat(left)
}
function acquire(key){
 S.order=acquisitionOrder().filter(k=>k!=='origin')
 S.order.push(key)
 ;(typeof key==='string'?S.bossTraits:S.traits).push(key)
}
function traitRules(){
 const rules={}
 for(const bonus of [...S.traits.map(i=>traitInfo[i].rules),...S.bossTraits.map(k=>bossRules[k])]){
  if(bonus)for(const [key,value] of Object.entries(bonus))rules[key]=(rules[key]||0)+value
 }
 return rules
}
// Numeric legacy adaptations and the original boss keys predate rule tables.
const intrinsic={
 0:{startStacks:2},1:{armor:3},2:{fullDraw:1},3:{extraEnergy:1},4:{attackBonus:2},
 7:{halveGuard:1},8:{chloroplast:1},9:{startGuard:12},
 11:{repeatFirstAttack:1},13:{openingEnergy:2},14:{openDraw:2},15:{thirdGuard:5},
 16:{lowGuard:6},17:{onceGuard:5},furnace:{extraEnergy:2},glass:{attackBonus:5,incoming:3},
 tide:{doubleGuard:1,fullDraw:-1},fusion:{regen:4,energyTax:1},echo:{fullDraw:1,extraEnergy:1},
 amber:{startGuard:18,carryGuard:10},hunger:{attackBonus:3,extraEnergy:1}
}
function trigger(handlers,trace=true){
 // Derive the passive remainder from the existing totals. This preserves
 // vesicles and in-flight legacy Powers that no longer have a catalog entry.
 const remaining={}
 for(const name in handlers)if(S.rules[name])remaining[name]=S.rules[name]
 function apply(rules,slot=-1,subtract=false){
  let flashed=false
  function mark(){
   if(slot<0||flashed||!trace)return
   flashed=true
   if(Array.isArray(trace)){trace.push(slot);return}
   emit('Adaptation',1,null,{slot})
  }
  for(const name in rules){
   const n=rules[name]
   if(!handlers[name]||!n)continue
   if(subtract)remaining[name]=(remaining[name]||0)-n
   handlers[name](n,mark)
  }
 }
 for(const [slot,key] of acquisitionOrder().entries()){
  if(key==='origin'){
   apply(S.kind===0?{regen:S.origin}:S.kind===1?{startStacks:2,solar:S.origin===2?1:0}:{firstVenom:S.origin},slot)
  }else if(intrinsic[key])apply(intrinsic[key],slot)
  else apply(typeof key==='string'?bossRules[key]:traitInfo[key].rules,slot,true)
 }
 let hasIncubate=false
 for(const id of activePowers()){
  const {rule,amount}=genes[base(id)].effects
  if(!handlers[rule])continue
  const n=Array.isArray(amount)?amount[+upgraded(id)]:amount
  if(remaining[rule]>=n)apply({[rule]:n},-1,true)
  if(rule==='incubate')hasIncubate=true
 }
 // Only Incubate supplies this rule. A saved +6 total must not roll another target after the +5 change.
 if(hasIncubate)delete remaining.incubate
 apply(remaining)
}
function onEffect(fn,enabled){
 if(arguments.length===1)enabled=true
 return (n,mark)=>{if(enabled){mark();fn(n)}}
}
function orderedGuard(n,trace){
 trigger({blockBonus:onEffect(x=>n+=x),doubleGuard:onEffect(()=>n*=2),dexterity:onEffect(x=>n+=x)},trace)
 return guardGain(Math.max(0,n-(S.scorched?3:0))*(S.fray?.5:1)*(S.corroded?.67:1))
}
function remainingGuard(){
 let guard=S.guard
 trigger({halveGuard:onEffect(()=>guard=Math.floor(guard/2),guard>0),carryGuard:onEffect(n=>guard=Math.min(n,guard),guard>0)})
 return has(7)||bossTrait('amber')?guard:0
}
function traitLabel(i){
 const {tier,kind}=traitInfo[i]
 return traitGrade(tier)+(kind===null?'':' · '+cells[kind][0])
}
const adaptationWeights=[50,35,15]
function availableTraits(rarity){
 const maxLevel=runLevel()
 return traitInfo.flatMap(({tier,kind,level},i)=>
  tier!==3&&(kind===null||kind===S.kind)&&(rarity==null||tier===rarity)&&
  level<=maxLevel&&!has(i)?[i]:[])
}
// Roll rarity separately from catalog size. Redistribute only when a tier
// is completely exhausted. A forced tier can never fall through to another.
function adaptationChoices(boss,rarity,random=rollRun,exclude=[]){
 if(boss){
  const pool=(bossPools[S.id]||[]).filter(k=>!bossTrait(k))
  if(S.origin===1&&zone()===0&&regions[0].bosses.includes(S.id)){
   pool.push('replace')
   while(pool.length>3)pool.splice(Math.floor(random()*pool.length),1)
  }
  return pool
 }
 const eligible=availableTraits(rarity).filter(id=>!exclude.includes(id))
 if(!eligible.length)return rarity==null||rarity===0?[polyploidy]:[]
 const pools=tiers.map((_,t)=>eligible.filter(i=>traitInfo[i].tier===t))
 const weights=pools.map((pool,t)=>pool.length?adaptationWeights[t]:0)
 let ticket=random()*weights.reduce((a,b)=>a+b,0)
 const pool=pools[weights.findIndex(w=>(ticket-=w)<0)]
 return [pool[Math.floor(random()*pool.length)]]
}
function offerAdaptation(rarity){
 S.phase='evolve'
 S.bossOffer=S.rank==='Boss'
 S.options=adaptationChoices(S.bossOffer,rarity)
 sound('power')
 render()
}
function gainTrait(i){
 acquire(i)
 if(i===fangs||i===fangs+1){
  const type=i===fangs?'Attack':'Skill'
  const slots=S.deck.flatMap((id,j)=>canUpgrade(id)&&geneOf(id).type===type?[j]:[])
  for(const j of shuffle(slots).slice(0,2))S.deck[j]+=upgradeOffset
 }
 const hp=i===10?18:i===polyploidy?10:0
 S.max+=hp;heal(hp)
}
function adapt(i){
 const reward=S.phase==='reward'&&S.rewards?.adaptation
 if(!reward&&S.phase!=='evolve'||busy)return
 if(reward&&i===-1)return closeBox()
 if(i!==-1){
   if(!S.options.includes(i))return
   if(i==='replace'){
     if(!S.bossOffer||zone()!==0||S.origin!==1)return
     S.origin=2
   }else if(S.bossOffer){
     acquire(i)
     if(imprints[i]){
      profile.imprints??={}
      profile.imprints[S.kind]=i
      saveProfile()
     }
     if(i==='furnace'){S.max=Math.max(1,S.max-22);loseHP(Math.max(0,S.hp-S.max))}
   }else{
     if(S.mutation)S.scars=(S.scars||0)+1
     gainTrait(i)
   }
 }
 delete S.mutation;delete S.options;delete S.bossOffer
 if(reward){
  closeBox();S.rewards.adaptation=false
  return afterReward()
 }
 finishNode()
}
function finishNode(){
 if(finalePending()){
  const pool=regions[3].bosses.filter(id=>id!==S.id)
  S.secondBoss=true
  return fight([pool[Math.floor(rollRun()*pool.length)]],{rank:'Boss'})
 }
 if(S.n===floorEnd(zone())&&S.rank==='Boss')heal(floorHeal())
 if(S.n===runLength(S)){S.phase='won';sound('win');return render()}
 advance()
}
function adaptationView(){
 const treasure=S.treasureDNA!=null
 const boss=S.bossOffer,final=boss&&S.n===runLength(S)
 const cards=S.options.map(i=>{
   if(i==='replace'){
    const [name,before,after]=origins[S.kind]
    return btn('<small>Replacement · Starting adaptation</small>'+originArt(S.kind)+'<h2>'+name+'+</h2><p>'+before+'</p><div>↓</div><p>'+after+'</p><small>Replace '+name+'</small>',"adapt('replace')",'specimen adaptation apex replacement')
   }
   const [name,desc,cost]=boss?bossAdaptations[i]:traits[i]
   const k=boss?Object.keys(bossAdaptations).indexOf(i):i
   const label=boss?(final?'Permanent halo':foes[S.id][0]):traitLabel(i)
   const badge='<small class="trait-tier" style="color:'+(imprints[i]||(!boss&&['#91e6dd','#a3bfff','#ffd97c'][traitInfo[i].tier])||'#ffd97c')+'">'+label+'</small>'
   return btn(badge+artwork(k%7,k+41)+'<h2>'+name+'</h2><p>'+keywordText(desc)+'</p>'+
     (cost?'<div class="drawback">'+cost+'</div>':'')+'<small>Take adaptation</small>',
     boss?"adapt('"+i+"')":'adapt('+i+')','specimen adaptation'+(boss?' apex':''))
 }).join('')
 return `<small>${treasure?'Treasure · '+(S.treasureDNA?'+'+S.treasureDNA+' DNA':'No bonus DNA'):final&&finalePending()?'One more boss · No floor healing yet':final?'Victory · Choose a cosmetic halo or keep your current one':(boss?'Boss':'Elite')+' reward · Lasts for this drift'}</small>
 <h2 class="big">${treasure?'Treasure adaptation':final?'A mark of the Rift':boss?'Choose a boss adaptation':'Elite adaptation'}</h2>
 <div class="species">${cards}</div>${btn(S.phase==='reward'?'Back':'Skip adaptation','adapt(-1)')}`
}
const stiffGel=traitInfo.findIndex(t=>t.rules.gel)
function adaptationDetails(i){
 const [name,text]=traits[i]
 if(i===11&&S.phase==='fight')return [name,text+(S.struck?' Used this turn.':' Ready.')]
 return i===8&&S.phase==='fight'?[name,text+' Progress '+(S.chloroplast||0)+'/10.']:traits[i]
}
// Same silhouettes in the store, Guide and combat strip.
const shopMarks={
 shrapnel:'M4 23 9 10 12 20ZM13 16 15 3 19 12ZM17 20 26 11 24 21Z',
 salvage:'M14 3v14m-5-5 5 5 5-5M4 15v8h20v-8M4 15h4m12 0h4',
 sieve:'M3 6h22l-5 12H8ZM9 6l2 12m8-12-2 12M6 11h16M14 21v4',
 microfilter:'M3 4h22L17 14v8l-6 3V14ZM7 8h14M11 12h6',
 bud:'M14 25V13M14 20Q1 20 3 7Q14 7 14 20M14 20Q27 20 25 7Q14 7 14 20M14 13Q6 7 14 2Q22 7 14 13',
 carapaceBreak:'M14 3 24 7V13Q23 21 14 25Q4 21 4 13V7ZM15 4l-4 8 6 1-6 9',
 prismatic:'M14 3 26 23H2ZM3 15l9-2 11 5M12 13l7 1M12 13l5-3',
 cyst:'M14 2Q28 9 24 19Q21 26 14 26Q7 26 4 19Q0 9 14 2ZM12 9h4v4h4v4h-4v4h-4v-4H8v-4h4Z',
 egg:'M14 2C7 2 2 17 7 23Q14 29 21 23C26 17 21 2 14 2ZM6 14l5-3 4 4 6-5',
 compass:'M14 2a12 12 0 1 0 .01 0M20 7l-4 9-9 5 5-10Z',
 fracture:'M4 24Q16 20 15 4M9 22 4 13m9 5-4-10m7 2 5-6m-7 12 10-5m-13 9 12-2',
 memoryPearl:'M14 3a11 11 0 1 0 .01 0M8 13Q9 7 15 7M14 13l3 3 4-3-4 7Z',
 vacant:'M14 25 3 12Q3 3 14 3Q25 3 25 12ZM14 24V4m0 20L8 6m6 18 6-18',
 lattice:'M14 2 26 14 14 26 2 14ZM8 8l12 12M20 8 8 20M14 2v24M2 14h24',
 deepArchive:'M3 5h9v8H3ZM16 5h9v8h-9ZM3 16h9v8H3ZM16 16h9v8h-9Z',
 reactive:'M14 3 24 7V13Q23 21 14 25Q4 21 4 13V7ZM9 15l5-6 5 6m-5-6v10',
 sporeFurnace:'M14 2Q13 11 6 10Q0 23 14 26Q28 23 22 10Q19 10 14 2ZM14 14Q6 23 14 24Q22 23 14 14Z',
 bounty:'M14 2l4 6 7 2-5 6v8l-6-3-6 3v-8l-5-6 7-2ZM14 10l3 4-3 3-3-3Z',
 reserve:'M14 3a11 11 0 1 0 .01 0M14 8a6 6 0 1 0 .01 0M3 14h5m12 0h5',
 fractal:'M14 2 25 22H3ZM14 22 8 12h12ZM8 12l6-2 6 2M5 18h6m6 0h6'
}
function traitIcon(key){
 const mark=shopMarks[Object.keys(traitInfo[key]?.rules||{})[0]]
 if(mark)return '<svg viewBox="0 0 28 28" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd" aria-hidden="true"><path d="'+mark+'"/></svg>'
 const boss=typeof key==='string'
   const i=boss?Object.keys(bossAdaptations).indexOf(key):key
   const lobes=3+i%5
   const shape=Array.from({length:lobes},(_,j)=>
     `<ellipse cx="14" cy="7.8" rx="${2+i%3}" ry="5" transform="rotate(${360*j/lobes} 14 14)"/>`).join('')
 return `<svg viewBox="0 0 28 28" aria-hidden="true">${shape}<circle cx="14" cy="14" r="3.2"/></svg>`
}
function traitRow(key,source=''){
 const boss=typeof key==='string'
 const [name,desc,down]=boss?bossAdaptations[key]:traits[key]
 const rules=(boss?bossRules[key]:traitInfo[key].rules)||{}
 let counter=''
 if(!source&&S?.phase==='fight'){
  if(key===8)counter=(S.chloroplast||0)+'/10'
  else if(key===15||rules.thirdMass)counter=(S.used%3)+'/3'
  else if(rules.lateDraw)counter=Math.min(3,S.used)+'/3'
 }
 return `<article class="trait-row ${boss?'apex':''}"><div>${traitIcon(key)}<b>${counter}</b></div>
 <section><strong>${name}</strong> · ${boss?'Boss':traitLabel(key)}
 <div>${keywordText(desc)}</div>${down?'<div class="drawback">'+down+'</div>':''}
 ${source?'<small>'+source+'</small>':''}</section></article>`
}
function passives(){
 return '<div class="passives">'+(S.scars?'<div class="drawback">Borrowed heart · −'+S.scars+' opening energy</div>':'')+
 acquisitionOrder().map(key=>key==='origin'?originRow(S.kind,S.origin):traitRow(key)).join('')+'</div>'
}
function adaptationLibrary(){
 popup('Adaptation library',`<div class="filters">
 <select id="organism" aria-label="Organism"><option value="">All organisms</option>${cells.map(([name],i)=>'<option value="'+i+'">'+name+'</option>').join('')}</select>
 <select id="grade" aria-label="Rarity"><option value="">All rarities</option>${[...tiers.map(t=>t.name),'Starting','Shop exclusive','Boss'].map(t=>'<option>'+t+'</option>').join('')}</select>
 <input id="trait-search" aria-label="Search adaptations" placeholder="Search by name"></div><div id="trait-results"></div>`)
 function list(){
  const grade=$('#grade').value,kind=$('#organism').value,query=$('#trait-search').value.trim().toLowerCase()
  const rows=[]
  if(!grade||grade==='Starting')origins.forEach(([name],k)=>{
   if((!kind||+kind===k)&&name.toLowerCase().includes(query))rows.push(originRow(k,1),originRow(k,2))
  })
  for(const [key,info] of traitInfo.entries()){
   if(grade&&grade!==traitGrade(info.tier)||kind&&info.kind!=null&&info.kind!==+kind||!traits[key][0].toLowerCase().includes(query))continue
   const events=Object.values(encounters).filter(e=>e.choices.some(c=>c.trait===info.tier)).map(e=>e.title)
   rows.push(traitRow(key,info.tier===3?'Only available in shops':(info.kind!=null?'Level '+info.level+' · ':'')+'Shops, elite rewards, treasure, Undertow, Thorn Crown, Borrowed heart · '+events.join(', ')))
  }
  if(!grade||grade==='Boss')for(const [id,keys] of Object.entries(bossPools))for(const key of keys){
   if(bossAdaptations[key][0].toLowerCase().includes(query))rows.push(traitRow(key,'Defeat '+foes[id][0]+' · '+regions.find(r=>r.bosses.includes(+id)).name+(imprints[key]?' · Cosmetic halo':'')))
  }
  $('#trait-results').innerHTML='<p>'+rows.length+' adaptations</p>'+rows.join('')
 }
 for(const id of ['organism','grade','trait-search'])$('#'+id).oninput=list
 list()
}
let stripOffset=0
const stripOrder=keys=>[S.kind,S.origin,...keys].join(',')
const traitCounter=key=>S.phase!=='fight'?null:key===11?Number(!S.struck):key===8?S.chloroplast||0:key===15||traitInfo[key]?.rules.lateDraw?S.used%3:null
function adaptationBar(keys=acquisitionOrder()){
 if(!keys.length)return ''
 const icons=keys.map((key,i)=>{
  const boss=typeof key==='string'&&key!=='origin'
  const origin=origins[S.kind]
  const text=key==='origin'?origin[0]+(S.origin===2?'+':'')+' · '+origin[S.origin]:
   (boss?'Boss':traitLabel(key))+' · '+(boss?bossAdaptations[key]:adaptationDetails(key)).join(' · ')
  const count=traitCounter(key)
  return `<button class="adaptations ${boss?'apex':''}" data-slot="${i}" data-detail="${text}" aria-label="${text}" onclick="popup('Adaptations',passives())">${key==='origin'?originArt(S.kind):traitIcon(key)}${count!=null?'<b class="charge">'+count+'</b>':''}</button>`
 }).join('')
 return `<nav class="perk-strip" data-order="${stripOrder(keys)}" aria-label="Adaptations"><section>${icons}</section><aside><button aria-label="Earlier adaptations" onclick="moveStrip(-1)">‹</button><button aria-label="Later adaptations" onclick="moveStrip(1)">›</button></aside></nav>`
}
function updateStrip(header){
 const bar=header.querySelector('.perk-strip'),keys=acquisitionOrder()
 if(!bar&&!keys.length)return false
 if(bar?.dataset.order!==stripOrder(keys)){
  bar?.remove()
  header.insertAdjacentHTML('beforeend',adaptationBar(keys))
  return true
 }
 for(const [i,key] of keys.entries()){
  const count=traitCounter(key)
  if(count==null)continue
  const icon=bar.firstElementChild.children[i],label=icon.lastElementChild
  if(label.textContent===String(count))continue
  label.textContent=count
  if(key===8||key===11){
   icon.dataset.detail=traitLabel(key)+' · '+adaptationDetails(key).join(' · ')
   icon.setAttribute('aria-label',icon.dataset.detail)
  }
 }
 return false
}
const stripObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>fitStrip()):null
let watchedStrip
function fitStrip(){
 const bar=$('.perk-strip')
 if(watchedStrip!==bar){
  stripObserver?.disconnect()
  watchedStrip=bar
  if(bar)stripObserver?.observe(bar)
 }
 if(!bar?.firstElementChild)return
 const track=bar.firstElementChild,arrows=bar.lastElementChild
 // The bar and icon sizes are independent of arrow visibility. Measure once,
 // before changing the track, even when the strip has fractional-width icons.
 const width=bar.clientWidth,size=track.firstElementChild.getBoundingClientRect().width
 if(!width||!size||bar.lastWidth===width&&bar.lastSize===size)return
 bar.lastWidth=width;bar.lastSize=size
 arrows.hidden=track.children.length*size<=width+.5
 track.scrollTo({left:stripOffset,behavior:'instant'})
 stripOffset=track.scrollLeft
 track.destination=null
 track.onscroll=()=>{if(track.isConnected)stripOffset=track.scrollLeft}
 track.onwheel=track.onpointerdown=()=>{track.destination=null}
}
function moveStrip(dir){
 const track=$('.perk-strip section')
 const max=track.scrollWidth-track.clientWidth
 const left=Math.max(0,Math.min(max,(track.destination??track.scrollLeft)+dir*track.clientWidth))
 track.destination=left
 track.scrollTo({left,behavior:quietMotion()?'instant':'smooth'})
 stripOffset=track.scrollLeft
}
// One-off rewards and arrivals render a new scene outside the combat journal.
function glowRule(name){
 const slot=acquisitionOrder().findIndex(k=>traitInfo[k]?.rules[name])
 if(slot>=0)glowTrait(slot,()=>{})
}
function glowTrait(index,done){
 const icon=$('.perk-strip [data-slot="'+index+'"]')
 if(!icon?.animate||!motion||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return done()
 const track=icon.parentElement,x=icon.getBoundingClientRect().left-track.getBoundingClientRect().left
 if(x<0||x+icon.offsetWidth>track.clientWidth){
  track.destination=null
  track.scrollLeft+=x
 }
 const duration=fast?115:230
 icon.animate([{filter:'brightness(1)'},{filter:'brightness(2) drop-shadow(0 0 6px #ffdd80)'},{filter:'brightness(1)'}],{duration})
 setTimeout(done,duration)
}
if(!stripObserver)window.addEventListener('resize',fitStrip)

// Single-use vesicles are carried between encounters. The player decides
// whether to use or discard an existing vesicle before taking another.
const capacity=(run=S)=>run.depth>=4?2:3
// Keep the first six IDs stable for bags, event rewards and portable saves.
// Each row gives name, description, tint, effect art, action, tier, optional organism.
function dampen(foe,n){foe.dampen=(foe.dampen||0)+n;emit('Dampen',n,foe)}
function markPrey(foe,n){foe.tracer=(foe.tracer||0)+n;emit('Marked',n,foe)}
function fluidHit(foe,n){
 applyLoss(foe,n,'Lose HP',{source:'vesicle'})
}
function splash(n){for(const foe of alive())fluidHit(foe,n)}
const vesicles=[
 ['Saline','Heal 16 HP.','#71ffd3',5,()=>heal(16),1],
 ['Silicate','Gain 22 Guard.','#86ceff',1,()=>gainGuard(22),1],
 ['ATP','Gain 2 energy.','#ffdc75',2,()=>{S.energy+=2},1],
 ['Messenger','Draw 3 cards.','#e3a3ff',6,()=>take(3),0],
 ['Enzyme','Gain 5 stacks of your class effect.','#ff9aff',4,()=>gainStacks(5),1],
 ['Acid','Prey loses 28 HP.','#ff9566',0,()=>{fluidHit(target(),28)},1],
 // Common
 ['Brine','Heal 7 HP.','#64ecbe',5,()=>heal(7),0],
 ['Chalk','Gain 11 Guard.','#bbdeed',1,()=>gainGuard(11),0],
 ['Spark','Gain 1 energy.','#ffe083',2,()=>{S.energy++},0],
 ['Cytosol','Gain 2 stacks of your class effect.','#ef9aba',4,()=>gainStacks(2),0],
 ['Bile','Prey loses 13 HP.','#d4e673',0,()=>{fluidHit(target(),13)},0],
 ['Salt spray','All prey lose 6 HP.','#a4f0f8',0,()=>splash(6),0],
 ['Solvent','Remove all Guard and Reflect from every prey.','#bcf5cf',4,()=>{for(const f of alive())f.guard=f.reflect=0},0],
 ['Sedative','Apply 5 Dampen to one prey.','#bcacff',4,()=>dampen(target(),5),0],
 ['Tracer','Each card hit on selected prey deals 3 extra damage this turn.','#ffad71',0,()=>markPrey(target(),3),0],
 ['Reserve','Gain 2 extra energy next turn.','#f2c950',2,()=>{S.nextEnergy+=2},0],
 ['Sediment','Gain 15 Guard next turn.','#c5a5ff',1,()=>{S.nextGuard+=15},0],
 ['Relay','Draw 1 card now and 2 extra next turn.','#e1bbfd',6,()=>{take(1);S.nextDraw+=2},0],
 ['Flotation','Gain 6 Guard and draw 1 card.','#87bffd',1,()=>{gainGuard(6);take(1)},0],
 ['Coagulant','Heal 4 HP and gain 5 Guard.','#f48794',5,()=>{heal(4);if(S.phase==='fight')gainGuard(5)},0],
 ['Plankton','Gain 4 Guard per living prey.','#7eda9f',1,()=>gainGuard(4*alive().length),0],
 ['Thermal vent','Deal 16 damage to all prey at the start of your next turn.','#ff9976',0,()=>{queueDelay(16)},0],
 ['Pseudogel','Gain 3 Mass and 4 Guard.','#56f5d3',1,()=>{gainStacks(3);gainGuard(4)},0,0],
 ['Sun drop','Gain 2 Light and draw 1 card.','#ffd273',2,()=>{gainStacks(2);take(1)},0,1],
 ['Spore sac','Apply 2 Toxin to all prey.','#ed92fc',4,()=>mist(2),0,2],
 // Uncommon
 ['Riptide','All prey lose 14 HP. Gain 6 Guard.','#7cc2fc',0,()=>{splash(14);gainGuard(6)},1],
 ['Synapse','Gain 1 energy and draw 2 cards.','#ae98ff',6,()=>{S.energy++;take(2)},1],
 ['Stillwater','Apply 6 Dampen to all prey.','#a9dada',1,()=>alive().forEach(f=>dampen(f,6)),1],
 ['Dense core','Gain 4 Mass, then gain Guard equal to your Mass.','#56f5d3',1,()=>{gainStacks(4);gainGuard(S.power)},1,0],
 ['Solar lens','Gain 3 Light. Prey loses HP equal to twice your Light.','#ffd273',2,()=>{gainStacks(3);fluidHit(target(),2*S.power)},1,1],
 ['Toxic film','Apply 4 Toxin to selected prey, then gain Guard equal to its Toxin.','#ed92fc',4,()=>{gainStacks(4);gainGuard(target().toxin)},1,2],
 // Rare
 ['Deep spring','Heal 35% of maximum HP.','#63ffd1',5,()=>heal(Math.ceil(S.max*35/100)),2],
 ['Diamond bloom','Gain 24 Guard now and 18 Guard next turn.','#97caff',1,()=>{gainGuard(24);S.nextGuard+=18},2],
 ['Ion cascade','Gain 2 energy and draw 3 cards.','#fff277',2,()=>{S.energy+=2;take(3)},2],
 ['Abyssal shock','All prey lose 32 HP.','#ff907c',0,()=>splash(32),2],
 ['Pearl dust','Gain 4 additional Guard each turn starting next turn this combat.','#f9d6ff',1,()=>{S.rules.armor=(S.rules.armor||0)+4},2],
 ['Fault line','All prey lose Guard and Reflect and take 5 extra damage per card hit this turn.','#ffa373',0,()=>{for(const f of alive()){f.guard=f.reflect=0;markPrey(f,5)}},2],
 ['Colony burst','Gain 8 Mass and 1 energy. Draw 2 cards.','#56f5d3',4,()=>{gainStacks(8);S.energy++;take(2)},2,0],
 ['Helios','Gain 6 Light. All prey lose HP equal to your Light.','#ffd273',2,()=>{gainStacks(6);splash(S.power)},2,1],
 ['Black tide','Apply 6 Toxin to all prey. Trigger each prey’s Toxin once.','#ed92fc',4,()=>{mist(6);for(const f of alive())triggerToxin(f)},2,2]
]
function fluidLabel(id){
 const [,,,,,tier,kind]=vesicles[id]
 return tiers[tier].name+(kind==null?'':' · '+cells[kind][0])
}
function randomVesicle(exclude=[]){
 const ticket=rollRun(),tier=ticket<.65?0:ticket<.90?1:2
 const pool=vesicles.flatMap((v,i)=>v[5]===tier&&(v[6]==null||v[6]===S.kind)&&!exclude.includes(i)?[i]:[])
 return pool[Math.floor(rollRun()*pool.length)]
}
function bubble(id){
 return '<i class="bubble" style="--fluid:'+vesicles[id][2]+'" aria-hidden="true"></i>'
}
function vesiclesLocked(){
 if(S.phase!=='find')return false
 const event=encounters[S.event]
 return !!(event?.locksVesicles||event?.choices.some(c=>c.tradeVesicle!=null))
}
function fluidEffect(id){
 if(S.phase!=='fight')return id===19?'Heal 4 HP. Guard only applies in combat.':vesicles[id][1]
 if(id===1)return 'Gain '+guardGain(22)+' Guard.'
 return id===5?vesicles[id][1].replace('28',outgoing(28)):vesicles[id][1]
}
function vesicleBar(){
 const count=Math.max(capacity(),S.bag.length)
 const chance=S.event===10&&S.phase==='fight'?100:S.vesicleChance??30
 const slots=Array.from({length:count},(_,i)=>{
  const id=S.bag[i]
  if(id==null)return '<span class="vial-slot empty" role="img" aria-label="Empty vesicle slot" data-detail="Empty vesicle slot · Drop chance '+chance+'%"></span>'
  const detail=vesicles[id][0]+' · '+fluidEffect(id)
  return '<button class="vial-slot" data-detail="'+detail+'" aria-label="'+detail+'" aria-haspopup="dialog" onclick="openVesicle('+i+',this)">'+bubble(id)+'</button>'
 }).join('')
 return '<span class="vial-bar" role="group" aria-label="Vesicles · '+S.bag.length+' of '+count+'">'+slots+'<section class="vial-menu" role="dialog" popover></section></span>'
}
function openVesicle(i,anchor){
 const id=S.bag[i],menu=$('.vial-menu')
 if(id==null||!menu)return
 hideTip()
 const locked=vesiclesLocked(),name=vesicles[id][0]
 menu.setAttribute('aria-label',name)
 menu.innerHTML='<strong>'+name+'</strong> · '+fluidLabel(id)+'<p>'+fluidEffect(id)+'</p>'+
  (locked?'<p>Reserved for this event.</p>':'')+
  '<button class="gold" '+(canUseVesicle(id)?'':'disabled')+' onclick="askVial(false,'+i+')">Use</button>'+
  '<button '+(locked?'disabled':'')+' onclick="askVial(true,'+i+')">Discard</button>'
 menu.showPopover()
 const r=anchor.getBoundingClientRect()
 menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,r.left+(r.width-menu.offsetWidth)/2))+'px'
 menu.style.top=Math.max(6,Math.min(innerHeight-menu.offsetHeight-6,r.bottom+6))+'px'
}
function refreshVesicleBar(){
 const bar=$('.vial-bar')
 if(bar?.isConnected)bar.outerHTML=vesicleBar()
}
function canUseVesicle(id){
 if(busy||resolving||endPending||id==null||vesiclesLocked())return false
 if(S.phase!=='fight')return [0,6,19,31].includes(id)&&S.hp>0&&!['won','lost','retired'].includes(S.phase)
 return !([0,6,31].includes(id)&&S.hp===S.max||id===3&&(S.hand.length>=handLimit||!S.pile.length&&!S.spent.length))
}
function vesicleSlots(){
 const combat=S.phase==='fight'
 const slots=S.bag.map((id,i)=>{
   const name=vesicles[id][0],text=fluidEffect(id)
   const usable=canUseVesicle(id)
   return '<div class="slot">'+bubble(id)+'<section><small>'+fluidLabel(id)+'</small><h3>'+name+'</h3><p>'+text+'</p></section>'+
    (usable||combat&&!busy?'<button class="gold" onclick="askVial(false,'+i+')" '+(usable?'':'disabled')+'>Use</button>':'')+
    btn('Discard','askVial(true,'+i+')')+'</div>'
 }).join('')
 return slots
}
function inventory(){
 const slots=vesicleSlots()
 popup('Vesicles · '+S.bag.length+' / '+capacity(),
   '<p>Healing vesicles can be used between fights, even at full HP. Other vesicles require combat. Combat drop chance · '+(S.event===10&&S.phase==='fight'?100:S.vesicleChance??30)+'%.</p>'+
   (slots||'<p>Your vesicle slots are empty.</p>'))
}
function askVial(drop,i,j=null){
 const id=S.bag[i]
 if(id==null||vesiclesLocked()||!drop&&!canUseVesicle(id))return
 $('.vial-menu')?.hidePopover?.()
 const targeted=!drop&&S.phase==='fight'&&([5,10,13,14,29,30].includes(id)||S.kind===2&&[4,9].includes(id))
 const name=vesicles[id][0],action=drop?'Discard':'Use'
 if(targeted&&j==null)return popup('Choose prey for '+name,S.group.map((e,k)=>e.eh?btn((k+1)+'. '+foes[e.id][0]+' · '+e.eh+' HP','askVial(false,'+i+','+k+')'):'').join('')+btn('Cancel','closeBox()'))
 popup(action+' '+name+'?', '<p>'+fluidEffect(id)+'</p>'+btn(action+' '+name+(targeted?' on '+foes[S.group[j].id][0]+' #'+(j+1):''),'commitVial('+[drop,i,id,j??-1].join(',')+')','gold')+btn('Cancel','closeBox()'))
}
function commitVial(drop,i,id,j){
 if(!$('#modal').open||S.bag[i]!==id||vesiclesLocked())return
 closeBox()
 if(drop)return discardVesicle(i)
 if(!canUseVesicle(id))return
 if(j>=0){if(!S.group[j]?.eh)return;aim(j)}
 useVesicle(i)
}
function discardVesicle(i){
 if(!Number.isInteger(i)||S.bag[i]==null||vesiclesLocked())return
 closeBox();S.bag.splice(i,1)
 if(busy||resolving||endPending)return refreshVesicleBar()
 render()
}
function useVesicle(i){
 const id=S.bag[i]
 if(!Number.isInteger(i)||!canUseVesicle(id))return
 const [name,,,model,apply]=vesicles[id]
 if(S.phase!=='fight'){
  apply()
  S.bag.splice(i,1)
  closeBox();sound('select');render()
  return
 }
 closeBox()
 S.bag.splice(i,1)
 refreshVesicleBar()
 journal=[]
 apply();settle();logEntry(name+' vesicle')
 const batch=journal;journal=null
 effect(model,0,false,name)
 busy=true
 present(batch,()=>{busy=false;check()})
}
function collectVesicle(){
 if(busy||S.sample==null||!['find','reward'].includes(S.phase)||vesiclesLocked())return
 if(S.bag.length<capacity())S.bag.push(S.sample)
 else{
  if(document.createElement){
   for(const el of document.querySelectorAll('.vial-bar,.sample .reward-line,[onclick="collectVesicle()"]')){
    el.classList.add('vial-full')
    clearTimeout(el.fullTimer)
    el.fullTimer=setTimeout(()=>el.classList.remove('vial-full'),1500)
    if(!quietMotion()&&!el.matches('.vial-bar'))el.animate([0,-5,5,-3,3,0].map(x=>({translate:x+'px 0'})),pace(420))
   }
   flash('Vesicle slots full · Use or discard one first')
  }
  return
 }
 S.sample=null;sound('select')
 if(S.phase==='find')advance();else afterReward()
}
function sampleReward(event=false){
 if(S.sample==null)return ''
 const [name,text]=vesicles[S.sample]
 const title=name+' · '+fluidLabel(S.sample)
 if(!event)return btn(bubble(S.sample)+'<span>'+title+'<span>'+text+'</span></span>','collectVesicle()','reward-line vial-reward')
 return '<div class="sample"><div>'+btn(bubble(S.sample)+title,'inspectSample()','reward-line')+'<p>'+text+'</p></div>'+btn('Choice: Take','collectVesicle()','gold')+'</div>'
}
function inspectSample(){
 if(S.sample==null)return
 const [name,text]=vesicles[S.sample]
 popup(name+' vesicle','<p>'+text+'</p>'+btn('Take','closeBox();collectVesicle()','gold')+btn('Cancel','closeBox()'))
}

const genePrices=[12,20,32]
const fluidPrices=[genePrices[0],(genePrices[0]+genePrices[1])/2,genePrices[1]]
const legacyVesiclePrice=8,priceUnit=5
function stockPrice(kind,id){
 if(id==null)return 0
 return kind==='fluids'?fluidPrices[vesicles[id][5]]:priceUnit*[7,9,11,8][traitInfo[id].tier]
}
const exclusiveChance=.5
function stockTrait(exclude,slot){
 if(slot===2){
  const pool=traitInfo.flatMap(({tier,kind},id)=>tier===3&&(kind==null||kind===S.kind)&&!has(id)&&!exclude.includes(id)?[id]:[])
  if(rollRun()<exclusiveChance&&pool.length)return pool[Math.floor(rollRun()*pool.length)]
 }
 return availableTraits().some(i=>!exclude.includes(i))?adaptationChoices(false,null,rollRun,exclude)[0]:null
}
function newShop(){
 const genes=geneChoices('Shop'),fluids=[],stock=[]
 for(let i=0;i<3;i++){
  fluids.push(randomVesicle(fluids))
  stock.push(stockTrait(stock,i))
 }
 const prices={traits:stock.map(id=>stockPrice('traits',id)),fluids:fluids.map(id=>stockPrice('fluids',id))}
 return {genes,fluids,traits:stock,prices,pruned:false,sale:Math.floor(rollRun()*genes.length),welcome:has(member)}
}
function shopPrice(n,sale=false){
 return Math.floor(n*(has(lens)?4:5)/(5*(has(member)?2:1)*(sale?2:1)))
}
function priceOf(kind,index,original=false){
 const id=S.shop[kind][index]
 if(id==null)return 0
 const n=kind==='genes'?genePrices[tiers.indexOf(genes[base(id)].tier)]:S.shop.prices?.[kind][index]??legacyVesiclePrice
 return shopPrice(n,!original&&kind==='genes'&&S.shop.sale===index)
}
// No money or stock moves until the instance choice is confirmed.
function chooseMemory(i){
 const m=S.shop?.memory
 if(!m||S.phase!=='shop'||!memoryEligible(S.deck[i]))return
 m.gene=i;save();memoryPicker()
}
function cancelMemory(){
 if(S?.phase==='shop'&&S.shop.memory){delete S.shop.memory;save()}
}
function memoryPicker(){
 const {slot,gene}=S.shop.memory
 const selected=gene!=null
 const body=selected?'<p>Gene '+(gene+1)+' · '+priceOf('traits',slot)+' DNA · '+(S.dna-priceOf('traits',slot))+' DNA left</p><div class="grid">'+face(S.deck[gene]+memoryOffset)+'</div>'+
  btn('Confirm purchase',"purchase('traits',"+slot+","+gene+")",'gold')+btn('Choose another','delete S.shop.memory.gene;save();memoryPicker()'):
  '<p>Choose one gene to keep Innate and Retain. You will pay on confirmation.</p><div class="grid">'+S.deck.map((id,i)=>memoryEligible(id)?face(id,'chooseMemory('+i+')'):'').join('')+'</div>'
 popup('Memory Pearl',body+btn('Cancel','closeBox()'))
 $('#modal').oncancel=cancelMemory
}
function purchase(kind,index,instance){
 if(S.phase!=='shop'||busy||S.shop.drafts)return
 const shop=S.shop,id=shop[kind][index],price=priceOf(kind,index)
 if(id==null||S.dna<price)return
 if(shop.memory&&(kind!=='traits'||index!==shop.memory.slot||id!==memoryPearl))return
 if(kind==='traits'&&id===memoryPearl){
  if(has(id)||!S.deck.some(memoryEligible))return
  if(instance==null){
   shop.memory={slot:index};save();memoryPicker();return
  }
  if(shop.memory?.gene!==instance||!memoryEligible(S.deck[instance]))return
  S.deck[instance]+=memoryOffset
  delete shop.memory
  closeBox()
 }
 if(kind==='fluids'&&S.bag.length>=capacity())return inventory()
 const sale=kind==='genes'&&shop.sale===index
 S.dna-=price
 if(kind==='genes'){
  S.deck.push(adaptedGene(id))
  if(shop.sale===index)shop.sale=null
 }else if(kind==='traits')gainTrait(id)
 else S.bag.push(id)
 let replacement=null
 if(has(lens)){
  const exclude=shop[kind]
  if(kind==='genes')replacement=geneChoices('Shop',shopSlots[index],exclude)[0]??null
  else{
   replacement=kind==='traits'?stockTrait(exclude,index):randomVesicle(exclude)
   if(shop.prices)shop.prices[kind][index]=stockPrice(kind,replacement)
  }
 }
 shop[kind][index]=replacement
 if(kind==='traits'&&id===pearlCache){
  shop.drafts=Array.from({length:5},()=>geneChoices('Shop',[null,null,null]).map(adaptedGene))
 }
 sound('buy');render()
 if(kind==='traits'&&id===memoryPearl)glowRule('memoryPearl')
 if(sale&&document.createElement)saleGreeting(index,replacement!=null)
}
function saleGreeting(index,restocked){
 const till=$('.till')
 if(!till)return
 const bubble=document.createElement('aside')
 bubble.className='sale-quip'
 bubble.setAttribute('role','status')
 bubble.innerHTML=crabArt+'<span>I only pinch the prices.</span>'
 till.append(bubble)
 const duration=fast?2400:3400
 if(!quietMotion()){
  const hidden={transform:'translateX(-110%)'},peek={transform:'translateX(0)'}
  bubble.animate([hidden,{...peek,offset:.14},{...peek,offset:.84},hidden],{duration,easing:'ease-in-out',fill:'forwards'})
  if(restocked){
   const card=document.querySelectorAll('.stock')[index]?.querySelector('.card')
   card?.animate([{opacity:.68,translate:'0 -5px',filter:'brightness(1.25)'},{opacity:1,translate:'0 0',filter:'none'}],{duration:duration*.25,delay:duration*.75,fill:'backwards'})
  }
 }
 setTimeout(()=>bubble.remove(),duration)
}
const crabArt=`<svg viewBox="0 0 112 74" aria-hidden="true" stroke="#fcb28b" stroke-width="3" stroke-linecap="round">
 <path d="M49 42L26 30M63 42L86 30M38 49L21 45L10 53M74 49L91 45L102 53M37 55L23 56L16 66M75 55L89 56L96 66M44 57L33 63L30 70M68 57L79 63L82 70" fill="none"/>
 <path d="M27 36Q37 29 26 14L21 23L9 12Q4 36 27 36M85 36Q75 29 86 14L91 23L103 12Q108 36 85 36" fill="#be5744"/>
 <ellipse cx="56" cy="46" rx="26" ry="16" fill="#e4764c"/>
 <path d="M45 37V24M67 37V24M51 48Q56 53 61 48" fill="none"/>
 <g fill="#0a1824"><circle cx="45" cy="23" r="6"/><circle cx="67" cy="23" r="6"/></g>
 <path d="M38 15L43 4H69L74 15Z" fill="#299c86" stroke="#b1efcc"/>
 </svg>`
function shopkeeper(){
 // Cosmetic seed only. Each merchant wears a different shell pattern.
 const sample=rng(S.seed^Math.imul(S.n,7919))
 const spots=Array.from({length:9},(_,i)=>{
  const x=34+5.5*i,y=40+sample()*4
  return `<circle cx="${x}" cy="${y}" r="${.6+sample()*1.2}"/>`
 }).join('')
 return crabArt.replace('#299c86',['#299c86','#7b549e','#345fbc'][Math.floor(sample()*3)])
  .replace('</svg>',`<g stroke="none" fill="#ffdaa2">${spots}
   <circle cx="44" cy="22" r="1.6"/><circle cx="66" cy="22" r="1.6"/>
   <path d="M56 5l4 4-4 4-4-4z"/></g></svg>`)
}
function welcomeMember(){
 if(!S.shop.welcome)return
 S.shop.welcome=false;save()
 if(!motion||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
 const shower=document.createElement('div')
 shower.className='shower'
 shower.innerHTML=Array.from({length:48},(_,i)=>'<i style="left:'+i*2.1+'%;animation-delay:'+i%7*.09+'s"></i>').join('')
 document.body.append(shower);setTimeout(()=>shower.remove(),2600)
}
function inspectStock(kind,i){
 const id=S.shop[kind][i]
 if(id==null)return
 const gene=kind==='genes'?card(adaptedGene(id)):null
 const [name,desc]=gene?[gene.name,gene.text]:(kind==='traits'?traits:vesicles)[id]
 const price=priceOf(kind,i),full=kind==='fluids'&&S.bag.length>=capacity()
 const unavailable=kind==='traits'&&id===memoryPearl&&!S.deck.some(memoryEligible)
 popup(name,`<small>${gene?gene.type:kind==='traits'?traitLabel(id):fluidLabel(id)} · ${price} DNA · ${S.dna>=price?S.dna-price+' DNA left':'Balance '+S.dna+' DNA'}</small>
 <p>${keywordText(desc)}</p>
 <div class="journal"><button class="gold" ${S.dna<price||full||unavailable?'disabled':''} onclick="if(this.closest('dialog')?.open&&S.shop.${kind}[${i}]===${id}){closeBox();purchase('${kind}',${i})}">${unavailable?'No eligible genes':full?'Vesicles full':S.dna<price?'Need '+(price-S.dna)+' DNA':kind==='traits'&&id===memoryPearl?'Choose a gene':'Confirm'}</button>
 ${btn('Cancel','closeBox()')}</div>`)
}
// Closing inventory only changes the view. Only the entrance can finish this node.
function leaveShop(fromInventory){
 if(S.phase!=='shop'||busy||!S.shop||S.shop.memory||S.shop.drafts||!!S.shop.open!==fromInventory)return
 if(!fromInventory)return advance()
 S.shop.open=false
 render()
}
function shopView(){
 const {genes,fluids,traits:stock=[],pruned,sale,open}=S.shop,fee=prunePrice()
 const buy=(kind,i)=>{
  const price=priceOf(kind,i),cut=kind==='genes'&&sale===i
  return `<button onclick="inspectStock('${kind}',${i})" ${S.dna<price?'disabled':''}>${cut?'<s>'+priceOf(kind,i,true)+'</s> ':''}${price} DNA</button>`
 }
 const soon='<div class="classless" aria-label="Classless gene coming soon">'+crabArt+'<strong>Coming soon!</strong></div>'
 const sold=(i=-1)=>{
  const quote=i<3?'I only pinch the prices.':i<5?'No refunds after mitosis.':'Mind the current.'
  const reveal=i>=0&&S.dna<legacyVesiclePrice&&i===genes.indexOf(null)
  return `<div class="sold ledger" tabindex="0" data-detail="${quote}" aria-label="Sold. ${quote}">${crabArt}Sold${reveal?'<em>“'+quote+'”</em>':''}</div>`
 }
 const goods=(kind,id,i)=>{
  if(id==null)return sold()
  const t=kind==='traits',[name,desc]=(t?traits:vesicles)[id]
  const price=priceOf(kind,i),detail=name+' · '+desc
  return `<div class="${t?'trait-stock':'fluid-stock'}"><button class="merch" data-detail="${detail}" aria-label="${detail} · ${price} DNA" onclick="inspectStock('${kind}',${i})">${t?traitIcon(id):bubble(id)}<span>${price} DNA</span></button></div>`
 }
 const cave=Array.from({length:26},(_,i)=>`<i style="left:${(i*37)%101}%;${i%2?'top':'bottom'}:-10%;width:${14+i%5}%;height:${17+(i*17)%28}%;transform:rotate(${i*23%60-30}deg)"></i>`).join('')
 return `<div class="grotto">${cave}</div>
 <div class="till">${has(member)?'<b>✦ VALUED MEMBER ✦</b>':'<strong>Shell Exchange</strong>'}<span>◇ ${S.dna} DNA</span>
 ${open?'':btn('Leave Shop','leaveShop(false)','gold exit-shop')}</div>
 ${!open?`<button class="keeper" onclick="S.shop.open=true;render()">${shopkeeper()}<strong>Browse Shop</strong></button>`:
 `<div class="market"><div class="shelves">${genes.map((id,i)=>`<div class="stock">${id==null?sold(i):face(adaptedGene(id),"inspectStock('genes',"+i+")")+buy('genes',i)+(sale===i?'<b>SALE!</b>':'')}</div>`).join('')}</div>
 <div class="countertop">
  ${soon}${soon}
  <div class="supplies">${fluids.map((id,i)=>goods('fluids',id,i)).join('')}${stock.map((id,i)=>goods('traits',id,i)).join('')}</div>
  <div class="prune-service">
   <button onclick="refine('cut',${fee})" ${serviceAllowed('cut',fee)?'':'disabled'}>${pileArt('purge')}<strong>${pruned?'Purged':'Purge'}</strong><span>${pruned?'Used':fee+' DNA'}</span></button>
   <button class="leave-shop" onclick="leaveShop(true)"><svg viewBox="0 0 48 30" aria-hidden="true"><path d="M4 26Q6 7 37 11L30 3M37 11L27 21" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>Leave Shop</button>
  </div>
 </div></div>`}`
}
function procession(){
 if(zone()!==1&&zone()!==2)return ''
 const fish=`<path d="M0 0Q14 -13 31 -2L39 -8L37 0L39 8L31 2Q14 13 0 0Z" fill="#8ef4e1"/><circle cx="8" cy="-1" r="2" fill="#122b44"/>`
 return `<div class="procession" aria-hidden="true"><svg viewBox="0 0 420 130">
 <g fill="#153754" stroke="#59b7c5" stroke-width="1.5">
 <path d="M132 50Q155 11 197 18L182 46M181 67Q216 58 245 26L240 59L260 85Q222 88 181 67Z"/>
 <path d="M67 70C67 19 144 7 203 63Q143 132 80 96L109 77Z"/>
 <path d="M128 77Q143 104 174 115Q150 112 120 93Z"/>
 <path d="M117 30C97 -6 48 6 44 40" fill="none" stroke="#8de4d8" stroke-width="3"/>
 </g>
 <path d="M72 72L80 85L85 74L89 82L95 76" fill="#b5f7db"/>
 <circle cx="98" cy="52" r="9" fill="#99ffea"/><circle cx="95" cy="52" r="6" fill="#041124"/>
 <g fill="#8ffadd"><circle cx="130" cy="55" r="2"/><circle cx="148" cy="58" r="3"/><circle cx="164" cy="62" r="4"/><circle cx="180" cy="63" r="2"/></g>
 <circle cx="44" cy="43" r="9" fill="#fcffba" style="filter:drop-shadow(0 0 9px #90ffd6)"/>
 <g transform="translate(283 40)">${fish}</g><g transform="translate(319 86) scale(.82)">${fish}</g>
 <g transform="translate(371 56) scale(.6)">${fish}</g>
 </svg></div>`
}
function campView(){
 const amount=Math.ceil(S.max*.25)+(traitRules().camp||0)
 const rest=S.hp<S.max,upgrade=S.deck.some(canUpgrade)
 return `${procession()}<section class="camp"><div class="spring-emblem">${nodeIcon('camp')}</div>
 <small>Rest site　·　Choose one</small><h2 class="big">Thermal Spring</h2></section>
 <div class="services">
 <button onclick="restAtCamp()" ${rest?'':'disabled'}><h2>Rest</h2><p>${rest?'Heal '+amount+' HP':'Already at full health'}</p></button>
 <button onclick="refine('up',0)" ${upgrade?'':'disabled'}><h2>Enhance</h2><p>${upgrade?'Upgrade one card for free':'No eligible genes'}</p></button>
 </div>${btn('Leave spring','advance()')}`
}
function restAtCamp(){
 if(S.phase!=='camp'||S.hp===S.max)return
 heal(Math.ceil(S.max*.25)+(traitRules().camp||0));advance()
}
const bloomPrice=18,membraneCost=8
const minimumDNA={4:bloomPrice,14:legacyVesiclePrice}
const undertow={id:15,reward:28,outcomes:['reward','trait','remove','hurt','heal','curse']}
// The map is seeded before the player earns any DNA. Resolve the hidden
// event on entry, using free alternatives that need no extra random rolls.
function eventForRun(id){
 if(encounters[id]&&encounters[id].choices.every((_,i)=>eventOption(i,id).blocked))return 3
 if(bargains[id]?.upgrade&&!S.bargain&&!S.deck.some(canUpgrade))return 3
 if(id===4&&!S.deck.some(canCopy))return 2
 if(S.dna<(minimumDNA[id]??0))return 2 // Plasmid cache
 if(id===9&&S.max<=membraneCost)return 3 // Lipid spring
 if((id===5||id===11)&&S.deck.length<=6)return 3
 if(id===11&&S.deck.filter(canUpgrade).length<2)return 3
 return id
}
const eventCost=text=>'<em class="event-cost">'+text+'</em>'
const discoveries=[
 ['Silica reef','A vesicle glints in a thicket of glass.'],
 ['Warm current','A drifting vesicle catches on your membrane.'],
 ['Plasmid cache','Bind free strands of genetic material.','Gain 21 DNA','S.dna+=dnaDrop(21);advance()'],
 ['Lipid spring','Build a larger, tougher membrane.','+7 max HP','S.max+=7;heal(7);advance()'],
 ['Symbiotic bloom','Copy a non-Basic gene for 18 DNA. Pay only when you confirm.',`Duplicate a gene · ${eventCost('Pay '+bloomPrice+' DNA')}`,'refine(&quot;copy&quot;,bloomPrice)'],
 ['Salt filter','Dissolve an unwanted gene. Keep at least six.','Prune a card','refine(&quot;cut&quot;,0)'],
 ['Pollen raft','Harvest drifting grains from the surface.','Gain 14 DNA','S.dna+=dnaDrop(14);advance()'],
 ['Ancestral Pool','Gain 7 max HP and choose a Basic gene to add.','Gain 7 max HP · '+eventCost('Add a Basic'),'ancestralPool()'],
 ['Pearl archive','Choose a rare gene for free.','Open archive','rareDiscovery()'],
 ['Thin membrane','Choose one of three rare genes.',`Choose a Rare gene · ${eventCost('Lose '+membraneCost+' max HP')}`,'rareDiscovery(membraneCost)'],
 ['Hunter’s wager','Fight an elite for its normal rewards and a guaranteed vesicle.','Accept challenge','challenge()'],
 ['Molting season','Enhance two random unenhanced genes in exchange for one gene. Keep at least six cards.','Enhance two · '+eventCost('Remove one gene'),'refine(&quot;sacrifice&quot;,0)'],
 ['Borrowed heart','Gain a permanent elite adaptation. Start every battle with 1 less energy on turn one.','Gain adaptation · '+eventCost('−1 Energy on turn one of every fight'),'mutation()'],
 ['Echo of the Shallows','Face a Shallows boss at elite strength. Earn an elite gene offer and one elite adaptation.','Fight the echo','challenge()'],
 ['Wandering merchant','A trader surfaces between two currents.','Enter shop','eventShop()'],
 ['Undertow']
]
function challenge(){
 if(busy||S.phase!=='find'||![10,13].includes(S.event))return
 const id=S.event===10?nextElite(S,zone(),true,S.challenger):S.challenger
 fight([id],{rank:'Elite'})
}
function eventShop(){
 if(S.phase!=='find'||S.event!==14||S.dna<minimumDNA[14])return
 S.shop=newShop();S.phase='shop';render()
}
function mutation(){
 if(S.phase!=='find'||S.event!==12)return
 S.mutation=true;S.rank='Elite';offerAdaptation()
}
function rareDiscovery(price=0){
 if(!['rare','find'].includes(S.phase)||S.max<=price)return
 S.max-=price;loseHP(Math.max(0,S.hp-S.max))
 S.choices=geneChoices('Archive');S.phase='archive';render()
}
const randomCurse=()=>curses[Math.floor(rollRun()*curses.length)].id
const bargains={
 16:{title:'Thorn Crown',art:6,trait:true,cost:curse.barbs,
  story:'A ring of living spines offers to fuse with your membrane.'},
 17:{title:'Glass Molt',art:1,upgrade:true,cost:curse.husk,
  story:'Slip free of your old shell. A fragment will follow you.'},
 18:{title:'Black Pearl',art:4,dna:42,
  story:'Strands of DNA shimmer under a layer of black nacre.'},
 19:{title:'Deep Reservoir',art:3,hp:16,
  story:'The warm spring teems with unfamiliar spores.'}
}
const bargainIds=Object.keys(bargains).map(Number)
// A preview should not change the next draw if the player walks away.
function offeredTrait(){
 return adaptationChoices(false,null,rng(Math.imul(S.seed^S.n,2654435761)))[0]
}
function chooseBargainGene(){
 if(busy||S.phase!=='find'||!bargains[S.event]?.upgrade||S.bargain)return
 popup('Choose a gene','<p>Select an upgraded gene to accept the trade and add Shed husk. Close to cancel.</p>'+
  '<div class="grid">'+S.deck.map((id,i)=>canUpgrade(id)?face(id+upgradeOffset,'acceptBargain('+i+')'):'').join('')+'</div>')
}
function acceptBargain(index){
 const offer=bargains[S.event]
 if(busy||S.phase!=='find'||!offer||S.bargain)return
 const result={}
 if(offer.upgrade){
  if(!Number.isInteger(index)||S.deck[index]==null||!canUpgrade(S.deck[index]))return
  closeBox()
  S.deck[index]+=upgradeOffset
  result.gene=S.deck[index]
 }else if(offer.trait){
  result.trait=offeredTrait()
  gainTrait(result.trait)
 }else if(offer.dna)S.dna+=dnaDrop(offer.dna)
 else if(offer.hp){S.max+=offer.hp;heal(offer.hp)}
 result.curse=offer.cost??randomCurse()
 S.deck.push(result.curse)
 S.bargain=result
 sound(offer.trait?'power':'reward')
 render()
}
// The same event frame holds illustrations, challengers and the live wheel.
function eventFrame(art,body,actions,variant=''){
 return `<article class="event-layout"><div class="event-visual">${art}</div>
 <div class="event-body"><section class="discovery ${variant}">${body}</section>${actions}</div></article>`
}
function eventChoice(label,action){return btn('Choice: '+label,action,'gold')}
function bargainView(offer){
 const result=S.bargain,price=curseOf(result?.curse??offer.cost)
 let reward,detail
 if(offer.trait){
  const id=result?.trait??offeredTrait(),[name,desc]=traits[id],text=traitLabel(id)+' · '+desc
  reward=name;detail=text
 }else if(offer.upgrade){
  reward=result?card(result.gene).name:'Upgrade one gene'
  detail=result?'Upgraded in your deck.':'Choose a gene from your deck.'
 }else if(offer.dna){
  reward='+'+dnaDrop(offer.dna)+' DNA';detail='Spend at any shop.'
 }else{
  reward='+'+offer.hp+' max HP';detail=''
 }
 const action=offer.upgrade?eventChoice('Choose a gene','chooseBargainGene()'):eventChoice('Accept trade','acceptBargain()')
 return eventFrame(artwork(offer.art,S.event),`<small>Event · ${zones[zone()]}</small>
 <h2 class="big">${offer.title}</h2>
 <p role="status">${result?'Trade complete. The curse is now in your deck.':offer.story}</p>
 <div class="exchange">
 <div><small>${offer.trait?'Elite adaptation':result?'Received':'You gain'}</small><strong>${reward}</strong>${keywordText(detail)}</div>
 <div class="event-cost"><small>${result?'Curse added':'Curse cost'}</small><strong>${price?price.name:'Random curse'}</strong>${price?price.text:btn('View all 10 · 10% each','curseLibrary()','inspect-curses')}</div>
 </div>`,result?eventChoice('Continue','advance()'):action+btn('Leave event','advance()'),'bargain')
}
// Resolve before the first render. The saved result also locks the removal
// choice until the player actually picks a gene.
function resolveUndertow(){
 if(S.phase!=='find'||S.event!==undertow.id||S.tideResult)return
 const spin=motion&&root.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const before=spin?header().replace('<header>','<header inert>'):''
 const outcomes=undertow.outcomes
 S.tideResult=outcomes[Math.floor(rollRun()*outcomes.length)]
 switch(S.tideResult){
  case 'reward':S.dna+=dnaDrop(undertow.reward);break
  case 'trait':
   S.tideTrait=adaptationChoices(false)[0]
   gainTrait(S.tideTrait)
   break
  case 'remove':break
  case 'hurt':
   S.tideDamage=Math.floor(S.max/10)
   loseHP(S.tideDamage)
   if(!S.hp)S.phase='lost'
   break
  case 'heal':S.hp=S.max;break
  case 'curse':
   S.tideCurse=randomCurse()
   S.deck.push(S.tideCurse)
   break
 }
 if(!spin){tideSound();if(!S.hp&&document.createElement){save();return panel(before+tideView())}return render()}
 // Commit even a lethal roll before showing the wheel. Resume always
 // goes directly to the result, with no second roll or reward.
 save()
 panel(before+tideView(true))
 spinTide(before)
}
function tideSound(){
 sound(!S.hp?'loss':({hurt:'impact',curse:'error',trait:'power',remove:'enter'})[S.tideResult]||'reward',S.tideDamage)
}
const tideLabels=['DNA','Adaptation','Remove gene','Damage','Full heal','Curse']
const tideColors=['#ffce75','#72f6d6','#95c5ff','#ff897e','#b2ef92','#e4a0ff']
const tideIcons=[
 'M6 2C6 12 18 12 18 22M18 2C18 12 6 12 6 22M7 5H17M7 19H17M10 9H14M10 15H14',
 'M12 22C12 10 3 16 3 6C10 6 12 10 12 14M12 16C12 6 17 4 21 3C21 13 18 15 12 16',
 'M5 3H19V21H5ZM9 12H15',
 'M14 2L4 14H11L10 22L20 9H13Z',
 'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
 'M12 2L21 8L18 19L12 22L6 19L3 8ZM8 10L10 13M16 10L14 13M12 16V17'
]
function tideAngle(){return -60*undertow.outcomes.indexOf(S.tideResult)}
function spinTide(before){
 const wheel=$('.tide-disc')
 const turn=1440+tideAngle()
 const timing={duration:fast?1450:2900,easing:'cubic-bezier(.16,.66,.22,1)',fill:'forwards'}
 const rotate=(el,angle)=>el.animate([{transform:'rotate(0deg)'},{transform:'rotate('+angle+'deg)'}],timing)
 // Counter-rotate the labels so they stay upright as the wheel slows.
 for(const label of wheel.querySelectorAll('.tide-label'))rotate(label,-turn)
 const spin=rotate(wheel,turn)
 spin.onfinish=()=>{
  if(!wheel.isConnected)return
  tideSound()
  if(S.hp)render()
  else panel(before+tideView())
  const result=$('.tide-odds')
  if(motion)result.classList.add('landed')

 }
}
function tideWheel(spinning){
 const angle=spinning?0:tideAngle()
 let slices='',labels=''
 undertow.outcomes.forEach((key,i)=>{
  const a=i*Math.PI/3,chosen=!spinning&&S.tideResult===key
  const color=tideColors[i]
  slices+=`<path transform="rotate(${60*i} 180 180)" d="M180 180L100 41.436A160 160 0 0 1 260 41.436Z" fill="${color}" class="${chosen?'winner':''}"/>`
  labels+=`<div class="tide-slot" style="left:${50+29*Math.sin(a)}%;top:${50-29*Math.cos(a)}%;color:${color}" ${chosen?'aria-current="true"':''}>
   <div class="tide-label" style="transform:rotate(${-angle}deg)"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${tideIcons[i]}"/></svg>${tideLabels[i]}</div></div>`
 })
 return `<div class="tide-odds">
  <div class="tide-disc" style="transform:rotate(${angle}deg)">
   <svg class="tide-ring" aria-hidden="true" viewBox="0 0 360 360">
    <circle cx="180" cy="180" r="173" fill="#072332" stroke="#639d9f"/>
    <circle cx="180" cy="180" r="167" fill="none" stroke="#a9dfdb" stroke-width="4" pathLength="60" stroke-dasharray=".13 .87"/>
    <g stroke="#98dedd" stroke-opacity=".5" stroke-width="1.5">${slices}</g>
   </svg>${labels}
  </div>
  <svg class="tide-hub" viewBox="0 0 64 64" aria-hidden="true">
   <circle cx="32" cy="32" r="30" fill="#082434" stroke="#e7c37e" stroke-width="2"/>
   <path d="M32 32c-5-10 12-13 14-1C50 51 16 56 12 33C7 5 49 2 54 30" fill="none" stroke="#83f7df" stroke-width="4" stroke-linecap="round"/>
  </svg><div class="tide-pointer"></div>
 </div>`
}
function tideView(spinning=false){
 const trait=traits[S.tideTrait],affliction=curseOf(S.tideCurse??curse.dead)
 const messages={
  reward:`You surfaced with ${dnaDrop(undertow.reward)} DNA.`,
  trait:trait&&`<strong>${trait[0]}</strong> · ${traitLabel(S.tideTrait)} · ${keywordText(trait[1])}`,
  remove:'The current pulls a gene loose. Choose one to remove.',
  hurt:`The current tore your membrane. You lost ${S.tideDamage??8} HP.`,
  heal:`The warm water restored you to full health. ${S.hp} / ${S.max} HP.`,
  curse:`<strong>${affliction.name}</strong> entered your deck. ${affliction.text}`
 }
 const pending=S.tideResult==='remove'&&S.deck.length>1
 const message=S.tideResult==='remove'&&!pending?'Your last gene holds fast.':messages[S.tideResult]
 const heading=spinning?'The current is turning…':tideLabels[undertow.outcomes.indexOf(S.tideResult)]
 return eventFrame(tideWheel(spinning),`<small>${zones[zone()]} · Each outcome 1 in 6</small>
 <h2 class="big">Undertow</h2>
 <div class="tide-outcome" role="status"><strong>${heading}</strong><p>${spinning?'':message}</p></div>`,
 spinning?'<button disabled class="tide-wait" aria-hidden="true">Choice: Continue</button>':
 pending&&S.hp?eventChoice('Choose a gene',"refine('shed',0)"):eventChoice('Continue',S.hp?'advance()':'render()'),'undertow')
}
// Legacy maps placed Pearl Archive separately. New maps roll the merchant independently.
const sharedEvents=[2,3,15]
const localEvents=[[0,4,6,7,17],[5,10,11,16],[1,9,14,18],[12,13,19]]
const encounters={}
function encounter(floor,title,story,...choices){
 const id=20+Object.keys(encounters).length
 localEvents[floor].push(id)
 encounters[id]={title,story,choices}
}
// Sunlit Shallows
encounter(0,'Tide glass','A wave leaves a strip of living glass. Its edge is still sharp.',
 {gene:'Attack',tier:0},{guard:16})
encounter(0,'The first raft','A raft of algae needs ballast. Ride it out or trade your place.',
 {heal:13},{dna:26,curse:curse.ballast})
encounter(0,'Pearly seam','Pale grains cling to a cracked shell. You can embed them in your skin.',
 {trait:0,dna:-9},{max:4})
encounter(0,'Low water','A rock pool is shrinking. Its last drop holds a dormant cell.',
 {heal:15,draw:1},{gene:'Skill',tier:1,hp:4})
encounter(0,'Mirror shoal','Two reflections move before you do. Which one do you follow?',
 {draw:3,energy:1},{gene:'Skill',tier:0,enhanced:true})
encounter(0,'Sand dollar','A sand dollar has left five delicate grooves in the silt.',
 {dna:15,heal:4},{trait:1,curse:curse.husk})
encounter(0,'Coral nursery','Young polyps offer shelter in exchange for a piece of your membrane.',
 {guard:24,draw:1},{max:-4,trait:1})
// Kelp Labyrinth
encounter(1,'Holdfast','Kelp roots have trapped a cache of lost spores.',
 {gene:'Power',tier:1,dna:-12},{draw:2,guard:10})
encounter(1,'The grazer','A blind grazer feeds on damaged strands. It sniffs at your genome.',
 {cleanse:true},{heal:14,dna:4})
encounter(1,'Air bells','A silver bubble pulls you up through the canopy.',
 {energy:2},{max:6,heal:5})
encounter(1,'Braided fronds','Two fronds wind around you. Only one can stay.',
 {gene:'Skill',tier:1},{gene:'Attack',tier:1,hp:5,enhanced:true})
encounter(1,'Frond market','A cleaner shrimp is bartering its collection of shells.',
 {trait:1,dna:-22},{guard:22})
encounter(1,'Green lantern','A colony offers to light your way if you carry its eggs.',
 {trait:2,curse:curse.crowding},{draw:2,guard:12})
encounter(1,'Drifting nest','The nest is abandoned. A few eggs are still warm.',
 {dna:19},{max:12,dna:-12})
encounter(1,'Rot garden','A bright fungus blooms on the sunless side of a blade.',
 {fluid:5},{trait:0})
// Thermal Vents
encounter(2,'Chimney forge','Black mineral smoke coats your feeding spines.',
 {gene:'Attack',tier:1,enhanced:true},{trait:1,hp:9})
encounter(2,'Brine lake','Cold brine runs beneath the boiling water.',
 {heal:23},{cleanse:true,dna:8})
encounter(2,'Sulfur well','A plume of sulfur burns through the weakest part of your shell.',
 {trait:2,max:-10},{guard:22,energy:1})
encounter(2,'Iron rain','Hot flakes drift down from a collapsing chimney.',
 {dna:36,hp:7},{fluid:1,heal:8})
encounter(2,'Pressure valve','A hollow stalk vibrates with trapped heat.',
 {energy:3},{gene:'Power',tier:1,enhanced:true,dna:-18})
encounter(2,'Ember reef','The reef still pulses with the heat of its last eruption.',
 {gene:'Attack',tier:2,curse:curse.brittle},{fluid:2})
encounter(2,'Spiral spring','A coil of scarlet microbes unwinds around you.',
 {max:8},{trait:0,dna:8})
encounter(2,'Pyrite mirror','The reflection in a slab of pyrite has a much thicker shell.',
 {gene:'Skill',tier:2,dna:-24},{heal:12,guard:18})
// Hadal Rift
encounter(3,'Whale fall','A vast skeleton shelters the last reef in the Rift.',
 {max:12},{trait:2,dna:-35})
encounter(3,'The last signal','Two distant lights blink a warning in different rhythms.',
 {draw:3,guard:24},{energy:3,draw:1})
encounter(3,'Hollow star','A star of pale tissue unfolds. Something inside is still feeding.',
 {trait:2,curse:curse.bleed},{heal:14,draw:2})
encounter(3,'Ink veil','A ribbon of ink hides your outline from the hunters below.',
 {cleanse:true,heal:8},{trait:1})
encounter(3,'Forgotten clutch','A clutch of eggs has survived under crushing pressure.',
 {gene:'Power',tier:2,hp:10},{gene:'Skill',tier:1,enhanced:true})
encounter(3,'Bone flute','A current through a hollow bone imitates a predator’s call.',
 {gene:'Attack',tier:2,enhanced:true,max:-6},{guard:15,draw:2})
encounter(3,'Midnight snow','A slow fall of dead plankton settles on your membrane.',
 {heal:32},{max:16,curse:curse.ballast})
encounter(3,'The toll keeper','A pale ribbon of muscle blocks the trench. It tastes your DNA.',
 {trait:1,dna:-15,heal:15},{guard:16,energy:1})
encounter(3,'Cradle of salt','Soft crystals grow between the segments of an ancient shell.',
 {gene:'Skill',tier:2},{trait:0,max:6})
encounter(0,'First impressions','A chalk wall holds the shape of your earliest membrane.',{basic:'Upgrade'},{basic:'Add',dna:30})
encounter(1,'Skin of salt','The salt draws an old pattern from your shell.',{basic:'Remove'},{basic:'Upgrade'})
encounter(2,'Fossil exchange','Trade a primitive strand for a new adaptation to the dark.',{basic:'Trade'},{basic:'Remove'})
encounter(3,'Origin spring','A warm eddy echoes your first division.',{basic:'Upgrade'},{basic:'Trade'})
const hiddenEvolution=20+Object.keys(encounters).length
const corruptedEvolution=hiddenEvolution+1
sharedEvents.push(hiddenEvolution,corruptedEvolution)
encounters[hiddenEvolution]={title:'Hidden Evolution',story:'A closed shell hides each adaptation. Choose a rarity or swim on.',choices:[24,34,44].map((price,trait)=>({trait,hidden:true,dna:-price}))}
encounters[corruptedEvolution]={title:'Corrupted Evolution',story:'Each adaptation carries a removable curse.',choices:[curse.husk,curse.brittle,curse.bleed].map((curse,trait)=>({trait,curse}))}
const eventPools=localEvents.map(ids=>[...ids,...sharedEvents])

// An offer has its own deterministic stream. Viewing, leaving or resuming
// the event cannot reroll it or spend any combat randomness.
function eventOption(index,event=S.event){
 const choice=encounters[event]?.choices[index]
 if(!choice)return
 const dna=dnaDrop(choice.dna||0)
 const {max=0,hp=0,heal:restore,fluid,cleanse,trait,gene,tier,enhanced,guard,energy,draw,curse}=choice
 const random=rng(Math.imul(S.seed^S.n,2654435761)^Math.imul(event,9173)^index)
 const parts=[],costs=[]
 let blocked='',detail='',id
 if(dna<0&&S.dna<-dna)blocked='Need '+(-dna)+' DNA'
 if(S.max+max<=0||S.hp<=hp)blocked='Not enough HP'
 // Reserve the bag so a trade's zero-based slot cannot shift before acceptance.
 if(choice.tradeVesicle!=null){
  const offered=S.bag[choice.tradeVesicle]
  if(offered==null)blocked='No vesicle to trade'
  else costs.push('Trade '+vesicles[offered][0])
 }
 if(fluid!=null&&choice.tradeVesicle==null&&S.bag.length>=capacity())blocked='Vesicles full'
 if(cleanse&&!S.deck.some(removableCurse))blocked='No curse'
 if(trait!=null){
  const pool=availableTraits(trait)
  id=pool[Math.floor(random()*pool.length)]
  if(id==null)blocked='No '+tiers[trait].name+' adaptations left'
  else if(choice.hidden)parts.push('Random '+traitGrade(trait)+' adaptation')
  else{parts.push(traitLabel(id)+' · '+traits[id][0]);detail=traits[id][1]}
 }
 if(choice.basic){
  const op=choice.basic
  const candidates=S.deck.filter(id=>geneOf(id).effects.basic&&(op!=='Upgrade'||canUpgrade(id)))
  const strand=candidates[Math.floor(random()*candidates.length)]
  if(op!=='Add'&&(strand==null||op==='Remove'&&S.deck.length<=1))blocked='No eligible Basic'
  id=op==='Add'?adaptedGene(Object.values(starters[S.kind])[Math.floor(random()*4)]):strand
  const labels=op==='Add'||op==='Trade'?costs:parts
  labels.push(op==='Add'?'Add 1 random Basic '+card(id).type+(upgraded(id)?' +':''):op+' Basic'+(id!=null?' · '+card(id).name:''))
  if(op==='Trade'){
   const pool=libraries[S.kind].filter(g=>g.level<=runLevel()&&g.tier===tiers[1])
   const result=adaptedGene(pool[Math.floor(random()*pool.length)].id)
   return {choice,blocked,id,result,title:'Receive 1 random Uncommon '+card(result).type+(upgraded(result)?' +':'')+' · '+eventCost(costs[0]),detail:''}
  }
 }
 if(gene){
  const pool=libraries[S.kind].filter(g=>g.level<=runLevel()&&g.tier===tiers[tier]&&g.type===gene&&!g.effects.starter&&!g.effects.generated)
  if(!pool.length)return {choice,blocked:"No eligible "+gene,title:gene,detail}
  const baseID=pool[Math.floor(random()*pool.length)].id
  id=enhanced?baseID+upgradeOffset:adaptedGene(baseID)
  const c=card(id)
  parts.push('1 random '+c.tier.name+' '+c.type+(upgraded(id)?' · Upgraded':''))
 }
 if(guard||energy||draw)parts.push('Next fight · '+[guard&&'+'+guard+' Guard',energy&&'+'+energy+' energy',draw&&'Draw '+draw+' extra'].filter(Boolean).join(', '))
 if(restore)parts.push('Heal '+restore)
 if(fluid!=null){parts.push(fluidLabel(fluid)+' · '+vesicles[fluid][0]+' vesicle');detail=vesicles[fluid][1]}
 if(cleanse)parts.push('Remove first curse'+(blocked?'':' · '+curseOf(S.deck.find(removableCurse)).name))
 if(max>0)parts.push('+'+max+' max HP')
 if(dna>0)parts.push('Gain '+dna+' DNA')
 if(max<0)costs.push('Lose '+(-max)+' max HP')
 if(dna<0)costs.push('Pay '+(-dna)+' DNA')
 if(hp)costs.push('Lose '+hp+' HP')
 if(curse){
  const affliction=curseOf(curse)
  costs.push('Add curse · '+affliction.name)
  detail+=(detail?'<br>':'')+'Curse · '+affliction.description
 }
 return {choice,blocked,id,title:[...parts,...costs.map(eventCost)].join(' · '),detail}
}
function chooseEvent(index){
 if(S.phase!=='find'||busy)return
 const option=eventOption(index)
 if(!option||option.blocked)return
 const {choice:c,id}=option
 if(c.trait!=null)gainTrait(id)
 if(c.basic){
  const slot=S.deck.indexOf(id)
  if(c.basic==='Add')S.deck.push(id)
  else if(c.basic==='Remove')S.deck.splice(slot,1)
  else S.deck[slot]=c.basic==='Upgrade'?id+upgradeOffset:option.result
 }
 if(c.gene)S.deck.push(id)
 if(c.cleanse)S.deck.splice(S.deck.findIndex(removableCurse),1)
 if(c.tradeVesicle!=null)S.bag.splice(c.tradeVesicle,1)
 if(c.fluid!=null)S.bag.push(c.fluid)
 if(c.curse)S.deck.push(c.curse)
 S.dna+=dnaDrop(c.dna||0)
 if(c.hp)loseHP(c.hp)
 S.max+=c.max||0
 heal(Math.max(0,c.max||0)+(c.heal||0))
 if(c.guard||c.energy||c.draw){
  S.prepared??={guard:0,energy:0,draw:0}
  for(const key of Object.keys(S.prepared))S.prepared[key]+=c[key]||0
 }
 advance()
 if(c.hidden&&document.createElement)popup('Adaptation gained',traitRow(id))
}
function encounterView({title,story,choices}){
 const actions=choices.map((_,i)=>{
  const {title,detail,blocked}=eventOption(i)
  return '<button onclick="chooseEvent('+i+')" '+(blocked?'disabled':'')+'><strong>Choice: '+title+'</strong><span>'+keywordText(blocked||detail)+'</span></button>'
 }).join('')
 return eventFrame(artwork(S.event%7,S.event),'<small>Event · '+zones[zone()]+'</small><h2 class="big">'+title+'</h2><p>'+story+'</p>',
  '<div class="event-actions">'+actions+'</div>'+btn('Leave event','advance()'))
}

function eventView(){
 if(S.event===undertow.id)return tideView()
 if(encounters[S.event])return encounterView(encounters[S.event])
 if(bargains[S.event])return bargainView(bargains[S.event])
 const [title,desc,action,fn]=discoveries[S.event]
 const art=S.challenger!=null?enemy(S.challenger):artwork([1,5,2,4,6,3,5,1,1,5,0,4,3,0,2,7][S.event],S.event)
 const head=`<small>Event · ${zones[zone()]}</small>
 <h2 class="big">${title}</h2>`
 let details=''
 if(S.event===9)details=`<p>HP after trade · ${Math.min(S.hp,S.max-membraneCost)} / ${S.max-membraneCost}</p>`
 return eventFrame(art,head+`<p>${S.challenger!=null?foes[S.challenger][0]+' · ':''}${desc}</p>${details}`,
 (S.sample!=null?sampleReward(true):S.event===4&&S.dna<bloomPrice?'<button disabled>Choice: Need 18 DNA</button>':
 eventChoice(action.replace(/Gain (\d+) DNA/,(_,n)=>'Gain '+dnaDrop(+n)+' DNA'),fn))+btn('Leave event','advance()'))
}
