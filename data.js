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
 ['Double Helix','Whenever you play a gene that applies a buff, add 1 additional stack.'],
 ['Magnetite','Keep half your unused Guard.'],
 ['Chloroplast','Restore 1 energy every 10 cards played in combat. Progress carries across turns.'],
 ['Nucleus','Start combat with 12 extra Guard.'],
 ['Strong genome','Gain 18 maximum health.'],
 ['Catalyst','Play your first Attack each turn twice.'],
 ['Scavenger pores','Earn 5 extra DNA after combat.'],
 ['ATP reserve','Start each fight with 2 extra energy.'],
 ['Sensory fringe','Draw 2 extra cards on the first turn.'],
 ['Silica lattice','The third gene each turn grants 5 Guard.'],
 ['Stress response','Start each turn at half health or less with 6 extra Guard.'],
 ['Molting shell','Playing a Once card grants 5 Guard.'],
 ['Polyploidy','Gain 10 maximum health.']
]
// Keep the existing trait IDs stable for saved runs. Only Polyploidy can repeat.
const polyploidy=traits.length-1
const upgradeTraits={}
for(const [type,name] of Object.entries({Attack:'Barbed flagella',Skill:'Neural mesh',Power:'Signal cascade'})){
 upgradeTraits[type]=traits.length
 traits.push([name,`Every new ${type} you add to your deck comes upgraded.`])
}
const bossAdaptations={
 furnace:['Thermal core','Gain 2 extra energy each turn.','Lose 22 maximum HP immediately.'],
 glass:['Glass cilia','Each direct hit deals 5 more damage.','Every enemy hit deals 3 more damage.'],
 tide:['Tidal mantle','Double all Guard granted directly by cards.','Draw 1 fewer card each turn.'],
 fusion:['Nuclear fusion','Gain 4 stacks at the start of every turn.','Lose 1 energy each turn.'],
 echo:['Echo chamber','Draw 1 extra card and gain 1 energy each turn.','Feeding after combat no longer heals you.'],
 amber:['Amber cyst','Start each fight with 18 extra Guard. Carry up to 10 unused Guard into your next turn.'],
 hunger:['Devouring vacuole','Gain 1 energy each turn and deal 3 more damage per direct hit.','Earn no DNA from combat.']
}
const bossTrait=name=>Number(S.bossTraits.includes(name))

// A gene's owner and tier are permanent. Each pair [base, upgraded] selects
// one value per version. Reserve a separate ID range for enhancements.
const tiers=[{name:'Common',symbol:'◇'},{name:'Uncommon',symbol:'⬡'},{name:'Rare',symbol:'✦'}]
const upgradeOffset=1000
// Reserved combat-only encodings travel with this instance through every pile.
const netDiscount=id=>[901,902,903].includes(id%1000)?id%1000-900:0
const base=id=>netDiscount(id)?genes.find(g=>g.name==='Slime Net').id:id%upgradeOffset
// The upper tag travels with a single instance through all piles and copies.
const memoryOffset=2*upgradeOffset
// Each Voracity instance carries its own Retain count above the existing ID flags.
const retainStep=2*memoryOffset
const retainedTurns=id=>Math.floor(id/retainStep)
const remembered=id=>id%retainStep>=memoryOffset
const upgraded=id=>id%memoryOffset>=upgradeOffset
// Reserved IDs keep the original Dead weight (999) compatible with old saves.
const curseTier={name:'Curse',symbol:'✕'}
const curses=[
 ['husk','Shed husk',1,'Exhaust at end of turn.'],
 ['barbs','Barbs',6,'At turn end, deal 2 damage to yourself.'],
 ['crowding','Overgrowth',3,'At turn end, lose HP equal to your hand size.'],
 ['bleed','Blood draw',0,'While held, lose 1 HP per card played.'],
 ['brittle','Brittle',1,'If held at turn end, gain 33% less Guard next turn.'],
 ['lethargy','Lethargy',5,'If held at turn end, deal 33% less damage next turn.'],
 ['rupture','Rupture',4,'Play to discard. At turn end, deal 7 damage to yourself.'],
 ['limit','Lockjaw',2,'While held, play at most 3 cards this turn.'],
 ['ballast','Ballast',0,'Innate. Ethereal.'],
 ['dead','Dead weight',4,'']
].map(([key,name,model,desc],i)=>({
 id:990+i,key,name,model,type:'Curse',tier:curseTier,cost:key==='rupture'?1:'–',
 description:desc||'No other effect.',text:((key==='rupture'?'':'Unplayable. ')+desc).trim(),target:'self',
 effects:{},hit:0,hits:1,life:0,energy:0,block:0,heal:0,draw:0
}))
const curse=Object.fromEntries(curses.map(c=>[c.key,c.id]))
const corruption=989
const permanentCurse={...curses[0],id:corruption,key:'corruption',name:'Corruption',text:'Unplayable. Ethereal. Permanent.',description:'Ethereal. Cannot leave the genome.'}
const curseOf=id=>id===corruption?permanentCurse:curses[id%memoryOffset-990]
const removableCurse=id=>id!==corruption&&curseOf(id)
const isInnate=id=>id===curse.ballast||!!card(id).innate
const pollutants=[
 ['Foam','Unplayable. Exhaust at turn end.'],
 ['Silt','Unplayable.'],
 ['Shards','Unplayable. Take 2 damage at turn end.'],
 ['Haze','1 Weak next turn'],['Breach','1 Expose this enemy turn'],
 ['Biofilm','33% less Guard next turn'],['Leech','Lose 5 DNA'],['Acid','Take 5 damage']
].map(([name,label],i)=>{
 const text=i<3?label:'Exhaust. If held at turn end · '+label+', then Exhaust.'
 return {...curses[0],id:970+i,name,text,description:text,type:'Contamination',cost:i<3?'–':1,
  once:i>=3,tier:{name:'Contamination',symbol:'!'},pollution:i+1}
})
const rinse=978
pollutants.push({...pollutants[7],id:rinse,name:'Rinse',pollution:9,model:2,
 text:'Clear Toxin and Venom Exposure. Exhaust. Expires this turn.',
 description:'Clear Toxin and Venom Exposure. Exhaust. Expires this turn.'})
const contaminant=id=>pollutants[id-970]
const canUpgrade=id=>!curseOf(id)&&!contaminant(id)&&!upgraded(id)
const geneOf=id=>contaminant(id)??curseOf(id)??genes[base(id)]
const memoryEligible=id=>Number.isInteger(id)&&!remembered(id)&&!netDiscount(id)&&!contaminant(id)&&
 (id===curse.rupture||!!genes[base(id)]&&!genes[base(id)].effects.generated)
const genes=[],libraries=cells.map(()=>[]),starters=cells.map(()=>({}))
function pool(kind,rarity,type,rows){
 // Keep the order stable within the current save format.
 for(const [name,cost,effects,tier=rarity] of rows){
  const id=genes.length
  if(name==='Spine')effects.generated=true
  if(effects.starter)effects.basic=true
  if(name!=='Spark'&&[0,1].some(u=>{
   const value=x=>Array.isArray(x)?x[u]:x||0
   return value(cost)<=value(effects.energy)&&value(effects.draw)>value(effects.discard)
  }))effects.once=true
  const gene={id,kind,name,cost,type:effects.rule?'Power':type,tier:tiers[tier],effects}
  genes.push(gene)
  if(!effects.legacy)libraries[kind].push(gene)
  if(effects.starter)starters[kind][effects.starter]=id
 }
}

