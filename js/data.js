// FIXWIRE — game data: devices, faults, parts, upgrades, customers

export const PARTS = {
  display: {
    name: 'Display panel', price: 38, short: 'Display', tone: '#5fe3c4',
    desc: 'OEM-grade glass + digitiser assemblies for phones, tablets and laptops.',
  },
  battery: {
    name: 'Battery cell', price: 22, short: 'Battery', tone: '#ffc55c',
    desc: 'Fresh lithium cells. No spicy pillows allowed on the shelf.',
  },
  port: {
    name: 'Charging port', price: 10, short: 'Port', tone: '#ff9a62',
    desc: 'USB-C boards for phones, tablets, handhelds and speakers.',
  },
  module: {
    name: 'Small module', price: 16, short: 'Module', tone: '#a9b4ff',
    desc: 'Speakers, joysticks, camera units, lens drives and hinges.',
  },
  board: {
    name: 'Logic board', price: 46, short: 'Board', tone: '#ff7b6e',
    desc: 'Replacement boards and reflow stock for dead-on-arrival gear.',
  },
  cleaning: {
    name: 'Cleaning kit', price: 5, short: 'Cleaning', tone: '#8fd3ff',
    desc: 'Isopropyl, flux remover, brushes and a lot of elbow grease.',
  },
};

