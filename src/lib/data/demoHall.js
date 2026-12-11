/**
 * DEMO HALL — delete anytime.
 * Every venue, show, comedian, bit and name below is fictional demo content
 * shipped so the hall is alive on first paint. There is no streaming catalog:
 * the bundled crowd audio is generated/synthetic (CC0-style demo content).
 */

/** loft30 — 5 rows x 6 seats. Stage lip at origin, center axis +Y. */
export function buildLoftVenue() {
  return {
    id: 'loft30',
    name: 'The Laugh Loft',
    capacity: 30,
    address: '12 Loft Lane, Nairobi',
    agePolicy: '18+ · valid ID at the door',
    drinkMinimum: '2 drinks minimum per guest',
    accessibility:
      'Step-free entrance on Loft Lane. Accessible bays R5C1 / R5C6 (1.9 m clearance). Assisted-listening loop at the bar. Free companion seat.',
    blurb:
      'A 30-seat basement room with a brick back wall, a single stage light, and no bad seats — just better ones.',
    stageHeightM: 0.6,
    stage: { x: 0, y: 0 },
    rows: Array.from({ length: 5 }, (_, i) => ({
      row: i + 1,
      frontEdge: Math.round((1.2 + 0.9 * i) * 10000) / 10000,
      pitch: 0.9,
      riser: 0.15,
      xs: [-1.25, -0.75, -0.25, 0.25, 0.75, 1.25]
    }))
  };
}

/** The committed golden night. Seed input: "LAUGH LOFT|2025-01-06". */
export const DEMO_NIGHT = {
  date: '2025-01-06',
  label: 'Mon 6 Jan 2025',
  note: 'Demo night — the committed lottery-golden date.'
};

export const DEMO_BUCKET_NAMES = [
  'Maya Okafor',
  'Dego Kimani',
  'Ruth Wanjiku',
  'Sam Torres',
  'Leah Mbeki',
  'Tunde Balogun',
  'Priya Nair',
  'Jonah Reed',
  'Achieng Otieno',
  'Vik Sandhu'
];

export const COMEDIANS = [
  {
    id: 'maya',
    name: 'Maya Okafor',
    pronouns: 'she/her',
    role: 'Host',
    style: ['crowd work', 'storytelling', 'sharp'],
    bio: 'Host of Late Laughs. Builds a room out of nothing but names and eye contact, then hands it to whoever is next.',
    upcoming: ['Late Laughs · tonight', 'Loft Late · 12 Jan', 'Two-Mic Tuesday · 21 Jan'],
    followers: 412
  },
  {
    id: 'dego',
    name: 'Dego Kimani',
    pronouns: 'he/him',
    role: 'Feature',
    style: ['observational', 'deadpan', 'airline bits'],
    bio: 'Writes on the 46 bus and performs the receipts. Has opinions about overhead bins that he will share.',
    upcoming: ['Late Laughs · tonight', 'Basement Sessions · 18 Jan'],
    followers: 289
  },
  {
    id: 'ruth',
    name: 'Ruth Wanjiku',
    pronouns: 'she/her',
    role: 'Open mic',
    style: ['absurdist', 'physical', 'landlord trauma'],
    bio: 'Three months in, two notebooks deep. Her landlord is her most reliable co-writer.',
    upcoming: ['Late Laughs · tonight', 'New Material Night · 9 Jan'],
    followers: 96
  },
  {
    id: 'sam',
    name: 'Sam Torres',
    pronouns: 'they/them',
    role: 'Closer',
    style: ['musical', 'callbacks', 'warm'],
    bio: 'Closes with a callback you did not see coming. Carries a tiny keyboard and no shame.',
    upcoming: ['Late Laughs · tonight', 'Loft Late · 12 Jan'],
    followers: 631
  }
];