pool(0, 0, "Attack", [
 ["Pseudopod",1,{hit:[7,10],starter:"main"}],
 ["Spine",0,{hit:[4,6],once:true}],
 ["Split Fang",1,{hit:[3,4],hits:2,starter:"special"}],
 ["Tidal Slap",1,{hit:[9,13],area:true}],
 ["Digest",1,{hit:[8,10],add:[2,4]}],
 ["Bite",1,{hit:[13,17]}],
 ["Wet Whip",2,{hit:[14,17],expose:1,exposeAll:true}],
 ["Plunge",3,{hit:[26,34],killEnergy:3},1],
 ["Hooked Arm",1,{hit:[8,11],weak:1}],
 ["Razor Fold",0,{hit:[6,9],pierce:true}],
 ["Clasp",1,{hit:[7,9],block:[5,7]}],
 ["Gulp",1,{hit:[10,11],draw:[1,2]}],
 ["Skewer",0,{hit:[6,9],area:true,xCost:true},2],
 ["Rolling Pin",2,{hit:[16,22],strip:true}],
 ["Serrated Lip",1,{hit:[7,10],expose:1}]
])
pool(0, 0, "Skill", [
 ["Membrane",1,{block:[6,9],starter:"shield"}],
 ["Absorb",1,{block:[8,11],add:2,starter:"core"}],
 ["Cell Wall",2,{block:[18,24]}],
 ["Brace",1,{block:[11,14]}],
 ["Polymorph",1,{block:[9,12],draw:1}],
 ["Stretch",0,{block:[4,6]}],
 ["Shed Skin",0,{life:2,block:[8,10]}],
 ["Wrap",1,{block:[6,8],dampen:[2,3]}],
 ["Cavity",1,{block:[6,8],nextGuard:[5,7]}],
 ["Calcium Sink",1,{block:[5,8],strip:true}]
])
pool(0, 1, "Attack", [
 ["Barbed Harvest",1,{hit:[8,11],perSpine:[3,4]}],
 ["Hollow Tooth",1,{hit:[8,10],heal:[2,3],once:true}],
 ["Brine Lash",0,{hit:[10,15],area:true,innate:true,once:true}],
 ["Squeeze",1,{hit:[4,7],hits:2,life:2,refundImpulse:true}],
 ["Scavenge",1,{hit:[5,6],drainHP:true,once:true},2],
 ["Gnash",1,{hit:[5,8],by:"wound"}],
 ["Lobe Toss",1,{hit:[4,7],spawn:2},0],
 ["Abyssal Maw",1,{hit:[11,14],killMax:[3,4],once:true},2],
 ["Predation",1,{hit:[7,10],predation:true}]
])
pool(0, 1, "Skill", [
 ["Reserve Fat",1,{add:[3,5],retain:true}],
 ["Swift Bud",1,{spawn:[1,2],swift:1}],
 ["Roll Inward",0,{block:[12,18],innate:true,once:true}],
 ["Loose Strand",0,{spawn:1,loose:[1,2],once:true}],
 ["Crushing Current",2,{weak:[3,5],expose:[3,5],area:true,once:true}],
 ["Coil Up",2,{block:[11,13],coil:true}],
 ["Slough",1,{block:[13,17],draw:2,life:3}],
 ["Quill Trap",1,{block:[7,10],trap:true}],
 ["Barbed Mantle",1,{rule:"mantle",amount:[3,4]}],
 ["Engulf",2,{block:[14,18],add:[3,4],engulf:true}],
 ["Forked Spine",[1,0],{rule:"fork",amount:1}],
 ["Sacrificial Lobe",0,{life:3,energy:2,draw:[3,4],once:true}],
 ["Spare Limbs",1,{block:7,spawn:[1,2]},0],
 ["Divide",0,{add:[3,5],spawn:1,once:true}],
 ["Fossilize",1,{block:[10,15],guardBy:"feast",spend:true}],
 ["Reabsorb",1,{purgeHand:1,spawn:[2,3]}],
 ["Moult",1,{sweep:true,per:[6,8]}],
 ["Rind",1,{block:[7,10],randomBurn:[true,false],purgeHand:1}],
 ["Recycle",1,{purgeHand:1,draw:[2,3]}]
])
pool(0, 1, "Power", [
 ["Scar Tissue",1,{rule:"painGuard",amount:[4,6]}],
 ["Rapid Budding",1,{rule:"spawnTurn",amount:[1,2]}],
 ["Bone Deposits",1,{rule:"strength",amount:[2,3]}],
 ["Reassembly",1,{rule:"reshuffleMass",amount:[4,6]}],
 ["Stored Pressure",1,{rule:"keepMass",amount:[2,4]}],
 ["Graft",1,{rule:"regen",amount:[1,2]}],
 ["Jaw Hinge",1,{rule:"impulseTurn",amount:[2,3]}],
 ["Calcified Spines",1,{rule:"calcified",amount:[4,6]}]
])
pool(0, 2, "Attack", [
 ["Cell Fusion",2,{hit:[7,12],by:"doubleWall"}],
 ["Rupture",2,{hit:1,area:true,spend:true,scale:[5,7]}],
 ["Hundred Teeth",3,{hit:[3,4],hits:6,pierce:true}],
 ["Colony Collapse",2,{hit:[12,17],area:true,by:"wound",finish:3,once:true}],
 ["Fang Torrent",2,{hit:5,hits:[3,4],retain:true},1],
 ["Voracity",2,{hit:[4,5],hits:2,retain:true,voracity:true},1],
 ["Chitin Hammer",2,{hit:[12,16],by:"chitin",perExhaust:[4,5]}],
 ["Double Take",1,{hit:[8,11],clone:true,once:true,legacy:true}]
])
pool(0, 2, "Skill", [
 ["Metabolic Rush",0,{energy:[1,2],draw:1,once:true}],
 ["Body Double",[1,0],{clone:true,draw:2,energy:1,once:true}],
 ["Red Harvest",0,{life:6,add:[9,12],draw:2,once:true}],
 ["Brood Chamber",1,{spawn:4,add:[4,6],once:true}],
 ["Mitosis",[1,0],{add:1,double:true,once:true}],
 ["Barbed Bloom",[2,1],{rule:"bloom",amount:1}],
 ["Liquid Armor",1,{block:[6,9],guardBy:"wall",once:true},1]
])
pool(0, 2, "Power", [
 ["Reactive Gel",1,{rule:"gel",amount:[2,3]}],
 ["Many Mouths",[2,1],{rule:"mouths",amount:1}],
 ["Ravenous Heart",2,{rule:"killHeal",amount:[4,6]}],
 ["Endless Fission",[2,1],{rule:"firstClone",amount:1}],
 ["Carapace",1,{block:10,rule:"armor",innate:[false,true],amount:2}]
])
pool(1, 0, "Attack", [
 ["Sun Lance",1,{hit:[7,10],starter:"main"}],
 ["Solar Flare",1,{hit:[8,11],pay:1,plusWeak:1,starter:"special"}],
 ["Spark",0,{hit:[5,7],draw:1},1],
 ["Sun Shower",1,{hit:[9,13],area:true}],
 ["Photon Bite",1,{hit:[7,9],add:[1,2]}],
 ["Ray Fan",1,{hit:[3,4],hits:3}],
 ["Daybreak Dart",1,{hit:[8,11],pay:1,plusHit:6}],
 ["Prism Cut",1,{hit:[10,13],draw:1,discard:1}],
 ["Glimmer",0,{hit:[4,6],add:1,once:true}],
 ["Corona",2,{hit:[14,19],area:true,block:[5,7]}],
 ["Backscatter",1,{hit:[7,9],block:[6,8]}],
 ["Glass Knife",1,{hit:[8,11],expose:1}],
 ["Diffusion",1,{hit:[7,9],area:true,draw:1}],
 ["Warm Front",1,{hit:[8,10],nextGuard:[4,6]}]
])
pool(1, 0, "Skill", [
 ["Pellicle",1,{block:[6,9],starter:"shield"}],
 ["Radiate",2,{block:[8,12],add:1,starter:"core"}],
 ["Sun Bath",1,{block:[4,6],add:[1,2]}],
 ["Morning Mist",1,{block:[8,11],draw:1}],
 ["Leaf Cover",1,{block:[9,12]}],
 ["Luminous Veil",2,{block:[12,17],add:2}],
 ["Blind Spot",1,{weak:[1,2],add:1}],
 ["Chlorophyll",1,{add:[1,2],nextGuard:[6,8]}],
 ["Thermal Lift",0,{block:[2,4],pay:1,plusBlock:7,once:true}],
 ["Pending Charge",1,{block:[6,9],nextDraw:[1,2]}]
])
pool(1, 1, "Attack", [
 ["Bent Beam",2,{hit:[24,30],pay:1,plusExpose:[2,3]}],
 ["Green Flash",1,{hit:[6,10],area:true,pay:1,plusWeak:1}],
 ["Arc Lamp",1,{hit:[5,7],delay:[8,11]}],
 ["Polar Split",1,{hit:[5,7],hits:2,retain:true}],
 ["Late Afternoon",1,{hit:[5,8],by:["used","usedPlus"]}],
 ["Sunburn",0,{hit:[14,20],innate:true,once:true}],
 ["Dawn Spiral",3,{hit:[7,9],hits:3,add:[3,4]}],
 ["Afterglow",2,{hit:[14,18],pay:2,plusHit:[10,14],retain:true}],
 ["Luminous Echo",1,{hit:[8,11],recover:true}],
 ["Magnetic Storm",2,{hit:[5,7],hits:3,pay:2,plusHits:2}]
])
pool(1, 1, "Skill", [
 ["Dark Phase",1,{block:[10,14],pay:1,plusDraw:1,once:true}],
 ["Sundial",1,{nextDraw:[2,3]}],
 ["Capture",1,{block:[4,7],recover:true,retain:true}],
 ["Cold Storage",1,{add:[1,2],retain:true}],
 ["Solar Wind",2,{block:[10,14],delay:[12,16]}],
 ["Glide",0,{block:[3,5],retain:true}],
 ["Turbine",0,{block:[12,18],innate:true,once:true}],
 ["Harvest Noon",2,{block:[14,18],pay:2,plusBlock:[12,16]}],
 ["Photon Bank",1,{legacy:true,nextEnergy:[2,3],nextDraw:2,once:true}],
 ["Slow Burn",2,{delay:[24,32],retain:true}],
 ["Ray Shield",1,{block:[6,8],pay:1,plusDelay:[10,14]}],
 ["Drift Net",1,{recover:true,draw:[1,2],once:true}],
 ["Light Cycle",1,{draw:[2,3],pay:1,plusDraw:1,once:true}],
 ["Polarize",0,{draw:[1,2],discard:[1,2]}],
 ["Shed Light",1,{block:[8,11],discard:1}],
 ["Photocharge",1,{block:[7,10],auto:1,once:true}],
 ["Refract Light",1,{draw:[2,3],discard:1,afterLight:1}],
 ["Afterimage",2,{draw:[3,4],auto:2,once:true}],
 ["Prism Shift",1,{discard:1,pay:1,plusDraw:[2,3],discardFirst:true}]
])
pool(1, 1, "Power", [
 ["Battery",1,{rule:"battery",amount:[1,2]}],
 ["Halo",1,{rule:"litGuard",amount:[4,6]}],
 ["Heat Sink",1,{rule:"heatSink",amount:[5,8]}],
 ["Scattering",2,{rule:"delayBoost",amount:[5,8]}],
 ["Photic Memory",1,{rule:"memory",amount:[1,2]}],
 ["Radiant Spine",2,{rule:"rayBoost",amount:[2,3]}],
 ["Chlorophyll Loop",1,{rule:"cycleLight",amount:[1,2]}]
])
pool(1, 2, "Attack", [
 ["Supernova",4,{hit:[32,40],pay:3,plusHit:[24,32]}],
 ["Nova Core",3,{hit:[12,16],area:true,upTo:6,perLight:[4,5]}],
 ["Crown of Fire",5,{hit:[8,10],hits:3,area:true,pay:2,plusHits:1}],
 ["Time Lapse",4,{hit:[30,39],delay:[16,22],retain:true}],
 ["Whiteout",3,{hit:[20,27],area:true,weak:[2,3],strip:true}],
 ["Heliosphere",3,{hit:[10,13],hits:3,pay:2,plusHits:1,once:true}],
 ["Refraction",1,{hit:[15,20],bend:[1,2]}],
 ["Binary Sun",3,{hit:[11,14],hits:2,delay:[10,14]}]
])
pool(1, 2, "Skill", [
 ["Overdrive",1,{life:4,draw:[3,4],once:true}],
 ["Sun Vault",4,{block:[24,30],pay:3,plusBlock:[24,30],retain:true}],
 ["Stellar Nursery",4,{add:[3,4],draw:[4,5],once:true}],
 ["Second Sunrise",4,{block:[12,16],nextGuard:[20,26],nextDraw:[3,4],once:true}],
 ["Nightfall",3,{weak:[2,3],area:true,delay:[38,48],once:true}],
 ["Sunspot",3,{add:[3,4],draw:2,once:true}],
 ["Light Well",3,{block:[15,20],add:[3,4]}]
])
pool(1, 2, "Power", [
 ["Prism Eye",2,{rule:"prismEye",amount:1,innate:[false,true]}],
 ["Aurora",2,{rule:"aurora",amount:[1,2]}],
 ["Solar Furnace",3,{rule:"furnacePulse",amount:[8,12]}],
 ["Midnight Sun",3,{rule:"midnight",amount:[6,9]}],
 ["Twin Stars",3,{rule:"echoDelay",amount:1,innate:[false,true]}]
])
pool(2, 0, "Attack", [
 ["Ciliary Snap",1,{hit:[7,10],starter:"main"}],
 ["Bloom",1,{hit:[5,8],pulse:1,starter:"special"}],
 ["Nettle Wave",1,{hit:[9,13],area:true}],
 ["Venom Fang",1,{hit:[7,8],add:[3,5]}],
 ["Barbed Tip",1,{hit:[10,13],draw:1}],
 ["Gland Sting",1,{hit:[8,10],weak:1}],
 ["Filament Fan",0,{hit:[8,11]}],
 ["Bristle",1,{hit:[8,11],repeatPoison:true}],
 ["Viper Coil",1,{hit:[7,9],block:[6,8]}],
 ["Mucus Dart",0,{hit:1,clean:[5,6],once:true}]
])
pool(2, 0, "Skill", [
 ["Sheath",1,{block:[6,9],starter:"shield"}],
 ["Secrete",1,{block:[4,6],add:[3,5],starter:"core"}],
 ["Venom Sac",1,{block:[4,6],add:[5,7]}],
 ["Brackish Cloud",1,{mist:[2,3],draw:1}],
 ["Toxic Film",1,{block:[6,9],mist:1}],
 ["Dilute",1,{dampen:[6,8],area:true,once:true}],
 ["Blindside",1,{weak:[1,2],expose:1}],
 ["Mire",1,{add:[3,5],dampen:[4,5]}],
 ["Thin Coat",0,{block:[4,7]}],
 ["Cilia Screen",2,{block:[15,20],add:[2,3]}],
 ["Rot",1,{add:[6,8]}],
 ["Baffle",1,{sap:[2,3],block:6}],
 ["Feint",1,{block:[6,9],draw:2}],
 ["Hide in Silt",2,{block:[12,18],retain:true}]
])
pool(2, 1, "Attack", [
 ["Constrict",0,{hit:[14,20],innate:true,once:true}],
 ["Ink Slash",1,{hit:[9,10],expose:[2,3]}],
 ["Serrated Edge",1,{hit:8,genome:[3,5]}],
 ["Cilia Storm",1,{hit:[10,13],nextDraw:2}],
 ["Cilia Cyclone",1,{hit:[2,3],hits:2,area:true,onHit:[2,3]}],
 ["Acid Storm",2,{hit:[15,17],area:true,infectedDouble:true}],
 ["Crippling Bite",2,{hit:[12,13],weak:[2,3],expose:[2,3]}]
])
pool(2, 1, "Skill", [
 ["Efflux",1,{draw:2,add:[3,5]}],
 ["Sour Coil",1,{block:[7,10],guardBy:"plague"}],
 ["Hooked Spores",1,{add:[4,6],retain:true}],
 ["Venom Drip",1,{add:[4,6],nextDraw:1}],
 ["Shrivel",1,{weak:[2,3],dampen:[3,4],retain:true}],
 ["Slime Net",3,{block:[22,26],net:true}],
 ["Shed Poison",1,{mist:[2,3],dampen:[4,5],area:true}],
 ["Turn Aside",0,{block:[12,18],innate:true,once:true}],
 ["Blight",1,{mist:[3,4]}],
 ["Foul Current",1,{sap:[1,2],area:true,draw:1}],
 ["Antitoxin",1,{block:[3,6],guardBy:"toxin"}],
 ["Catalyze",0,{pulse:[1,2],draw:1,once:true}],
 ["Spore Transfer",1,{mist:[3,5],block:6}],
 ["Agony",1,{weak:[2,3],add:4}],
 ["Bioluminescence",1,{expose:1,area:true,draw:[2,3]}],
 ["Paralysis",2,{weak:[3,5],area:true}],
 ["Toxic Seed",1,{seed:[4,6]}],
 ["Plague Vessel",1,{mist:[6,9],dampen:[5,6],area:true,once:true}],
 ["Liquefy",1,{pulse:[2,3],spendAfter:true,once:true}],
 ["Filter",1,{purgeHand:1,draw:[2,3]}],
 ["Shed Coat",1,{block:[7,10],randomBurn:[true,false],purgeHand:1}]
])
pool(2, 1, "Power", [
 ["Incubate",1,{rule:"incubate",amount:[4,5]}],
 ["Alkaloid Skin",1,{rule:"dexterity",amount:[2,3]}],
 ["Spore Vent",1,{rule:"mistTurn",amount:[2,3]}],
 ["Nerve Lattice",1,{rule:"debuffGuard",amount:[3,5]}],
 ["Dissolving Cilia",1,{rule:"firstToxin",amount:[2,3]}],
 ["Widowmaker",1,{rule:"huntWeak",amount:[2,3]}],
 ["Backwash",1,{rule:"cycleMist",amount:[2,3]}],
 ["Toxic Wall",1,{rule:"wall",amount:[2,3]}]
])
pool(2, 2, "Attack", [
 ["Lysis",2,{hit:4,area:true,pulse:[1,2]}],
 ["Venom Lance",1,{hit:1,add:[10,12],once:true}]
])
pool(2, 2, "Skill", [
 ["Virulence",[1,0],{add:1,double:true,once:true}],
 ["Vile Reservoir",1,{block:[5,7],guardBy:"toxin",spend:true}],
 ["Venom Bloom",2,{double:true,block:[9,13]}],
 ["Noxious Gift",0,{add:[7,10],life:3,once:true}],
 ["Whirlpool",2,{mist:[5,7],sap:2,area:true}],
 ["Metastasis",[1,0],{mist:2,double:true,once:true}],
 ["Red Mist",[1,0],{doubleAll:true,once:true}],
 ["Stasis",1,{weak:[2,3],expose:1,area:true,block:[10,14],once:true}],
 ["Host Exchange",1,{spreadHost:true,block:[8,12],once:true}],
 ["Death Cap",0,{mist:[5,7],draw:2,life:5,once:true}]
])
pool(2, 2, "Power", [
 ["Contagion",1,{rule:"spread",amount:[50,100]}],
 ["Chain Reaction",3,{rule:"chain",amount:1,ethereal:[true,false]}],
 ["Fever Cycle",2,{rule:"toxinAmp",amount:[1,2]}],
 ["Venom Engine",2,{rule:"poisonEnergy",amount:[1,2]}],
 ["Carrion Cloud",1,{rule:"deathMist",amount:[4,7]}],
 ["Neurotoxin",3,{rule:"neuro",amount:1,ethereal:[true,false]}],
 ["Parasitism",1,{rule:"toxinHeal",amount:2,innate:[false,true]}],
 ["Acrid Mucus",[2,1],{rule:"weakToxin",amount:1}]
])
// Append new genes after all existing pools to preserve saved numeric IDs.
pool(0,2,"Power",[
 ["Feeding Frenzy",2,{rule:"frenzy",amount:[1,2]}]
])
const spineId=genes.find(g=>g.name==='Spine').id
const voracityId=genes.find(g=>g.effects.voracity).id
const startingCounts=[[4,4],[5,4],[5,5]]
function starterDeck(kind){
 const {main,shield,core,special}=starters[kind]
 const [strikes,defends]=startingCounts[kind]
 return [...Array(strikes).fill(main),...Array(defends).fill(shield),core,special]
}
// Cumulative XP. Each step costs 6 more than the previous one.
// Keep catalog order (and saved IDs) independent of the unlock sequence.
const milestones=[0,24,54,90,132,180,234,294,360,432,510,594,684,780,882]
const lessons=[
 [ // Amoeba
  ['Mass','Build Mass to strengthen every hit this turn.',[]],
  ['Finish','Heal on the killing blow or feed as you strike.',['Hollow Tooth','Abyssal Maw','Scavenge']],
  ['Guard scaling','Turn high Guard into damage or double your defenses.',['Moult','Chitin Hammer','Liquid Armor']],
  ['Spines','Generate free attacks that benefit from Mass.',['Loose Strand','Swift Bud','Spare Limbs']],
  ['Mass sustain','Gain Mass on reshuffles and carry it into your next turn.',['Sticky foot','Stiff gel','Clinging film']],
  ['Retain','Save a gene for the turn when you need it.',['Reserve Fat','Roll Inward','Brine Lash']],
  ['Flurries','Make every point of Mass count across multiple hits.',['Fang Torrent','Voracity','Many Mouths']],
  ['HP costs','Trade health for a stronger turn.',['Scar Tissue','Sacrificial Lobe','Slough']],
  ['Spine generation','Build a steady supply of free attacks.',['Rapid Budding','Quill Trap','Brood Chamber']],
  ['Mass storage','Double or preserve Mass to set up a bigger attack.',['Mitosis','Stored Pressure','Reassembly']],
  ['Attack engines','Gain Guard when paying HP, make Spines and gain Mass from attacks.',['Scab','Barbed skin','Colony mind']],
  ['Spine defenses','Exhaust genes for Guard and repeat your first Spine each turn.',['Barbed Harvest','Barbed Mantle','Forked Spine']],
  ['Wounded','Capitalize on HP loss or prepare a free Attack with Coil Up.',['Gnash','Coil Up','Predation']],
  ['Strength and kills','Raise attack damage and heal from kills.',['Colony Collapse','Ravenous Heart','Bone Deposits']],
  ['Replication','Copy genes and spread Spine attacks across the formation.',['Body Double','Barbed Bloom','Endless Fission']]
 ],
 [ // Euglena
  ['Light','Every 3 stored Light grants 1 energy each turn.',[]],
  ['Delay and discard','Prepare the next turn or shed a gene to protect yourself.',['Arc Lamp','Shed Light','Solar Wind']],
  ['Draw','Prepare a larger hand.',['Dark Phase','Sundial','Second Sunrise']],
  ['Light thresholds','Unlock stronger effects by building Light.',['Light Cycle','Refract Light','Halo']],
  ['Light generation','Build Light and gain Guard from deliberate discards.',['Sun cup','Sunfleck','Fractal Membrane']],
  ['Retain','Wait for enough Light or energy before playing a gene.',['Cold Storage','Glide','Polar Split']],
  ['Flurries','Turn Light and damage bonuses into stronger repeated hits.',['Refraction','Dawn Spiral','Radiant Spine']],
  ['Light reserves','Spend or store Light for damage and Guard.',['Battery','Heat Sink','Bent Beam']],
  ['Delayed bursts','Store more damage for the start of your next turn.',['Slow Burn','Scattering','Ray Shield']],
  ['Light spending','Use Light for extra hits, damage or Guard.',['Afterglow','Heliosphere','Harvest Noon']],
  ['Light and Delay','Strengthen delayed attacks and deal more damage with stored Light.',['Slow lens','Dusk prism','Heliostat']],
  ['Discard recovery','Bring back a gene from your discard pile.',['Capture','Drift Net','Luminous Echo']],
  ['Gene chains','Build momentum by playing or discarding genes.',['Photocharge','Turbine','Photic Memory']],
  ['Delay echoes','Make stored damage strike even harder.',['Binary Sun','Time Lapse','Twin Stars']],
  ['Light bursts','Build Light or spend it for a decisive burst.',['Sunspot','Nova Core','Sun Vault']]
 ],
 [ // Stentor
  ['Toxin','Poison prey and trigger Toxin early with Bloom.',[]],
  ['Mist','Poison the whole formation with one gene.',['Nettle Wave','Brackish Cloud','Toxic Film']],
  ['Expose','Make prey take more damage per hit.',['Ink Slash','Turn Aside','Bioluminescence']],
  ['Sap','Strip accumulated Strength from prey.',['Agony','Baffle','Foul Current']],
  ['Toxin defenses','Gain Guard and weaken poisoned attackers.',['Bitter coat','Numbing fringe','Paralytic sac']],
  ['Retain','Keep a gene in hand until the right turn.',['Shrivel','Hide in Silt','Hooked Spores']],
  ['Affliction','Build around poisoned targets and Toxin genes.',['Serrated Edge','Venom Drip','Bristle']],
  ['Weak','Blunt incoming attacks with Weak.',['Widowmaker','Slime Net','Shed Poison']],
  ['Recurring Mist','Poison the formation on turns, reshuffles or kills.',['Spore Vent','Backwash','Carrion Cloud']],
  ['Toxin spending','Consume accumulated Toxin for an immediate payoff.',['Toxic Seed','Vile Reservoir','Liquefy']],
  ['Toxin amplification','Apply extra Toxin with genes, kills and reshuffles.',['Foul wake','Spore sac','Venom gland']],
  ['Area attacks','Poison the whole formation and break through enemy defenses.',['Whirlpool','Acid Storm','Cilia Cyclone']],
  ['Toxin doubling','Multiply Toxin or exploit Weak.',['Virulence','Venom Bloom','Acrid Mucus']],
  ['Contagion','Spread Toxin from one host to the rest.',['Contagion','Host Exchange','Metastasis']],
  ['Toxin finishers','Amplify Toxin across the formation or consume it to strike all prey.',['Lysis','Red Mist','Fever Cycle']]
 ]
]
function unlockLevel(kind,name){
 const index=lessons[kind].findIndex(([,,names])=>names.includes(name))
 return index<0?1:index+1
}
for(const gene of genes)gene.level=unlockLevel(gene.kind,gene.name)
const classXP=kind=>profile.xp?.[kind]||0
const levelAt=xp=>milestones.filter(n=>xp>=n).length
const classLevel=kind=>levelAt(classXP(kind))
const runLevel=()=>classLevel(S.kind)
const stack=()=>unit()[3],has=i=>Number(S.traits.includes(i))
const rareStart=-5,upgradeRates=[0,22.5,45,67.5]
const shopSlots=['Attack','Attack','Attack','Skill','Skill','Power']
function adaptedGene(id){
 if(!canUpgrade(id))return id
 return has(upgradeTraits[geneOf(id).type])?id+upgradeOffset:id
}
const hasRare=ids=>ids.some(id=>geneOf(id).tier===tiers[2])
function rewardOdds(rank,meter,type=null,depth=S?.depth||0){
 if(rank==='Boss'||rank==='Archive')return [0,0,100]
 const [baseCommon,baseRare]=rank==='Shop'?[54,9]:rank==='Elite'?[50,10]:[60,3]
 const common=baseCommon-meter,rare=Math.max(0,baseRare+meter)*(depth>=7?.5:1)
 return type==='Power'?[0,100-rare,rare]:[common,100-common-rare,rare]
}
function geneChoices(rank,slot=null,exclude=[]){
 const shop=rank==='Shop',combat=!shop&&rank!=='Archive',ids=[]
 const pool=libraries[S.kind].filter(g=>g.level<=runLevel()&&!g.effects.starter&&!g.effects.generated)
 for(const type of Array.isArray(slot)?slot:shop?(slot?[slot]:shopSlots):Array(rank==='Boss'&&traitRules().deepArchive?4:3).fill(null)){
  const [c,u]=rewardOdds(rank,S.rareMeter),roll=rollRun()*100
  const rolled=roll<c?0:roll<c+u?1:2
  const valid=pool.filter(g=>(!type||g.type===type)&&!ids.includes(g.id)&&!exclude.includes(g.id)&&
    (!['Hunt','Elite'].includes(rank)||g.type!=='Power'||!ids.some(id=>genes[id].type==='Power')))
  const options=(rank==='Boss'?[2]:[rolled,1,2,0]).map(i=>valid.filter(g=>g.tier===tiers[i])).find(list=>list.length)
  if(!options)continue
  const gene=options[Math.floor(rollRun()*options.length)]
  ids.push(gene.id)
  if(combat){
   if(gene.tier===tiers[2])S.rareMeter=rareStart
   else if(!rolled&&gene.tier===tiers[0])S.rareMeter=Math.min(40,S.rareMeter+1)
  }
 }
 return ids.map(id=>shop?id:combat&&genes[id].tier!==tiers[2]&&rollRun()*100<upgradeRates[zone()]*(S.depth>=7?.5:1)?id+upgradeOffset:adaptedGene(id))
}

