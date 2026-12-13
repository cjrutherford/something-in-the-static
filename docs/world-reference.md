# Something in the Static — World Reference

Generated from the live game data on 2026-12-13T14:46:06.808Z.
Run `npm run docs:world` after changing species, zones, rooms or arena data.

> This is the current canonical inventory for worldbuilding and branding. Product copy is now **Something in the Static**; species names and IDs are preserved as-is.

## Quick inventory

| Category | Count |
| --- | ---: |
| Elemental types | 7 |
| Starter eggs | 7 |
| Species | 119 |
| Evolution stages | 6 |
| Expedition zones | 6 |
| Dungeon room types | 12 |
| Arena challengers | 9 |

## Elemental types

| Type | Display name | Icon | Primary species | Secondary species |
| --- | --- | --- | ---: | ---: |
| FIRE | Ignis | 🔥 | 18 | 15 |
| WATER | Abyssal | 💧 | 19 | 6 |
| EARTH | Terra | 🌿 | 18 | 16 |
| CYBER | Volt/Cyber | ⚡ | 18 | 13 |
| VOID | Void/Shadow | 🌑 | 15 | 16 |
| ASTRAL | Astral/Cosmic | ✨ | 21 | 18 |
| POISON | Bio-Hazard | ☣️ | 10 | 1 |

## Stages and epochs

| Level | Stage | Epoch | Species |
| ---: | --- | --- | ---: |
| 0 | Egg (Incubation) | 2 h | 7 |
| 1 | Baby I (Micro-Sprout) | 36 h (1.5 d) | 7 |
| 2 | In-Training (Adolescent) | 168 h (7 d) | 20 |
| 3 | Rookie (Guardian) | 840 h (35 d) | 32 |
| 4 | Champion (Mature) | 2160 h (90 d) | 29 |
| 5 | Ascendant (Mega Apex) | Eternal | 24 |

## Starter eggs

| ID | Name | Element | Evolves into | Description |
| --- | --- | --- | --- | --- |
| egg_solar | Solar Hearth Egg | FIRE | Puffil | Warm and ember-flecked shell. Radiates dragon and beast potential. |
| egg_abyssal | Abyssal Trench Egg | WATER | Droplette | Cool shell carved like ocean coral. Houses oceanic serpents. |
| egg_terra | Overgrown Moss Egg | EARTH | Sproutlet | Covered in lichen and petrified bark. Great resilience and defense. |
| egg_cyber | Neon Circuit Egg | CYBER | Bitling | Glows with microscopic PCB circuit conduits. Fast clock-speed. |
| egg_void | Obsidian Eclipse Egg | VOID | Gloomkin | Pitch dark and shadowy. Forged in mysterious void anomalies. |
| egg_astral | Nebula Stardust Egg | ASTRAL | Starlet | Glittering with cosmic star dust. Celestial and temporal powers. |
| egg_prism | Prism Shard Egg | ASTRAL | Glintling | A faceted shard that splits light into voices. A rare Driftfall variant. |

## Creatures by stage

### Egg (Incubation) (7)

| ID | Name | Type | HP | ATK | DEF | SPD | Ability | Special | Evolves into |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- |
| egg_abyssal | Abyssal Trench Egg | WATER | 10 | 1 | 1 | 1 | Hydration Core | — | Droplette |
| egg_astral | Nebula Stardust Egg | ASTRAL | 10 | 1 | 1 | 1 | Cosmic Shell | — | Starlet |
| egg_cyber | Neon Circuit Egg | CYBER | 10 | 1 | 1 | 1 | Micro-Conduct | — | Bitling |
| egg_void | Obsidian Eclipse Egg | VOID | 10 | 1 | 1 | 1 | Dark Resonance | — | Gloomkin |
| egg_terra | Overgrown Moss Egg | EARTH | 10 | 1 | 1 | 1 | Petrified Shell | — | Sproutlet |
| egg_prism | Prism Shard Egg | ASTRAL | 10 | 1 | 1 | 1 | Refracted Warmth | — | Glintling |
| egg_solar | Solar Hearth Egg | FIRE | 10 | 1 | 1 | 1 | Warmth Absorb | — | Puffil |

### Baby I (Micro-Sprout) (7)

