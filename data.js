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
 ['Chloroplast','Restore 1 energy every 10 cards played in combat. Progress carries across turns.'],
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
const base=id=>id%upgradeOffset
const upgraded=id=>id>=upgradeOffset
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
 ['ballast','Ballast',0,'Starts on top of your deck. Exhaust at turn end.'],
 ['dead','Dead weight',4,'']
].map(([key,name,model,desc],i)=>({
 id:990+i,key,name,model,type:'Curse',tier:curseTier,cost:key==='rupture'?1:'–',
 description:desc||'No other effect.',text:((key==='rupture'?'':'Unplayable. ')+desc).trim(),target:'self',
 effects:{},hit:0,hits:1,life:0,energy:0,block:0,heal:0,draw:0
}))
const curse=Object.fromEntries(curses.map(c=>[c.key,c.id]))
const curseOf=id=>curses[id-990]
const canUpgrade=id=>!curseOf(id)&&!upgraded(id)
const geneOf=id=>curseOf(id)??genes[base(id)]
const genes=[],libraries=cells.map(()=>[]),starters=cells.map(()=>({}))
function pool(kind,rarity,type,rows){
 // Override rarity in place to preserve numeric gene IDs in existing saves.
 for(const [name,cost,effects,tier=rarity] of rows){
  const id=genes.length
  const gene={id,kind,name,cost,type,tier:tiers[tier],effects}
  genes.push(gene)
  libraries[kind].push(gene)
  if(effects.starter)starters[kind][effects.starter]=id
 }
}

