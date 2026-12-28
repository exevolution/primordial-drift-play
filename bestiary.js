const foes=[
 ["Glass Diatom",0,1,"Crystalline shell. Save your strongest hits for an opening.", "Ram/1 Fortify/0/s1 Shatter/1.45"],
 ["Hook Ciliate",1,0.93,"Its short flurries grow sharper after a molt.", "Rake/.85/2 Molt/0/p2 Barbs/1.2/3"],
 ["Red Spirillum",2,0.87,"Its coils squeeze energy from your next hand.", "Coil/.6/e1 Bite/1.1 Loosen/0/s.6"],
 ["Bloom Spore",3,1.04,"Swells between bursts. Strike as it prepares to burst.", "Inflate/0/p2 Burst/1.5 Release/.65/2"],
 ["Needle Alga",4,0.88,"Fires a feverish volley, then pauses to grow a shell.", "Spines/1.05/3 Husk/0/s1.2 Impale/1.36"],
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
 ["Dagger Cyclops",8,0.95,"Starves you of energy before a crushing blow.", "Stalk/.6/e1 Pierce/1.4 Scuttle/.8/s.7"],
 ["Black Sun",4,1.16,"A slow pulse gives way to relentless spikes.", "Rise/0/p4 Rays/1.1/4 Eclipse/1.19/r2"],
 ["Ivory Polyp",7,1.14,"Revives an ally once and grows a crown of thorns.", "Fold/.65/v1 Thorn/.8/r2 Flay/1.33/3"],
 ["Sawtooth Rotifer",6,1.16,"A serrated wheel. Watch for the double grind after it winds up.", "Spin/.77/p2 Grind/1.39/2 Brake/0/s1.3 Slice/1.18"],
 ["Pearl Nautilus",11,1.18,"Retreats into armor before draining your cells.", "Shell/0/s2 Ram/1.41 Drain/.96/l1 Reflect/.52/r2"],
 ["Cinder Wyrm",5,1.09,"Builds heat and burns away your defenses.", "Ignite/.6/p3 Singe/.85/b1 Erupt/1.49 Cool/0/h1"],
 ["Mirror Star",4,1.22,"Reflects each strike. Use a large hit or a defensive turn.", "Mirror/.55/r3 Ray/1.22/3 Gather/0/p3 Pierce/1.54"],
 ["Grave Hydra",7,1.2,"Feeds on unguarded hits and grows a new head each cycle.", "Devour/1.04/l1 Bud/.4/p3 Teeth/1.31/4 Hibernate/0/s1.75"],
 ["The Bell Keeper",10,1,"The bell expands, paralyzes, then slams. Use the quiet turns to grow.", "Pulse/.84/2 Swell/0/s1.12 Shock/.62/e1 Crash/1.51 Drift/0/p2"],
 ["The Many-Mouthed",7,1,"Each molt sharpens every head. Healing depends on damage dealt.", "Fangs/.83/3 Feed/1.04/l1 Molt/0/p3 Rend/1.55/3 Shed/0/s1"],
 ["Salt Cathedral",11,1,"Mirrors direct hits before sealing itself in a salt shell.", "Prism/.65/r2 Flood/1.15/2 Seal/0/s2.1 Collapse/1.58 Dissolve/0/p3"],
 ["The Furnace Heart",9,1,"Loses pressure after each eruption. Prepare during the vent cycle.", "Vent/.7/f1 Surge/1.2 Reheat/0/p4 Erupt/1.65/3 Condense/0/h1.4"],
 ["Mossback Tardigrade",12,1,"At half health, enters a tun once. Survive the awakening and break its shell.", "Tread/.95/2 Curl/0/s1.66 Claws/1.15/4 Crush/1.45 Rest/0/p4"],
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
 ["Rust Scorpion",8,1.12,"Melts leftover Guard before attacking again.","Etch/.82/b1 Pierce/1.18 Shear/.75/f1"],
 ["Basalt Bloom",4,1.2,"Stockpiles strength inside its shell.","Slag/.58/s1.1 Stoke/.42/p3 Spray/1.19/3"],
 ["Dusk Sail",1,1.12,"Steals your next draw and changes form below half health.","Shroud/.92/d1 Strobe/1.25/3 Fold/.6/s.9"],
 ["Blind Leviathan",5,1.21,"Eats its companions before a great lunge.","Feed/.48/c3 Dive/.74/l1 Lunge/1.46"],
 ["Opal Wheel",6,1,"Builds momentum, then releases a three-part wave.","Roll/.82/s.7 Gather/0/p2 Break/1.26/3 Rest/.45"],
 ["The Tide Mother",3,.94,"Hatches a tide flea and shields her brood.","Hatch/.47/m1 Foam/.55/g.7 Surge/1.42 Rest/.5"],
 ["The Green Choir",4,1,"Calls and heals its school. Silence it before the chorus.","Call/.53/m1 Song/.75/a.55 Chorus/1.41/3 Rest/0/p2"],
 ["Orchard Eel",5,1.04,"Plants a mite and consumes the weakest ally two turns later.","Seed/.56/m1 Coil/.79/s.9 Reap/.56/c3 Strike/1.54"],
 ["Kiln Urchin",4,1.04,"Burns away Guard before a barrage of spines.","Melt/.7/b1 Spit/1.2/3 Ash/0/r3 Blaze/1.35"],
 ["The Sunken Eye",0,1,"At half health, its iris opens and its attacks intensify.","Blink/.75/d1 Focus/.56/e1 Gaze/1.5 Veil/0/s1.33"],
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
const enraged=new Set([4,7,25,40,46,23,29])
const transforms=new Set([21,47,54])
const specialNote=id=>enraged.has(id)?' Gains 2 strength per fallen ally.':transforms.has(id)?' Below half HP, gains 3 strength and swaps to a new cycle.':''
