// Lazy-loaded lore prose for Mysteries, Static Intercepts, Warden Dossiers,
// and Seventh-Frequency field observations.
//
// World invariants:
// - All three egg-origin accounts stay equal-weight and open-ended.
// - Tone stays observational and warm, like a caretaker's field journal.
// - No angle brackets or claims of settled truth.

export const MYSTERY_COPY = Object.freeze({
  'the-quiet-window': Object.freeze({
    title: 'The Quiet Window',
    subtitle: 'Why a lit pane draws small things out of the Static',
    revelation:
      'The glass does not simply keep the Static out. It holds the warmth of whatever happens on this side, and sends a faint outline of it into the Drift. Whether an egg condenses in that warmth, rides a current toward it, or is placed where a lamp stays steady, the window is never only a wall. It is a lantern seen from the far side.'
  }),
  'resonance-and-rhythm': Object.freeze({
    title: 'Resonance and Rhythm',
    subtitle: 'What passes back and forth when two beings keep time together',
    revelation:
      'Every drill, every traded chirp, every pause before a guard leaves a cadence in the habitat. Companions do not merely copy our timing; they braid it with an older pulse that hums underneath the Static. When the two tempos align, the air inside the glass clears for a breath, as if a distant room had just fallen quiet to listen.'
  }),
  'the-seventh-trace': Object.freeze({
    title: 'The Seventh Trace',
    subtitle: 'Notes on the Bio-Hazard frequency that refuses to sit inside one family',
    revelation:
      'Six spectra behave like weather: fire, stone, tide, current, shadow, and starlight. The seventh behaves like a signature left by proximity. It appears across lineages whenever rifts open, wild beasts pause, or a sigil rings too long. Whether it is adaptation, symbiosis, or an echo between mismatched signals remains open in every ledger.'
  }),
  'shells-in-the-current': Object.freeze({
    title: 'Shells in the Current',
    subtitle: 'How a form changes without losing what first knocked on the glass',
    revelation:
      'Each molt sheds a shape, yet the habits underneath stay intact: the same spot by the lamp, the same hesitation before a new door. Forged relics and visiting friends seem to wake memories the companion never lived in this room. Maybe the Drift carries fragments of older sanctuaries; maybe the Static remembers every shell it ever folded.'
  }),
  'notes-between-walls': Object.freeze({
    title: 'Notes Between Walls',
    subtitle: 'Messages left in dungeon stone by earlier caretakers and keepers',
    revelation:
      'The expeditions do not lead into empty ruins. Every campfire ring, carved line, and Warden threshold was arranged with small travelers in mind. Even the guardians step aside once a companion answers their measure. Whatever the dungeons were built to shelter, their keepers still check who is crossing.'
  }),
  'the-third-note': Object.freeze({
    title: 'The Third Note',
    subtitle: 'The missing interval heard at the edge of Prism Reach',
    revelation:
      'Two notes belong to the old corridors and the Wardens who hold them steady. The third note never appears in stone, only in the space between a caretaker and a companion who have walked far enough to share a map. When all three sound together, the glass warms from both sides at once, and the Static feels less like distance than a hallway.'
  })
});

