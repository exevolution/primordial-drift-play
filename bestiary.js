const foes=[
 ["Glass Diatom",0,1,"Crystalline shell. Save your strongest hits for an opening.", "Ram/1 Fortify/0/s1 Shatter/1.45"],
 ["Hook Ciliate",1,0.93,"Its short flurries grow sharper after a molt.", "Rake/.85/2 Molt/0/p2 Barbs/1.2/3"],
 ["Red Spirillum",2,0.87,"Its coils squeeze energy from your next hand.", "Coil/.6/e1 Bite/1.1 Loosen/0/s.6"],
 ["Bloom Spore",3,1.04,"Swells between bursts. Strike as it prepares to burst.", "Inflate/0/p2 Burst/1.5 Release/.65/2"],
 ["Needle Alga",4,0.88,"Impale has Pierce. Weaken this prey before it strikes.", "Spines/1.05/3 Husk/0/s1.2 Impale/1.36"],
 ["Ribbon Worm",5,1.02,"Drinks what gets past your Guard.", "Probe/.8/l1 Lunge/1.28/l1 Coil/0/s1"],
 ["Fan Rotifer",6,1.05,"Uses the current to strip your next draw.", "Whirl/.75/d1 Grind/1.25/2 Sweep/.9"],
 ["Crown Hydra",7,1.13,"Sprouts another head every cycle. Finish it quickly.", "Bud/.46/p2 Snap/1.12/2 Snap/1.21/3"],
 ["Velvet Slipper",1,0.87,"Makes your next defenses less effective.", "Fray/.55/f1 Slice/1.45 Drift/.72"],
 ["Emerald Colony",3,1.04,"Heals nearby allies between volleys.", "Divide/0/a.6 Rain/1.25/4 Volley/1.1/2"],
 ["Lancelet Larva",5,0.94,"Moves between armored and vulnerable postures.", "Shed/0/s1.5 Cut/1.32 Curl/.6/s.7"],
 ["Sun Animalcule",4,1,"Braces against repeated hits with reactive spines.", "Bristle/.65/r2 Flare/1.25 Burn/.86"],
 ["Salt Shrimp",8,1.08,"Steals a card before a pinching combo.", "Flick/.82/d1 Pinch/1.28/2 Scuttle/.65/s.7"],
 ["Night Amoeba",9,1.12,"Absorbs unblocked damage and grows more dangerous.", "Sip/.9/l1 Digest/0/p3 Engulf/1.35/l1"],
 ["Coiled Vorticella",6,0.96,"Disrupts your next hand before a spring attack.", "Contract/0/e1 Spring/1.44 Retract/.7/s1"],
 ["Fireworm",5,0.91,"Scorches membranes before a pair of bites.", "Scald/.73/f1 Fangs/1.17/2 Sweep/.89/r1"],
 ["Iron Desmid",0,1.16,"Shields its group, then rams twice.", "Smelt/0/g1.1 Press/1.39/2 Crack/.85/p2"],
 ["Ember Hydra",7,1.04,"Regrows lost tissue while it spits sparks.", "Cauterize/.5/h1 Sear/1.1/3 Split/.6/p3"],
 ["Ghost Nauplius",8,0.87,"Trades its fragile shell for an aggressive opening.", "Skewer/1.34 Scurry/.44/d1 Ensnare/.89/e1"],
 ["Abyssal Leech",5,1.08,"Weakens your Guard and drains exposed tissue.", "Latch/.6/f1 Drain/1.22/l1 Rupture/1.1"],
 ["Lantern Jelly",10,0.99,"Discharges a flash after its tentacles withdraw.", "Waver/.66/r2 Charge/0/p3 Flash/1.73"],
 ["Venus Slipper",1,1.11,"Strikes rapidly from a reinforced shell.", "Retract/.66/s1.4 Snap/1.22/4 Snap/1.12/2"],
 ["Dagger Cyclops",8,0.95,"Starves you of energy before a crushing blow.", "Stalk/.6/e1 Lunge/1.4 Scuttle/.8/s.7"],
 ["Black Sun",4,1.16,"A slow pulse gives way to relentless spikes.", "Rise/0/p4 Rays/1.1/4 Eclipse/1.19/r2"],
 ["Ivory Polyp",7,1.14,"Revives an ally once and grows a crown of thorns.", "Fold/.65/v1 Thorn/.8/r2 Flay/1.33/3"],
 ["Sawtooth Rotifer",6,1.16,"A serrated wheel. Watch for the double grind after it winds up.", "Spin/.77/p2 Grind/1.39/2 Brake/0/s1.3 Slice/1.18"],
 ["Pearl Nautilus",11,1.18,"Retreats into armor before draining your cells.", "Guard/0/s2 Ram/1.41 Drain/.96/l1 Reflect/.52/r2"],
 ["Cinder Wyrm",5,1.09,"Builds heat and burns away your defenses.", "Ignite/.6/p3 Singe/.85/b1 Erupt/1.49 Cool/0/h1"],
 ["Mirror Star",4,1.22,"Reflects each strike. Use a large hit or a defensive turn.", "Mirror/.55/r3 Ray/1.22/3 Gather/0/p3 Lunge/1.54"],
 ["Grave Hydra",7,1.2,"Feeds on unguarded hits and grows a new head each cycle.", "Devour/1.04/l1 Bud/.4/p3 Teeth/1.31/4 Hibernate/0/s1.75"],
 ["The Bell Keeper",10,1,"Shock drains 1 Energy. Use the quiet turns to prepare for Crash.", "Pulse/.84/2 Swell/0/s1.12 Shock/.62/e1 Crash/1.51 Drift/0/p2"],
 ["The Many-Mouthed",7,1,"Each molt sharpens every head. Healing depends on damage dealt.", "Fangs/.83/3 Feed/1.04/l1 Molt/0/p4 Rend/1.55/3 Shed/0/s1"],
 ["Salt Cathedral",11,1,"Mirrors direct hits before sealing itself in a salt shell.", "Prism/.65/r2 Flood/1.15/2 Seal/0/s2.1 Collapse/1.58 Dissolve/0/p3"],
 ["The Furnace Heart",9,1,"Loses pressure after each eruption. Prepare during the vent cycle.", "Vent/.7/f1 Surge/1.2 Reheat/0/p3 Erupt/1.65/3 Condense/0/h1.4"],
 ["Mossback Tardigrade",12,1,"At half health, enters a tun once. Survive the awakening and break its Guard.", "Tread/.95/2 Curl/0/s1.66 Claws/1.15/4 Crush/1.45 Rest/0/p3"],
 // IDs 0–34 stay stable for existing saves.
 ["Tide Flea",8,.74,"Alternates a quick nip with a defensive curl.","Nip/.85 Curl/.4/s.65"],
 ["Foam Ray",10,1.13,"Shields every ally before a heavy wave.","Crest/.4/g.65 Wash/1.3 Wake/.9"],
 ["Kelp Mite",8,.76,"Works in pairs. Its bite gets stronger each cycle.","Clip/.74 Rally/.35/p1"],
 ["Nurse Polyp",7,.88,"Restores health to the entire colony.","Mend/0/a.55 Sting/.95 Bud/.5/h.5"],
 ["Reef Grazer",9,1.1,"Consumes its weakest ally to grow stronger.","Graze/.55/c2 Crush/1.4 Split/.8"],
 ["Sulfur Bud",3,.72,"Primes itself before exploding into spines.","Prime/0/p2 Flare/1.36/2"],
 ["Rift Mote",3,.74,"Flashes before it drains energy.","Flash/.8/2 Sap/.36/e1 Fade/.6"],
 ["Breakwater",0,1.25,"Raises a wall for its companions. Attack between tides.","Rampart/.45/g1 Slam/1.32 Brace/0/s1.3"],
 ["Orchid Medusa",10,1.1,"Calls for a kelp mite. Clear the school quickly.","Signal/.5/m1 Burn/1.25/2 Soothe/.65/a.5"],
 ["Root Matron",3,1.17,"Resurrects one fallen ally once per fight.","Stitch/.4/v1 Lash/1.31 Spore/.72/3"],
 ["Rust Scorpion",8,1.12,"Melts leftover Guard before attacking again.","Etch/.82/b1 Lunge/1.18 Shear/.75/f1"],
 ["Basalt Bloom",4,1.2,"Stockpiles strength inside its shell.","Slag/.58/s1.1 Stoke/.42/p3 Spray/1.19/3"],
 ["Dusk Sail",1,1.12,"Steals your next draw and changes form below half health.","Shroud/.92/d1 Strobe/1.25/3 Fold/.6/s.9"],
 ["Blind Leviathan",5,1.21,"Eats its companions before a great lunge.","Feed/.48/c3 Dive/.74/l1 Lunge/1.46"],
 ["Opal Wheel",6,1,"Builds momentum, then releases a three-part wave.","Roll/.82/s.7 Gather/0/p2 Break/1.26/3 Rest/.45"],
 ["The Tide Mother",3,.94,"Hatches a tide flea and shields her brood.","Hatch/.47/m1 Foam/.55/g.7 Surge/1.42 Rest/.5"],
 ["The Green Choir",4,1,"Calls and heals its school. Silence it before the chorus.","Call/.53/m1 Song/.75/a.55 Chorus/1.41/3 Rest/0/p1"],
 ["Orchard Eel",5,1.04,"Plants a mite and consumes the weakest ally two turns later.","Seed/.56/m1 Coil/.79/s.9 Reap/.56/c3 Strike/1.54"],
 ["Kiln Urchin",4,1.04,"Melt strips up to 10 Guard before the hit. Save extra Guard for the barrage.","Melt/.7/b1 Spit/1.2/3 Ash/0/r3 Blaze/1.35"],
 ["The Sunken Eye",0,1,"Focus drains 1 Energy. Veil gives you time to prepare for Gaze.","Blink/.75/d1 Focus/.56/e1 Veil/0/s1.33 Gaze/1.5"],
 ["Pale Regent",10,.98,"Summons a mote and revives a fallen ally once.","Call/.63/m1 Flood/1.24/3 Return/.5/v1 Dark/.56/f1 Crush/1.4"]
]
// The first three residents are weak, the next three standard and the last two strong.
const regions=[
 {end:13,name:'Sunlit Shallows',theme:'Shoals and shells',residents:[35,1,2,0,3,4,5,36],elites:[25,26,42],bosses:[30,49,50]},
 {end:26,name:'Kelp Labyrinth',theme:'Healing and symbiosis',residents:[37,8,10,6,9,38,7,39],elites:[43,44,28],bosses:[31,51,52]},
 {end:39,name:'Thermal Vents',theme:'Heat and corrosion',residents:[40,15,12,11,14,17,16,13],elites:[27,45,46],bosses:[32,33,53]},
 {end:52,name:'The Hadal Rift',theme:'Disruption and metamorphosis',residents:[41,18,22,19,20,21,23,24],elites:[29,47,48],bosses:[34,54,55]}
]
const legacyEnds=[12,24,37,50]
const floorEnd=(z,run=S)=>run?.version>=15?14*(z+1):run?.version<9?legacyEnds[z]:regions[z].end
const regionOf=(n,run=S)=>regions.findIndex((r,z)=>n<=floorEnd(z,run))
const firstNode=(z,run=S)=>z?floorEnd(z-1,run)+1:1
const runLength=run=>floorEnd(3,run)
const encounterRank=id=>regions.some(r=>r.bosses.includes(id))?'Boss':regions.some(r=>r.elites.includes(id))?'Elite':'Hunt'
// Per-hit values follow the species' move order. HP scaling is separate.
const signatures={
 35:[[9,6],'Venomous','Each unblocked hit applies 2 Toxin and enables Rinse.'],
 1:[[4,0,3],'Molt','Every third action adds a permanent Barbs hit.'],
 2:[[7,10,0],'Constrict','Outside the easy pool, Coil removes 1 Energy next turn.'],
 0:[[12,0,18],'Crystal Reflex','First surviving unblocked Attack hit grants 7–12 Guard once (10–18 at Depth 8+).'],
 3:[[0,9,3],'Volatile Growth','Inflate adds 5 to the next Burst.'],
 4:[[3,0,6],'Splayed Spines','Each fallen ally adds a Spines hit. Impale ignores Guard.'],
 5:[[10,17,0],'Drain','Heal damage dealt to HP, up to 6 per turn.'],
 36:[[3,8,5],'Hazer','Crest shuffles 2 Foam if under half the draw and discard piles are Foam.'],
 25:[[10,9,0,15],'Grinding Teeth','Add 1 Silt to discard per action that damages HP.'],
 26:[[0,30,21,13],'Armored Momentum','Begin an action with Guard to gain 2 Strength.'],
 42:[[11,21,0],'Shield Relay','First surviving ally damaged each turn gains 6 Guard.'],
 37:[[10,7],'Rally','Gain 2 Strength every second action.'],
 8:[[9,16,10],'Frayed','Fray halves direct Guard from genes next turn.'],
 10:[[10,22,13],'Sunder','Adds 2 Expose per hit during the following enemy phase.'],
 6:[[10,8,13],'Undertow','Whirl applies 3 Weak next turn.'],
 9:[[0,5,9],'Spore Fever','From turn 2 (Depth 8+ turn 1), non-Attacks shuffle 1 Foam while this colony lives.'],
 38:[[0,11,7],'Triage','Once, give another surviving ally 10 Guard when it drops below half HP.'],
 7:[[13,10,7],'Regrowing Heads','Bud adds a permanent hit to Snap.'],
 39:[[12,22,14],'Feeding Instinct','Graze consumes weakest ally under 35% HP, heals and grants 3 Strength, otherwise gain 2.'],
 43:[[13,14,15],'Minion Master','Command every third action may summon two mites or fortify the group.'],
 44:[[10,20,5],'Revenant Ward','Stitch revives one ally at 25% HP with 12 Guard once.'],
 28:[[14,9,0,33],'Mirror Skin','Mirror reflects 3 on the next two Attack hits.'],
 40:[[0,10],'Self-Destruct','Explodes on turn 3 for 30 blockable damage if still alive.'],
 15:[[13,10,16],'Scorched Membrane','Scald reduces the next two Guard genes by 3 next turn.'],
 12:[[9,7,10],'Pilfer','Steals up to 5 DNA per attack action. Defeat before Escape to recover it.'],
 11:[[16,24,18],'Solar Spines','Bristle grants 6 Guard and 2 Reflect until Guard breaks.'],
 14:[[0,22,15],'Loaded Spring','Contract charges the next Spring for 50% more damage.'],
 17:[[11,6,12],'Cauterize','Once below half, heal 12 and add a Sear hit.'],
 16:[[0,11,17],'Shield Link','Smelt also shields the most wounded ally for half.'],
 13:[[21,0,32],'Predatory Growth','Heal unblocked damage. Digest grants 3 Strength.'],
 27:[[21,19,39,0],'Overheat','Gain 4 Strength every third action. Singe strips up to 8 Guard.'],
 45:[[17,37,22],'Corrosive Mark','Shear reduces the next two Guard genes by 33%. Etch strips up to 12 Guard.'],
 46:[[15,12,8],'Pressure Vessel','Surviving Guard adds a Spray hit, up to three extra.'],
 41:[[7,9,11],'Rift Static','Sap reduces the first gene draw next turn by 1.'],
 18:[[20,10,12],'Phase Slip','Once below half, gain 8 Guard and prepare Skewer.'],
 22:[[11,24,14],'Energy Hunger','Gain 2 Strength if you end a turn with at least 2 energy.'],
 19:[[14,24,21],'Leech Mark','After Latch each Guard gene grants this prey 2 Guard next turn, up to 6.'],
 20:[[15,0,26],'Capacitor','Charge adds 1 charge (2 from turn 7). Flash spends all for +6 each.'],
 21:[[14,6,10],'Ecdysis','At half HP shed Guard and permanently add a Snap hit.'],
 23:[[0,6,29],'Solar Ascension','Rise grants 4 Strength every third action.'],
 24:[[12,14,7],'Last Rite','Fold revives one ally at 25% HP once.'],
 29:[[23,12,7,0],'Carrion Heads','Each slain ally adds one Teeth hit.'],
 47:[[27,12,19],'Dusk Form','Transform at half HP for 3 Strength. Unblocked Strobe then applies 2 Weak next turn.'],
 48:[[15,22,32],'Feeding Frenzy','Feed consumes an ally under 35% HP for 3 Strength and +20 next Lunge.']
}
for(const [id,[,name,text]] of Object.entries(signatures))foes[id][3]=name+' · '+text
const transforms=new Set([54])
const specialNote=id=>transforms.has(id)?' Below half HP, gains 3 strength and swaps to a new cycle.':''