export const SHOWS = [
  {
    id: 'show-late-laughs',
    night: '2025-01-06',
    title: 'Late Laughs — Open Mic + Feature',
    time: '8:00 PM',
    doors: '7:30 PM',
    venueId: 'loft30',
    tagline: 'Four comics, one light, thirty seats.',
    lineup: ['maya', 'ruth', 'dego', 'sam'],
    price: 'Free · demo booking',
    soldOut: false
  },
  {
    id: 'show-new-material',
    night: '2025-01-09',
    title: 'New Material Night',
    time: '7:45 PM',
    doors: '7:15 PM',
    venueId: 'loft30',
    tagline: 'Nobody knows how this ends. Including the comics.',
    lineup: ['ruth', 'maya'],
    price: 'Free · demo booking',
    soldOut: false
  },
  {
    id: 'show-loft-late',
    night: '2025-01-12',
    title: 'Loft Late',
    time: '9:30 PM',
    doors: '9:00 PM',
    venueId: 'loft30',
    tagline: 'The late show where the room gets honest.',
    lineup: ['sam', 'maya'],
    price: 'Free · demo booking',
    soldOut: false
  },
  {
    id: 'show-two-mic',
    night: '2025-01-21',
    title: 'Two-Mic Tuesday',
    time: '8:00 PM',
    doors: '7:30 PM',
    venueId: 'loft30',
    tagline: 'Two minutes, no mercy, all love.',
    lineup: ['maya', 'dego'],
    price: 'Free · demo booking',
    soldOut: false
  }
];