const powerTexts={
 frenzy:n=>'For every 3 Attacks played in a single turn, gain '+n+' Strength.',
 impulseTurn:n=>'Gain '+n+' Impulse at the start of each turn.',
 strength:n=>'Gain '+n+' Strength for this fight.',
 dexterity:n=>'Gain '+n+' Dexterity for this fight.',
 incubate:n=>'Apply '+n+' Toxin to one random living prey each turn.',
 neuro:()=> 'Whenever you apply Toxin to a prey, apply 1 Weak to it.',
 weakToxin:()=> 'Double Toxin applied to weakened prey.',
 toxinHeal:n=>'Heal '+n+' when poisoned prey dies.',
 wall:n=>'Apply '+n+' Toxin per fully blocked hit.',
 regen:(n,stat)=>'Gain '+n+' '+stat+' each turn.',
 armor:n=>'Gain '+n+' Guard each turn.',
 painGuard:n=>'Paying HP grants '+n+' Guard.',
 spawnTurn:n=>'Create '+n+' Spine each turn.',
 firstMass:n=>'First attack each turn grants '+n+' Mass.',
 killGuard:n=>'Gain '+n+' Guard per kill.',
 thirdMass:n=>'Every third card each turn grants '+n+' Mass.',
 fork:n=>'Play the first Spine each turn '+(n===1?'twice':(n+1)+' times')+'.',
 mantle:n=>'Whenever you Exhaust a gene, gain '+n+' Guard.',
 calcified:n=>'Spines deal +'+n+' damage.',
 bloom:()=>'Spines hit all prey.',
 zeroGuard:n=>'Zero-cost genes grant '+n+' Guard.',
 reshuffleMass:n=>'Gain '+n+' Mass on reshuffle.',
 keepMass:n=>'Keep up to '+n+' Mass each turn.',
 gel:n=>'Whenever you gain Mass, gain '+n+' Guard.',
 mouths:n=>'Flurries hit '+n+' more time.',
 killHeal:n=>'Heal '+n+' HP per kill.',
 firstClone:n=>'Copy the first reusable attack each turn.',
 battery:(n,stat,cap)=>'End turn without spending Light to gain '+n+' Guard per Light (max '+(cap||(n===1?8:12))+').',
 cycleLight:n=>'Gain '+n+' Light on your first reshuffle each turn.',
 litGuard:n=>'At 3+ Light gain '+n+' Guard each turn.',
 fullDraw:n=>'Draw '+n+' more each turn.',
 heatSink:n=>'First Light spend each turn grants '+n+' Guard.',
 firstSkillLight:n=>'First Skill each turn grants '+n+' Light.',
 delayBoost:n=>'Delayed blasts cause '+n+' extra HP loss.',
 memory:n=>'First Light spend each turn draws '+n+'.',
 rayBoost:n=>'At 6+ Light, hits deal +'+n+'.',
 prismEye:n=>'Draw '+n+' extra at 4+ Light each turn.',
 aurora:n=>'The third gene each turn adds '+n+' Light.',
 extraEnergy:n=>'Gain '+n+' more energy each turn.',
 lightPulse:n=>'Turn start deals '+n+' per Light to all.',
 furnacePulse:n=>'First spend of 3+ Light each turn deals '+n+' to all.',
 midnight:n=>'At turn start, Infuse 2: Deal '+n+' damage to all and gain '+n+' Guard.',
 echoDelay:n=>'Repeat the first delayed hit each turn.',
 toxinGuard:n=>'Gain '+n+' Guard when applying Toxin with a gene.',
 mistTurn:n=>'Give all prey '+n+' Toxin each turn.',
 cycle:n=>'Gain '+n+' Guard on reshuffle.',
 killDraw:n=>'Draw '+n+' per kill.',
 weakBonus:n=>'Apply '+n+' more Weak.',
 debuffGuard:n=>'Genes applying Weak, Dampen, Sap or Expose grant '+n+' Guard per card.',
 firstToxin:n=>'First attack each turn adds '+n+' Toxin to its target.',
 spread:n=>'Spread '+n+'% of new single-target Toxin to other prey.',
 chain:n=>'After an Attack, trigger Toxin once on each surviving prey that took unblocked attack damage.',
 toxinAmp:n=>'Apply '+n+' more Toxin per application.',
 poisonEnergy:n=>'Start with +'+n+' energy if any prey has 6+ Toxin.',
 deathMist:n=>'On a kill, give all survivors '+n+' Toxin.',
 venomWeak:n=>'Prey with 8+ Toxin hit for '+n+' less.',
 huntWeak:n=>'Hits on weakened prey deal +'+n+'.',
 cycleMist:n=>'Each reshuffle gives all prey '+n+' Toxin.',
 corrosion:n=>'Hits bypass '+n+' Guard.'
}
// Conditional bonuses are computed again when choosing the actual target.
const bonuses={
 guard:['half Guard',()=>S.guard/2],
 crowd:['2 per prey',()=>2*alive().length],
 discard:['1 per discard, max 10',()=>Math.min(10,S.spent.length)],
 lightDeck:['6 at 12 or fewer genes',()=>S.deck.length<=12?6:0],
 follow:['5 after an attack',()=>S.struck?5:0],
 wound:['1 per 5 HP missing',()=>Math.floor((S.max-S.hp)/5)],
 spent:['8 if last energy',c=>S.energy===c.cost?8:0],
 wall:['current Guard',()=>S.guard],
 blood:['10 at half HP or less',()=>S.hp*2<=S.max?10:0],
 bulk:['2 per Mass',()=>S.power*2],
 hide:['3 per Mass',()=>S.power*3],
 chitin:['per exhausted gene',c=>(c.exhaustCount=pileIDs('banished').length+(S.expiredExhaust||0))*c.perExhaust],
 doubleWall:['twice current Guard',()=>S.guard*2],
 feast:['4 per Mass',()=>S.power*4],
 lit:['2 at 3+ Light',()=>S.power>=3?2:0],
 beam:['2 per Light',()=>2*S.power],
 usedPlus:['3 per gene played this turn',()=>S.used*3],
 energy:['2 per energy left',c=>Math.max(0,S.energy-c.cost)*2],
 first:['5 if played first',()=>S.used===0?5:0],
 used:['2 per gene played this turn',()=>S.used*2],
 fullHand:['5 with 5+ in hand',()=>S.hand.length>=5?5:0],
 drawPile:['1 per draw pile card, max 8',()=>Math.min(8,S.pile.length)],
 surplus:['4 per energy left',c=>Math.max(0,S.energy-c.cost)*4],
 light:['1.5 per Light',()=>S.power*1.5],
 infected:['3 against poisoned prey',()=>target().toxin?3:0],
 weak:['6 against weakened prey',()=>target().weak?6:0],
 plague:['3 per poisoned prey',()=>3*alive().filter(e=>e.toxin).length],
 toxin:['2 per Toxin',()=>S.power*2],
 marked:['6 against exposed prey',()=>target().exposed?6:0]
}