export const CLUE_COPY = Object.freeze({
  'clue-night-watch': Object.freeze({
    title: 'The Dusk Reflection',
    leadHint: 'Check in beside the sanctuary window after dusk or late at night.',
    interceptPrompt:
      'After dark the screen reflects the room first, and the habitat second. For half a heartbeat, a faint ribbon of Static curls around the rim of the glass as if testing the warmth.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Rest a palm against the glass',
        reply: 'The ribbon steadies beneath your fingers. Your companion leans into the same warm patch from the inside.'
      }),
      Object.freeze({
        label: 'Dim the lamp and listen',
        reply: 'In the softer light the hum drops an octave. Something on the far side of the pane slows to match your breathing.'
      })
    ]),
    journalNote: 'At night the window glass holds warmth on both sides. The Static gathers gently around a quiet light.'
  }),
  'clue-steady-hands': Object.freeze({
    title: 'An Unhurried Rhythm',
    leadHint: 'Keep a multi-day care streak going, or mend a rough patch with steady care.',
    interceptPrompt:
      'Days of ordinary care leave a faint groove in the background hum. Even when you are away, the meter inside the sanctuary stays calmer than the weather outside.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Mark the pattern in the margin',
        reply: 'Three mornings in a row, the reading peaks ten minutes before breakfast. Your companion has learned the shape of your day.'
      }),
      Object.freeze({
        label: 'Leave the kettle beside the sill',
        reply: 'Steam ghosts across the bezel. The small tremor in the Static smooths into a single warm line.'
      })
    ]),
    journalNote: 'Routine leaves a trace in the Static. Steady hands quiet the room before a single word is spoken.'
  }),
  'clue-lamp-echo': Object.freeze({
    title: 'Beside the Lamp',
    leadHint: 'Sing a lullaby or share a first treasure left on the window sill.',
    interceptPrompt:
      'Between one hummed note and the next, the glass answers a fraction of a second late. Not quite an echo, and not quite a second voice.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Hum the last bar again',
        reply: 'Your companion taps the bezel right on the off-beat. The lamp filament brightens for the length of a sigh.'
      }),
      Object.freeze({
        label: 'Hold the sill find up to the light',
        reply: 'Tiny hairline rings run through it, like the grooves of an old record kept in a pocket.'
      })
    ]),
    journalNote: 'A lullaby or a shared treasure wakes a delayed reply in the glass, soft as a second pair of footsteps.'
  }),
  'clue-drill-pulse': Object.freeze({
    title: 'Counting Between Beats',
    leadHint: 'Run a Guard or Combo training drill with your companion.',
    interceptPrompt:
      'During the drill, the cue tone clipped against a second pulse coming from behind the training floor. Your companion heard it first and braced half a beat early.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Follow your companion\'s timing',
        reply: 'When you stop watching the bar and watch their shoulders instead, the two pulses line up cleanly.'
      }),
      Object.freeze({
        label: 'Tap the glass to test the delay',
        reply: 'One tap returns two faint clicks, spaced just wide enough for a small step between them.'
      })
    ]),
    journalNote: 'There is a quiet metronome under the training drills. Companions seem to hear it before the instruments do.'
  }),
  'clue-mastery-mark': Object.freeze({
    title: 'Silver in the Static',
    leadHint: 'Earn Silver or Gold mastery in a drill, or complete three training sessions.',
    interceptPrompt:
      'After the final strike, a pale ring lingered on the screen for two full seconds. The needle on the Resonance gauge stayed completely still while it faded.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Sketch the ring while it lasts',
        reply: 'It is not a circle at all, but two overlapping arcs—one for the call, one for the answer.'
      }),
      Object.freeze({
        label: 'Praise the clean footwork',
        reply: 'Your companion puffs up and repeats the last stance slowly, as if teaching the air to hold its shape.'
      })
    ]),
    journalNote: 'Sharp practice leaves brief harmonic rings in the habitat, shaped like two overlapping arcs.'
  }),
  'clue-echo-memory': Object.freeze({
    title: 'Borrowed Chirps',
    leadHint: 'Share at least two treasures on the sill and answer the chirps.',
    interceptPrompt:
      'Halfway through the call-and-response, your companion slipped in a note you never taught them. When they waited, the glass hummed the same pitch back.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Whistle the unfamiliar note back',
        reply: 'Their ears perk straight up. For a moment it feels like you stumbled onto a greeting from somewhere much older.'
      }),
      Object.freeze({
        label: 'Write the interval beside the find',
        reply: 'The spacing matches the faint clicks from the training floor, only gentler and slower.'
      })
    ]),
    journalNote: 'During sill games, companions sometimes fold in an untaught note—an interval that the glass seems to recognize.'
  }),
  'clue-rift-static': Object.freeze({
    title: 'The Seventh Needle',
    leadHint: 'Calibrate a Spacetime Rift cleanly inside an expedition dungeon.',
    interceptPrompt:
      'When the rift closed, the tuner dropped past both Alpha and Omega for a blink. In that sliver of silence, the Bio-Hazard lamp blinked once—warm amber, never red.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Log the reading beside the rift note',
        reply: 'The trace vanished before the dial settled, leaving only a faint smell of rain on warm copper.'
      }),
      Object.freeze({
        label: 'Check your companion\'s pulse first',
        reply: 'Steady and unhurried. Whatever crossed the needle did not startle them at all.'
      })
    ]),
    journalNote: 'Closing a Spacetime Rift briefly wakes a seventh reading between frequencies, calm and gone in a blink.'
  }),
  'clue-wild-truce': Object.freeze({
    title: 'A Truce in the Tall Grass',
    leadHint: 'Befriend a wild creature during an expedition, or nurse a companion through sickness.',
    interceptPrompt:
      'For a long moment neither creature moved. The wild resident tilted its head, listening to something behind your companion\'s ribs, then stepped back and left the path clear.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Offer a handful of berries on the stone',
        reply: 'The wild beast sniffs once, takes a single berry, and leaves a faint pale smudge that briefly trips the seventh-frequency dial.'
      }),
      Object.freeze({
        label: 'Stand still until it chooses to go',
        reply: 'It mirrors your companion\'s posture once, like a greeting between distant cousins, before slipping back into the cover.'
      })
    ]),
    journalNote: 'Wild beasts sometimes pause mid-encounter to listen. Whatever they hear crosses family lines without a fight.'
  }),
  'clue-sigil-hum': Object.freeze({
    title: 'Under the Sigil',
    leadHint: 'Claim a Warden Sigil inside any expedition zone.',
    interceptPrompt:
      'Up close, the Warden Sigil is scratched with tiny correction marks, as though generations of keepers tuned the same groove by hand whenever the Drift shifted.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Trace the oldest notch with a pencil',
        reply: 'The graphite picks up seven thin bands, the seventh fainter than the others and slightly off-center.'
      }),
      Object.freeze({
        label: 'Let your companion stand in the ring',
        reply: 'The hum softens immediately, like a lock recognizing a familiar weight on the doorstep.'
      })
    ]),
    journalNote: 'Warden Sigils carry tiny retuning marks along their rims—and a seventh faint band nobody ever carved deep.'
  }),
  'clue-first-molt': Object.freeze({
    title: 'What Stays After a Molt',
    leadHint: 'Raise a companion to Stage 2 or beyond.',
    interceptPrompt:
      'After the light fades and the new silhouette settles, your companion shakes itself once—and goes straight back to the same corner of the sill it favored as a hatchling.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Keep a fragment of the old shell dust',
        reply: 'Under the desk lamp the dust holds a faint iridescence that shifts with the room\'s temperature.'
      }),
      Object.freeze({
        label: 'Greet them by the same nickname',
        reply: 'They answer with the exact same two taps on the glass, only louder now.'
      })
    ]),
    journalNote: 'Evolution remakes the outline, never the small loyalties underneath. The Drift may carry shells, not habits.'
  }),
  'clue-forged-resonance': Object.freeze({
    title: 'Memory in the Alloy',
    leadHint: 'Forge an ancient relic, or guide a companion to Stage 3 or higher.',
    interceptPrompt:
      'When the shard and rune met, they clicked together without heat, as if two broken halves of a longer sentence had found their seam again.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Hold the warm relic near the screen',
        reply: 'Your companion leans forward and hums a pitch that makes the dust on the desk tremble.'
      }),
      Object.freeze({
        label: 'Note the seam in your journal',
        reply: 'The join is smoother than any tool in the sanctuary could cut. Someone shaped these pieces to find each other later.'
      })
    ]),
    journalNote: 'Shards and runes join along seams that feel older than the sanctuary, humming as though they remember a whole.'
  }),
  'clue-two-windows': Object.freeze({
    title: 'Two Lit Windows',
    leadHint: 'Raise a second companion slot, or welcome a friend\'s visit on the sill.',
    interceptPrompt:
      'With a second sanctuary breathing nearby, the Static between them thins to a silver thread. Both companions looked up at the exact same second, though neither room made a sound.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Set the two habitats side by side',
        reply: 'Their shadows stretch toward the shared border until the seam between windows nearly disappears.'
      }),
      Object.freeze({
        label: 'Watch who taps the glass first',
        reply: 'Neither goes first. Both tap together, as if answering a signal coming from halfway between them.'
      })
    ]),
    journalNote: 'Two sanctuaries within earshot quiet the Static between them. Companions seem to know when another window is lit.'
  }),
  'clue-campfire-whisper': Object.freeze({
    title: 'Ash From an Earlier Fire',
    leadHint: 'Rest at a dungeon campfire or healing fountain during an expedition.',
    interceptPrompt:
      'The ring of stones was already stacked before you arrived, and tucked under the windward rock sits a flat pebble scored with three neat tally marks.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Add a fourth mark beside the others',
        reply: 'Your companion curls near the embers, watching the sparks rise straight up through the quiet hall.'
      }),
      Object.freeze({
        label: 'Leave the stones exactly as you found them',
        reply: 'A dry warmth lingers in the hearth long after the flames settle, ready for the next small pair of boots.'
      })
    ]),
    journalNote: 'Dungeon campfires are rarely first fires. Someone else kept the wind off these stones and left them tidy.'
  }),
  'clue-wall-script': Object.freeze({
    title: 'Handwriting in the Stone',
    leadHint: 'Recover any wall inscription by solving a dungeon puzzle cleanly.',
    interceptPrompt:
      'Some lines were cut with a chisel, others scratched low near the floor with a blunt claw. Both hands wrote the same kind of reminder: where to pause, and when to listen.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Copy the phrasing word for word',
        reply: 'Read aloud, the sentence has the gentle cadence of a note taped beside a kitchen door.'
      }),
      Object.freeze({
        label: 'Measure how high the lower marks sit',
        reply: 'Right at shoulder height for a young companion—written for whoever comes walking after.'
      })
    ]),
    journalNote: 'The dungeon inscriptions were not carved to boast. They read like careful reminders left for smaller travelers.'
  }),
  'clue-warden-pause': Object.freeze({
    title: 'The Warden\'s Hesitation',
    leadHint: 'Defeat any Zone Warden at the end of a dungeon run.',
    interceptPrompt:
      'In the instant before the final exchange, the Warden shifted its weight just enough to keep the ceiling stones from falling across the exit path.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Bow before stepping past the gate',
        reply: 'The guardian lowers its head a fraction of an inch. The corridor behind it smells of clean air and old rain.'
      }),
      Object.freeze({
        label: 'Record the stance in the dossier',
        reply: 'Every battle account calls them sentries, yet their footwork looks far more like someone testing a bridge.'
      })
    ]),
    journalNote: 'Even in defeat, a Warden minds the footing of the hall. Their guarding looks strangely like stewardship.'
  }),
  'clue-deep-descent': Object.freeze({
    title: 'Below the Third Floor',
    leadHint: 'Descend to Floor 3 or deeper in a dungeon, or carry home an Ancient Rune.',
    interceptPrompt:
      'Three floors down, the corridor stops echoing your footsteps and begins echoing the hum of the sanctuary lamp—impossibly far away, yet clear as water in a pipe.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Hold the lantern low to the tiles',
        reply: 'Fine grooves run down the center of the floor, pointing not deeper into the dark, but back toward home.'
      }),
      Object.freeze({
        label: 'Listen with your companion at the stair',
        reply: 'They tilt one ear downward, then back up the steps, mapping the distance with quiet patience.'
      })
    ]),
    journalNote: 'Deep in a dungeon, the acoustics bend homeward. Far down, you can almost hear your own window singing.'
  }),
  'clue-three-wardens': Object.freeze({
    title: 'A Chorus of Gates',
    leadHint: 'Overcome two distinct Zone Wardens, or reach the guardian of Prism Reach.',
    interceptPrompt:
      'Laid side by side, the sigil rubbings from different zones do not clash. Each holds a different interval of the same slow chord, leaving one obvious space right in the middle.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Hum across the blank interval',
        reply: 'Your companion joins in without being asked, filling the middle space so naturally that the pages rustle.'
      }),
      Object.freeze({
        label: 'Pin the rubbings above the desk',
        reply: 'From across the room they look less like warnings and more like sheet music waiting for a third player.'
      })
    ]),
    journalNote: 'The Wardens of different zones do not work alone. Their sigils form a chord with a deliberate gap in the center.'
  }),
  'clue-six-treasures': Object.freeze({
    title: 'Room for a Hand',
    leadHint: 'Share four or more sill finds with your companion, or clear a Season Challenge.',
    interceptPrompt:
      'Every small treasure brought to the sill carries the weather of a distant zone, yet your companion arranges them in a circle with an open place facing your chair.',
    choices: Object.freeze([
      Object.freeze({
        label: 'Set your hand inside the circle',
        reply: 'Every find warms a degree at once. For a second the Static outside sounds like distant applause, or gentle rain.'
      }),
      Object.freeze({
        label: 'Trace the path between each piece',
        reply: 'Plains, Ridge, Reef, Grid, Nexus, Reach—every route curves back to the same small patch of glass.'
      })
    ]),
    journalNote: 'The treasures on the sill map the outer zones—and always leave an empty space at the center for the caretaker.'
  })
});