export const FAULTS = {
  cracked_screen: {
    name: 'Cracked display', partName: 'Display panel', symptom: 'Shattered glass, dead pixels',
    game: 'replace', part: 'display', labor: 42, diff: 1, icon: 'display', tone: '#5fe3c4',
    tech: 'Swap out the shattered display assembly.',
    complaints: [
      'Dropped it this morning and the glass went full spiderweb.',
      "There's a crack that started small and is now eating the whole screen.",
      'The screen still glows, but the glass is a mosaic of bad decisions.',
    ],
  },
  dead_battery: {
    name: 'Swollen battery', partName: 'Battery cell', symptom: 'Bulging cell, dies instantly',
    game: 'replace', part: 'battery', labor: 26, diff: 1, icon: 'battery', tone: '#ffc55c',
    tech: 'Carefully remove and replace the lithium cell.',
    complaints: [
      'It dies if I look at it funny. Also the back feels a little… puffy.',
      "Won't hold a charge past lunchtime anymore.",
      'It goes from 80% to zero in about four seconds.',
    ],
  },
  bad_port: {
    name: 'Worn charging port', partName: 'Charging port', symptom: 'Loose port, intermittent charging',
    game: 'replace', part: 'port', labor: 24, diff: 1, icon: 'port', tone: '#ff9a62',
    tech: 'De-solder the old port and fit a fresh USB-C board.',
    complaints: [
      'It only charges if I hold the cable at a very specific angle.',
      'The charging port wiggles and occasionally makes a tiny spark.',
      "I have to wrap the cable around it like a mummy for it to charge.",
    ],
  },
  dusty_fan: {
    name: 'Clogged cooling fan', partName: 'Cleaning kit', symptom: 'Clogged vents, overheating',
    game: 'clean', part: 'cleaning', labor: 22, diff: 1, icon: 'fan', tone: '#8fd3ff',
    tech: 'Clear the dust bog and free up the fan blades.',
    complaints: [
      "It sounds like a jet engine and gets hotter than my morning coffee.",
      "The fans are screaming even when I'm just reading emails.",
      "It shuts itself off whenever I open more than two tabs.",
    ],
  },
  liquid_damage: {
    name: 'Liquid corrosion', partName: 'Cleaning kit', symptom: 'Green gunk on the board',
    game: 'clean', part: 'cleaning', labor: 32, diff: 2, icon: 'drop', tone: '#5fe3c4',
    tech: 'Scrub the corrosion off the board before it spreads.',
    complaints: [
      "Spilled iced tea on it. Now it's sticky and smells like a science project.",
      "It took a quick swim in the kitchen sink and now it's glitching.",
      'A whole glass of orange juice. I am so sorry.',
    ],
  },
  dead_speaker: {
    name: 'Blown speaker', partName: 'Speaker driver', symptom: 'Crackling, cutting-out audio',
    game: 'replace', part: 'module', labor: 24, diff: 1, icon: 'speaker', tone: '#a9b4ff',
    tech: 'Fit a new driver and check the acoustic seal.',
    complaints: [
      'The sound is all crackly and cuts out on one side.',
      "No audio unless I crank it to max — and then it buzzes.",
      "It sounds like a bee trapped in a tin can.",
    ],
  },
  board_short: {
    name: 'Short on logic board', partName: 'Logic board', symptom: 'Burnt trace, no power',
    game: 'solder', part: 'board', labor: 50, diff: 3, icon: 'board', tone: '#ff7b6e',
    tech: 'Reflow the cracked joints and bridge the burnt trace.',
    complaints: [
      "It popped and now there's no power at all.",
      "Won't turn on. I think I saw a tiny spark by the vent.",
      "There was a fizz, a puff of smoke, and then nothing.",
    ],
  },
  corrupt_os: {
    name: 'Corrupted firmware', partName: null, symptom: 'Boot loop, stuck on logo',
    game: 'flash', part: null, labor: 30, diff: 2, icon: 'chip', tone: '#a9b4ff',
    tech: 'Reflash the firmware and verify the boot partition.',
    complaints: [
      "It's stuck on the logo screen doing the boot-loop thing.",
      "It froze during an update and now it won't get past the startup screen.",
      'The screen keeps flashing the logo, dying, and starting over.',
    ],
  },
  drift_stick: {
    name: 'Drifting joystick', partName: 'Joystick module', symptom: 'Stick drifts on its own',
    game: 'replace', part: 'module', labor: 26, diff: 1, icon: 'stick', tone: '#a9b4ff',
    tech: 'Drop in a new Hall-effect thumbstick.',
    complaints: [
      'My character keeps walking left all by themselves. It is spooky.',
      'The joystick drifts whenever I stop touching it.',
      'My race car steers itself straight into the wall now.',
    ],
  },
  stuck_lens: {
    name: 'Jammed lens drive', partName: 'Lens drive', symptom: 'Lens grinds, will not focus',
    game: 'replace', part: 'module', labor: 30, diff: 2, icon: 'camera', tone: '#a9b4ff',
    tech: 'Replace the stripped focus gears and lens barrel.',
    complaints: [
      'The lens grinds and refuses to zoom out.',
      'It makes a crunching noise and the lens is stuck half-way.',
      "Every photo is blurry because the lens won't extend.",
    ],
  },
  weak_hinge: {
    name: 'Snapped hinge', partName: 'Hinge assembly', symptom: 'Lid flops, hinge snapped',
    game: 'replace', part: 'module', labor: 28, diff: 2, icon: 'laptop', tone: '#ffc55c',
    tech: 'Swap in a fresh hinge and re-tension the lid.',
    complaints: [
      'The lid flops around like a wet noodle.',
      'The hinge snapped, so the screen only stays up if I prop it with a book.',
      'Opening the laptop now sounds like a tiny door creaking in a horror film.',
    ],
  },
  bad_camera: {
    name: 'Dead camera module', partName: 'Camera module', symptom: 'Black frames, sensor dead',
    game: 'replace', part: 'module', labor: 30, diff: 2, icon: 'camera', tone: '#a9b4ff',
    tech: 'Install a new sensor module and re-seat the ribbon.',
    complaints: [
      'Every photo comes out as a black square.',
      'The camera app opens to a pitch-black screen.',
      "The viewfinder is just… darkness. I've tried turning it off and on.",
    ],
  },
  calibration: {
    name: 'Touch calibration', partName: null, symptom: 'Ghost taps, misaligned input',
    game: 'flash', part: null, labor: 24, diff: 1, icon: 'target', tone: '#5fe3c4',
    tech: 'Re-run the digitiser calibration routine.',
    complaints: [
      'It keeps tapping things I never touched. Ghost taps!',
      'The touchscreen registers taps in the wrong spot every time.',
      'Apps open by themselves while the screen is just sitting there.',
    ],
  },
};