// Amoeba
pool(0, 0, 'Attack', [
 ['Pseudopod', 1, {hit:[7,10],starter:'main'}],
 ['Spine', 0, {hit:[4,6]}],
 ['Split Fang', 1, {hit:[3,4],hits:2,starter:'special'}],
 ['Tidal Slap', 1, {hit:[6,8],area:true}],
 ['Digest', 1, {hit:[6,9],add:1}],
 ['Bite', 1, {hit:[10,14]}],
 ['Wet Whip', 1, {hit:3,hits:[3,4]}],
 ['Gristle Saw', 2, {hit:[6,8],hits:3}],
 ['Feeding Frenzy', 2, {hit:[4,5],hits:2,area:true}],
 ['Plunge', 2, {hit:[18,24]}],
 ['Cell Rupture', 1, {hit:[14,18],life:3}],
 ['Hooked Arm', 1, {hit:[5,7],weak:2}],
 ['Razor Fold', 0, {hit:[3,5],pierce:true}],
 ['Clasp', 1, {hit:[5,7],block:[5,7]}],
 ['Hard Knuckle', 1, {hit:[4,7],by:'guard'}],
 ['Hollow Tooth', 1, {hit:[7,10],finish:5,once:true}],
 ['Cytoplasm Jet', 2, {hit:[10,13],area:true,life:2}],
 ['Gulp', 1, {hit:[7,9],draw:1}],
 ['Skewer', 1, {hit:[8,11],pierce:true}],
 ['Rolling Pin', 2, {hit:[11,15],strip:true}],
 ['Brine Lash', 1, {hit:[7,10],retain:true}],
 ['Brood Rush', 1, {hit:[4,6],by:'crowd'}],
 ['Bone Picker', 1, {hit:[4,7],by:'discard'}],
 ['Osmotic Blow', 1, {hit:[6,9],by:'lightDeck'}],
 ['Serrated Lip', 1, {hit:[4,6],expose:2}],
 ['Drag Under', 2, {hit:[13,16],weak:4}],
 ['Crush', 2, {hit:[8,13],by:'bulk'}],
 ['Needle Spray', 0, {hit:[3,5],area:true,once:true}],
 ['Squeeze', 1, {hit:[4,7],hits:2,life:2}],
 ['Scavenge', 1, {hit:[7,10],heal:[3,4],once:true}],
 ['Battering Ram', 2, {hit:[13,17],block:6}],
 ['Second Wind', 1, {hit:[5,8],by:'follow'}],
 ['Splashback', 1, {hit:[4,6],area:true,block:4}],
 ['Gnash', 1, {hit:[5,8],by:'wound'}],
 ['Rake', 1, {hit:[3,4],hits:2,strip:true}],
 ['Lobe Toss', 1, {hit:[6,8],spawn:1}],
 ['Heavy Meal', 2, {hit:[12,16],add:4}],
 ['Last Lunge', 1, {hit:[6,10],by:'spent'}]
])
pool(0, 0, 'Skill', [
 ['Membrane', 1, {block:[6,9],starter:'shield'}],
 ['Absorb', 1, {block:[4,7],add:2,starter:'core'}],
 ['Engulf', 1, {block:[4,6],add:[2,3]}],
 ['Cell Wall', 2, {block:[17,23]}],
 ['Brace', 1, {block:[9,13]}],
 ['Osmosis', 0, {draw:[2,3],once:true}],
 ['Polymorph', 1, {block:6,draw:[1,2]}],
 ['Reclaim', 1, {block:[4,7],guardBy:'discard'}],
 ['Stretch', 0, {block:[4,6]}],
 ['Harden', 1, {block:[3,6],guardBy:'bulk'}],
 ['Thicken', 1, {add:[4,6]}],
 ['Shed Skin', 0, {life:2,block:[8,10]}],
 ['Reserve Fat', 1, {add:[3,5],retain:true}],
 ['Feed the Fold', 0, {add:[2,3],once:true,draw:1}],
 ['Wrap', 1, {block:[6,8],weak:2}],
 ['Full Belly', 2, {heal:[6,9],block:10,once:true}],
 ['Swift Bud', 1, {spawn:[2,3]}],
 ['Roll Inward', 1, {block:[8,11],retain:true}],
 ['Cavity', 1, {block:[4,6],nextGuard:6}],
 ['Loose Strand', 0, {spawn:[1,2],once:true}],
 ['Elastic Hide', 1, {block:[6,9],guardBy:'crowd'}],
 ['Soft Landing', 0, {nextGuard:[6,9]}],
 ['Leach', 1, {weak:[4,6],draw:1}],
 ['Calcium Sink', 1, {block:[5,8],strip:true}],
 ['Molten Core', 1, {add:[6,8],life:3}],
 ['Sacrificial Lobe', 0, {life:3,energy:1,draw:[1,2],once:true}],
 ['Envelop', 2, {block:[12,16],add:4}],
 ['Anchor', 1, {block:[5,8],nextEnergy:1}],
 ['Flexible Shell', 1, {block:[5,7],guardBy:'follow'}],
 ['Reform', 1, {heal:[4,6],add:2,once:true}],
 ['Pin Down', 1, {expose:[3,5],draw:1}],
 ['Swallow Air', 0, {nextEnergy:[1,2],once:true}],
 ['Growth Ring', 1, {add:[2,4],draw:1}],
 ['Spare Limbs', 1, {spawn:[1,2],block:5}],
 ['Pocket', 1, {recover:true,block:[4,7]}],
 ['Coil Up', 1, {block:[5,8],guardBy:'wound'}],
 ['Deep Breath', 1, {draw:[2,3],nextDraw:1}],
 ['Divide', 0, {add:[3,5],spawn:1,once:true}]
])
pool(0, 1, 'Attack', [
 ['Fang Torrent', 2, {hit:[4,6],hits:4}],
 ['Voracity', 2, {hit:[4,6],hits:3,add:3}],
 ['Cytokinesis', 2, {hit:[5,7],hits:2,area:true}],
 ['Tearing Edge', 1, {hit:[5,7],hits:2,pierce:true}],
 ['Chitin Hammer', 2, {hit:[6,11],by:'chitin'}],
 ['Spore Cloud', 1, {hit:[2,3],hits:4}],
 ['Abyssal Maw', 2, {hit:[21,28],finish:9,once:true}],
 ['Forked Tongue', 1, {hit:[5,7],hits:2,weak:3}],
 ['Blooming Wound', 1, {hit:[7,9],area:true,add:3,life:3}],
 ['Double Take', 1, {hit:[8,11],clone:true,once:true}],
 ['Predation', 1, {hit:[7,10],by:'blood'}]
])
pool(0, 1, 'Skill', [
 ['Mitosis', [1,0], {add:1,double:true,once:true}],
 ['Thick Skin', 1, {block:[3,6],guardBy:'hide'}],
 ['Budding', 1, {draw:2,add:[3,5]}],
 ['Metabolic Rush', 0, {energy:[1,2],draw:1,once:true},2],
 ['Fission', [1,0], {clone:true,spawn:1,once:true}],
 ['Choke', 1, {weak:[3,4],area:true}],
 ['Slough', 1, {block:[13,17],draw:2,life:3}],
 ['Liquid Armor', 1, {block:[6,9],guardBy:'wall',once:true}],
 ['Engorgement', 1, {add:[5,8],energy:1,once:true}],
 ['Divide Again', 1, {spawn:[3,4],add:2}],
 ['Restitch', 1, {heal:[6,9],recover:true,once:true}]
])
pool(0, 1, 'Power', [
 ['Graft', 1, {rule:'regen',amount:[1,2]}],
 ['Carapace', 1, {block:[10,14],rule:'armor',amount:[2,3]}],
 ['Scar Tissue', 1, {rule:'painGuard',amount:[4,6]}],
 ['Rapid Budding', 1, {rule:'spawnTurn',amount:[1,2]}],
 ['Jaw Hinge', 1, {rule:'firstMass',amount:[2,3]}],
 ['Bone Deposits', 1, {rule:'killGuard',amount:[6,10]}],
 ['Pulse Feeding', 1, {rule:'thirdMass',amount:[2,4]}],
 ['Slime Trail', 1, {rule:'zeroGuard',amount:[2,3]}],
 ['Reassembly', 1, {rule:'reshuffleMass',amount:[4,6]}],
 ['Stored Pressure', 1, {rule:'keepMass',amount:[2,4]}]
])
pool(0, 2, 'Attack', [
 ['Cell Fusion', 2, {hit:[7,12],by:'doubleWall'}],
 ['Rupture', 2, {hit:1,area:true,spend:true,scale:[5,7]}],
 ['Hundred Teeth', 3, {hit:[3,4],hits:6,pierce:true}],
 ['Colony Collapse', 2, {hit:[12,17],area:true,by:'wound',finish:3,once:true}]
])
pool(0, 2, 'Skill', [
 ['Body Double', [1,0], {clone:true,draw:2,energy:1,once:true}],
 ['Red Harvest', 0, {life:6,add:[9,12],draw:2,once:true}],
 ['Fossilize', 1, {block:[10,15],guardBy:'feast',spend:true},1],
 ['Brood Chamber', 1, {spawn:4,add:[4,6],once:true}]
])
pool(0, 2, 'Power', [
 ['Reactive Gel', 1, {rule:'gel',amount:[2,3]}],
 ['Many Mouths', [2,1], {rule:'mouths',amount:1}],
 ['Ravenous Heart', 2, {rule:'killHeal',amount:[4,6]}],
 ['Endless Fission', [2,1], {rule:'firstClone',amount:1}]
])