| ID | Name | Type | HP | ATK | DEF | SPD | Ability | Special | Evolves into |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- |
| bitling | Bitling | CYBER | 20 | 6 | 4 | 8 | Static Charge | Pixel Ping | Bytebug, Robopup, Voltkin, Slime-Sludge |
| droplette | Droplette | WATER | 24 | 5 | 6 | 4 | Hydro Bubble | Splash Bubble | Tidefin, Shellic, Coralin, Slime-Sludge |
| glintling | Glintling | ASTRAL | 24 | 8 | 5 | 7 | Prism Glimmer | Shard Flick | Chimelet |
| gloomkin | Gloomkin | VOID | 22 | 7 | 4 | 6 | Shadow Nap | Night Sigh | Spookat, Grumble-Imp, Nebulord, Slime-Sludge |
| puffil | Puffil | FIRE | 22 | 7 | 4 | 5 | Inner Ember | Ember Poof | Emberpup, Scaleling, Sparkit, Slime-Sludge |
| sproutlet | Sproutlet | EARTH | 26 | 5 | 7 | 3 | Photosynthesis | Leaf Flutter | Barkub, Floraling, Shroomy, Slime-Sludge |
| starlet | Starlet | ASTRAL | 22 | 6 | 5 | 7 | Stardust Wish | Starlight Twinkle | Astra-Moth, Comet-Slug, Solaling, Slime-Sludge |

### In-Training (Adolescent) (20)

| ID | Name | Type | HP | ATK | DEF | SPD | Ability | Special | Evolves into |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- |
| astramoth | Astra-Moth | ASTRAL | 46 | 14 | 11 | 15 | Prism Wing | Prism Dust | Astrolynx, Luminor, Stellafish |
| barkub | Barkub | EARTH | 58 | 13 | 14 | 9 | Thick Bark | Bramble Swipe | Mossback, Grizzlestone, Sylvanoc |
| bytebug | Bytebug | CYBER | 44 | 13 | 11 | 17 | Data Pulse | Static Zap | Voltstrike, Cyberspecter, Photonwasp |
| chimelet | Chimelet | ASTRAL | 48 | 14 | 10 | 12 | Resonant Shell | Chime Pulse | Sonari |
| cometslug | Comet-Slug | ASTRAL | 54 | 12 | 13 | 10 | Meteor Trail | Meteor Slide | Clockraven, Eclipser, Astrolynx |
| coralin | Coralin | WATER / EARTH | 52 | 12 | 14 | 9 | Symbiosis | Coral Spike | Craboroc, Mossback, Hydrakith |
| emberpup | Emberpup | FIRE | 48 | 15 | 9 | 12 | Flame Bark | Flame Bark | Pyrodrake, Manekit, Torchhound |
| floraling | Floraling | EARTH | 46 | 11 | 10 | 15 | Sweet Scent | Pollen Gust | Zephyrwing, Bramblefang, Mossback |
| grumbleimp | Grumble-Imp | VOID | 52 | 17 | 9 | 12 | Spite | Chaos Pinch | Fangclaw, Hellpup, Specterling |
| nebulord | Nebulord | VOID / ASTRAL | 48 | 15 | 10 | 14 | Dark Matter | Void Pulse | Specterling, Astrolynx, Eclipser |
| robopup | Robopup | CYBER | 50 | 15 | 12 | 13 | Recharge Coil | Data Fang | Gearjaw, Amphibot, Voltstrike |
| scaleling | Scaleling | FIRE | 50 | 14 | 12 | 10 | Heat Absorber | Cinder Breath | Pyrodrake, Magmasaur, Manekit |
| shellic | Shellic | WATER | 56 | 10 | 16 | 8 | Iron Carapace | Shell Harden | Craboroc, Torpedon, Hydrakith |
| shroomy | Shroomy | EARTH / VOID | 50 | 13 | 12 | 10 | Spore Cloud | Spore Blast | Sylvanoc, Specterling, Bramblefang |
| slimesludge | Slime-Sludge | POISON | 42 | 10 | 9 | 7 | Toxic Residue | Toxic Drool | Toxic-Gunk, Corrosivejaw, Biohazardbyte |
| solaling | Solaling | ASTRAL / FIRE | 48 | 15 | 11 | 14 | Daybreak | Solar Beamlet | Luminor, Manekit, Astrolynx |
| sparkit | Sparkit | FIRE / CYBER | 46 | 16 | 9 | 14 | Short Circuit | Spark Claw | Torchhound, Voltstrike, Manekit |
| spookat | Spookat | VOID | 45 | 16 | 8 | 16 | Prowl | Shadow Sneak | Specterling, Fangclaw, Glitchphantom |
| tidefin | Tidefin | WATER | 48 | 12 | 11 | 13 | Streamline | Aqua Jet | Hydrakith, Aerofin, Abysswalker |
| voltkin | Voltkin | CYBER / FIRE | 46 | 16 | 10 | 15 | Overheat | Plasma Spark | Voltstrike, Torchhound, Gearjaw |

### Rookie (Guardian) (32)

