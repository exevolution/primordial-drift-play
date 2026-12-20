// Adaptations are run-long rewards. Generate the offer once and save it,
// including the option to decline, before the player makes a selection.
function availableTraits(){
 return traits.map((_,i)=>i).filter(i=>i!==polyploidy&&!has(i))
}
function adaptationChoices(boss){
 if(boss)return shuffle(Object.keys(bossAdaptations).filter(k=>!bossTrait(k))).slice(0,3)
 return [shuffle(availableTraits())[0]??polyploidy]
}
function offerAdaptation(){
 S.phase='evolve'
 S.bossOffer=S.rank==='Boss'
 S.options=adaptationChoices(S.bossOffer)
 sound('power')
 render()
}
function gainTrait(i){
 S.traits.push(i)
 const hp=i===10?18:i===polyploidy?10:0
 S.max+=hp;heal(hp)
}
function adapt(i){
 if(S.phase!=='evolve'||busy)return
 if(i!==-1){
   if(!S.options.includes(i))return
   if(S.bossOffer){
     S.bossTraits.push(i)
     if(i==='furnace'){S.max=Math.max(1,S.max-22);S.hp=Math.min(S.hp,S.max)}
   }else{
     if(S.mutation)S.scars=(S.scars||0)+1
     gainTrait(i)
   }
 }
 delete S.mutation;delete S.options;delete S.bossOffer
 advance()
}
function adaptationView(){
 const boss=S.bossOffer
 const cards=S.options.map(i=>{
   const [name,desc,cost]=boss?bossAdaptations[i]:traits[i]
   const k=boss?Object.keys(bossAdaptations).indexOf(i):i
   return btn(artwork(k%7,k+41)+'<h2>'+name+'</h2><p>'+desc+'</p>'+
     (cost?'<div class="drawback">'+cost+'</div>':'')+'<small>Take adaptation</small>',
     boss?"adapt('"+i+"')":'adapt('+i+')','specimen adaptation'+(boss?' apex':''))
 }).join('')
 return `<small>${boss?'Boss':'Elite'} reward　·　Permanent until the end of this drift</small>
 <h2 class="big">${boss?'Choose a boss adaptation':'Elite adaptation'}</h2>
 <div class="species">${cards}</div>${btn('Skip adaptation','adapt(-1)')}`
}
function passives(){
 const descriptions=[...S.bossTraits.map(k=>bossAdaptations[k]),...S.traits.map(i=>traits[i])]
 return '<div class="passives">'+(S.scars?'<div class="drawback">Borrowed heart · −'+S.scars+' opening energy</div>':'')+descriptions.map(([name,text,down],i)=>
   '<div><strong>'+(i<S.bossTraits.length?'♛ ':'')+name+'</strong>　'+text+
   (down?' <span class="drawback">'+down+'</span>':'')+'</div>').join('')+'</div>'
}
function adaptationBar(){
 const owned=[...S.bossTraits,...S.traits]
 if(!owned.length)return ''
 const icons=owned.slice(0,5).map(key=>{
   const boss=typeof key==='string'
   const text=(boss?bossAdaptations[key]:traits[key]).join(' · ')
   const i=boss?Object.keys(bossAdaptations).indexOf(key):key
   const lobes=3+i%5
   const shape=Array.from({length:lobes},(_,j)=>
     `<ellipse cx="14" cy="7.8" rx="${2+i%3}" ry="5" transform="rotate(${360*j/lobes} 14 14)"/>`).join('')
   return `<span title="${text}" class="${boss?'apex':''}"><svg viewBox="0 0 28 28" aria-hidden="true">${shape}<circle cx="14" cy="14" r="3.2"/></svg></span>`
 }).join('')
 return `<button class="adaptations" aria-label="Inspect ${owned.length} adaptations" onclick="popup('Adaptations',passives())">${icons}${owned.length>5?'+'+(owned.length-5):''}</button>`
}