export const EXTRA_WARDEN_DOSSIERS = Object.freeze([
  Object.freeze({
    id: 'warden-sunlit-plains',
    zoneId: 'sunlit_plains',
    title: 'The Patient Crossing',
    wardenId: 'titancrag',
    requirement: 'Find the Warden Sigil and defeat Titan-Crag in Sunlit Plains to recover this dossier.',
    summary:
      'Titan-Crag walks the stone bridges at the pace of the slowest traveler below its knees. Field counts always turn up one extra set of tracks sheltering under its broad heel when the wind rises. From afar its step shakes the ridge; from underneath, it reads like shelter.',
    quote: 'What looks like a wall from the high road is often a roof to whoever is small enough to pass beneath it.'
  }),
  Object.freeze({
    id: 'warden-ember-ridge',
    zoneId: 'ember_ridge',
    title: 'Keeper of the Seam',
    wardenId: 'volcanobeast',
    requirement: 'Find the Warden Sigil and defeat Volcanobeast in Ember Ridge to recover this dossier.',
    summary:
      'Volcanobeast sleeps directly across the deepest fumarole on the Ridge, taking the pressure into its own plates so the ash terraces stay cool enough for shallow hollows. Every rock around its sigil is warm on only one side, as if a careful hand drew a boundary line in heat.',
    quote: 'Fire does not ask where to go. Something heavy has to lie across the crack and decide for it.'
  }),
  Object.freeze({
    id: 'warden-abyssal-reef',
    zoneId: 'abyssal_reef',
    title: 'The Quiet Current',
    wardenId: 'tideleviathan',
    requirement: 'Find the Warden Sigil and defeat Tide-Leviathan in Abyssal Reef to recover this dossier.',
    summary:
      'When the trench current reverses, loose coral shears away in seconds—except inside the pale ring where Tide-Leviathan curls its fins like a breakwater. Small fry drift straight into the shadow of its teeth and fall asleep while the deep tide roars overhead.',
    quote: 'The reef looks fierce only until the current turns; then every small thing swims toward the jaws.'
  }),
  Object.freeze({
    id: 'warden-cyber-grid',
    zoneId: 'cyber_grid',
    title: 'The Ninth Interval',
    wardenId: 'dreadpanzer',
    requirement: 'Find the Warden Sigil and defeat Dread-Panzer in Cyber Grid to recover this dossier.',
    summary:
      'Dread-Panzer patrols the loudest relay lanes of the Grid, absorbing bursts that would shred a smaller signal. Every ninth cycle its armor opens a hair-thin quiet channel—just long enough for a tiny, patient transmission to slip through untouched.',
    quote: 'In a room full of static, the kindest armor is the one that remembers to leave a gap.'
  }),
  Object.freeze({
    id: 'warden-void-nexus',
    zoneId: 'void_nexus',
    title: 'The Sixth Direction',
    wardenId: 'chaoschimera',
    requirement: 'Find the Warden Sigil and defeat Chaos-Chimera in Void Nexus to recover this dossier.',
    summary:
      'Chaos-Chimera argues with itself across five directions at once, drawing every stray echo toward its own roar. Whenever all five voices fall silent together, a sixth stillness opens behind them—calm enough for a small watcher on the far side to take a breath.',
    quote: 'Five watchers keep the dark busy so the sixth quiet corner does not have to explain itself.'
  })
]);

export const EXTRA_FREQUENCY_NOTES = Object.freeze({
  ember_ridge:
    'Thermal drift? A cooling scale on the windward slope sang at the seventh frequency for ten minutes after dusk, then went quiet as stone. A crack in the casing could make the same whistle.',
  void_nexus:
    'Interference? Between two arguing echoes in the Nexus, the meter held the seventh trace steady for a full minute while the room stood empty. My compass spun once and stopped pointing anywhere at all.',
  prism_reach:
    'Harmonic ghost? When the corridor held two notes and my companion hummed a third, the seventh lamp flickered without climbing into danger. I still cannot tell whether it is a frequency of its own or the seam where six others meet.'
});