| ID | Name | Type | HP | ATK | DEF | SPD | Ability | Special | Evolves into |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- |
| abysswalker | Abysswalker | WATER / VOID | 112 | 28 | 20 | 17 | Abyssal Cloak | Shadow Trench | Abyssal-Naga, Shadow-Hydra, Siege-Karkinos |
| aerofin | Aerofin | WATER / ASTRAL | 98 | 25 | 18 | 26 | Maelstrom Glide | Winged Splash | Tide-Leviathan, Storm-Gryphon, Abyssal-Naga |
| amphibot | Amphibot | CYBER / WATER | 110 | 27 | 24 | 21 | Electrolyte Boost | Hydro Laser | Dread-Panzer, Siege-Karkinos, Synth-Stalker |
| astrolynx | Astrolynx | ASTRAL / FIRE | 104 | 28 | 21 | 25 | Starlight Grace | Nova Ray | Star-Seraph, Sol-Leon, Chrono-Sphinx |
| biohazardbyte | Biohazardbyte | POISON / CYBER | 108 | 30 | 21 | 19 | Viral Crash | Malware Spore | Bio-Abomination, Synth-Stalker, Nuclear-Slag |
| bramblefang | Bramblefang | EARTH / POISON | 114 | 27 | 22 | 20 | Thorn Coat | Venom Bramble | Ancient-Treant, Plague-Titan, Bio-Abomination |
| clockraven | Clockraven | ASTRAL / CYBER | 100 | 26 | 23 | 26 | Time Warp | Tick-Tock Curse | Chrono-Sphinx, Cosmo-Gargoyle, Star-Seraph |
| corrosivejaw | Corrosivejaw | POISON / WATER | 115 | 29 | 18 | 16 | Acid Saliva | Caustic Crunch | Bio-Abomination, Nuclear-Slag, Shadow-Hydra |
| craboroc | Craboroc | WATER / EARTH | 125 | 24 | 30 | 13 | Iron Carapace | Iron Vise | Siege-Karkinos, Reef-Gargantua, Tide-Leviathan |
| cyberspecter | Cyberspecter | CYBER / VOID | 96 | 31 | 17 | 26 | Data Ghost | Null Pointer | Synth-Stalker, Cyber-Ronin, Reaper-Ghoullion |
| eclipser | Eclipser | ASTRAL / VOID | 106 | 30 | 20 | 23 | Gravity Well | Black Corona | Cosmo-Gargoyle, Reaper-Ghoullion, Chrono-Sphinx |
| fangclaw | Fangclaw | VOID / EARTH | 108 | 34 | 18 | 20 | Feral Frenzy | Feral Ambush | Chaos-Chimera, Reaper-Ghoullion, Volcanobeast |
| gearjaw | Gearjaw | CYBER / EARTH | 118 | 28 | 26 | 16 | Reactive Plating | Gatling Bite | Dread-Panzer, Cyber-Ronin, Mecha-Gora |
| glitchphantom | Glitchphantom | VOID / CYBER | 98 | 31 | 19 | 24 | Bug Injection | Kernel Panic | Synth-Stalker, Reaper-Ghoullion, Cosmo-Gargoyle |
| grizzlestone | Grizzlestone | EARTH / FIRE | 122 | 29 | 25 | 16 | Rock Claws | Seismic Maul | Titan-Crag, Volcanobeast, Storm-Gryphon |
| hellpup | Hellpup | VOID / FIRE | 106 | 33 | 17 | 22 | Hellfire Bite | Underworld Fang | Chaos-Chimera, Ignis-Rex, Volcanobeast |
| hydrakith | Hydrakith | WATER / VOID | 108 | 26 | 22 | 20 | Tidal Veil | Tidal Wave | Abyssal-Naga, Tide-Leviathan, Glacier-Drake |
| luminor | Luminor | ASTRAL / EARTH | 110 | 28 | 24 | 22 | Righteous Aegis | Holy Ray | Aura-Paladin, Star-Seraph, Sol-Leon |
| magmasaur | Magmasaur | FIRE / EARTH | 120 | 28 | 24 | 14 | Magma Core | Lava Burst | Volcanobeast, Titan-Crag, Ignis-Rex |
| manekit | Manekit | FIRE / ASTRAL | 100 | 27 | 17 | 27 | Solar Flare | Solar Scratch | Sol-Leon, Ignis-Rex, Sabre-Volt |
| mossback | Mossback | EARTH / WATER | 130 | 23 | 32 | 11 | Photosynthesis | Stone Fortress | Titan-Crag, Ancient-Treant, Reef-Gargantua |
| photonwasp | Photonwasp | CYBER / ASTRAL | 94 | 29 | 18 | 28 | Laser Stinger | Photon Dart | Cyber-Ronin, Star-Seraph, Chrono-Sphinx |
| pyrodrake | Pyrodrake | FIRE / VOID | 110 | 30 | 19 | 18 | Blazing Aura | Blaze Breath | Ignis-Rex, Solar-Wyvern, Volcanobeast |
| sonari | Sonari | ASTRAL | 92 | 24 | 17 | 22 | Harmonic Sense | Echo Lance | Prismarch |
| specterling | Specterling | VOID / ASTRAL | 94 | 32 | 15 | 24 | Phase Shift | Haunt Phase | Reaper-Ghoullion, Shadow-Hydra, Synth-Stalker |
| stellafish | Stellafish | ASTRAL / WATER | 102 | 26 | 22 | 26 | Nebula Current | Comet Stream | Star-Seraph, Tide-Leviathan, Aura-Paladin |
| sylvanoc | Sylvanoc | EARTH / VOID | 115 | 27 | 24 | 18 | Deep Roots | Dark Thorn | Ancient-Treant, Shadow-Hydra, Titan-Crag |
| torchhound | Torchhound | FIRE / CYBER | 105 | 29 | 18 | 24 | Thermal Laser | Laser Howl | Sabre-Volt, Cyber-Ronin, Sol-Leon |
| torpedon | Torpedon | WATER / CYBER | 106 | 29 | 21 | 22 | Sonar Target | Hydro Rocket | Siege-Karkinos, Dread-Panzer, Cyber-Ronin |
| toxicgunk | Toxic-Gunk | POISON / EARTH | 120 | 27 | 19 | 14 | Toxic Residue | Sludge Bomb | Bio-Abomination, Nuclear-Slag, Plague-Titan |
| voltstrike | Voltstrike | CYBER / FIRE | 102 | 30 | 20 | 25 | Overclock | Plasma Blade | Cyber-Ronin, Tempest-Falcon, Synth-Stalker |
| zephyrwing | Zephyrwing | EARTH / ASTRAL | 96 | 28 | 17 | 28 | Gale Force | Aero Dive | Storm-Gryphon, Tempest-Falcon, Solar-Wyvern |