// Single-use vesicles are carried between encounters. The player decides
// which one to replace if a new specimen arrives when all slots are full.
const capacity=3
const vesicles=[
 ['Saline','Heal 16 HP.','#71ffd3',5,()=>heal(16)],
 ['Silicate','Gain 22 Guard.','#86ceff',1,()=>{gainGuard(22)}],
 ['ATP','Gain 2 energy.','#ffdc75',2,()=>{S.energy+=2}],
 ['Messenger','Draw 3 cards.','#e3a3ff',6,()=>take(3)],
 ['Enzyme','Gain 5 stacks of your class effect.','#ff9aff',4,()=>gainStacks(5)],
 ['Acid','Deal 28 damage to the selected prey, ignoring shell.','#ff9566',0,()=>{target().eh-=outgoing(28)}]
]
const randomVesicle=()=>Math.floor(rollRun()*vesicles.length)
function bubble(id){
 return '<i class="bubble" style="--fluid:'+vesicles[id][2]+'" aria-hidden="true"></i>'
}
function inventory(){
 const canUse=S.phase==='fight'&&!busy
 const slots=S.bag.map((id,i)=>{
   const [name,baseText]=vesicles[id]
   const text=!canUse?baseText:id===1?'Gain '+guardGain(22)+' Guard.':id===5?baseText.replace('28',outgoing(28)):baseText
   const locked=id===0&&S.hp===S.max||id===3&&(S.hand.length>=9||!S.pile.length&&!S.spent.length)
   return '<div class="slot">'+bubble(id)+'<section><h3>'+name+'</h3><p>'+text+'</p></section>'+
    (canUse?'<button class="gold" onclick="useVesicle('+i+')" '+(locked?'disabled':'')+'>Use</button>':'')+
    btn('Discard','discardVesicle('+i+')')+'</div>'
 }).join('')
 popup('Vesicles · '+S.bag.length+' / '+capacity,
   '<p>Use once during combat without spending energy. Find vesicles after battles, in events or at shops.</p>'+
   (slots||'<p>Your vesicle slots are empty.</p>'))
}
function discardVesicle(i){
 if(S.bag[i]==null||busy)return
 closeBox();S.bag.splice(i,1);render();inventory()
}
function useVesicle(i){
 if(S.phase!=='fight'||busy||S.bag[i]==null)return
 const id=S.bag[i],[name,,,model,apply]=vesicles[id]
 closeBox()
 S.bag.splice(i,1)
 apply();logEntry(name+' vesicle')
 effect(model,id===5?outgoing(28):0,id===5,id===5?'−'+outgoing(28):name)
 check()
}
function collectVesicle(replace=-1){
 if(S.sample==null||!['find','reward'].includes(S.phase))return
 if(S.bag.length<capacity)S.bag.push(S.sample)
 else if(replace<0){
   return popup('Replace a vesicle?', '<p>All slots are full. Choose a vesicle to give up for '+vesicles[S.sample][0]+'.</p>'+
     S.bag.map((id,i)=>btn(bubble(id)+vesicles[id][0],'collectVesicle('+i+')')).join(' '))
 }else{
   closeBox();S.bag[replace]=S.sample
 }
 S.sample=null;sound('select')
 if(S.phase==='find')advance();else render()
}
function sampleReward(){
 if(S.sample==null)return ''
 const [name,text]=vesicles[S.sample]
 return btn(bubble(S.sample)+name+' vesicle　·　'+text+'　<strong>'+(S.bag.length>=capacity?'Swap':'Take')+'</strong>','collectVesicle()','sample')
}

function newShop(){
 return {genes:geneChoices('Shop'),fluids:shuffle(vesicles.map((_,i)=>i)).slice(0,2),pruned:false}
}
const vesiclePrice=8
function priceOf(kind,index){
 if(kind==='fluids')return vesiclePrice
 const id=S.shop.genes[index]
 return id==null?0:[12,20,32][tiers.indexOf(genes[base(id)].tier)]
}
function purchase(kind,index){
 if(S.phase!=='shop'||busy)return
 const id=S.shop[kind][index],price=priceOf(kind,index)
 if(id==null||S.dna<price)return
 if(kind==='fluids'&&S.bag.length>=capacity)return inventory()
 S.dna-=price
 S.shop[kind][index]=null
 if(kind==='genes')S.deck.push(adaptedGene(id));else S.bag.push(id)
 sound('buy');render()
}
function shopView(){
 const {genes,fluids,pruned}=S.shop
 const buy=(kind,i)=>{
   const price=priceOf(kind,i)
   return '<button onclick="purchase(\''+kind+'\','+i+')" '+(S.dna<price?'disabled':'')+'>Buy · '+price+' DNA</button>'
 }
 const sold='<div class="sold">Sold</div>'
 return `<section><small>Shop　·　◇ ${S.dna} DNA</small><h2 class="big">The floating market</h2><p class="stock-caption">3 Attacks · 2 Skills · 1 Power</p></section>
 <div class="market"><div class="shelves">${genes.map((id,i)=>'<div class="stock">'+(id==null?'<div class="sold">'+shopSlots[i]+' · Sold</div>':face(adaptedGene(id))+buy('genes',i))+'</div>').join('')}</div>
 <div class="supplies">${fluids.map((id,i)=>id==null?sold:
   '<div class="slot">'+bubble(id)+'<section><h3>'+vesicles[id][0]+'</h3><p>'+vesicles[id][1]+'</p></section>'+buy('fluids',i)+'</div>').join('')}
 <div class="slot"><section><h3>Prune a gene</h3><p>Once per shop. Keep at least six cards.</p></section>
 <button onclick="refine('cut',10)" ${pruned||S.dna<10||S.deck.length<=6?'disabled':''}>${pruned?'Used':'Prune · 10 DNA'}</button></div></div></div>
 ${btn('Leave shop　›','advance()','gold')}`
}