/** Default bit library — word counts authored to the committed golden set. */
export const BITS = [
  {
    id: 'bit-airlines',
    laughMarker: [0, 1, 4, 6],
    title: 'Airlines',
    body:
      'The airline charged me for a bag I did not check, then lost the bag I did check, then offered me a voucher for the emotional baggage. ' +
      'I said, sir, that is not a voucher, that is a coupon for a future argument. He said it expires in a year. I said so do I, apparently, at this altitude. ' +
      'They have a whole safety demo about the unlikely event of a water landing. Unlikely. Sir, we are flying over a lake the size of a country. ' +
      'The seat reclines two inches. I have had friendships end with less movement. ' +
      'And the tray table has a sticker that says max weight five kilos. My laptop is heavier than the rules of this cabin. ' +
      'We landed early, announced like a gift. Early! To a place I did not want to be, on time I did not choose. ' +
      'I clapped. Everyone clapped. We clapped for a bus that floated.',
    words: 156,
    laughLines: 4,
    tags: ['travel', 'airline', 'absurd', 'crowdwork'],
    setListId: 'set-tonight'
  },
  {
    id: 'bit-landlord',
    laughMarker: [1, 2, 4, 5, 6, 8],
    title: 'Landlord',
    body:
      'My landlord raised the rent because of the market. I asked which market. He said the one where you need a flat. ' +
      'Fair. The man is a philosopher with a spare key. He fixed the tap by telling me about the tap. ' +
      'The lease says no pets. It says nothing about the pigeon that has moved into the bathroom window. ' +
      'He calls it a visitor. I call it a tenant with better terms than mine. ' +
      'There is a crack in the wall shaped like the island of Lamu. He says it is character. I say it is a map to my escape. ' +
      'I hung a shelf and the wall said no. Not the shelf. The wall. The whole apartment has opinions. ' +
      'The boiler makes a sound like a man clearing his throat before bad news. ' +
      'I asked for central heating and he sent me a photo of a heater, which is not the same as a heater. ' +
      'He wants a two-month deposit and a reference from a previous landlord, who is also him, in a different hat. ' +
      'The man is vertical integration. He is the market. He says the area is improving, landlord for the rent is improving for him. He is also, honestly, quite polite about it.',
    words: 208,
    laughLines: 6,
    tags: ['home', 'landlord', 'absurd', 'callback'],
    setListId: 'set-tonight'
  },
  {
    id: 'bit-closer',
    laughMarker: [1, 3, 5],
    title: 'Closer',
    body:
      'I have been doing comedy for eleven months, which in landlord years is a decade. ' +
      'My dad asked when I will get a real job. I said I am the real job now, and he laughed, which counted. ' +
      'That is the whole trick, by the way: you make the room laugh and for a second the rent is somebody else s problem. ' +
      'So thank you for laughing at the airline, the landlord, and the wall. ' +
      'Laugh twice for the deposit, three times for the receipt. Goodnight. Tip your host, tip the bar, and if anyone sees my pigeon, tell it the rent is due.',
    words: 104,
    laughLines: 3,
    tags: ['closer', 'meta', 'callback', 'warm'],
    setListId: 'set-tonight'
  },
  {
    id: 'bit-bus',
    laughMarker: [0, 2],
    title: 'The 46 Bus',
    body:
      'The 46 bus is a group project where nobody agreed on the subject. A conductor sold me a ticket to a stop that does not exist and made it sound premium. ' +
      'I sat next to a man who was on a phone call with his own thoughts and losing the argument. ' +
      'There is a seat by the door everyone believes is theirs. That seat has caused more diplomacy in this city than the coast.',
    words: 74,
    laughLines: 2,
    tags: ['travel', 'bus', 'observational'],
    setListId: null
  },
  {
    id: 'bit-uncle',
    laughMarker: [0, 2],
    title: 'Uncle at Weddings',
    body:
      'Every family has an uncle who arrives at a wedding like he is presenting the couple to the nation. He does not dance, he adjudicates. ' +
      'He has a speech prepared for every single wedding and a folder of receipts for every speech. ' +
      'And he owns exactly one suit, which is not a suit so much as a verdict.',
    words: 58,
    laughLines: 2,
    tags: ['family', 'weddings', 'observational'],
    setListId: null
  },
  {
    id: 'bit-pigeon',
    laughMarker: [0],
    title: 'Pigeon Tenancy',
    body:
      'The pigeon has started bringing guests. I have had no guests since the deposit. ' +
      'I drew up a lease for the pigeon and it refused to sign, which is the most landlord thing that has happened in my flat.',
    words: 39,
    laughLines: 1,
    tags: ['home', 'landlord', 'absurd', 'callback'],
    setListId: null
  },
  {
    id: 'bit-alarm',
    laughMarker: [1],
    title: 'Snooze Button',
    body:
      'I hit snooze nine times this morning and the phone was not proud of me. The ninth alarm has the tone of a friend who is leaving. ' +
      'I get up, I make coffee, I check the time, and I am late, but in a very well-prepared way.',
    words: 47,
    laughLines: 1,
    tags: ['morning', 'observational'],
    setListId: null
  }
];

export const SET_LISTS = [
  {
    id: 'set-tonight',
    name: "Sam's closer · 5:00 slot",
    bitIds: ['bit-airlines', 'bit-landlord', 'bit-closer'],
    slotId: 'slot-5',
    note: 'Golden fixture set — 4:08.5 against a 5:00 light.'
  },
  {
    id: 'set-new',
    name: 'New material spare',
    bitIds: ['bit-bus', 'bit-uncle', 'bit-pigeon'],
    slotId: 'slot-7',
    note: 'Run it in rehearsal before the 9th.'
  }
];

export const LIGHT_SLOTS = [
  { id: 'slot-3', label: '3:00', seconds: 180, name: 'Open mic' },
  { id: 'slot-5', label: '5:00', seconds: 300, name: 'Feature' },
  { id: 'slot-7', label: '7:00', seconds: 420, name: 'Headliner' },
  { id: 'slot-10', label: '10:00', seconds: 600, name: 'Extended' }
];

export const RUNNING_ORDER = ['maya', 'ruth', 'dego', 'sam'];

export function comedianById(id) {
  return COMEDIANS.find((c) => c.id === id) || null;
}