### Champion (Mature) (29)

| ID | Name | Type | HP | ATK | DEF | SPD | Ability | Special | Evolves into |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- |
| abyssalnaga | Abyssal-Naga | WATER / VOID | 250 | 58 | 50 | 44 | Vortex Sovereign | Maelstrom Vortex | Leviathan Typhoon, Cthulhuan Abyssal-Kraken, Poseidon-Seraph of the Deep |
| ancienttreant | Ancient-Treant | EARTH / ASTRAL | 310 | 50 | 70 | 20 | World Tree Sap | Elder Roots | Yggdrasil World-Titan, Aelos-Valkyrie Supreme, Continental-Crusher Golem |
| aurapaladin | Aura-Paladin | ASTRAL / EARTH | 255 | 65 | 58 | 46 | Aegis of Light | Aegis of Light | Aelos-Valkyrie Supreme, Poseidon-Seraph of the Deep, Eternity Aether-Wyrm |
| bioabomination | Bio-Abomination | POISON / VOID | 300 | 62 | 48 | 32 | Meltdown | Biohazard Meltdown | King-Sludge Septiclord, Chernobyl Gunk-Goliath, Glitch-Virus World-Ender |
| chaoschimera | Chaos-Chimera | VOID / FIRE | 260 | 72 | 44 | 44 | Tri-Calamity | Tri-Disaster Breath | Void-Harbinger Oblivion, Plasma-Cerberus Overlord, Thanatos-Grimlord |
| chronosphinx | Chrono-Sphinx | ASTRAL / CYBER | 265 | 58 | 60 | 46 | Temporal Stasis | Temporal Stasis | Eternity Aether-Wyrm, Deus-Ex-Machina Archon, Omni-Nexus Prime |
| cosmogargoyle | Cosmo-Gargoyle | ASTRAL / VOID | 260 | 65 | 58 | 44 | Event Horizon | Graviton Crush | Eternity Aether-Wyrm, Thanatos-Grimlord, Void-Harbinger Oblivion |
| cyberronin | Cyber-Ronin | CYBER / FIRE | 235 | 70 | 46 | 52 | Omni Blade 2.0 | Omni Slash 2.0 | Omni-Nexus Prime, Deus-Ex-Machina Archon, Plasma-Cerberus Overlord |
| dreadpanzer | Dread-Panzer | CYBER / EARTH | 280 | 67 | 62 | 30 | Titanium Hull | Heavy Siege Barrage | Dread-Fortress Dreadnought, Omni-Nexus Prime, Continental-Crusher Golem |
| glacierdrake | Glacier-Drake | WATER / EARTH | 280 | 59 | 60 | 32 | Frostbite Armor | Glacial Breath | Borealis-Behemoth, Leviathan Typhoon, Poseidon-Seraph of the Deep |
| ignisrex | Ignis-Rex | FIRE / DRAGON | 255 | 66 | 44 | 34 | Molten Tyrant | Supernova Roar | Sol-Emperor Drakon, Vermilion-Phoenix Sovereign, Magma-Juggernaut Behemoth |
| mechagora | Mecha-Gora | CYBER / DRAGON | 275 | 68 | 58 | 38 | Cybernetic Core | Giga Particle Cannon | Omni-Nexus Prime, Dread-Fortress Dreadnought, Deus-Ex-Machina Archon |
| nuclearslag | Nuclear-Slag | POISON / FIRE | 290 | 65 | 50 | 30 | Radiation Burn | Radioactive Ash | Chernobyl Gunk-Goliath, King-Sludge Septiclord, Magma-Juggernaut Behemoth |
| plaguetitan | Plague-Titan | POISON / EARTH | 320 | 58 | 64 | 24 | Toxic Bulwark | Noxious Earthquake | King-Sludge Septiclord, Chernobyl Gunk-Goliath, Continental-Crusher Golem |
| prismarch | Prismarch | ASTRAL | 248 | 60 | 43 | 45 | Spectral Chorus | Prism Cascade | Harmonic Sovereign |
| reaperghoullion | Reaper-Ghoullion | VOID / ASTRAL | 230 | 76 | 38 | 48 | Soul Harvester | Soul Harvester | Thanatos-Grimlord, Void-Harbinger Oblivion, Cosmic Cthulhu-Sovereign |
| reefgargantua | Reef-Gargantua | WATER / EARTH | 295 | 54 | 66 | 28 | Coral Shield | Living Reef Barrier | Leviathan Typhoon, Borealis-Behemoth, Continental-Crusher Golem |
| sabrevolt | Sabre-Volt | FIRE / CYBER | 235 | 68 | 42 | 50 | Plasma Claws | Hyper Plasma Swipe | Plasma-Cerberus Overlord, Omni-Nexus Prime, Sol-Emperor Drakon |
| shadowhydra | Shadow-Hydra | VOID / WATER | 270 | 68 | 48 | 38 | Regenerative Heads | Abyssal Dark Breath | Cosmic Cthulhu-Sovereign, Leviathan Typhoon, Void-Harbinger Oblivion |
| siegekarkinos | Siege-Karkinos | WATER / CYBER | 290 | 55 | 68 | 26 | Hydro Cannon Fortress | Abyssal Cannon | Leviathan Typhoon, Dread-Fortress Dreadnought, Poseidon-Seraph of the Deep |
| solleon | Sol-Leon | FIRE / ASTRAL | 245 | 62 | 46 | 48 | Corona Pounce | Corona Pounce | Sol-Emperor Drakon, Vermilion-Phoenix Sovereign, Plasma-Cerberus Overlord |
| solarwyvern | Solar-Wyvern | FIRE / ASTRAL | 240 | 64 | 42 | 52 | Sky Scorcher | Solar Dive | Sol-Emperor Drakon, Vermilion-Phoenix Sovereign, Eternity Aether-Wyrm |
| starseraph | Star-Seraph | ASTRAL / FIRE | 250 | 62 | 55 | 54 | Supernova Halo | Supernova Halo | Eternity Aether-Wyrm, Aelos-Valkyrie Supreme, Vermilion-Phoenix Sovereign |
| stormgryphon | Storm-Gryphon | EARTH / ASTRAL | 240 | 64 | 42 | 56 | Razor Tempest | Tempest Talon | Aelos-Valkyrie Supreme, Tempest-Thunderbird Prime, Vermilion-Phoenix Sovereign |
| synthstalker | Synth-Stalker | CYBER / VOID | 240 | 72 | 42 | 54 | Thermal Camouflage | Shadow Circuit Kill | Warp-Infiltrator Zero, Deus-Ex-Machina Archon, Void-Harbinger Oblivion |
| tempestfalcon | Tempest-Falcon | EARTH / CYBER | 230 | 66 | 40 | 60 | Sonic Boom | Mach 3 Dive | Tempest-Thunderbird Prime, Aelos-Valkyrie Supreme, Omni-Nexus Prime |
| tideleviathan | Tide-Leviathan | WATER / DRAGON | 270 | 63 | 52 | 40 | Tsunami Surge | Tsunami Crash | Leviathan Typhoon, Cthulhuan Abyssal-Kraken, Borealis-Behemoth |
| titancrag | Titan-Crag | EARTH / FIRE | 305 | 52 | 74 | 22 | Seismic Slam | Earthquake Trample | Continental-Crusher Golem, Magma-Juggernaut Behemoth, Yggdrasil World-Titan |
| volcanobeast | Volcanobeast | FIRE / EARTH | 275 | 60 | 58 | 28 | Eruption | Magma Geyser | Magma-Juggernaut Behemoth, Sol-Emperor Drakon, Continental-Crusher Golem |