// Euglena
pool(1, 0, 'Attack', [
 ['Sun Lance', 1, {hit:[7,10],starter:'main'}],
 ['Spark', 0, {hit:[3,5],nextDraw:1,once:true}],
 ['Solar Flare', 1, {hit:[4,7],by:'beam',starter:'special'}],
 ['Sun Shower', 1, {hit:[5,7],area:true}],
 ['Photon Bite', 1, {hit:[5,8],add:2}],
 ['Ray Fan', 1, {hit:[2,3],hits:3}],
 ['Bent Beam', 1, {hit:[5,8],by:'energy'}],
 ['Daybreak Dart', 1, {hit:[5,7],nextEnergy:1}],
 ['Iris Blade', 1, {hit:[6,9],by:'first'}],
 ['Prism Cut', 1, {hit:[6,8],draw:1,pierce:true}],
 ['Glimmer', 0, {hit:[2,4],add:1,once:true}],
 ['Parhelion', 2, {hit:[7,9],hits:2,add:2}],
 ['Green Flash', 1, {hit:[5,7],area:true,by:'lit'}],
 ['Arc Lamp', 1, {hit:[4,6],delay:6}],
 ['Light Leak', 0, {hit:[4,6],by:'lit',once:true}],
 ['Corona', 2, {hit:[9,12],area:true,block:4}],
 ['Backscatter', 1, {hit:[4,6],block:6}],
 ['Glass Knife', 1, {hit:[7,10],strip:true}],
 ['Illumination', 1, {hit:[6,8],expose:2,draw:1}],
 ['Pressure Beam', 2, {hit:[15,20],by:'lit'}],
 ['Diffusion', 1, {hit:[5,7],area:true,draw:1}],
 ['Polar Split', 1, {hit:[3,5],hits:2,retain:true}],
 ['Late Afternoon', 1, {hit:[5,8],by:'used'}],
 ['Axial Strike', 1, {hit:[6,9],by:'fullHand'}],
 ['Dawn Spear', 2, {hit:[12,17],nextDraw:2}],
 ['Warm Front', 1, {hit:[7,9],nextGuard:4}],
 ['Sunspot Burst', 1, {hit:[3,5],hits:2,add:1}],
 ['Chloroplast Jet', 1, {hit:[6,9],by:'drawPile'}],
 ['Flicker', 1, {hit:[4,6],draw:2}],
 ['Flare Trail', 1, {hit:[4,7],add:1,nextDraw:1}],
 ['Piercing Noon', 2, {hit:[13,18],pierce:true,retain:true}],
 ['Blue Shift', 1, {hit:[5,7],weak:2,nextDraw:1}],
 ['Sunburn', 1, {hit:[7,10],delay:3}],
 ['Twilight Arc', 2, {hit:[11,14],area:true,retain:true}]
])
pool(1, 0, 'Skill', [
 ['Pellicle', 1, {block:[6,9],starter:'shield'}],
 ['Radiate', 1, {block:[4,7],add:1,once:true,starter:'core'}],
 ['Sun Bath', 1, {block:[3,6],add:[3,4]}],
 ['Light Cycle', 1, {draw:2,add:[2,3]}],
 ['Wax Coat', 1, {block:[7,10],guardBy:'lit'}],
 ['Morning Mist', 1, {block:[5,8],nextGuard:5}],
 ['Pool Light', 0, {add:[2,3],once:true}],
 ['Focus Lens', 1, {add:[4,6]}],
 ['Leaf Cover', 1, {block:[8,11],nextDraw:1}],
 ['Dark Phase', 1, {block:[10,14],nextEnergy:1,once:true}],
 ['Luminous Veil', 2, {block:[12,16],add:3}],
 ['Solar Sail', 1, {block:[6,9],guardBy:'energy'}],
 ['Blind Spot', 1, {weak:[3,5],add:1}],
 ['Chlorophyll', 1, {add:[2,4],nextGuard:7}],
 ['Thermal Lift', 0, {energy:[1,2],once:true}],
 ['Quick Current', 0, {draw:1,nextDraw:[1,2],once:true}],
 ['Sundial', 1, {nextEnergy:[1,2],draw:1}],
 ['Chromatic Skin', 1, {block:[5,7],guardBy:'fullHand'}],
 ['Pending Charge', 0, {nextEnergy:1,nextGuard:[3,6],once:true}],
 ['Capture', 1, {block:[4,7],recover:true,retain:true}],
 ['Fold Light', 1, {block:[8,11],guardBy:'spent'}],
 ['Refuel', 1, {draw:[2,3],energy:1,once:true}],
 ['Cold Storage', 1, {add:[3,4],retain:true,nextDraw:1}],
 ['Golden Hour', 1, {heal:[4,6],add:1,nextDraw:1,once:true}],
 ['Orbit', 0, {nextDraw:[2,3],once:true}],
 ['Scintillate', 1, {expose:[3,5],add:2}],
 ['Solar Wind', 1, {delay:[9,13],block:4}],
 ['Glide', 0, {block:[3,5],retain:true}],
 ['Turbine', 1, {block:[5,8],guardBy:'used'}],
 ['Spiral Lens', 1, {block:[5,8],add:1,draw:1}],
 ['Iridescence', 2, {block:[15,20],draw:2}],
 ['Cellular Clock', 1, {nextGuard:[10,14],nextDraw:2}],
 ['High Tide', 1, {add:[3,5],nextEnergy:1}],
 ['Blue Filter', 1, {strip:true,block:[7,10],nextDraw:1}]
])
pool(1, 1, 'Attack', [
 ['Solar Storm', 2, {hit:[6,11],scale:4}],
 ['Refraction', 1, {hit:[2,3],hits:3,rays:true}],
 ['Starburst', 2, {hit:[4,6],hits:2,area:true,by:'lit'}],
 ['Dawn Spiral', 2, {hit:[4,6],hits:3,add:4}],
 ['Afterglow', 1, {hit:[6,9],by:'surplus'}],
 ['Focusing Prism', 1, {hit:[3,6],pierce:true,scale:2}],
 ['Binary Sun', 2, {hit:[8,10],hits:2,delay:10}],
 ['Twin Eclipse', 1, {hit:[6,8],hits:2,nextEnergy:1,once:true}],
 ['Solar Array', 2, {hit:[8,11],area:true,scale:2}],
 ['Spectral Sweep', 1, {hit:[5,8],area:true,strip:true}],
 ['Luminous Echo', 1, {hit:[8,10],recover:true,nextDraw:1}],
 ['Overexpose', 2, {hit:[16,20],expose:[4,5]}],
 ['Magnetic Storm', 1, {hit:[3,4],hits:3,by:'lit',draw:1}]
])
pool(1, 1, 'Skill', [
 ['Sunspot', [1,0], {add:1,double:true,once:true}],
 ['Leaf Shield', 1, {block:[3,6],guardBy:'light'}],
 ['Refract', 0, {draw:1,add:[3,5],energy:1,once:true}],
 ['Harvest Noon', 1, {block:[4,8],guardBy:'surplus'}],
 ['Photon Bank', 1, {nextEnergy:[2,3],nextDraw:2,once:true}],
 ['Slow Burn', 1, {delay:[15,20],retain:true}],
 ['Ray Shield', 1, {block:[6,8],delay:[10,13]}],
 ['Drift Net', 1, {recover:true,draw:[2,3],block:3}],
 ['Light Well', 2, {add:[7,10],block:9}],
 ['Flash Freeze', 1, {weak:[2,3],area:true,add:2}],
 ['Warm Pulse', 1, {heal:[5,8],nextEnergy:1,draw:1,once:true}],
 ['Solar Return', [1,0], {recover:true,add:4,once:true}]
])
pool(1, 1, 'Power', [
 ['Daybreak', 1, {rule:'regen',amount:[2,3]}],
 ['Sun Mantle', 1, {rule:'armor',amount:[3,4]}],
 ['Battery', 1, {rule:'reserve',amount:[1,2]}],
 ['Chlorophyll Loop', 1, {rule:'cycleLight',amount:[2,4]}],
 ['Halo', 1, {rule:'litGuard',amount:[3,5]}],
 ['Tidal Lens', 1, {rule:'fullDraw',amount:[1,2]}],
 ['Heat Sink', 1, {rule:'bankGuard',amount:[2,3]}],
 ['Dawn Chorus', 1, {rule:'firstSkillLight',amount:[2,3]}],
 ['Scattering', 1, {rule:'delayBoost',amount:[5,8]}],
 ['Photic Memory', 1, {rule:'lateDraw',amount:[1,2]}],
 ['Radiant Spine', 1, {rule:'rayBoost',amount:[2,3]}]
])
pool(1, 2, 'Attack', [
 ['Supernova', 2, {hit:[9,15],scale:6,draw:1}],
 ['Nova Core', 2, {hit:1,area:true,spend:true,scale:[4,6]}],
 ['Crown of Fire', 3, {hit:[8,10],hits:3,area:true}],
 ['Time Lapse', 2, {hit:[18,24],delay:20,retain:true}],
 ['Whiteout', 2, {hit:[12,16],area:true,weak:4,strip:true}],
 ['Heliosphere', 1, {hit:[4,6],hits:2,by:'surplus',once:true}]
])
pool(1, 2, 'Skill', [
 ['Overdrive', 0, {energy:[2,3],draw:2,life:4,once:true}],
 ['Sun Vault', 1, {block:[14,18],guardBy:'beam',spend:true,nextEnergy:3}],
 ['Stellar Nursery', 1, {add:[6,9],draw:3,once:true}],
 ['Second Sunrise', 1, {nextEnergy:[3,4],nextDraw:3,nextGuard:16,once:true}],
 ['Nightfall', 2, {delay:[32,44],weak:3,area:true,once:true}]
])
pool(1, 2, 'Power', [
 ['Prism Eye', 1, {rule:'prism',amount:[1,2]}],
 ['Aurora', 1, {rule:'aurora',amount:[2,4]}],
 ['Solar Furnace', 2, {rule:'extraEnergy',amount:[1,2]}],
 ['Midnight Sun', 2, {rule:'lightPulse',amount:[1,2]}],
 ['Twin Stars', [2,1], {rule:'echoDelay',amount:1}]
])

