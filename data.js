const cells=[
 ['Amoeba','#56f5d3','Engulf','Mass','Build Mass for this turn only. Each hit gains 1 damage per Mass.'],
 ['Euglena','#ffd273','Photosynthesis','Light','Store sunlight. Every 3 Light grants an extra energy each turn.'],
 ['Stentor','#ed92fc','Venom','Toxin','Stack Toxin to damage prey through armor at the end of each turn.']
]
const zones=regions.map(r=>r.name)
const colors=['#fd927c','#f5bb56','#f67fa9','#b896ff','#72c5ff','#e9f99e','#ff7462','#f49660']
const traits=[
 ['Ribosome','Start each fight with 2 extra stacks.'],
 ['Silica plates','Begin every turn with 3 Guard.'],
 ['Compound eye','Draw one more card each turn.'],
 ['Mitochondria','Gain 1 more energy every turn.'],
 ['Serrated cilia','Every direct hit deals 2 more damage.'],
 ['Symbiosis','Heal 4 extra after feeding.'],
 ['Double helix','Gain another stack whenever a card adds stacks.'],
 ['Magnetite','Keep half your unused Guard.'],
 ['Chloroplast','Every third card each turn restores 1 energy.'],
 ['Nucleus','Start combat with 12 extra Guard.'],
 ['Strong genome','Gain 18 maximum health and heal 18.'],
 ['Catalyst','Your first attack each turn strikes twice.'],
 ['Scavenger pores','Earn 5 extra DNA after combat.'],
 ['ATP reserve','Start each fight with 2 extra energy.'],
 ['Sensory fringe','Draw 2 extra cards on the first turn.'],
 ['Silica lattice','Every third card each turn grants 5 Guard.'],
 ['Stress response','Start each turn at half health or less with 6 extra Guard.'],
 ['Molting shell','Playing a Once card grants 5 Guard.'],
 ['Polyploidy','Gain 10 maximum health and heal 10.']
]
// Polyploidy can repeat once all the unique adaptations have been collected.
const bossAdaptations={
 furnace:['Thermal core','Gain 2 extra energy each turn.','Lose 22 maximum HP immediately.'],
 glass:['Glass cilia','Each direct hit deals 5 more damage.','Every enemy hit deals 3 more damage.'],
 tide:['Tidal mantle','Double all Guard granted directly by cards.','Draw 1 fewer card each turn.'],
 fusion:['Nuclear fusion','Gain 4 stacks at the start of every turn.','Lose 1 energy each turn.'],
 echo:['Echo chamber','Draw 2 extra cards and gain 1 energy each turn.','Feeding after combat no longer heals you.'],
 amber:['Amber cyst','Start each fight with 18 extra Guard. Keep all unused Guard between turns.'],
 hunger:['Devouring vacuole','Gain 1 energy each turn and deal 3 more damage per direct hit.','Earn no DNA from combat.']
}
const bossTrait=name=>Number(S.bossTraits.includes(name))

// Upgrades share the same base ID. Starter genes can be reacquired at Ancestral Pools.
const starterDeck=[0,0,0,0,1,1,1,4,23,24]
const starterTypes=[...new Set(starterDeck)]
// IDs belong to one tier across all organisms. A + upgrade keeps that tier.
const tiers=[
 {name:'Common',symbol:'◇',genes:[...starterTypes,2,5,6,8,9,13,20,25,26,30,31]},
 {name:'Uncommon',symbol:'◆',genes:[3,7,10,11,12,15,16,17,18,19,21,22,32,33,34,35]},
 {name:'Rare',symbol:'✦',genes:[14,27,28,29,36,37,38]}
]
const tierByGene=new Map(tiers.flatMap(t=>t.genes.map(id=>[id,t])))
const rareStart=-5,rareStep=3,eliteRareBonus=15