// Keep the printed (including upgraded) numbers separate from combat values.
// A card shows damage before Guard. The prey preview resolves mitigation and kills.
function directDamage(c,foe){
 const raw=c.rawHit*(c.infectedDouble&&foe.toxin?2:1)+(foe.weak?S.rules.huntWeak||0:0)
 return modifiedHit(raw,S.playerWeak,foe.exposed,(S.playerDampen||0)-(foe.tracer||0),S.turn===S.lethargyTurn)
}
function card(id,live=false,repeat=null){
 if(contaminant(id)||curseOf(id)){
  const g=geneOf(id)
  if(remembered(id))return {...g,innate:true,retain:true,text:'Innate. Retain. '+g.text,description:'Innate. Retain. '+g.description}
  if(live&&g.pollution<4&&S.rules.microfilter){
   const text='Exhaust.'+(g.pollution===3?' If held at turn end, take 2 damage.':g.pollution===1?' Also Exhausts at turn end.':'')
   return {...g,cost:0,filtered:true,once:true,text,description:text}
  }
  return g
 }
 const gene=genes[base(id)],k=gene.kind,u=Number(upgraded(id))
 const pick=v=>Array.isArray(v)?v[u]:v
 const c={id:gene.id,name:gene.name+(u?'+':''),type:gene.type,tier:gene.tier,kind:k,
  cost:pick(gene.cost),hit:0,hits:1,add:0,block:0,life:0,draw:0,heal:0,energy:0,once:gene.type==='Power'}
 for(const [field,value] of Object.entries(gene.effects))c[field]=pick(value)
 c.target=c.area||(c.mist&&!c.hit&&!c.double)||c.doubleAll?'all':
  c.seed||c.hit||c.pulse||c.strip||c.weak||c.dampen||c.expose||c.sap||c.spreadHost||k===2&&(c.add||c.double)?'enemy':'self'
 c.model=c.rule?[5,6,4][k]:c.hits>1||c.area?3:c.block?1:c.hit?[0,6,4][k]:c.add?[5,6,4][k]:2
 if(c.voracity)c.hits+=retainedTurns(id)
 if(remembered(id))c.innate=c.retain=c.memory=true
 if(c.net)c.cost-=netDiscount(id)
 const bonus=c.by||c.guardBy
 if(live){
  c.printed={...c}
  if(infuseCost(c))c.lightAvailable=S.power
  if(c.type==='Power'&&S.rules.bud&&!S.budUsed)c.cost=0
  if(c.xCost){
   c.x=repeat?.x??S.energy
   c.cost=repeat?0:c.x
   c.hits=c.x
  }
  if(c.type==='Attack'&&S.freeAttack)c.cost=0
  if(c.id===spineId&&S.rules.bloom){c.area=true;c.target='all'}
  if(c.perSpine)c.hit+=c.perSpine*(c.spines=S.spines||0)
  if(c.repeatPoison&&target().toxin)c.hits++
  if(c.genome)c.hit+=c.genome*S.deck.filter(id=>{const e=geneOf(id).effects;return e.add||e.mist||e.onHit||e.clean||e.seed||e.double||e.doubleAll||e.spreadHost||['incubate','wall','mistTurn','cycleMist','deathMist','firstToxin'].includes(e.rule)}).length
  if(c.pay||c.upTo){
   c.payment=repeat?repeat.payment||0:c.upTo?Math.min(S.power,c.upTo):S.power>=c.pay?c.pay:0
   if(c.payment){
    c.hit+=c.plusHit||c.payment*(c.perLight||0)
    c.hits+=c.plusHits||0
    c.weak=c.plusWeak||0
    c.expose=c.plusExpose||0
    c.block+=c.plusBlock||0
    c.draw+=c.plusDraw||0
    c.delay=c.plusDelay||0
   }
  }
  c.modifiers=[]
  const buff=has(6),debuff=has(venomHelix)
  if(buff){
   if(c.impulse)c.impulse++
   if(c.afterLight)c.afterLight++
   if(c.rule==='strength'||c.rule==='dexterity')c.amount++
  }
  if(debuff)for(const key of ['weak','expose','dampen'])if(c[key])c[key]++
  if(c.add)c.stackValue=k===2?toxinAmount(c.add+debuff):c.add+buff
  if(c.clean&&debuff)c.clean++
  if(c.mist)c.mistValue=toxinAmount(c.mist+debuff)
  if(c.draw&&S.staticDraw){c.draw--;c.reducedDraw=true}
  if(['used','usedPlus'].includes(c.by))c.previous=S.used
  if(buff&&(c.kind!==2&&c.add||c.impulse||c.afterLight||['strength','dexterity'].includes(c.rule)))c.modifiers.push(acquisitionOrder().indexOf(6))
  if(debuff&&(c.kind===2&&c.add||c.mist||c.weak||c.dampen||c.expose||c.clean&&!target().toxin))c.modifiers.push(acquisitionOrder().indexOf(venomHelix))
  if(c.hit||c.weak||c.delay){
   const change=fn=>onEffect(fn,!!c.hit)
   trigger({
    attackBonus:change(n=>c.hit+=n),
    solar:onEffect(()=>c.hit+=Math.floor(S.power/2),c.type==='Attack'&&S.power>=2),
    firstHit:onEffect(n=>c.hit+=n,c.hit&&!S.struck),
    heavyHit:onEffect(n=>c.hit+=n,c.hit&&c.cost>=2),
    rayBoost:onEffect(n=>c.hit+=n,c.hit&&k===1&&S.power>=6),
    calcified:onEffect(n=>c.hit+=n,c.id===spineId),
    mouths:(n,mark)=>{if(c.hits>1&&!c.xCost){mark();c.hits+=n}},
    weakBonus:onEffect(n=>c.weak+=n,!!c.weak),
    delayBoost:onEffect(n=>c.delay+=n,!!c.delay),
    strength:onEffect(n=>c.hit+=n,c.type==='Attack')
   },c.modifiers)
  }
  // A repeat reuses the original Mass payment without consuming it again.
  const stacks=repeat?.spentStacks??S.power
  if(c.hit&&k===0)c.hit+=stacks
  if(bonus){
   const value=c.bonusValue=bonuses[bonus][1](c)
   c.boosted=value>0
   if(c.by)c.hit+=value
   else c.block+=value
  }
  c.scaled=!!(c.scale&&stacks||c.rays&&S.power>=3)
  if(c.scale)c.hit+=c.scale*stacks
  if(c.rays)c.hits+=Math.floor(S.power/3)
  if(c.hit){
   if(c.type==='Attack')c.hit+=2*(S.impulse||0)
   if(c.predation&&S.playerHurt){c.hit*=2;c.doubled=true}
   c.rawHit=c.hit
   c.hit=directDamage(c,target())
   if(c.area){
    const amounts=alive().map(foe=>directDamage(c,foe))
    if(amounts.length&&Math.min(...amounts)!==Math.max(...amounts))c.range=[Math.min(...amounts),Math.max(...amounts)]
   }
  }
  if(c.block)c.block=orderedGuard(c.block,c.modifiers)
 }
 c.text=geneText(c)
 return c
}