// Stentor
pool(2, 0, 'Attack', [
 ['Ciliary Snap', 1, {hit:[7,10],starter:'main'}],
 ['Bristle', 0, {hit:[3,5],by:'infected'}],
 ['Bloom', 1, {hit:[4,7],pulse:1,starter:'special'}],
 ['Nettle Wave', 1, {hit:[4,6],area:true,mist:1}],
 ['Venom Fang', 1, {hit:[5,7],add:3}],
 ['Barbed Tip', 1, {hit:[6,9],pierce:true,add:1}],
 ['Gland Sting', 1, {hit:[4,6],add:4}],
 ['Filament Fan', 1, {hit:[2,3],hits:3,add:1}],
 ['Viper Coil', 1, {hit:[6,8],weak:2}],
 ['Reed Cutter', 1, {hit:[6,9],by:'infected'}],
 ['Rasp', 1, {hit:[3,4],hits:2,expose:1}],
 ['Black Thread', 1, {hit:[7,10],by:'weak'}],
 ['Bitter Rain', 2, {hit:[8,11],area:true,mist:2}],
 ['Mucus Dart', 1, {hit:[4,7],add:2,draw:1}],
 ['Lure', 0, {hit:[2,4],expose:1,once:true}],
 ['Acid Rinse', 1, {hit:[6,9],strip:true,add:1}],
 ['Spindle', 1, {hit:[5,8],block:4,add:1}],
 ['Septic Hook', 1, {hit:[7,11],by:'plague'}],
 ['Crosscurrent', 1, {hit:[5,7],area:true,weak:1}],
 ['Reflex Lash', 1, {hit:[6,9],retain:true,add:1}],
 ['Torn Cilia', 1, {hit:[3,4],hits:3,life:2}],
 ['Thorn Cage', 2, {hit:[13,16],block:7}],
 ['Lancing Pain', 2, {hit:[8,10],hits:2,pierce:true}],
 ['Blood Scent', 1, {hit:[7,9],finish:4,add:1,once:true}],
 ['Constrict', 1, {hit:[5,8],sap:2}],
 ['Mottle', 1, {hit:[3,5],by:'toxin'}],
 ['Toxic Wake', 1, {hit:[3,5],area:true,mist:2}],
 ['Bleating Horn', 2, {hit:[14,18],weak:3}],
 ['Ink Slash', 1, {hit:[5,8],by:'marked'}],
 ['Serrated Edge', 1, {hit:[4,6],hits:2,by:'infected'}],
 ['Erode', 1, {hit:[5,7],strip:true,expose:1}]
])
pool(2, 0, 'Skill', [
 ['Sheath', 1, {block:[6,9],starter:'shield'}],
 ['Secrete', 1, {block:[3,6],add:1,once:true,starter:'core'}],
 ['Venom Sac', 1, {block:[4,6],add:[5,7]}],
 ['Efflux', 1, {draw:2,add:[3,5]}],
 ['Brackish Cloud', 1, {mist:[2,3],draw:1}],
 ['Toxic Film', 1, {block:[6,9],mist:1}],
 ['Dilute', 1, {weak:[3,5],block:4}],
 ['Blindside', 1, {weak:[3,4],expose:2}],
 ['Sour Coil', 1, {block:[7,10],guardBy:'plague'}],
 ['Mire', 1, {add:[3,5],weak:2}],
 ['Thin Coat', 0, {block:[3,5],add:1,once:true}],
 ['Hooked Spores', 1, {add:[4,6],retain:true}],
 ['Cilia Screen', 2, {block:[13,18],add:2}],
 ['Float Away', 0, {nextGuard:[5,8],draw:1,once:true}],
 ['Rot', 1, {add:[6,8]}],
 ['Seed Wound', 0, {add:[3,5],once:true}],
 ['Baffle', 1, {sap:[2,3],block:6}],
 ['Venom Drip', 1, {add:[4,6],nextDraw:1}],
 ['Caustic Bath', 1, {strip:true,add:[5,7]}],
 ['Ink Pool', 1, {weak:[1,2],area:true,mist:1}],
 ['Shrivel', 1, {weak:[4,6],retain:true}],
 ['Slime Net', 1, {block:[5,8],guardBy:'weak'}],
 ['Shed Poison', 1, {heal:[4,6],mist:2,once:true}],
 ['Turn Aside', 1, {block:[7,9],guardBy:'marked'}],
 ['Feint', 1, {block:[5,8],expose:2}],
 ['Bile', 1, {add:[3,4],expose:2}],
 ['Blight', 1, {mist:[3,4]}],
 ['Foul Current', 1, {sap:[1,2],area:true,draw:1}],
 ['Ebb', 1, {recover:true,weak:[1,2]}],
 ['Hide in Silt', 1, {block:[6,9],nextGuard:4,retain:true}],
 ['Horn Call', 1, {draw:[2,3],weak:1}]
])
pool(2, 1, 'Attack', [
 ['Red Tide', 2, {hit:[10,15],double:true}],
 ['Cilia Storm', 1, {hit:[2,3],hits:4,add:1}],
 ['Plague Wind', 2, {hit:[4,6],hits:3,add:5}],
 ['Cilia Cyclone', 2, {hit:[5,7],hits:2,area:true,mist:1}],
 ['Black Needle', 1, {hit:[4,7],by:'toxin',pierce:true}],
 ['Clean Cut', 1, {hit:[5,7],scale:3,spend:true}],
 ['Acid Storm', 2, {hit:[8,12],area:true,strip:true,mist:3}],
 ['Hemorrhage', 1, {hit:[2,4],hits:2,pulse:2}],
 ['Miasma', 1, {hit:[4,7],area:true,by:'plague'}],
 ['Crippling Bite', 2, {hit:[12,16],weak:4,sap:2}],
 ['Fester', 1, {hit:[5,8],pulse:1,add:2}],
 ['Brood Poison', 1, {hit:[6,8],by:'plague',mist:2}],
 ['Hair Trigger', 0, {hit:[3,5],pulse:1,once:true}],
 ['Reflux', 1, {hit:[5,8],add:3,recover:true}]
])
pool(2, 1, 'Skill', [
 ['Virulence', [1,0], {add:1,double:true,once:true}],
 ['Antitoxin', 1, {block:[3,6],guardBy:'toxin'}],
 ['Catalyze', 0, {pulse:[1,2],draw:1,once:true}],
 ['Spore Transfer', 1, {mist:[3,5],block:6}],
 ['Agony', 1, {weak:[4,6],add:4}],
 ['Bioluminescence', 1, {expose:[2,3],area:true,draw:1}],
 ['Paralysis', 2, {weak:[5,7],area:true}],
 ['Vile Reservoir', 1, {block:[5,7],guardBy:'toxin',spend:true}],
 ['Venom Bloom', 2, {double:true,block:[9,13]}],
 ['Noxious Gift', 0, {add:[7,10],life:3,once:true}],
 ['Seal Wounds', 1, {heal:[5,7],block:7,weak:2,once:true}],
 ['Whirlpool', 2, {mist:[5,7],sap:2,area:true}],
 ['Metastasis', [1,0], {mist:2,double:true,once:true}]
])
pool(2, 1, 'Power', [
 ['Incubate', 1, {rule:'regen',amount:[3,4]}],
 ['Alkaloid Skin', 1, {rule:'toxinGuard',amount:[2,4]}],
 ['Spore Vent', 1, {rule:'mistTurn',amount:[1,2]}],
 ['Recycling', 1, {rule:'cycle',amount:[5,8]}],
 ['Parasitism', 1, {rule:'killDraw',amount:[1,2]}],
 ['Acrid Mucus', 1, {rule:'weakBonus',amount:[1,2]}],
 ['Nerve Lattice', 1, {rule:'debuffGuard',amount:[3,5]}],
 ['Dissolving Cilia', 1, {rule:'firstToxin',amount:[3,5]}],
 ['Widowmaker', 1, {rule:'huntWeak',amount:[2,3]}],
 ['Backwash', 1, {rule:'cycleMist',amount:[2,3]}],
 ['Seep', 1, {rule:'corrosion',amount:[3,5]}]
])
pool(2, 2, 'Attack', [
 ['Septic Shock', 2, {hit:[7,12],pulse:2}],
 ['Lysis', 2, {hit:1,area:true,spend:true,scale:[3,5]}],
 ['Toxic Avalanche', 3, {hit:[15,20],area:true,mist:8}],
 ['Rotting Spear', 1, {hit:[6,9],scale:4,spend:true,pierce:true}],
 ['Funeral Bell', 2, {hit:[8,11],area:true,pulse:1}],
 ['Black Spiral', 2, {hit:[4,5],hits:5,by:'infected',add:4}],
 ['Venom Lance', 2, {hit:[12,16],double:true,pulse:1}]
])
pool(2, 2, 'Skill', [
 ['Plague Vessel', 1, {mist:[6,9],weak:2,area:true,once:true}],
 ['Liquefy', 1, {pulse:[2,3],spendAfter:true,once:true}],
 ['Red Mist', [1,0], {doubleAll:true,once:true}],
 ['Stasis', 1, {weak:[6,8],area:true,block:10,once:true}],
 ['Host Exchange', 1, {spreadHost:true,block:[8,12],once:true}],
 ['Death Cap', 0, {mist:[5,7],draw:2,life:5,once:true}],
 ['Symbiotic Rot', 1, {harvest:[3,5],draw:2,once:true}]
])
pool(2, 2, 'Power', [
 ['Contagion', 1, {rule:'spread',amount:[50,100]}],
 ['Chain Reaction', [2,1], {rule:'chain',amount:1}],
 ['Fever Cycle', 2, {rule:'toxinAmp',amount:[1,2]}],
 ['Venom Engine', 2, {rule:'poisonEnergy',amount:[1,2]}],
 ['Carrion Cloud', 1, {rule:'deathMist',amount:[4,7]}],
 ['Neural Collapse', 2, {rule:'venomWeak',amount:[2,3]}]
])