// Authored encounters use unit-local clocks. Moves are [name, damage, hits, action, value].
// Keep historical profiles for saved, already-started encounters.
const formations={42:[56,57],43:[58],44:[59],46:[60,61],29:[62,62],48:[63]}
const scripts={}
function pattern(id,hp,title,hint,cycle,loop=0){
 const moves=cycle.map(([name,damage=0,hits=1,code='',v=0])=>[name,damage,hits,code,v])
 scripts[id]={hp,title,hint,moves,loop}
 foes[id][3]=title+' · '+hint
}
pattern(25,105,'Grinding Teeth','Each action that damages HP adds 1 Silt to discard. Rake grants 2 Strength.',[
 ['Serrated Roll',16],['Grind',10,2],['Rake',12,1,'p',2]])
pattern(26,115,'Tidal Shell','Seal once. Recoil grants Guard. Gain 2 Strength after every second Ram. Draw Tide drains up to 6 HP.',[
 ['Seal',0,1,'s',12],['Ram',26],['Draw Tide',24,1,'l',6],['Recoil',14,1,'s',10],['Ram',26,1,'p',2]],1)
pattern(42,65,'Reef Formation','Shields surviving Shelllings. Gain 1 Strength after every second Tidal Push.',[
 ['Reef Shelter',0,1,'shelter',6],['Slam',14],['Tidal Push',12]])