### Ascendant (Mega Apex) (24)

| ID | Name | Type | HP | ATK | DEF | SPD | Ability | Special | Evolves into |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- | --- | --- |
| apex_valkyrie | Aelos-Valkyrie Supreme | EARTH / ASTRAL | 490 | 138 | 110 | 112 | Sanctuary Aegis | Sanctuary Judgment | — |
| apex_glacier | Borealis-Behemoth | WATER / EARTH | 590 | 128 | 138 | 62 | Absolute Zero | Glacial Extinction | — |
| apex_chernobyl | Chernobyl Gunk-Goliath | POISON / FIRE | 570 | 162 | 88 | 68 | Core Meltdown | Thermonuclear Cataclysm | — |
| apex_continental | Continental-Crusher Golem | EARTH / FIRE | 600 | 140 | 144 | 54 | Continental Crush | Tectonic World Break | — |
| apex_cthulhu | Cosmic Cthulhu-Sovereign | VOID / WATER | 560 | 144 | 114 | 78 | Madness Aura | Cosmic Insanity Rift | — |
| apex_kraken | Cthulhuan Abyssal-Kraken | WATER / VOID | 540 | 142 | 110 | 82 | Crushing Constriction | Deep Trenches Doom | — |
| apex_deusex | Deus-Ex-Machina Archon | CYBER / ASTRAL | 490 | 144 | 112 | 104 | System Overwrite | Divine Code Execution | — |
| apex_dreadfortress | Dread-Fortress Dreadnought | CYBER / EARTH | 610 | 142 | 145 | 52 | Impenetrable Citadel | Orbital Railgun Salvo | — |
| apex_aetherwyrm | Eternity Aether-Wyrm | ASTRAL / VOID | 580 | 150 | 122 | 102 | Genesis Ouroboros | Genesis Starlight | — |
| apex_glitchender | Glitch-Virus World-Ender | POISON / CYBER | 520 | 165 | 82 | 125 | Code Corruption | Fatal BSOD Crash | — |
| apex_harmonic | Harmonic Sovereign | ASTRAL | 505 | 132 | 90 | 84 | Unwritten Harmony | Far Harmonic | — |
| apex_kingsludge | King-Sludge Septiclord | POISON / VOID | 650 | 130 | 128 | 50 | Toxageddon | Septic Tidal Wave | — |
| apex_leviathan | Leviathan Typhoon | WATER / VOID | 560 | 125 | 132 | 80 | Abyssal Maelstrom | Abyssal Cataclysm | — |
| apex_volcano | Magma-Juggernaut Behemoth | FIRE / EARTH | 580 | 138 | 130 | 60 | Tectonic Hearth | Pyroclastic Apocalypse | — |
| apex_omninexus | Omni-Nexus Prime | CYBER / FIRE | 500 | 148 | 108 | 95 | Quantum Singularity | Zero-Point Annihilation | — |
| apex_cerberus | Plasma-Cerberus Overlord | FIRE / CYBER | 500 | 152 | 98 | 96 | Tri-Beam Execution | Hellfire Railgun Maw | — |
| apex_poseidon | Poseidon-Seraph of the Deep | WATER / ASTRAL | 510 | 136 | 118 | 92 | Divine Deluge | Oceanic Judgment | — |
| apex_solemperor | Sol-Emperor Drakon | FIRE / ASTRAL | 520 | 145 | 102 | 90 | Apex Solar Dominion | Cosmic Solar Ray | — |
| apex_thunderbird | Tempest-Thunderbird Prime | EARTH / CYBER | 480 | 146 | 98 | 115 | High-Voltage Gale | Giga Voltage Storm | — |
| apex_thanatos | Thanatos-Grimlord | VOID / ASTRAL | 500 | 155 | 96 | 98 | Soul Harvest | Epoch Scythe Cleave | — |
| apex_phoenix | Vermilion-Phoenix Sovereign | FIRE / ASTRAL | 490 | 140 | 95 | 108 | Radiant Retribution | Resurrection Prominence | — |
| apex_voidharbinger | Void-Harbinger Oblivion | VOID / FIRE | 530 | 158 | 94 | 90 | Eclipse Horizon | Dimensional Eclipse | — |
| apex_warpinfiltrator | Warp-Infiltrator Zero | CYBER / VOID | 470 | 156 | 90 | 120 | Ghost Protocol | Dimensional Severance | — |
| apex_yggdrasil | Yggdrasil World-Titan | EARTH / ASTRAL | 620 | 120 | 140 | 50 | Roots of Eternity | Genesis World Seed | — |