// Keep the printed effect separate from the total computed by the resolver.
function infuseCost(c){return c.pay||c.auto||c.upTo||(c.rule==='midnight'?2:0)}
function infuseText(c,markup,resolved){
 const base=c.printed||c,live=c.lightAvailable!=null
 const cost=infuseCost(base),parts=[]
 if(base.block)parts.push('Gain '+base.block+' Guard')
 if(base.hit)parts.push('Deal '+base.hit+' damage'+(base.hits>1?' × '+base.hits:'')+(base.area?' to all':''))
 if(base.draw)parts.push('Draw '+base.draw)
 if(base.discardFirst)parts.push('Discard 1')
 const compact=live&&markup&&!resolved
 const bonus=base.auto?(compact?'Play for 0 energy':'Play this gene without energy cost'):
  compact&&base.upTo?'+'+base.perLight+' to all per Light':
  base.upTo?'+'+base.perLight+' damage to all per Light spent':
  base.plusExpose?'Apply '+base.plusExpose+' Expose':
  base.plusWeak?'Apply '+base.plusWeak+' Weak'+(base.area?' to all':''):
  base.plusHit?'+'+base.plusHit+' damage':
  base.plusBlock?'+'+base.plusBlock+' Guard':
  base.plusHits?'+'+base.plusHits+(base.plusHits===1?' hit':' hits'):
  base.plusDraw?'Draw '+base.plusDraw+(base.draw?' more':''):
  'Deal '+base.plusDelay+' damage to all next turn'
 let line=base.rule==='midnight'?powerTexts.midnight(base.amount).slice(0,-1):
  (base.auto?(compact?'On discard, ':'When discarded, '):'')+'Infuse '+(base.upTo?'up to ':'')+cost+': '+bonus
 if(live){
  const paid=c.payment??(c.lightAvailable>=cost?cost:0)
  const state=c.pendingLight?'pending':paid?'ready':'short'
  const label=c.pendingLight?'Pending':paid?'✓':'×'
  if(markup)line='<em class="infusion '+state+'"><i aria-label="'+({short:'Insufficient Light',ready:'Enough Light',pending:'Awaiting choice'})[state]+'">'+label+'</i> '+line+'</em>'
  else line=label+' '+line
  if(!c.pendingLight){
   const metrics=[]
   if(base.upTo)metrics.push(paid+' Light')
   if(c.rawHit&&(c.hit!==base.hit||c.range||c.hits!==base.hits||base.upTo))
    metrics.push((c.range?c.range.join('–'):c.hit)+(c.hits>1?' × '+c.hits:'')+' damage')
   if(c.block!==base.block)metrics.push(c.block+' Guard')
   if(c.draw!==base.draw&&(base.draw||c.draw!==base.plusDraw))metrics.push('Draw '+c.draw)
   if(c.expose&&c.expose!==base.plusExpose)metrics.push(c.expose+' Expose')
   if(c.weak&&c.weak!==base.plusWeak)metrics.push(c.weak+' Weak')
   if(c.delay&&c.delay!==base.plusDelay)metrics.push(c.delay+' delayed')
   if(metrics.length)line+=' → '+metrics.join(' · ')
  }
 }
 parts.push(line)
 if(base.once&&!base.rule)parts.push('Exhaust')
 if(base.memory)parts.unshift('Innate','Retain')
 else if(base.retain)parts.push('Retain')
 return parts.join('. ')+'.'
}
function geneText(c,resolved=false,markup=false){
 if(infuseCost(c))return infuseText(c,markup,resolved)
 if(c.type==='Curse'||c.pollution)return c.text
 const k=c.kind,stat=cells[k][3],bonus=c.by||c.guardBy
 const text=[]
 function number(key,value=c[key]){
  const base=c.printed?.[key]??0
  if(!markup||!c.printed||base===value)return value
  return '<em class="value-'+(value>base?'up':'down')+'" title="Base '+base+'">'+value+'</em>'
 }
 if(c.legacy)text.push('Legacy')
 if(c.purgeHand)text.push(c.randomBurn?'Exhaust a random other gene':'Exhaust a chosen gene')
 if(c.sweep)text.push('Exhaust all non-attacks for '+c.per+' Guard each'+(c.swept==null?'':' · '+c.swept+' genes, '+guardGain(c.per*c.swept)+' Guard'))
 if(c.seed)text.push('Toxic Seed · apply '+c.seed+' Toxin at enemy turn end, then jump')
 if(c.refund)text.push('Discard to gain '+c.refund+' energy and Exhaust')
 if(c.redraw)text.push('Discard to draw '+c.redraw+' and Exhaust')
 if(c.life)text.push('Lose '+c.life+' HP')
 if(c.spend)text.push('Spend all '+stat)
 if(c.block||c.printed?.block)text.push('Gain '+number('block')+' Guard')
 if(c.strip)text.push(c.strip===true?(c.area?'Remove all prey Guard':'Remove Guard and Reflect'):'Remove '+c.strip+' Guard')
 if(c.hit||c.rawHit){
  const hit=c.range?c.range.map(n=>number('hit',n)).join('–'):number('hit')
  const amount=hit+(c.xCost?' × '+(c.x??'X'):c.hits>1?' × '+number('hits'):'')
  text.push(c.pierce?'Pierce · Deal '+amount:(c.area?'Hit all ':'Deal ')+amount)
 }
 if(c.xCost&&!resolved)text.push('X = available Energy')
 if(c.perSpine)text.push(c.spines!=null?'Includes '+c.spines+' × '+c.perSpine+' from Spines this turn':'+'+c.perSpine+' per Spine played this turn')
 if(c.predation)text.push(c.doubled?'Doubled by HP loss this turn':'Double if you lost HP this turn')
 if(c.voracity)text.push('+1 hit this combat each time Retained')
 if(c.killEnergy)text.push('On kill, gain 3 Energy')
 if(c.killMax)text.push('On kill, gain '+c.killMax+' Max HP')
 if(c.drainHP)text.push('Heal HP equal to HP damage dealt')
 if(c.impulse)text.push('Gain '+c.impulse+' Impulse')
 if(c.refundImpulse)text.push('Refund all Impulse')
 if(c.bend)text.push(c.printed&&!resolved?'Bends right ×'+c.bend+' at half damage':'Half damage to the next prey'+(c.bend===2?', then half again to the third':''))
 if(c.clean)text.push('If prey has no Toxin, apply '+c.clean+' Toxin')
 if(c.perExhaust&&(!c.printed||resolved))text.push('+'+c.perExhaust+' per exhausted gene'+(c.printed?' ('+c.printed.hit+' + '+c.exhaustCount+' × '+c.perExhaust+')':''))
 if(c.previous!=null&&resolved)text.push(c.previous+' previous plays')
 if(c.onHit)text.push('Apply '+c.onHit+' Toxin per unblocked hit'+(c.printed&&has(venomHelix)?' (+1 once per prey)':''))
 if(!resolved&&c.genome)text.push('+'+c.genome+' per Toxin gene in genome')
 if(c.repeatPoison&&!resolved)text.push('Hit twice against poisoned prey')
 if(c.infectedDouble&&!resolved)text.push('Double against poisoned prey')
 if(c.pulse)text.push('Trigger '+(c.area?'all ':'')+'Toxin × '+c.pulse)
 if(c.spendAfter)text.push('Clear Toxin')
 if(c.finish)text.push('Heal '+c.finish+' per kill')
 if(c.coil)text.push('Next Attack costs 0 energy')
 if(c.net)text.push('Costs 1 less each play this fight')
 if(c.add)text.push((k===2?'Apply ':'Gain ')+number('add',c.stackValue)+' '+stat)
 if(c.engulf)text.push('Keep all Mass into next turn')
 if(c.trap)text.push('Next turn create 1 Spine per attack fully blocked this turn (max 3)')
 if(c.double)text.push('Double '+stat)
 if(c.doubleAll)text.push('Double all Toxin')
 if(c.mist)text.push('All prey gain '+(c.mistRange?c.mistRange.map(n=>number('mist',n)).join('–'):number('mist',c.mistValue))+' Toxin')
 if(c.spreadHost)text.push('Copy target Toxin to all others')
 const status=[c.weak?'Weak '+number('weak'):'',c.expose?'Expose '+number('expose'):'',c.dampen?'Dampen '+number('dampen'):'',c.sap?'Sap '+c.sap:''].filter(Boolean)
 if(status.length)text.push((c.area||c.exposeAll?'All prey · ':'')+status.join(', '))
 if(c.discardFirst)text.push('Discard 1')
 if(c.draw)text.push('Draw '+number('draw'))
 if(c.discard&&!c.discardFirst)text.push('Discard '+c.discard+' of your choice')
 if(c.energy)text.push('+'+number('energy')+' energy')
 if(c.harvest)text.push('Heal '+c.harvest+' per poisoned prey')
 if(c.heal)text.push('Heal '+c.heal)
 if(c.spawn)text.push('Create '+c.spawn+' Spine'+(c.spawn>1?'s':''))
 if(c.swift)text.push('Gain 1 Mass after each Spine played this turn')
 if(c.loose)text.push('Next Spine this turn draws '+c.loose)
 if(c.clone||c.recover)text.push((c.clone?'Copy':'Return')+' last discard to hand')
 const later=[c.nextGuard?'+'+c.nextGuard+' Guard':'',c.nextDraw?'draw '+c.nextDraw:'',c.nextEnergy?'+'+c.nextEnergy+' energy':'',c.delay?'all prey lose '+number('delay')+' HP':''].filter(Boolean)
 if(later.length)text.push('Next turn · '+later.join(', '))
 if(c.rule)text.push(powerTexts[c.rule](c.amount,stat).slice(0,-1))
 if(c.afterLight)text.push('Gain '+c.afterLight+' Light')

 if(c.memory)text.unshift('Innate','Retain')
 else if(c.innate)text.unshift('Innate')
 if(c.once&&!c.rule)text.push('Exhaust')
 if(c.ethereal)text.push('Ethereal')
 if(c.retain&&!c.memory)text.push('Retain')
 if(!resolved&&!c.boosted&&!c.scaled){
  if(bonus&&!c.perExhaust)text.push('+'+bonuses[bonus][0])
  if(c.scale)text.push('+'+c.scale+' per '+stat)
  if(c.rays)text.push('+1 hit per 3 Light')
 }
 return text.join('. ')+'.'
}
// Map generation has its own stream. Only game decisions advance the saved RNG.
function rollRun(){
 S.randomState=(Math.imul(S.randomState,1664525)+1013904223)>>>0
 return S.randomState/4294967296
}
function localEncounter(id,n,rank,easy=false){
 const z=regionOf(n),boss=rank==='Boss',elite=rank==='Elite'
 // Preserve the 13-step combat difficulty curve across the longer floor.
 if(S?.version>=15)n=13*z+1+(n-firstNode(z))*12/13
 const index=regions[z].residents.indexOf(id)
 const weight=index<0?1:index<3?.8:index<6?1:1.19
 let hp=boss?[103,190,297,460][z]:(30+n*2.16+z*7)*(elite?1.22:weight)
 // Only tune ordinary hunts. Elite escorts also use resident move sets.
 if(S.rank==='Hunt'){
  // Openers get time to teach the deck, with lighter attacks. A pair
  // already has more combined health than a solo after formation scaling.
  if(easy)hp=(62+28*z)*(S.formation===1?1:.87)
  else{
   hp+=Math.max(0,10-5*z)
   if(S.formation===4)hp*=1.15
  }
 }
 hp*=(elite?1.13:boss?1:easy?1.26:1.52)*foes[id][2]
 const strength=(5.4+.286*n+(elite?2:0)+(boss?2.5:0))*(boss?.48:elite?.5:index>=0&&index<3?.48:.55)
 const moves=foes[id][4].split(' ').map(str=>{
   const [name,ratio,extra='']=str.split('/'),hits=+extra||1,code=+extra?'':extra.charAt(0)
   return [name,strength*ratio/hits,hits,code,(+extra.slice(1)||0)*(['s','h','g','a'].includes(code)?strength:1)]
 })
 return {hp,moves}
}
async function native(path){
 if(!['localhost','127.0.0.1'].includes(location.hostname))return null
 try{return await (await fetch('/'+path,{signal:AbortSignal.timeout(2200)})).json()}catch{return null}
}