pattern(43,125,'Brood Command','Every third action, summon two mites (80% if none, 50% if one), or with 2+ mites, 50% to fortify all. Otherwise attack. Mites flee on leader death.',[
 ['Signal',22],['Lash',12,2],['Command',16,1,'order']])
pattern(44,100,'Mycelial Nursery','Stitch protects the Sprout or revives it once at 25% HP with 12 Guard. After its second death, protect self.',[
 ['Lash',12],['Stitch',10,1,'stitch'],['Spore',7,3]])
pattern(28,145,'Reflective Orbit','Reflect charges expire on the next action. Lunge grants 2 Strength.',[
 ['Mirror Ray',22,1,'r',2],['Ray',9,3],['Gather',10,1,'r',3],['Lunge',40,1,'p',2]])
pattern(27,180,'Heat Cycle','Singe weakens two Guard genes. Prepare during Vent Charge for three Eruption hits and 2 lasting Strength.',[
 ['Ignite',32],['Singe',28,1,'scorch'],['Vent Charge',0,1,'s',15],['Eruption',18,3,'p',2]])
pattern(45,165,'Corrosive Sequence','Etch weakens two Guard genes next turn. Shear grants 10 Guard and 2 Strength.',[
 ['Etch',30,1,'corrode'],['Lunge',38],['Shear',20,1,'s',10]])