**Convergence notes**

- **Aelos-Valkyrie Supreme** — Towering emerald battle-maiden with 4 radiant feathered gale wings and diamond spear.
- **Borealis-Behemoth** — Armored ice-age mastodon with crystalline aurora tusks and glacier back plates.
- **Chernobyl Gunk-Goliath** — Grotesque walking nuclear slag furnace with 3 cooling towers venting radioactive green fire.
- **Continental-Crusher Golem** — Massive tectonic titan composed of shifting tectonic plates with glowing magma cracks.
- **Cosmic Cthulhu-Sovereign** — Eldritch bat-winged octopus god hovering over swirling dark cosmic nebula rifts.
- **Cthulhuan Abyssal-Kraken** — Colossal bioluminescent octopus titan with shadowy void tentacles.
- **Deus-Ex-Machina Archon** — Sleek humanoid cybernetic god with halo of fiber-optic conduits and floating laser bits.
- **Dread-Fortress Dreadnought** — Tracked land-cruiser battleship titan with quadruple heavy siege railguns.
- **Eternity Aether-Wyrm** — Infinite cosmic ouroboros dragon coiling around entire miniature star clusters.
- **Glitch-Virus World-Ender** — Corrupted tangle of inverted LCD matrix pixels, bleeding glitch error codes and binary chaos.
- **Harmonic Sovereign** — A sovereign of standing waves that plays the Static like an instrument.
- **King-Sludge Septiclord** — Towering mountain of sewer sludge wearing a rusty crown, born of 15+ mistakes & zero cleanings.
- **Leviathan Typhoon** — Primordial deep-sea world serpent coiled around a glowing oceanic maelstrom pearl.
- **Magma-Juggernaut Behemoth** — Walking volcanic caldera with twin lava chimneys and magma plating.
- **Omni-Nexus Prime** — Floating quantum mecha titan surrounded by rotating geometric polyhedral shields.
- **Plasma-Cerberus Overlord** — Three-headed bionic hound with triple plasma flamethrowers and carbon chassis.
- **Poseidon-Seraph of the Deep** — Armored oceanic archangel holding a starlight coral trident with flowing wave robes.
- **Sol-Emperor Drakon** — Golden draconic solar emperor crowned with floating corona halo.
- **Tempest-Thunderbird Prime** — Legendary raptor with wings made of electromagnetic lightning sheets and razor talons.
- **Thanatos-Grimlord** — Skeletal cosmic reaper with dark starlight robes wielding a galaxy-cleaving scythe.
- **Vermilion-Phoenix Sovereign** — Blazing rainbow avian goddess of eternal resurrection and solar fire.
- **Void-Harbinger Oblivion** — Dark matter demonic deity crowned with black-hole horns and bleeding violet solar flares.
- **Warp-Infiltrator Zero** — Translucent stealth mecha assassin with digital glitch distortions and energy scythes.
- **Yggdrasil World-Titan** — Colossal walking ancient world-tree with golden fruit and floating runic ley-lines.