export const DEVICES = {
  phone: {
    name: 'Smartphone', unlockAt: 0, baseFee: 14, accent: '#ff9a62',
    models: ['Volt X2', 'Nova Lite 5G', 'Halo Mini', 'Pocket Pro'],
    faults: ['cracked_screen', 'dead_battery', 'bad_port', 'board_short', 'corrupt_os', 'liquid_damage', 'bad_camera', 'calibration'],
  },
  headphones: {
    name: 'Headphones', unlockAt: 0, baseFee: 12, accent: '#a9b4ff',
    models: ['Echo Studio', 'Wave NC', 'Bassline Pro', 'Hush Over-Ear'],
    faults: ['dead_battery', 'dead_speaker', 'bad_port', 'board_short'],
  },
  speaker: {
    name: 'Bluetooth Speaker', unlockAt: 0, baseFee: 14, accent: '#5fe3c4',
    models: ['BoomBox Mini', 'Echo Orb', 'Thump Go', 'Rally 20'],
    faults: ['dead_speaker', 'dead_battery', 'bad_port', 'board_short', 'liquid_damage'],
  },
  smartwatch: {
    name: 'Smartwatch', unlockAt: 0, baseFee: 14, accent: '#ffc55c',
    models: ['Pulse Watch 2', 'Tempo Fit', 'Orbit S', 'Tick Active'],
    faults: ['cracked_screen', 'dead_battery', 'bad_port', 'calibration', 'liquid_damage'],
  },
  tablet: {
    name: 'Tablet', unlockAt: 0, baseFee: 18, accent: '#8fd3ff',
    models: ['Slate Pad 11', 'PaperTab Air', 'Canvas Pro', 'Studio Slate'],
    faults: ['cracked_screen', 'dead_battery', 'bad_port', 'corrupt_os', 'liquid_damage', 'calibration'],
  },
  laptop: {
    name: 'Laptop', unlockAt: 2, baseFee: 22, accent: '#c7cfda',
    models: ['Lumen 14', 'BookPro 13', 'Airnote 15', 'Typebook Go'],
    faults: ['cracked_screen', 'dead_battery', 'dusty_fan', 'board_short', 'corrupt_os', 'weak_hinge', 'liquid_damage'],
  },
  console: {
    name: 'Handheld Console', unlockAt: 3, baseFee: 20, accent: '#ff8b7b',
    models: ['Orbit Deck', 'PixelPal Advance', 'Nova Switch', 'Blaze Go'],
    faults: ['drift_stick', 'bad_port', 'dusty_fan', 'board_short', 'corrupt_os', 'dead_speaker'],
  },
  camera: {
    name: 'Camera', unlockAt: 6, baseFee: 22, accent: '#ffc55c',
    models: ['Sundial M2', 'Lumenshot 35', 'Retina X', 'Fieldcam 7'],
    faults: ['stuck_lens', 'bad_camera', 'dead_battery', 'cracked_screen', 'board_short'],
  },
};