pattern(46,130,'Vent Nursery','Buds detonate on actions 3 and 4. After Slag, repeat from Stoke. Eruption grants 2 Strength.',[
 ['Slag',14],['Stoke',16,1,'s',10],['Spray',18],['Charge',0,1,'s',15],['Eruption',13,3,'p',2]],1)
pattern(29,175,'Carrion Heads','Each slain larva adds 1 Teeth hit (max 2). After Devour, repeat from Bud. Each Bud grants 1 Strength.',[
 ['Devour',27,1,'l',8],['Bud',12,1,'p',1],['Teeth',9,4],['Crush',32]],1)
pattern(47,220,'Phase Slip','At half HP gain 3 Strength and Fold Into Darkness. Alternate Strobe and Dark Sail. Gain 2 Strength after every second Dark Sail.',[
 ['Shroud',34,1,'d'],['Strobe',13,3],['Fold',22,1,'s',15]])
const darkness=[['Fold Into Darkness',0,1,'s',18],['Strobe',10,4,'',0],['Dark Sail',40,1,'',0]]
pattern(48,205,'Feeding Frenzy','On action 3 of each cycle, consume a Fry below 35% HP for 3 Strength and +12 Crushing Lunge. Kill it to interrupt Feed.',[
 ['Dive',26],['Double Bite',13,2,'l',8],['Lunge',24,1,'hunt'],['Crushing Lunge',42]])