function campView(){
 const amount=Math.ceil(S.max*.25)
 const rest=S.hp<S.max,upgrade=S.deck.some(canUpgrade)
 return `<section class="camp"><div class="campfire">${nodeIcon('camp')}</div>
 <small>Campfire　·　Choose one</small><h2 class="big">Thermal shelter</h2></section>
 <div class="services">
 <button onclick="restAtCamp()" ${rest?'':'disabled'}><h2>Rest</h2><p>${rest?'Heal '+amount+' HP · 25% of max HP':'Already at full health'}</p></button>
 <button onclick="refine('up',0)" ${upgrade?'':'disabled'}><h2>Enhance</h2><p>${upgrade?'Upgrade one card for free':'All genes upgraded'}</p></button>
 </div>${btn('Leave camp','advance()')}`
}
function restAtCamp(){
 if(S.phase!=='camp'||S.hp===S.max)return
 heal(Math.ceil(S.max*.25));advance()
}
const bloomPrice=18,membraneCost=8
const minimumDNA={4:bloomPrice,14:vesiclePrice}
const undertow={id:15,reward:28,outcomes:['reward','trait','remove','hurt','heal','curse']}
// The map is seeded before the player earns any DNA. Resolve the hidden
// event on entry, using free alternatives that need no extra random rolls.
function eventForRun(id){
 if(bargains[id]?.upgrade&&!S.bargain&&!S.deck.some(canUpgrade))return 3
 if(S.dna<(minimumDNA[id]??0))return 2 // Plasmid cache
 if(id===9&&S.max<=membraneCost)return 3 // Lipid spring
 if((id===5||id===11)&&S.deck.length<=6)return 3
 if(id===11&&S.deck.filter(canUpgrade).length<2)return 3
 return id
}
const discoveries=[
 ['Silica reef','A vesicle glints in a thicket of glass.'],
 ['Warm current','A drifting vesicle catches on your membrane.'],
 ['Plasmid cache','Bind free strands of genetic material.','Gain 21 DNA','S.dna+=21;advance()'],
 ['Lipid spring','Build a larger, tougher membrane.','+7 max HP · Heal 7','S.max+=7;heal(7);advance()'],
 ['Symbiotic bloom','Copy a strand of your genome.',`Duplicate · ${bloomPrice} DNA`,'refine(&quot;copy&quot;,bloomPrice)'],
 ['Salt filter','Dissolve an unwanted gene. Keep at least six.','Prune a card','refine(&quot;cut&quot;,0)'],
 ['Pollen raft','Harvest drifting grains from the surface.','Gain 14 DNA','S.dna+=14;advance()'],
 ['Ancestral Pool','Recover one of the five genes from your original deck.','Explore pool','ancestralPool()'],
 ['Pearl archive','Choose a rare gene for free.','Open archive','rareDiscovery()'],
 ['Thin membrane','Choose one of three rare genes.',`Trade ${membraneCost} max HP`,'rareDiscovery(membraneCost)'],
 ['Hunter’s wager','Fight an elite for its normal rewards and a guaranteed vesicle.','Accept challenge','challenge()'],
 ['Molting season','Remove a gene and enhance two random unenhanced genes. Keep at least six cards.','Sacrifice a gene','refine(&quot;sacrifice&quot;,0)'],
 ['Borrowed heart','Gain a permanent elite adaptation. Start every battle with 1 less energy on turn one.','Accept mutation','mutation()'],
 ['Echo of the Shallows','Face a Shallows boss at elite strength. Earn an elite gene offer and one elite adaptation.','Fight the echo','challenge()'],
 ['Wandering merchant','A trader surfaces between two currents.','Enter shop','eventShop()'],
 ['Undertow']
]
function challenge(){
 if(S.phase==='find'&&[10,13].includes(S.event))fight([S.challenger],{rank:'Elite'})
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
 S.max-=price;S.hp=Math.min(S.max,S.hp)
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
 return sample(Math.imul(S.seed^S.n,2654435761),availableTraits())[0]??polyploidy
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
 }else if(offer.dna)S.dna+=offer.dna
 else if(offer.hp){S.max+=offer.hp;heal(offer.hp)}
 result.curse=offer.cost??randomCurse()
 S.deck.push(result.curse)
 S.bargain=result
 sound(offer.trait?'power':'reward')
 render()
}
function bargainView(offer){
 const result=S.bargain,price=curseOf(result?.curse??offer.cost)
 let reward,detail
 if(offer.trait){
  const [name,text]=traits[result?.trait??offeredTrait()]
  reward=name;detail=text
 }else if(offer.upgrade){
  reward=result?card(result.gene).name:'Upgrade one gene'
  detail=result?'Upgraded in your deck.':'Choose a gene from your deck.'
 }else if(offer.dna){
  reward='+'+offer.dna+' DNA';detail='Spend at any shop.'
 }else{
  reward='+'+offer.hp+' max HP';detail='Heal '+offer.hp+' HP.'
 }
 const action=offer.upgrade?btn('Choose a gene','chooseBargainGene()','gold'):btn('Accept trade','acceptBargain()','gold')
 return `<section class="discovery bargain"><small>Event · ${zones[zone()]}</small>
 <h2 class="big">${offer.title}</h2>${artwork(offer.art,S.event)}
 <p role="status">${result?'Trade complete. The curse is now in your deck.':offer.story}</p>
 <div class="exchange">
 <div><small>${offer.trait?'Elite adaptation':result?'Received':'You gain'}</small><strong>${reward}</strong>${detail}</div>
 <div><small>${result?'Curse added':'Curse cost'}</small><strong>${price?price.name:'Random curse'}</strong>${price?price.text:btn('View all 10 · 10% each','curseLibrary()','inspect-curses')}</div>
 </div></section>`+
 (result?btn('Continue','advance()','gold'):action+btn('Leave event','advance()'))
}
// Resolve before the first render. The saved result also locks the removal
// choice until the player actually picks a gene.
function resolveUndertow(){
 if(S.phase!=='find'||S.event!==undertow.id||S.tideResult)return
 const outcomes=undertow.outcomes
 S.tideResult=outcomes[Math.floor(rollRun()*outcomes.length)]
 switch(S.tideResult){
  case 'reward':S.dna+=undertow.reward;break
  case 'trait':
   S.tideTrait=adaptationChoices(false)[0]
   gainTrait(S.tideTrait)
   break
  case 'remove':break
  case 'hurt':
   S.tideDamage=Math.ceil(S.max/10)
   loseHP(S.tideDamage)
   if(!S.hp)S.phase='lost'
   break
  case 'heal':S.hp=S.max;break
  case 'curse':
   S.tideCurse=randomCurse()
   S.deck.push(S.tideCurse)
   break
 }
 sound(!S.hp?'loss':({hurt:'impact',curse:'error',trait:'power',remove:'enter'})[S.tideResult]||'reward',S.tideDamage)
 render()
}
function tideView(head){
 const labels=['DNA','Adaptation','Remove gene','Damage','Full heal','Curse']
 const roll=undertow.outcomes.map((key,i)=>`<div ${S.tideResult===key?'aria-current="true"':''}>${labels[i]}</div>`).join('')
 const trait=traits[S.tideTrait],affliction=curseOf(S.tideCurse??curse.dead)
 const messages={
  reward:`You surfaced with ${undertow.reward} DNA.`,
  trait:trait&&`<strong>${trait[0]}</strong> · ${trait[1]}`,
  remove:'The current pulls a gene loose. Choose one to remove.',
  hurt:`The current tore your membrane. You lost ${S.tideDamage??8} HP.`,
  heal:`The warm water restored you to full health. ${S.hp} / ${S.max} HP.`,
  curse:`<strong>${affliction.name}</strong> entered your deck. ${affliction.text}`
 }
 const pending=S.tideResult==='remove'&&S.deck.length>1
 const message=S.tideResult==='remove'&&!pending?'Your last gene holds fast.':messages[S.tideResult]
 return head+`<small>Each outcome · 1 in 6</small><div class="tide-odds">${roll}</div>
 <p role="status">${message}</p></section>`+
 (pending?btn('Choose a gene',"refine('shed',0)",'gold'):btn('Continue','advance()','gold'))
}
function eventView(){
 if(bargains[S.event])return bargainView(bargains[S.event])
 const [title,desc,action,fn]=discoveries[S.event]
 const art=S.challenger!=null?enemy(S.challenger):artwork([1,5,2,4,6,3,5,1,1,5,0,4,3,0,2,7][S.event],S.event)
 const head=`<section class="discovery"><small>Event · ${zones[zone()]}</small>
 <h2 class="big">${title}</h2>${art}`
 if(S.event===undertow.id)return tideView(head)
 let details=''
 if(S.event===9)details=`<p>HP after trade · ${Math.min(S.hp,S.max-membraneCost)} / ${S.max-membraneCost}</p>`
 return head+`<p>${S.challenger!=null?foes[S.challenger][0]+' · ':''}${desc}</p>${details}</section>
 ${S.sample!=null?sampleReward():btn(action,fn,'gold')}${btn('Leave event','advance()')}`
}
