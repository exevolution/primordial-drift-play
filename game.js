let S,selected=0,busy=false
const root=$('#game'), key='primordial-drift-v1', cache=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}},save=()=>{try{localStorage.setItem(key,JSON.stringify(S))}catch{}}
const panel=html=>{root.innerHTML=html;paint()}
const cell=(i,h)=>`<canvas class="cell" data-id="${i}" data-color="${h}"></canvas>`
const btn=(t,fn,cls='')=>`<button class="${cls}" onclick="${fn}">${t}</button>`
const unit=()=>cells[S.kind],zone=()=>Math.floor((S.n-1)/10)
function choose(i=0){
 selected=i;let run=cache()
 panel(`<section class="title"><div class="overline">✧　 A microscopic odyssey 　✧</div><h1>Primordial Drift</h1><div class="label">Choose your organism</div></section>
 <div class="species">${cells.map(([name,h,f,stat,desc],k)=>`<button class="specimen ${i==k?'active':''}" style="--h:${h}" onclick="choose(${k})"><div class="halo">${cell(k,h)}</div><h2>${name}</h2><small>${f}</small><p>${desc}</p></button>`).join('')}</div>
 <footer>${btn(run?'New drift':'Begin drift　➝','begin()','gold')}${run?btn('Resume · '+cells[run.kind][0]+' · '+run.n+'/50','resume()','gold'):''}</footer>`)
}
function resume(){
 S=cache()
 if(!S)return choose()
 if(!S.version){
    if(S.kind===0)S.power=0
    S.version=2
    if(S.phase==='fight'){
      S.id=S.n%10?S.id:30+zone()
      Object.assign(S,battleDefaults(),{moves:localEncounter(S.id,S.n).moves})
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
 S.version=5
 S.waters??=buildMap(S)
 render()
}
function shuffle(cards){let a=cards.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
async function begin(confirmed=false){
 if(busy)return
 if(cache()&&!confirmed)return popup('Start a new drift?',`<p>Your saved run will be replaced.</p>${btn('Keep run','closeBox()')}${btn('Start new run','closeBox();begin(true)','gold')}`)
 busy=true;sound(430)
 let seed=Math.floor(Math.random()*2e9),R=rng(seed)
 let route=await native('ocean?seed='+seed)
 route ||= Array.from({length:50},(_,i)=>{
  let a=Math.floor(R()*6)
  return [i%10===9?9:i%10===8?4:i%10===4?3:[2,6].includes(i%10)?2:1,a,(a+1+Math.floor(R()*5))%6,Math.floor(R()*8),Math.floor(R()*8)]
 })
 S={version:5,bag:[],bossTraits:[],rareMeter:rareStart,normal:0,defeated:0,path:[1],seed,route,kind:selected,n:1,hp:80,max:80,dna:0,deck:starterDeck.slice(),traits:[],kills:0}
 S.waters=buildMap(S)
 await fight(S.waters[0][0].ids)
}
const battleDefaults=()=>({shell:0,rage:0,reflect:0,fray:0,regen:0,tun:0,armor:0,used:0,struck:false,banished:[],rules:{},note:''})
const alive=()=>S.group.filter(e=>e.eh>0),target=()=>S.group[S.target]
const eliteHunt=id=>encounterRank(id)==='Elite'
const eliteMultiplier=1.5
const normalAttackBonus=4

// The original formation size stays fixed when a member dies. Focus fire
// should reduce the next volley, never make the survivors hit harder.
function attackDamage(hit,hits,enemy){
 if(!hit)return 0
 const power=hit+enemy.rage
 const extra=3*bossTrait('glass')
 if(S.id>=30)return power+extra
 const normal=power+Math.round(normalAttackBonus/(S.group.length*hits))
 return (eliteHunt(S.id)?Math.ceil(normal*eliteMultiplier):normal)+extra
}
function aim(i,manual=false){
 if(S.group[i]?.eh<=0||!S.group[i])return
 S.target=i
 if(S.kind===2)S.power=target().toxin
 if(manual){sound(570,.1,.08,1.45);render()}
}
async function fight(ids){
 if(busy&&S?.phase)return
 busy=true
 const count=ids.length
 const group=await Promise.all(ids.map(async(id,i)=>{
   let plan=await native('intent?id='+id+'&n='+S.n)
   if(!plan?.moves?.length)plan=localEncounter(id,S.n)
   const scale=[0,1,.63,.45,.35,.26][count]
   let hp=Math.round(plan.hp*(.93+Math.random()*.15)*(count===1?1:scale*(id>=25?1.24:1)))
   let moves=plan.moves.map(([name,hit,hits,code,v])=>{
      let power=hit?Math.max(1,Math.round(hit*scale)):0
      let repeat=power===1?Math.max(1,Math.min(hits,Math.round(hit*hits*scale))):hits
      if('shpr'.includes(code)&&code)v=Math.max(1,Math.round(v*scale))
      return [name,power,repeat,code,v]
   })
   // A solo opponent or an elite leader can otherwise spend its only
   // turn setting up. Randomize among its attacks, preserving its cycle.
   const opensWithAttack=(count===1&&id<25)||eliteHunt(id)
   const openings=opensWithAttack?moves.filter(move=>move[1]>0):moves
   const start=moves.indexOf(openings[Math.floor(Math.random()*openings.length)])
   for(let j=0;j<start;j++)moves.push(moves.shift())
   return {id,eh:hp,em:hp,moves,shell:0,rage:0,reflect:0,tun:0,toxin:0}
 }))
 Object.assign(S,battleDefaults(),{phase:'fight',id:ids[0],group,target:0,turn:0,guard:has(9)*12+18*bossTrait('amber'),power:2*has(0),pile:shuffle(S.deck),spent:[],hand:[]})
 busy=false;draw()
}
function take(n){
 while(n-->0&&S.hand.length<9){
   if(!S.pile.length){S.pile=shuffle(S.spent);S.spent=[]}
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
 S.energy=3+has(3)+energy+(first?2*has(13):0)+(S.kind==1?Math.floor(S.power/3):0)-energyLoss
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
 if(code==='r'&&eliteHunt(S.id))val=Math.ceil(val*eliteMultiplier)
 let extra=({s:'+'+val+' shell',p:'+'+val+' strength',d:'−1 draw',e:'−1 energy',r:'Reflect '+val,h:'Heal '+val,f:'Halve Guard cards',l:'Drain'})[code]
 return {name,hits,damage,code,val,desc:[damage?(damage+(hits>1?' × '+hits:'')+' damage'):'',extra].filter(Boolean).join(' · ')}
}
function play(i){
 if(busy||S.phase!='fight'||S.hand[i]==null)return
 const id=S.hand[i],c=card(id,true)
 if(c.spend&&!S.power){flash('Build '+stack()+' first');return}
 if(c.cost>S.energy){flash('Need more energy');return}
 castCard(i);S.energy-=c.cost;S.hand.splice(i,1);S.used++
 let dmg=0,recoil=0,e=target()
 if(c.spend){
   S.power=0
   if(S.kind===2)e.toxin=0
 }
 if(c.hit){
   const count=c.hits*(!S.struck&&has(11)?2:1)
   S.struck=true
   for(let foe of c.area?alive():[e]){
     let damage=0
     for(let j=0;j<count&&foe.eh>0&&S.hp>0;j++){
        let dealt=Math.max(0,c.hit-foe.shell)
        foe.shell=Math.max(0,foe.shell-c.hit);foe.eh-=dealt;damage+=dealt
        if(foe.reflect&&foe.eh>0)recoil+=hurt(foe.reflect)
     }
     if(S.rules.chain&&foe.eh>0&&S.hp>0){
        const burst=foe.toxin*S.rules.chain
        foe.eh-=burst;damage+=burst
     }
     if(foe===e)dmg=damage
     else effect(c.model,damage,true,'−'+damage,false,c.hits,S.group.indexOf(foe))
   }
 }
 if(S.hp>0){
  if(c.pulse){dmg+=c.pulse*S.power;e.eh-=c.pulse*S.power}
  if(c.rule)S.rules[c.rule]=(S.rules[c.rule]||0)+c.amount
  if(c.add)gainStacks(c.add+has(6))
  if(c.double)gainStacks(S.power)
  if(S.rules.aurora&&S.used%3===0)gainStacks(S.rules.aurora)
  S.guard+=c.block+(c.once?5*has(17):0)+(S.used%3===0?5*has(15):0)
  S.regen+=c.regen||0;S.armor+=c.armor||0
  S.energy+=c.energy+(S.used%3===0?has(8):0)
  heal(c.heal);take(c.draw)
 }
 ;(c.once?S.banished:S.spent).push(id)
 let label=c.hit||c.pulse?(dmg?'−'+dmg:'Blocked'):c.block?'+'+c.block+' Guard':c.name
 S.note=c.name+' · '+label+(recoil?' · Reflected '+recoil:'')
 effect(c.model,dmg,!!(c.hit||c.pulse),label,false,c.hits)
 check()
}
function end(){
 if(busy||S.phase!='fight')return
 if(S.kind===0)S.power=0
 let loss=0,poison=0,drain=0,slow=0
 S.fray=0
 for(let e of alive()){
    const i=S.group.indexOf(e)
    if(e.toxin){poison+=e.toxin;e.eh-=e.toxin;effect(4,e.toxin,true,'−'+e.toxin,false,1,i)}
    if(e.eh<=0)continue
    const {name,damage,hits,code,val}=intent(0,e)
    let hit=hurt(damage*hits)
    loss+=hit
    e.shell=code==='s'?val:0;e.reflect=code==='r'?val:0
    if(code==='f')S.fray=1
    if(code==='p')e.rage+=val
    if(code==='h'||code==='l')e.eh=Math.min(e.em,e.eh+(code==='h'?val:hit))
    if(code==='d')slow=1
    if(code==='e')drain=1
    effect(damage?0:1,hit,false,damage?(hit?'−'+hit:'Blocked'):name,true,hits,i)
    phaseChange(e)
 }
 S.note=[poison?'Toxin −'+poison:'',loss?'Lost '+loss+' HP':'No HP lost',drain?'−1 energy':'',slow?'−1 draw':''].filter(Boolean).join(' · ')
 if(!alive().length||S.hp<=0)return check()
 if(target().eh<=0)aim(S.group.indexOf(alive()[0]))
 if(!bossTrait('amber'))S.guard=has(7)?Math.floor(S.guard/2):0
 S.spent.push(...S.hand);S.hand=[]
 draw(drain,slow)
}
function phaseChange(e){
 if(e.id===34&&!e.tun&&e.eh<=e.em*.5&&e.eh>0){
   e.tun=1;e.shell+=32
   e.awaken=S.turn+1
   flash('Tun formed · +32 shell')
 }
}
function check(){
 if(S.hp<=0){S.phase='lost';render();return}
 if(alive().length){
   if(target().eh<=0)aim(S.group.indexOf(alive()[0]))
   alive().forEach(phaseChange);render();return
 }
 if(S.id<25)S.normal++
 S.defeated+=S.group.length
 S.kills++
 S.gain=bossTrait('hunger')?0:(S.id>=30?25:S.id>=25?15:5+zone())+Math.floor(Math.random()*7)+5*has(12)
 S.sample=Math.random()<.25?randomVesicle():null
 const feeding=S.id>=30?16:eliteHunt(S.id)?3:2
 S.dna+=S.gain;S.food=bossTrait('echo')?0:Math.min(S.max-S.hp,feeding+has(5)*4);heal(S.food)
 S.choices=geneChoices(S.id,S.rareMeter)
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
 },motion?1080:330)
}
function next(i){
 if(S.phase!=='reward'||busy)return
 if(i>=0)S.deck.push(S.choices[i]);else heal(4)
 S.sample=null
 if(S.id>=25)return offerAdaptation()
 advance()
}
function advance(){
 preview=null;S.n++;S.phase='map'
 delete S.sample;delete S.event;delete S.shop
 sound(420);render()
}
function serviceAllowed(mode,price){
 if(busy||S.dna<price)return false
 if(mode==='up')return S.phase==='camp'&&price===0&&S.deck.some(id=>id<100)
 if(mode==='copy')return S.phase==='find'&&S.event===4&&price===0
 return mode==='cut'&&S.deck.length>6&&(
   S.phase==='shop'&&!S.shop.pruned&&price===10||
   S.phase==='find'&&S.event===5&&price===0)
}
function refine(mode,price){
 if(!serviceAllowed(mode,price))return
 const [title,desc]={
   up:['Choose a mutation','Cards show their upgraded values.'],
   cut:['Prune one gene','This gene leaves your deck for the rest of the run.'],
   copy:['Copy one gene','Add another copy to your deck.']
 }[mode]
 popup(title,'<p>'+desc+(price?'　◇ '+price+' DNA':'')+'</p><div class="grid">'+
   S.deck.map((id,i)=>mode==='up'&&id>=100?'':face(id+(mode==='up'?100:0),
     "modify("+i+",'"+mode+"',"+price+")")).join('')+'</div>')
}
function modify(i,mode,price){
 if(!serviceAllowed(mode,price)||S.deck[i]==null||mode==='up'&&S.deck[i]>=100)return
 closeBox();S.dna-=price
 if(mode==='up')S.deck[i]+=100
 else if(mode==='copy')S.deck.push(S.deck[i])
 else S.deck.splice(i,1)
 if(S.phase==='shop'){S.shop.pruned=true;render()}else advance()
}
function ancestralPool(){
 S.phase='ancestral'
 S.choices=shuffle(starterTypes)
 render()
}
function reclaim(i){
 if(S.phase!=='ancestral')return
 if(i>=0)S.deck.push(S.choices[i])
 advance()
}
const foeColor=i=>colors[(i+Math.floor(i/6))%colors.length]
const enemy=i=>cell(i+3,foeColor(i))
const artwork=(model,id)=>`<canvas class="art" data-model="${model}" data-id="${id}"></canvas>`
function face(id,fn=''){
 let live=fn.startsWith('play('),c=card(id,live),h=['#ffb08c',unit()[1],'#dbc2ff'][c.fam]
 const dim=live&&(c.cost>S.energy||(c.spend&&!S.power))
 const family=[0,1,4,5,6,7,8,9,19,22,25,26].includes(c.id)?['Strike','Defense','Utility'][c.fam]:families[S.kind][c.fam]
 return `<button data-gene="${id}" data-tier="${c.tier.name}" class="card ${dim?'dim':''}" style="--h:${h}" onclick="${fn}">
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
function header(){return `<header><button class="home" onclick="choose(S.kind)">Primordial Drift</button><small>${zones[zone()]}　·　${S.n} / 50</small>${adaptationBar()}<div>${btn('Map','viewMap()')} ${btn('Vesicles · '+S.bag.length+'/'+capacity,'inventory()','bag')}　♥ ${Math.max(0,S.hp)}/${S.max}　◇ ${S.dna} DNA　${btn('Genome · '+S.deck.length,'deck()')}</div></header>`}
function closeBox(){hideTip();$('#modal').close()}
function popup(title,body){
 hideTip()
 let m=$('#modal');m.innerHTML=btn('×','closeBox()','close')+'<h2>'+title+'</h2>'+body
 m.showModal();paint()
}
function deck(mode='deck'){
 const ids=mode==='pile'?S.pile.slice().sort((a,b)=>a-b):S[mode]
 popup(({deck:'Your genome',pile:'Draw pile · unordered',spent:'Discard pile',banished:'Used this fight'})[mode],
 `<p>${unit()[0]}　·　${unit()[4]}</p>${tierCounts(ids)}${passives()}<div class="grid">${ids.map(id=>face(id)).join('')||'Empty'}</div>`)
}
function battleView(){
 let [name,h,,stat]=unit()
 let buffs=[S.regen?'+'+S.regen+' '+stat+'/turn':'',S.fray?'Frayed':'',S.armor?'+'+S.armor+' Guard/turn':'',has(11)&&!S.struck?'Double strike':''].filter(Boolean)
 const activeRules=[...new Set(S.banished.filter(id=>card(id).rule))]
 const rareBuffs=activeRules.map(id=>'✦ '+card(id).name).join(' · ')
 let total=0
 let lineup=alive().map(e=>{
   let i=S.group.indexOf(e),a=intent(0,e),id=e.id
   const poisonedOut=e.toxin>=e.eh
   if(!poisonedOut)total+=a.damage*a.hits
   let effects=[e.shell?'Shell '+e.shell:'',e.reflect?'Reflect '+e.reflect:'',e.rage?'Strength +'+e.rage:'',e.toxin?'Toxin '+e.toxin:''].filter(Boolean)
   return `<button class="foe ${i===S.target?'target':''}" data-foe="${i}" style="--h:${foeColor(id)}" onclick="if(!busy)aim(${i},true)" title="${foes[id][3]}">
    <div class="status"><strong>${poisonedOut?'Lethal Toxin':a.name}</strong><div>${poisonedOut?'Falls before acting':a.desc}</div></div>${enemy(id)}<h2>${foes[id][0]}</h2>${hpbar(e.eh,e.em)}
    <div class="sub">${effects.join(' · ')||(i===S.target?'◆ Target':'Select')}</div></button>`
 }).join('')
 const loss=Math.max(0,total-S.guard)
 const forecast=loss>=S.hp?'Lethal · −'+loss+' HP':loss?'−'+loss+' HP':total?'Fully guarded':'No HP loss'
 return `<div class="arena size${alive().length}"><div class="hero" style="--h:${h}"><button class="status" onclick="guide()">${stat} ${S.power}${S.kind===0?' · this turn':''}　·　Guard ${S.guard}</button>
 ${cell(S.kind,h)}<h2>${name}</h2>${hpbar(S.hp,S.max)}<div class="sub">${buffs.join(' · ')||' '}</div>
 ${rareBuffs?btn(rareBuffs,"deck('banished')",'rule-list'):''}</div>
 <div class="turn"><small>Turn ${S.turn}</small><div aria-live="polite"><strong class="incoming">${total} incoming</strong><div class="forecast ${loss?'danger':''}">${forecast}</div></div><div class="hint">${S.note||(S.group.length>1?'Select prey to aim.':'Play cards to feed and evolve.')}</div>${btn('Inspect prey','info()')}</div>
 <div class="lineup">${lineup}</div></div>
 <div class="rail"><strong>ϟ　${S.energy} Energy</strong><div>${btn('Draw '+S.pile.length,"deck('pile')")}${btn('Discard '+S.spent.length,"deck('spent')")}${S.banished.length?btn('Used '+S.banished.length,"deck('banished')"):''}</div>${btn('End turn　›','end()','gold')}</div>
 <div class="hand" style="--count:${Math.max(5,S.hand.length)}">${S.hand.map((id,i)=>face(id,'play('+i+')')).join('')||btn('Draw a new hand　›','end()')}</div>`
}
function info(){
 const f=foes[target().id]
 popup(f[0],'<p>'+f[3]+'</p>'+target().moves.map((_,i)=>{let m=intent(i);return '<p><strong>'+(i?'Turn '+(S.turn+i):'Now')+'　'+m.name+'</strong>　'+m.desc+'</p>'}).join('')+'<p>Current strength shown. Shell absorbs hits for one turn. Reflect returns damage per hit. Drain heals for HP lost. Strength adds to every subsequent hit.</p>')
}
function render(){
 hideTip()
 if(['lost','won'].includes(S.phase)){
   try{localStorage.removeItem(key)}catch{}
   let win=S.phase==='won'
   panel(`<small>${win?'The tardigrade has fallen':'The current takes you'}</small><h1>${win?'Life prevails':'Dissolved'}</h1><p>${unit()[0]}　·　${S.defeated} prey consumed　·　Node ${S.n} / 50　·　${S.traits.length} traits</p>`+btn('New drift','choose()','gold'));return
 }
 save()
 let ui=header()
 if(S.phase==='fight')ui+=battleView()
 if(S.phase==='map')ui+=mapView()
 if(S.phase==='find')ui+=eventView()
 if(S.phase==='camp')ui+=campView()
 if(S.phase==='shop')ui+=shopView()
 if(S.phase==='reward')ui+=`<small>${S.group?.length>1?S.group.length+" prey":foes[S.id][0]} consumed　·　+${S.gain} DNA　·　+${S.food} HP</small><h2 class="big">Choose a gene</h2>${sampleReward()}<div class="hand loot">${S.choices.map((id,i)=>face(id,'next('+i+')')).join('')}</div>`+btn('Skip gene and heal 4','next(-1)')+(S.id>=25?'<small>Next · '+(S.id>=30?'Boss':'Elite')+' adaptation</small>':'')
 if(S.phase==='ancestral')ui+=`<small>Rare discovery　·　Ancestral Pool</small><h2 class="big">Recover a starter gene</h2><div class="hand">${S.choices.map((id,i)=>face(id,'reclaim('+i+')')).join('')}</div>`+btn('Leave the pool','reclaim(-1)')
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
 <p>Choose cards to spend energy. The number in the gold circle is the cost. Your hand shows damage with current bonuses. Click an opponent to target it. Inspect prey shows its move sequence. The incoming number combines all attacks before Guard.</p>
 <p><strong>Guard</strong> absorbs incoming damage for one turn. Ending a turn discards your hand, resolves the enemy’s move and deals a fresh hand. Cards marked Once return next fight.</p>
 <p><strong>Amoeba</strong> gains 1 damage per hit per Mass. All Mass expires at End Turn. Play Absorb before Split Fang.</p>
 <p><strong>Euglena</strong> gains 1 extra energy each turn for every 3 Light stored. Use Solar Flare to turn that Light into damage.</p>
 <p><strong>Stentor</strong> deals Toxin damage through shell before the enemy moves. Trigger Toxin with Bloom or double it with Red Tide. Light and Toxin reset after each fight.</p>
 <p>Follow connected nodes on the map. The contents of battles and events stay hidden until you enter. Only campfires let you rest or enhance a card. Each path has at most six. Shops sell genes and vesicles for DNA. Prune at a shop or a Salt Filter. Ancestral Pools let you recover starter cards.</p>
 <p><strong>Vesicles</strong> are single-use items. Carry up to three and use them in battle for no energy. A battle has a 25% chance of offering one. Take it before you leave the gene reward.</p>
 <p><strong>Adaptations</strong> last for the whole drift. After picking or skipping your gene, an elite offers one adaptation. A regional boss offers three powerful boss adaptations, some with a cost. You may decline either reward. Review your adaptations in Genome. The fifth boss ends the drift.</p>
 <p><strong>Common</strong> genes cover your basic needs. <strong>Uncommon</strong> genes reward combinations. <strong>Rare</strong> genes can change how your organism fights. A + improves a card and keeps its rarity.</p>
 ${oddsTable()}
 <p>Each card rolls separately. The Rare meter starts at ${rareStart}% and rises ${rareStep} points after each fight that offers no Rare. Seeing a Rare resets the meter, even if you skip it.</p>
 <p>Elites add ${eliteRareBonus} points before the chance is limited to 0–100%. Boss rewards always offer three distinct Rares. Elite and boss rewards come upgraded.</p>
 <p>Use keys 1–9 to play cards, E to end your turn and G to open your genome. The title returns you to the menu. Your progress saves automatically.</p>`)
}
function tools(){
 $('#tools').innerHTML=btn('?', 'guide()', 'info')+btn(muted?'Sound off':'Sound on','muted=!muted;tools();sound(620)')+btn(motion?'Motion on':'Motion off','motion=!motion;tools()')
 document.body.classList.toggle('still',!motion)
}
document.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||$('#modal').open||busy||!$('.arena'))return
 if(/^[1-9]$/.test(e.key))play(+e.key-1)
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
 if(!el||owner===el)return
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
tools()
choose()