function rewardOdds(rank,meter){
 if(rank==='Boss')return [0,0,100]
 const elite=rank==='Elite'
 // Apply the elite bonus to the signed meter before clamping the chance.
 const rare=Math.min(100,Math.max(0,meter+(elite?eliteRareBonus:0)))
 const uncommon=Math.min(100-rare,elite?55:30)
 return [100-rare-uncommon,uncommon,rare]
}
function rewardGene(weights,excluded=[]){
 // Roll a tier first so adding more cards to one pool never changes its odds.
 const roll=rollRun()*100
 const tier=tiers[roll<weights[0]?0:roll<weights[0]+weights[1]?1:2]
 const pool=tier.genes.filter(id=>!starterTypes.includes(id)&&!excluded.some(other=>base(other)===id))
 return pool[Math.floor(rollRun()*pool.length)]
}
function geneChoices(rank,meter){
 const weights=rewardOdds(rank,meter)
 const choices=[]
 while(choices.length<3)choices.push(rewardGene(weights,choices))
 return choices.map(id=>rank!=='Hunt'?id+100:id)
}
const hasRare=choices=>choices.some(id=>tierByGene.get(base(id)).name==='Rare')
const families=[['Engulf','Membrane','Fission'],['Ray','Chlorophyll','Cycle'],['Lash','Secretion','Bloom']]
const stack=()=>unit()[3],has=i=>Number(S.traits.includes(i)),base=id=>id%100
function card(id,live=false,k=S.kind){
 const p=live?S.power:0,u=+(id>=100),m=live?(k===0?p:0)+(S.borrowedMass||0)+2*has(4)+5*bossTrait('glass')+3*bossTrait('hunger'):0,
    val=(a,b=3)=>a+u*b,guard=x=>Math.floor(x*(live&&S.fray?.5:1)*(live?1+bossTrait('tide'):1)),x=base(id)
 let c={id:x,tier:tierByGene.get(x),cost:1,fam:0,model:0,hit:0,hits:1,block:0,add:0,draw:0,energy:0,heal:0,once:false}
 const make=(name,cost,fam,model,props)=>Object.assign(c,{name,cost,fam,model},props)
 const stat=cells[k][3],boost=k===0?5:k===1?6:4
 switch(x){
 case 23:make(['Absorb','Radiate','Secrete'][k],1,1,boost,{block:val([5,4,4][k],2),add:val([3,2,4][k],1),energy:k===1?0:1});break
 case 24:make(['Split Fang','Solar Flare','Bloom'][k],1,2,[3,6,4][k],[
    {hit:val(4,1),hits:2,add:1},{hit:val(6)+2*p,note:'Includes 2 per Light.'},{hit:val(5),pulse:1,note:'Trigger Toxin once.'}
 ][k]);break
 case 0:make('Strike',1,0,0,{hit:val(8)});break
 case 1:make('Membrane',1,1,1,{block:val(7)});break
 case 2:make(['Engulf','Sun Bath','Venom Sac'][k],1,1,boost,{block:4,add:val(2+k,1)});break
 case 3:make(['Fang Torrent','Solar Storm','Red Tide'][k],2,2,[3,6,4][k],[{hit:val(4,2),hits:3},{hit:val(12,5)+4*p,note:'Includes 4 per Light.'},{hit:val(10,5),double:true}][k]);break
 case 4:make('Spine',0,0,0,{hit:val(4)});break
 case 5:make('Cell Wall',2,1,1,{block:val(17,6)});break
 case 6:make('Osmosis',0,2,2,{draw:val(2,1),once:true});break
 case 7:make('Metabolism',0,1,5,{energy:val(1,1),draw:1,once:true});break
 case 8:make('Scavenge',1,0,0,{hit:val(7),heal:val(3,2),once:true});break
 case 9:make('Polymorph',1,1,1,{block:val(6),draw:val(1,1)});break
 case 10:make(['Mitosis','Sunspot','Virulence'][k],u?0:1,2,2,{add:1,double:true,once:true});break
 case 11:make(['Spore Cloud','Refraction','Cilia Storm'][k],1,0,3,{hit:val(2,1),hits:k==1?3+Math.floor(p/3):4,note:k==1?'Extra hit per 3 Light.':''});break
 case 12:make(['Thick Skin','Leaf Shield','Antitoxin'][k],1,1,1,{block:val(6)+Math.floor(p*[2,1.5,.6][k]),note:['Includes 2 per Mass.','Includes 1.5 per Light.','Includes 0.6 per Toxin.'][k]});break
 case 13:make(['Digest','Photon Bite','Venom Fang'][k],1,0,0,{hit:val(6),add:val(1+k,1)});break
 case 14:make(['Cell Fusion','Supernova','Septic Shock'][k],2,2,[5,6,4][k],[
    {hit:val(7,5)+(live?S.guard*2:0),note:'Includes twice your Guard.'},
    {hit:val(9,6)+p*6,draw:1,note:'Includes 6 per Light.'},
    {hit:val(7,5),pulse:2,note:'Trigger Toxin twice.'}
 ][k]);break
 case 15:make(['Graft','Daybreak','Incubate'][k],1,1,boost,{regen:val(k+1,1),once:true});break
 case 16:make(['Divide','Refract','Catalyze'][k],0,2,2,{draw:1,once:true,...[{add:val(2,2)},{add:val(3,2),energy:1},{pulse:val(1,1),note:u?'Trigger Toxin twice.':'Trigger Toxin.'}][k]});break
 case 17:make(['Voracity','Dawn Spiral','Plague Wind'][k],2,0,3,{hit:val(4,2),hits:3,add:val(3+k,1)});break
 case 18:make(['Budding','Light Cycle','Efflux'][k],1,2,2,{draw:2,add:val(k+2,2)});break
 case 20:make(['Tidal Slap','Sun Shower','Nettle Wave'][k],1,0,3,{hit:val(6),area:true});break
 case 21:make(['Cytokinesis','Starburst','Cilia Cyclone'][k],2,2,6,{hit:val(5,2),hits:2,area:true});break
 case 22:make('Shockwave',1,0,4,{hit:val(4,2),area:true,block:val(4,2)});break
 case 19:make('Carapace',1,1,1,{block:val(12,5),once:true,armor:val(2,1)});break
 case 25:make('Bite',1,0,0,{hit:val(10,4)});break
 case 26:make('Brace',1,1,1,{block:val(9,4)});break
 case 30:make('Reclaim',1,1,1,{block:val(4)+(live?Math.min(10,S.spent.length):0),note:'Includes 1 per discard, up to 10.'});break
 case 31:make('Streamline',1,0,2,{hit:val(6)+((S?.deck?.length??13)<=12?6:0),note:'Includes +6 at 12 genes or fewer.'});break
 case 32:make('Afterglow',1,0,6,{hit:val(6)+(live?Math.max(0,S.energy-1)*4:0),note:'Includes 4 per energy left.'});break
 case 33:make('Spore Graft',1,0,4,{hit:val(5),poison:val(4,2),note:'Inflict '+val(4,2)+' Toxin.'});break
 case 34:make('Solar Graft',1,1,6,{block:val(5),light:val(2,1),note:'Store '+val(2,1)+' Light.'});break
 case 35:make('Mass Graft',u?0:1,2,5,{mass:3,draw:1,note:'+3 Mass this turn.'});break
 case 36:make('Overdrive',0,2,3,{energy:val(2,1),draw:2,once:true,life:4,note:'Pay 4 HP.'});break
 case 37:make('Recycling',1,1,2,{once:true,rule:'cycle',amount:val(5,3),note:'Gain '+val(5,3)+' Guard per reshuffle this fight.'});break
 case 38:make('Hibernation',u?0:1,1,1,{once:true,rule:'reserve',amount:2,note:'Carry over up to 2 energy each turn.'});break
 case 27:
   if(k===0)make('Reactive Gel',1,1,5,{once:true,rule:'gel',amount:val(2,1),note:'This fight, gain '+val(2,1)+' Guard per Mass gained.'})
   if(k===1)make('Prism Eye',1,1,6,{once:true,rule:'prism',amount:val(1,1),note:'Each turn, draw '+val(1,1)+' extra per 4 Light.'})
   if(k===2)make('Contagion',1,1,4,{once:true,rule:'spread',amount:val(50,50),note:'This fight, spread '+val(50,50)+'% of new Toxin to all other prey.'})
   break
 case 28:
   if(k===0)make('Many Mouths',2-u,2,3,{once:true,rule:'mouths',amount:1,note:'This fight, attacks with 2+ hits strike once more.'})
   if(k===1)make('Aurora',1,2,2,{once:true,rule:'aurora',amount:val(2,2),note:'This fight, every third card each turn adds '+val(2,2)+' Light.'})
   if(k===2)make('Chain Reaction',2-u,2,2,{once:true,rule:'chain',amount:1,note:'This fight, attacks trigger Toxin once on each foe hit.'})
   break
 case 29:{
   const factor=[6,4,3][k]+u*2
   // The normal per-hit Mass bonus supplies one point of Rupture's factor.
   make(['Rupture','Nova Core','Lysis'][k],2,2,boost,{area:true,spend:true,hit:p*(factor-(k===0?1:0)),
     note:'Spend all '+stat+'. '+(p?'':'Hit all for ')+factor+' per stack.'})
   break
 }
 }
 c.target=c.area?'all':c.hit||c.pulse||c.poison||(k===2&&(c.add||c.double))?'enemy':'self'
 if(live&&c.hits>1)c.hits+=S.rules.mouths||0
 if(c.hit)c.hit+=m
 if(c.block)c.block=guard(c.block)
 c.name+=u?'+':''
 c.text=[c.hit?(c.area?'Hit all for ':'Deal ')+c.hit+(c.hits>1?' × '+c.hits:'')+'.':'',c.block?'Gain '+c.block+' Guard.':'',c.add?'Gain '+c.add+' '+stat+'.':'',c.double?'Double '+stat+'.':'',c.draw?'Draw '+c.draw+'.':'',c.energy?'+'+c.energy+' energy.':'',c.heal?'Heal '+c.heal+'.':'',c.regen?'Gain '+c.regen+' '+stat+' each turn.':'',c.armor?'+'+c.armor+' Guard each turn.':'',c.note].filter(Boolean).join(' ')
 return c
}
// Map generation has its own stream. Only game decisions advance the saved RNG.
function rollRun(){
 S.randomState=(Math.imul(S.randomState,1664525)+1013904223)>>>0
 return S.randomState/4294967296
}
function localEncounter(id,n,rank,easy=false){
 const z=regionOf(n),boss=rank==='Boss',elite=rank==='Elite'
 const index=regions[z].residents.indexOf(id)
 const weight=index<0?1:index<3?.8:index<6?1:1.19
 let hp=boss?[103,190,297,460][z]:(30+n*2.16+z*7)*(elite?1.22:weight)*(easy?.83:1)
 hp=Math.round(hp*foes[id][2]*(1+S.depth*.105))
 const strength=(5.4+.286*n+(elite?2:0)+(boss?2.5:0))*(easy?.81:1)*(1+S.depth*.085)
 const moves=foes[id][4].split(' ').map(str=>{
   const [name,ratio,extra='']=str.split('/'),hits=+extra||1,code=+extra?'':extra.charAt(0)
   return [name,Math.round(strength*ratio/hits),hits,code,Math.round((+extra.slice(1)||0)*(['s','h','g','a'].includes(code)?strength:1))]
 })
 return {hp,moves}
}
async function native(path){
 if(!['localhost','127.0.0.1'].includes(location.hostname))return null
 try{return await (await fetch('/'+path,{signal:AbortSignal.timeout(2200)})).json()}catch{return null}
}