## Expedition zones

| Zone | Element | Difficulty | Floors | Wild encounters | Guardian | Description |
| --- | --- | ---: | ---: | --- | --- | --- |
| Sunlit Plains | EARTH | D1 | 5 | Puffil, Emberpup, Scaleling, Floraling | Titan-Crag | Breezy grassy plains bathed in radiant solar daylight. Gentle foraging ground. |
| Ember Ridge | FIRE | D2 | 6 | Emberpup, Pyrodrake, Magmasaur, Torchhound | Volcanobeast | Volcanic crags and smoking fissures testing physical fortitude. |
| Abyssal Reef | WATER | D3 | 6 | Droplette, Tidefin, Craboroc, Aerofin, Abysswalker | Tide-Leviathan | Submerged coral trenches pulsing with bioluminescent tides. |
| Cyber Grid | CYBER | D4 | 7 | Bitling, Bytebug, Voltstrike, Gearjaw, Photonwasp | Dread-Panzer | Digital matrix highways constructed of neon flux pathways. |
| Void Nexus | VOID | D5 | 8 | Gloomkin, Spookat, Specterling, Fangclaw, Hellpup | Chaos-Chimera | Gravity-defying dimensional rift at the boundary of spacetime. |
| Prism Reach | ASTRAL | D5 | 6 | Glintling, Chimelet, Sonari, Prismarch | Eternity Aether-Wyrm | A suspended causeway of refracted light. Sound carries further than sight. |