const spineId=genes.find(g=>g.name==='Spine').id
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
  ['Guard scaling','Turn high Guard into damage or double your defenses.',['Hard Knuckle','Chitin Hammer','Liquid Armor']],
  ['Spines','Generate free attacks that benefit from Mass.',['Loose Strand','Swift Bud','Lobe Toss']],
  ['Mass sustain','Gain Mass on reshuffles and carry it into your next turn.',['Sticky foot','Stiff gel','Clinging film']],
  ['Retain','Save a gene for the turn when you need it.',['Reserve Fat','Roll Inward','Brine Lash']],
  ['Flurries','Make every point of Mass count across multiple hits.',['Fang Torrent','Voracity','Many Mouths']],
  ['HP costs','Trade health for a stronger turn.',['Scar Tissue','Squeeze','Slough']],
  ['Spine generation','Build a steady supply of free attacks.',['Rapid Budding','Divide Again','Brood Chamber']],
  ['Mass storage','Double or preserve Mass to set up a bigger attack.',['Mitosis','Stored Pressure','Reassembly']],
  ['Attack engines','Gain Guard when paying HP, make Spines and gain Mass from attacks.',['Scab','Barbed skin','Colony mind']],
  ['Discard recovery','Retrieve discarded genes to repeat a combo.',['Pocket','Restitch','Double Take']],
  ['Wounded','Turn low health into an advantage.',['Gnash','Coil Up','Predation']],
  ['Kill rewards','Chain kills to heal or defend.',['Colony Collapse','Ravenous Heart','Bone Deposits']],
  ['Fission','Copy discarded genes or repeat your first reusable attack.',['Body Double','Fission','Endless Fission']]
 ],
 [ // Euglena
  ['Light','Every 3 stored Light grants 1 energy each turn.',[]],
  ['Delay','Store damage that hits all prey next turn.',['Arc Lamp','Sunburn','Solar Wind']],
  ['Next-turn energy','Bank energy for a bigger turn.',['Dark Phase','Sundial','Photon Bank']],
  ['Light thresholds','Unlock stronger effects by building Light.',['Green Flash','Magnetic Storm','Halo']],
  ['Light generation','Build Light on reshuffles and convert it into Guard and draws.',['Sun cup','Sunfleck','Green mirror']],
  ['Retain','Wait for enough Light or energy before playing a gene.',['Cold Storage','Glide','Polar Split']],
  ['Flurries','Turn Light and damage bonuses into stronger repeated hits.',['Refraction','Dawn Spiral','Radiant Spine']],
  ['Energy reserves','Turn saved energy into damage or Guard.',['Battery','Heat Sink','Bent Beam']],
  ['Delayed bursts','Store more damage for the start of your next turn.',['Slow Burn','Scattering','Ray Shield']],
  ['Surplus energy','Scale attacks and Guard with energy you have left when playing a gene.',['Afterglow','Heliosphere','Harvest Noon']],
  ['Light and Delay','Strengthen delayed attacks and deal more damage with stored Light.',['Slow lens','Dusk prism','Heliostat']],
  ['Discard recovery','Bring back a gene from your discard pile.',['Capture','Drift Net','Luminous Echo']],
  ['Gene chains','Build momentum by playing several genes in a turn.',['Late Afternoon','Turbine','Photic Memory']],
  ['Delay echoes','Make stored damage strike even harder.',['Binary Sun','Time Lapse','Twin Stars']],
  ['Light bursts','Multiply Light or spend it for a decisive burst.',['Sunspot','Nova Core','Sun Vault']]
 ],
 [ // Stentor
  ['Toxin','Poison prey and trigger Toxin early with Bloom.',[]],
  ['Mist','Poison the whole formation with one gene.',['Nettle Wave','Brackish Cloud','Toxic Film']],
  ['Expose','Make prey take more damage per hit.',['Ink Slash','Turn Aside','Bioluminescence']],
  ['Sap','Strip accumulated Strength from prey.',['Constrict','Baffle','Foul Current']],
  ['Toxin defenses','Gain Guard and weaken poisoned attackers.',['Bitter coat','Numbing fringe','Paralytic sac']],
  ['Retain','Keep a gene in hand until the right turn.',['Shrivel','Hide in Silt','Hooked Spores']],
  ['Flurries','Hit repeatedly to exploit damage bonuses.',['Serrated Edge','Cilia Storm','Plague Wind']],
  ['Weak','Blunt incoming attacks with Weak.',['Widowmaker','Slime Net','Crippling Bite']],
  ['Recurring Mist','Poison the formation on turns, reshuffles or kills.',['Spore Vent','Backwash','Carrion Cloud']],
  ['Toxin spending','Consume accumulated Toxin for an immediate payoff.',['Clean Cut','Vile Reservoir','Liquefy']],
  ['Toxin amplification','Apply extra Toxin with genes, kills and reshuffles.',['Foul wake','Spore sac','Venom gland']],
  ['Area attacks','Poison the whole formation and break through enemy defenses.',['Whirlpool','Acid Storm','Cilia Cyclone']],
  ['Toxin doubling','Multiply the poison already on your prey.',['Virulence','Venom Bloom','Red Tide']],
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
// Existing v0.3 saves keep access to their full catalogs through this run.
const runLevel=()=>S.version<8?milestones.length:classLevel(S.kind)
const stack=()=>unit()[3],has=i=>Number(S.traits.includes(i))
const rareStart=-5,rareStep=2,eliteRareBonus=15
const rewardUpgradePercent=10
const shopSlots=['Attack','Attack','Attack','Skill','Skill','Power']
function adaptedGene(id){
 if(!canUpgrade(id))return id
 return has(upgradeTraits[genes[id].type])?id+upgradeOffset:id
}
const hasRare=ids=>ids.some(id=>geneOf(id).tier===tiers[2])
function rewardOdds(rank,meter,type=null){
 if(rank==='Boss'||rank==='Archive')return [0,0,100]
 const rare=Math.min(100,Math.max(0,meter+(rank==='Elite'?eliteRareBonus:0)))
 const uncommon=type==='Power'?100-rare:Math.min(20,100-rare)
 return [100-rare-uncommon,uncommon,rare]
}
// Only completed combat and shop offers change the meter. Archive events
// are separate guaranteed discoveries. Save the offer, never reroll on render.
function geneChoices(rank){
 const inventory=rank==='Shop',level=runLevel()
 const slots=inventory?shopSlots:[null,null,null]
 const limited=rank==='Hunt'||rank==='Elite'
 const chosen=[]
 let meter=S.rareMeter
 for(const type of slots){
  const [common,uncommon]=rewardOdds(rank,meter,type)
  const roll=rollRun()*100
  const tier=tiers[roll<common?0:roll<common+uncommon?1:2]
  const pool=libraries[S.kind].filter(g=>g.level<=level&&g.tier===tier&&!g.effects.starter&&
   (!type||type===g.type)&&!chosen.includes(g)&&
   !(limited&&g.type==='Power'&&chosen.some(c=>c.type==='Power')))
  chosen.push(pool[Math.floor(rollRun()*pool.length)])
  meter+=rareStep
 }
 const combat=limited||rank==='Boss'
 const ids=chosen.map(g=>{
  if(inventory)return g.id
  if(combat&&rollRun()*100<rewardUpgradePercent)return g.id+upgradeOffset
  return adaptedGene(g.id)
 })
 if(rank!=='Archive')S.rareMeter=hasRare(ids)?rareStart:Math.min(100,meter)
 return ids
}

const powerTexts={
 regen:(n,stat)=>'Gain '+n+' '+stat+' each turn.',
 armor:n=>'Gain '+n+' Guard each turn.',
 painGuard:n=>'Paying HP grants '+n+' Guard.',
 spawnTurn:n=>'Create '+n+' Spine each turn.',
 firstMass:n=>'First attack each turn grants '+n+' Mass.',
 killGuard:n=>'Gain '+n+' Guard per kill.',
 thirdMass:n=>'Every third card each turn grants '+n+' Mass.',
 zeroGuard:n=>'Zero-cost genes grant '+n+' Guard.',
 reshuffleMass:n=>'Gain '+n+' Mass on reshuffle.',
 keepMass:n=>'Keep up to '+n+' Mass each turn.',
 gel:n=>'Whenever you gain Mass, gain '+n+' Guard.',
 mouths:n=>'Flurries hit '+n+' more time.',
 killHeal:n=>'Heal '+n+' HP per kill.',
 firstClone:n=>'Copy the first reusable attack each turn.',
 reserve:n=>'Carry over up to '+n+' energy.',
 cycleLight:n=>'Gain '+n+' Light on reshuffle.',
 litGuard:n=>'At 3+ Light gain '+n+' Guard each turn.',
 fullDraw:n=>'Draw '+n+' more each turn.',
 bankGuard:n=>'Gain '+n+' Guard per unused energy before enemy attacks.',
 firstSkillLight:n=>'First Skill each turn grants '+n+' Light.',
 delayBoost:n=>'Delayed attacks deal '+n+' extra.',
 lateDraw:n=>'Draw '+n+' when your third card resolves each turn.',
 rayBoost:n=>'At 6+ Light, hits deal +'+n+'.',
 prism:n=>'Draw '+n+' extra per 4 Light each turn.',
 aurora:n=>'Every third card each turn adds '+n+' Light.',
 extraEnergy:n=>'Gain '+n+' more energy each turn.',
 lightPulse:n=>'Turn start deals '+n+' per Light to all.',
 echoDelay:n=>'Repeat delayed damage once.',
 toxinGuard:n=>'Gain '+n+' Guard when applying Toxin with a gene.',
 mistTurn:n=>'Give all prey '+n+' Toxin each turn.',
 cycle:n=>'Gain '+n+' Guard on reshuffle.',
 killDraw:n=>'Draw '+n+' per kill.',
 weakBonus:n=>'Apply '+n+' more Weak.',
 debuffGuard:n=>'Weak, Sap and Expose grant '+n+' Guard per card.',
 firstToxin:n=>'First attack each turn adds '+n+' Toxin to its target.',
 spread:n=>'Spread '+n+'% of new single-target Toxin to other prey.',
 chain:n=>'Trigger Toxin on all prey hit.',
 toxinAmp:n=>'Apply '+n+' more Toxin per application.',
 poisonEnergy:n=>'Start with +'+n+' energy if any prey has 6+ Toxin.',
 deathMist:n=>'On a kill, give all survivors '+n+' Toxin.',
 venomWeak:n=>'Prey with 8+ Toxin hit for '+n+' less.',
 huntWeak:n=>'Hits on weakened prey deal +'+n+'.',
 cycleMist:n=>'Each reshuffle gives all prey '+n+' Toxin.',
 corrosion:n=>'Hits bypass '+n+' shell.'
}
// Conditional bonuses are computed again when choosing the actual target.
const bonuses={
 guard:['half Guard',()=>Math.floor(S.guard/2)],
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
 chitin:['1.5 per Guard',()=>Math.floor(S.guard*1.5)],
 doubleWall:['twice current Guard',()=>S.guard*2],
 feast:['4 per Mass',()=>S.power*4],
 lit:['2 at 3+ Light',()=>S.power>=3?2:0],
 beam:['2 per Light',()=>2*S.power],
 energy:['2 per energy left',c=>Math.max(0,S.energy-c.cost)*2],
 first:['5 if played first',()=>S.used===0?5:0],
 used:['2 per gene played this turn',()=>S.used*2],
 fullHand:['5 with 5+ in hand',()=>S.hand.length>=5?5:0],
 drawPile:['1 per draw pile card, max 8',()=>Math.min(8,S.pile.length)],
 surplus:['4 per energy left',c=>Math.max(0,S.energy-c.cost)*4],
 light:['1.5 per Light',()=>Math.floor(S.power*1.5)],
 infected:['3 against poisoned prey',()=>target().toxin?3:0],
 weak:['6 against weakened prey',()=>target().weak?6:0],
 plague:['3 per poisoned prey',()=>3*alive().filter(e=>e.toxin).length],
 toxin:['2 per Toxin',()=>S.power*2],
 marked:['6 against exposed prey',()=>target().exposed?6:0]
}

// Keep the printed (including upgraded) numbers separate from combat values.
// A card shows damage before shell. The prey preview resolves mitigation and kills.
function directDamage(c,foe){
 return outgoing(c.rawHit+(foe.exposed||0)+(foe.weak?S.rules.huntWeak||0:0))
}
function card(id,live=false){
 if(curseOf(id))return curseOf(id)
 const gene=genes[base(id)],k=gene.kind,u=Number(upgraded(id))
 const pick=v=>Array.isArray(v)?v[u]:v
 const c={id:gene.id,name:gene.name+(u?'+':''),type:gene.type,tier:gene.tier,kind:k,
  cost:pick(gene.cost),hit:0,hits:1,add:0,block:0,life:0,draw:0,heal:0,energy:0,once:gene.type==='Power'}
 for(const [field,value] of Object.entries(gene.effects))c[field]=pick(value)
 c.target=c.area||(c.mist&&!c.hit&&!c.double)||c.doubleAll?'all':
  c.hit||c.pulse||c.strip||c.weak||c.expose||c.sap||c.spreadHost||k===2&&(c.add||c.double)?'enemy':'self'
 c.model=c.rule?[5,6,4][k]:c.hits>1||c.area?3:c.block?1:c.hit?[0,6,4][k]:c.add?[5,6,4][k]:2
 const bonus=c.by||c.guardBy
 if(live){
  c.printed={...c}
  if(c.add)c.stackValue=k===2?toxinAmount(c.add+has(6)):c.add+has(6)
  if(c.mist)c.mistValue=toxinAmount(c.mist)
  if(c.hits>1)c.hits+=S.rules.mouths||0
  if(c.hit)c.hit+=(k===0?S.power:0)+2*has(4)+5*bossTrait('glass')+3*bossTrait('hunger')+
   (k===1&&S.power>=6?S.rules.rayBoost||0:0)+(!S.struck?S.rules.firstHit||0:0)+
   (c.cost>=2?S.rules.heavyHit||0:0)
  if(c.weak)c.weak+=S.rules.weakBonus||0
  if(c.delay)c.delay=(c.delay+(S.rules.delayBoost||0))*(1+(S.rules.echoDelay||0))
  if(bonus){
   const value=bonuses[bonus][1](c)
   c.boosted=value>0
   if(c.by)c.hit+=value
   else c.block+=value
  }
  c.scaled=!!(c.scale&&S.power||c.rays&&S.power>=3)
  if(c.scale)c.hit+=c.scale*S.power
  if(c.rays)c.hits+=Math.floor(S.power/3)
  if(c.hit){
   c.rawHit=c.hit
   c.hit=directDamage(c,target())
   if(!S.struck&&has(11))c.hits*=2
   if(c.area){
    const amounts=alive().map(foe=>directDamage(c,foe))
    if(amounts.length&&Math.min(...amounts)!==Math.max(...amounts))c.range=[Math.min(...amounts),Math.max(...amounts)]
   }
  }
  if(c.block)c.block=guardGain(Math.floor(Math.max(0,c.block+(S.rules.blockBonus||0))*(S.fray?.5:1)*(1+bossTrait('tide'))))
 }
 c.text=geneText(c)
 return c
}

function geneText(c,resolved=false,markup=false){
 if(c.type==='Curse')return c.text
 const k=c.kind,stat=cells[k][3],bonus=c.by||c.guardBy
 const text=[]
 function number(key,value=c[key]){
  const base=c.printed?.[key]??0
  if(!markup||!c.printed||base===value)return value
  return '<em class="value-'+(value>base?'up':'down')+'" title="Base '+base+'">'+value+'</em>'
 }
 if(c.life)text.push('Lose '+c.life+' HP')
 if(c.spend)text.push('Spend all '+stat)
 if(c.strip)text.push('Clear shell and Reflect')
 if(c.hit||c.rawHit){
  const hit=c.range?c.range.map(n=>number('hit',n)).join('–'):number('hit')
  text.push((c.area?'Hit all ':'Deal ')+hit+(c.hits>1?' × '+number('hits'):'')+(c.pierce?' through shell':''))
 }
 if(c.pulse)text.push('Trigger '+(c.area?'all ':'')+'Toxin × '+c.pulse)
 if(c.spendAfter)text.push('Clear Toxin')
 if(c.finish)text.push('Heal '+c.finish+' per kill')
 if(c.block||c.printed?.block)text.push('Gain '+number('block')+' Guard')
 if(c.add)text.push((k===2?'Apply ':'Gain ')+number('add',c.stackValue)+' '+stat)
 if(c.double)text.push('Double '+stat)
 if(c.doubleAll)text.push('Double all Toxin')
 if(c.mist)text.push('All prey gain '+number('mist',c.mistValue)+' Toxin')
 if(c.spreadHost)text.push('Copy target Toxin to all others')
 if(c.draw)text.push('Draw '+number('draw'))
 if(c.energy)text.push('+'+number('energy')+' energy')
 if(c.harvest)text.push('Heal '+c.harvest+' per poisoned prey')
 if(c.heal)text.push('Heal '+c.heal)
 if(c.spawn)text.push('Create '+c.spawn+' Spine')
 if(c.clone||c.recover)text.push((c.clone?'Copy':'Return')+' last discard to hand')
 const status=[c.weak?'Weak '+number('weak'):'',c.expose?'Expose '+c.expose:'',c.sap?'Sap '+c.sap:''].filter(Boolean)
 if(status.length)text.push((c.area?'All prey · ':'')+status.join(', '))
 const later=[c.nextGuard?'+'+c.nextGuard+' Guard':'',c.nextDraw?'draw '+c.nextDraw:'',c.nextEnergy?'+'+c.nextEnergy+' energy':'',c.delay?'hit all for '+number('delay'):''].filter(Boolean)
 if(later.length)text.push('Next turn · '+later.join(', '))
 if(c.rule)text.push(powerTexts[c.rule](c.amount,stat).slice(0,-1))
 if(c.retain)text.push('Retain')
 if(!resolved&&!c.boosted&&!c.scaled){
  if(bonus)text.push('+'+bonuses[bonus][0])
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
 hp=Math.round(hp*foes[id][2]*(1+S.depth*.105))
 const strength=(5.4+.286*n+(elite?2:0)+(boss?2.5:0))*(easy?.60:1)*(1+S.depth*.085)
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