export const UPGRADES = {
  tools: {
    name: 'Precision Toolkit', icon: 'wrench', tag: 'Better repairs',
    costs: [140, 280], maxLevel: 2,
    desc: 'Fewer screws to wrestle, a wider solder window, and shorter firmware codes.',
    levelDesc: ['6 → 4 screws · solder zone +40% · 3-pad codes', '4 → 3 screws · solder zone +80% · slower needle'],
  },
  comfort: {
    name: 'Customer Lounge', icon: 'sofa', tag: 'Happier customers',
    costs: [120, 240], maxLevel: 2,
    desc: 'Comfy chairs, decent coffee and a fish tank. Customers wait longer and tip more.',
    levelDesc: ['+35s patience · +2% tips', '+35s patience · +2% tips'],
  },
  marketing: {
    name: 'Neon Window Sign', icon: 'sign', tag: 'More walk-ins',
    costs: [150, 300], maxLevel: 2,
    desc: 'A glowing sign folks can see from the bus stop. More customers, bigger invoices.',
    levelDesc: ['+25% walk-ins · +5% invoice value', '+25% walk-ins · +5% invoice value'],
  },
  counter: {
    name: 'Service Counter', icon: 'counter', tag: 'More seats',
    costs: [160, 300], maxLevel: 2,
    desc: 'Widen the intake counter so more walk-ins can wait their turn.',
    levelDesc: ['+1 queue seat · +18s patience', '+1 queue seat · +18s patience'],
  },
};

export const RANKS = [
  { at: 0, name: 'Curbside Tinkerer', short: 'Tinkerer' },
  { at: 5, name: 'Bench Apprentice', short: 'Apprentice' },
  { at: 12, name: 'Certified Tech', short: 'Certified' },
  { at: 22, name: 'Master Fixer', short: 'Master' },
  { at: 35, name: 'Fixwire Legend', short: 'Legend' },
];

export const CUSTOMERS = [
  'Maya Chen', 'Theo Park', 'Nora Okafor', 'Sam Rivera', 'Priya Nair', 'Jonah Bell',
  'Lena Vogt', 'Marcus Reid', 'Aiko Tanaka', 'Dev Malhotra', 'Rosa Delgado', 'Finn O’Connell',
  'Zadie Mensah', 'Owen Brooks', 'Ines Moreau', 'Kai Nakamura', 'Tessa Lindqvist', 'Rafi Haddad',
  'Cleo Barnes', 'Mateo Silva', 'Hana Kim', 'Gus Palmer', 'Nia Thompson', 'Emil Novak',
  'Sofia Rossi', 'Darius Cole', 'Yuki Sato', 'Bea Ferreira', 'Arjun Shah', 'Wren Holloway',
  'Mina Petrov', 'Cole Whitaker', 'Amara Eze', 'Luca Bianchi', 'June Halvorsen', 'Idris Karim',
];

export const IDLE_LINES = [
  'Take your time — I’ve got nowhere to be.',
  'Ooh, I love what you’ve done with the place.',
  'My whole life is on that thing, so… no pressure!',
  'I tried the rice trick. The rice did not help.',
  'A friend told me you’re the one who can fix this.',
  'I’ve already accepted it might be terminal. Surprise me.',
];

export const DELIVERY_LINES = {
  3: ['Honestly? It works better than the day I bought it!', 'You’re a wizard. I’m telling everyone about this place.', 'It’s flawless! Thank you so much.'],
  2: ['Looks good and runs great — thanks!', 'Back in business. Appreciate the quick turnaround.', 'Solid work! I’ll be back with my other gadgets.'],
  1: ['It works… mostly. I appreciate the hustle.', 'Well, it turns on again. That’s a win, I guess.', 'It’s alive! A little rough around the edges, but alive.'],
};

export const MORNING_LINES = [
  'Fresh coffee, charged soldering iron, let’s get to work.',
  'The neon sign is humming. Time to open up.',
  'New day, new pile of broken gadgets.',
  'Rise and shine, Fixwire. The bench is calling.',
];

export const GOAL_TARGET = 4;
export const GOAL_BONUS = 25;
export const DIAG_FEE = 8;
export const DAY_LENGTH = 360; // real seconds for a 9am–6pm shift
export const START_MINUTES = 9 * 60;
export const END_MINUTES = 18 * 60;
export const START_CASH = 120;
export const START_REP = 3.8;

export const START_PARTS = { display: 2, battery: 2, port: 1, module: 1, board: 1, cleaning: 2 };

export const PART_ORDER = ['display', 'battery', 'port', 'module', 'board', 'cleaning'];