## Dungeon room types

| Type | Name | Icon |
| --- | --- | --- |
| spawn | Sanctuary Gateway | 🚪 |
| forage | Foraging Glade | 🌿 |
| mine | Crystal Quarry | 💎 |
| shrine | Ancient Shrine | 🏛️ |
| chest | Treasure Vault | 🎁 |
| campfire | Warm Campfire | ⛺ |
| fountain | Celestial Spring | ⛲ |
| mystery | Spacetime Rift | 🌀 |
| trap | Trapped Hall | ⚠️ |
| elite | Elite Arena | 💀 |
| battle | Combat Arena | ⚔️ |
| boss | Guardian Lair | 👑 |

## Arena challengers

| Challenger | Species | Element | HP | ATK | DEF | SPD | Special |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| Wild Emberpup | Emberpup | FIRE | 45 | 14 | 8 | 11 | Flame Bark |
| Gladiator Pyrodrake | Pyrodrake | FIRE | 105 | 28 | 18 | 16 | Blaze Breath |
| Abyssal Craboroc | Craboroc | WATER | 115 | 22 | 28 | 12 | Iron Vise |
| Cyber Voltstrike | Voltstrike | CYBER | 95 | 27 | 19 | 22 | Plasma Blade |
| Guardian Titan-Crag | Titan-Crag | EARTH | 285 | 48 | 70 | 20 | Earthquake Trample |
| Sovereign Ignis-Rex | Ignis-Rex | FIRE | 240 | 62 | 42 | 32 | Supernova Roar |
| Reaper Ghoullion | Reaper-Ghoullion | VOID | 215 | 72 | 36 | 45 | Soul Harvester |
| APEX Sol-Emperor | Sol-Emperor Drakon | FIRE | 480 | 135 | 95 | 82 | Cosmic Solar Ray |
| APEX Omni-Nexus | Omni-Nexus Prime | CYBER | 470 | 140 | 100 | 90 | Zero-Point Annihilation |

## Systems vocabulary

| Term | Meaning |
| --- | --- |
| Element | Seven elemental identities: FIRE, WATER, EARTH, CYBER, VOID, ASTRAL, POISON. Species may have one primary and one secondary element. |
| Stage epoch | Real-world growth window per life stage. Egg 2h, Baby I 36h, In-Training 7d, Rookie 35d, Champion 90d, Ascendant eternal. |
| Stage milestone | One-time 25/50/75/100% epoch rewards: supplies, shards, runes and Bond XP. |
| Care streak | A persistent daily care habit with 3/7/14/30-day supply and shard milestones. |
| Warden Sigil | The floor objective that unseals the guardian gate. |
| Guardian | The floor boss. Defeat it to open descent or extraction. |
| Extraction | End a dungeon run and keep the full haul. Retreat keeps half of the run shards and runes. |
| Focus | Battle resource. Attack +1, Guard +2, Special costs 3. |
| Guard | Defensive battle action: +2 Focus and 65% reduction on the next incoming hit. |
| Hex / Burn | A rival intent that applies a two-turn burn unless guarded. |
| Brace | A rival stance that halves the next damaging hit; it persists through a guard. |
| Enrage | Below 35% HP, a rival gains +25% damage and an accelerated intent cycle. |
| Lantern fuel | Per-floor dungeon movement resource; campfires and springs refill it. |
| Prong link | P2P WebRTC link vocabulary for duels and trust allowlisting. |
| Konfabulator desklet | A compact, draggable desktop widget skin for the companion. |
| Companion bubble | A mobile-style floating orb / Android conversation bubble for the companion. |

## Legacy path-node names

These names remain in `NODE_TYPES` for the legacy path-fork flow; the active dungeon uses the room table above.

| Node | Name | Description |
| --- | --- | --- |
| forage | Forage Glade | Lush terrain with edible berries and herbs |
| shrine | Ancient Shrine | Runic monument holding ancient relic blessings |
| mine | Crystal Geode | Rich crystal deposit with elemental shards |
| campfire | Warm Campfire | Rest site to restore energy and warm carrier eggs |
| battle | Territorial Beast | Wild resident guarding the pathway |
| chest | Relic Cache | Hidden chest containing ancient equipment and resources |
| boss | Zone Guardian | Colossal apex guardian blocking extraction |

## Data provenance

- `src/creatures.js` — elements, eggs, species, abilities, evolution targets.
- `src/evolution.js` — stage names and epoch durations.
- `src/adventure.js` — zones, wild encounters, guardians, drop weights.
- `src/dungeon_generator.js` — room types.
- `src/battle.js` — arena challengers.