// Append-only IDs. Dedicated art variants share existing creature silhouettes.
foes.push(...[['Left Shellling',0],['Right Shellling',0],['Brood Mite',8],['Root Sprout',7],
 ['Left Furnace Bud',3],['Right Furnace Bud',3],['Carrion Larva',5],['Lantern Fry',3]].map(([name,art])=>[name,art,1,'','']))
const reinforce=['Reinforce',0,1,'reinforce',6]
pattern(56,22,'Left flank','Reinforce the leader every third action. Nip for 6 if alone.',[['Nip',8],['Nip',6],reinforce])
pattern(57,22,'Right flank','Reinforce the leader on the second action of each cycle. Nip for 6 if alone.',[['Nip',8],reinforce,['Nip',6]])
pattern(58,22,'Brood bond','Flees when Medusa dies. Newly summoned mites attack next turn.',[['Clip',5],['Rally',3],['Clip',5]])
pattern(59,50,'Root growth','Gain 2 Strength after every Double Tap.',[['Claw',16],['Thorn',12],['Double Tap',8,2,'p',2]])
const bud=[['Spark',8],['Flare',10]],burst=['Detonate',18,1,'explode']
pattern(60,30,'Early fuse','Detonates on action 3. Defeat it to cancel.',[...bud,burst])
pattern(61,30,'Late fuse','Detonates on action 4. Defeat it to cancel.',[...bud,['Spark',6],burst])
pattern(62,38,'Carrion bond','Reinforce the Hydra or Bite for 8 if alone. On death add one Teeth hit.',[['Bite',8],['Frenzy',12],reinforce])
pattern(63,55,'Lure','Shields the Leviathan every third action. Flees if its leader dies.',[['Pulse',14],['Flicker',8],['Illuminate',0,1,'reinforce',8]])
