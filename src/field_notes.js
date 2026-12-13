import { finds } from './finds.js';

const accounts = {
  sunlit_plains: ['Titan-Crag · The crossing', 'I counted eleven sets of tracks on the bridge and only ten on the other bank. At dusk the missing traveler crept out from under Titan-Crag’s heel. When the wind rose, the Warden lowered its foot over the little creature again. From up here it looks like a stomp. From underneath it must feel like a roof.', 'A pair of tracks ends at the very same stripe as our seed.'],
  ember_ridge: ['Volcanobeast · The seam', 'At each breath the mountain swelled. Volcanobeast pressed its ribs against the rock until the pressure passed. Beyond it, rows of pale nests lay in the ash. I came back at dawn to see who had built them. There were only shallow hollows, each exactly the width of a cooling scale.', 'My companion rolls our cold ember into a hollow. Steam curls around its edges.'],
  abyssal_reef: ['Tide-Leviathan · The nursery', 'The smallest fish gathered behind the teeth. I nearly called out. Then the tide reversed, and all the loose coral tore away. A single fin opened like a sail. Inside the ring of teeth the water held perfectly still. One by one the fish went back to sleep.', 'Through our glass shell I can hear tiny fins beating against the current.'],
  cyber_grid: ['Dread-Panzer · The interval', 'Every ninth pulse went missing. We waited through three cycles before moving. In each gap a message slipped out, so faint that the Grid would have buried it. I slowed the recording down. Someone, somewhere, was counting to nine and starting over.', 'The copper curl picks up the missing pulse. My companion taps just before it arrives.'],
  void_nexus: ['Chaos-Chimera · The listening post', 'The heads never agreed on a direction. Each kept watch over a different patch of darkness. Once, when all five fell quiet, another voice called from the empty place between them. I drew five faces in the margin. In the morning I found myself counting six.', 'Our ink feather points into the gap. Its bright shadow stays behind.'],
  prism_reach: [null, null, 'The silent bell trembles against the gate. My companion cups it to the glass, just as we did at home.']
};

const frequency = {
  sunlit_plains: 'Adaptation? A grazer ate the spotted grass for six nights. By morning its own markings gave off the seventh frequency. The next herd passed through unchanged. I have only one animal to go on.',
  abyssal_reef: 'Symbiosis? I separated a drifting colony from its host. The Bio-Hazard trace vanished from both samples. When the tide brought them together again, it returned. Salt on the lens could explain the whole reading.',
  cyber_grid: 'An instrument error? An empty chamber produced the seventh trace when I played two damaged signals together. The meter still showed Bio-Hazard after I unplugged the receiver.'
};

export function fieldEntries(pet) {
  const rows = [];
  for (const { id, zone } of finds) {
    const [title, duty, echo] = accounts[zone];
    if (pet.seasonRecords?.lore?.['sigil-' + zone] && frequency[zone]) {
      rows.push(['The seventh frequency · ' + zone.replaceAll('_', ' '), frequency[zone]]);
    }
    if (title && pet.seasonRecords?.wardens?.[zone]) rows.push([title, duty]);
    if (pet.seasonRecords?.lore?.['echo-' + id]) rows.push(['A familiar signal', echo]);
  }
  return rows;
}

export function recognizeFind(pet, zone) {
  const match = finds.find(f => f.zone === zone && pet.sill?.shared.includes(f.id));
  if (match && pet.unlockLore?.('echo-' + match.id)) return accounts[zone][2];
}
