// FIXWIRE — game data: appliances, faults, parts, upgrades, customers
import { hashStr } from './art.js';

export const PARTS = {
  fuse: {
    name: 'Fuse', price: 4, sellPrice: 2, short: 'Fuse', tone: '#ffd166',
    desc: 'Glass cartridge fuses for small appliances and tools.',
  },
  cord: {
    name: 'Power cord', price: 12, sellPrice: 7, short: 'Cord', tone: '#ff9a62',
    desc: 'Heavy-duty three-core cords and strain reliefs.',
  },
  switch: {
    name: 'Toggle switch', price: 10, sellPrice: 6, short: 'Switch', tone: '#a9b4ff',
    desc: 'Rockers, toggles and push-buttons for tools and appliances.',
  },
  element: {
    name: 'Heating element', price: 18, sellPrice: 11, short: 'Element', tone: '#ff7b6e',
    desc: 'Coiled elements for toasters, kettles, dryers and heaters.',
  },
  motor: {
    name: 'Motor', price: 45, sellPrice: 27, short: 'Motor', tone: '#ff5e5e',
    desc: 'Replacement motors for fans, drills, washers and fridges.',
  },
  brushes: {
    name: 'Motor brushes', price: 14, sellPrice: 8, short: 'Brushes', tone: '#ffc55c',
    desc: 'Carbon brushes that keep tool and appliance motors turning.',
  },
  gear: {
    name: 'Drive gear', price: 16, sellPrice: 10, short: 'Gear', tone: '#b5a5ff',
    desc: 'Plastic and steel gears for mixers, drills and transmissions.',
  },
  latch: {
    name: 'Door latch', price: 16, sellPrice: 10, short: 'Latch', tone: '#ffc55c',
    desc: 'Sturdy latches and strikers for dryers, washers and microwaves.',
  },
  board: {
    name: 'Control board', price: 38, sellPrice: 23, short: 'Board', tone: '#8fd3ff',
    desc: 'PCBs and timers for microwaves, washers and smart appliances.',
  },
  valve: {
    name: 'Water valve', price: 20, sellPrice: 12, short: 'Valve', tone: '#5fe3c4',
    desc: 'Solenoid valves for washing machines and dishwashers.',
  },
  psu: {
    name: 'Power supply', price: 42, sellPrice: 25, short: 'PSU', tone: '#ff5e5e',
    desc: 'Desktop PSU units — dead capacitors and fried rails need a full swap.',
  },
  cooling: {
    name: 'CPU cooling kit', price: 16, sellPrice: 10, short: 'Cooling', tone: '#8fd3ff',
    desc: 'Heatsinks, fans and thermal paste to stop processors overheating.',
  },
  disc: {
    name: 'Disc drive', price: 30, sellPrice: 18, short: 'Drive', tone: '#b5a5ff',
    desc: 'Optical drive mechanisms and lasers for consoles and PC drives.',
  },
  stick: {
    name: 'Analog stick', price: 14, sellPrice: 8, short: 'Stick', tone: '#a9b4ff',
    desc: 'Thumbstick modules and hall-effect sensors for game controllers.',
  },
};

/* ------------------------------------------------------------------ */
/* Retail inventory — consoles & games you can buy and flip           */
/* ------------------------------------------------------------------ */

export const CONSOLES = {
  retrowave: {
    name: 'RetroWave Console', platform: 'Retro', price: 60, sellPrice: 95, tone: '#ffd166',
    desc: 'Plug-and-play retro console with 50 built-in classics. Easy flip at the counter.',
    icon: 'console',
  },
  pixelbox: {
    name: 'PixelBox', platform: 'Modern', price: 140, sellPrice: 220, tone: '#5fe3c4',
    desc: 'Current-gen living-room console. High demand, big margin if you can get stock.',
    icon: 'console',
  },
  zapper: {
    name: 'Zapper Handheld', platform: 'Portable', price: 35, sellPrice: 55, tone: '#ff8a3c',
    desc: 'Battery-powered handheld for on-the-go gaming. Great impulse buy.',
    icon: 'handheld',
  },
  streamdeck: {
    name: 'StreamDeck Pro', platform: 'Modern', price: 200, sellPrice: 320, tone: '#8fd3ff',
    desc: 'Streamer-grade console with capture card and chat controls.',
    icon: 'console',
  },
  crate: {
    name: 'Crate Arcade', platform: 'Arcade', price: 260, sellPrice: 420, tone: '#a9b4ff',
    desc: 'Full-size arcade cabinet. Takes up counter space but pays well.',
    icon: 'arcade',
  },
};

export const GAMES = {
  neon_runner: {
    name: 'Neon Runner', platform: 'RetroWave', price: 8, sellPrice: 16, tone: '#ff8a3c',
    desc: 'Cyberpunk endless runner. Cartridge in good condition.',
    icon: 'cartridge',
  },
  dungeon_master: {
    name: 'Dungeon Master', platform: 'RetroWave', price: 10, sellPrice: 20, tone: '#5fe3c4',
    desc: 'Classic dungeon crawler. Manual included, slight label wear.',
    icon: 'cartridge',
  },
  star_blaster: {
    name: 'Star Blaster', platform: 'PixelBox', price: 18, sellPrice: 34, tone: '#8fd3ff',
    desc: 'Sci-fi shooter on disc. Case has a crack but the disc reads fine.',
    icon: 'disc',
  },
  pixel_farm: {
    name: 'Pixel Farm', platform: 'Zapper', price: 6, sellPrice: 12, tone: '#ffd166',
    desc: 'Cozy farming sim for the handheld. Very popular with younger walk-ins.',
    icon: 'cartridge',
  },
  fight_city: {
    name: 'Fight City', platform: 'PixelBox', price: 22, sellPrice: 42, tone: '#ff7b6e',
    desc: 'Versus fighting game. Collectors are hunting for this one.',
    icon: 'disc',
  },
  deep_dive: {
    name: 'Deep Dive', platform: 'RetroWave', price: 12, sellPrice: 24, tone: '#b5a5ff',
    desc: 'Underwater exploration adventure. Rare PAL region print.',
    icon: 'cartridge',
  },
  turbo_drift: {
    name: 'Turbo Drift', platform: 'Zapper', price: 9, sellPrice: 18, tone: '#ff9a62',
    desc: 'Racing game with rumble support. Battery included.',
    icon: 'cartridge',
  },
  void_void: {
    name: 'Void Void', platform: 'PixelBox', price: 25, sellPrice: 48, tone: '#a9b4ff',
    desc: 'Space exploration RPG. 80+ hours of content, sealed copy.',
    icon: 'disc',
  },
};

export const CONSOLE_ORDER = ['zapper', 'retrowave', 'pixelbox', 'streamdeck', 'crate'];
export const GAME_ORDER = ['pixel_farm', 'neon_runner', 'turbo_drift', 'dungeon_master', 'deep_dive', 'star_blaster', 'fight_city', 'void_void'];

export const START_CONSOLES = {};
export const START_GAMES = {};

export const FAULTS = {
  burnt_fuse: {
    name: 'Burnt fuse', partName: 'Fuse', symptom: 'Dead, no power at all',
    game: 'fuse', part: 'fuse', labor: 18, diff: 1, icon: 'fuse', tone: '#ffd166',
    tech: 'Swap the blown cartridge fuse and check the cause.',
    complaints: [
      'It went dead mid-cycle. No lights, no sound, nothing.',
      'I plugged it in and there was a pop — now it won’t turn on.',
      'Worked yesterday, now it’s completely lifeless.',
    ],
  },
  frayed_cord: {
    name: 'Frayed power cord', partName: 'Power cord', symptom: 'Exposed wires, intermittent power',
    game: 'cord', part: 'cord', labor: 22, diff: 1, icon: 'cord', tone: '#ff9a62',
    tech: 'Cut back the damage and fit a new grounded cord.',
    complaints: [
      'The cord’s chewed up near the plug and sparks when I move it.',
      'It only runs if I hold the cord at just the right angle.',
      'I can see copper inside the sheathing. I know that’s bad.',
    ],
  },
  bad_switch: {
    name: 'Faulty switch', partName: 'Toggle switch', symptom: 'Won’t turn on or off',
    game: 'switch', part: 'switch', labor: 20, diff: 1, icon: 'switch', tone: '#a9b4ff',
    tech: 'Replace the worn switch and test the click action.',
    complaints: [
      'I have to wiggle the switch ten times before it catches.',
      'It turns on by itself and won’t shut off anymore.',
      'The switch feels loose, like something inside broke.',
    ],
  },
  burnt_heating_element: {
    name: 'Burnt heating element', partName: 'Heating element', symptom: 'No heat, cold appliance',
    game: 'replace', part: 'element', labor: 26, diff: 2, icon: 'element', tone: '#ff7b6e',
    tech: 'Test the coil continuity and fit a new element.',
    complaints: [
      'The toaster pops up but the bread is still cold.',
      'It runs, but nothing gets hot anymore.',
      'My kettle boils… eventually. After twenty minutes.',
    ],
  },
  burnt_motor: {
    name: 'Burnt motor', partName: 'Motor', symptom: 'Humming, no movement, burnt smell',
    game: 'solder', part: 'motor', labor: 40, diff: 4, icon: 'motor', tone: '#ff5e5e',
    tech: 'Rewind or replace the motor and check the windings.',
    complaints: [
      'It hums for a second, smells like burning, then dies.',
      'There was smoke from the back and now it’s silent.',
      'The drill spins once and then nothing at all.',
    ],
  },
  worn_brushes: {
    name: 'Worn motor brushes', partName: 'Motor brushes', symptom: 'Sparking, loss of power',
    game: 'brushes', part: 'brushes', labor: 24, diff: 2, icon: 'brushes', tone: '#ffc55c',
    tech: 'Slide in fresh carbon brushes and seat the springs.',
    complaints: [
      'It sparks at the back and loses speed under load.',
      'My sander’s not half as powerful as it used to be.',
      'There’s a burning smell and a faint ticking noise.',
    ],
  },
  seized_gear: {
    name: 'Seized drive gear', partName: 'Drive gear', symptom: 'Grinding, locked mechanism',
    game: 'gear', part: 'gear', labor: 28, diff: 2, icon: 'gear', tone: '#b5a5ff',
    tech: 'Strip the gearbox and fit a fresh drive gear.',
    complaints: [
      'It makes a horrible crunch and the mixer won’t turn.',
      'The motor runs but the blade doesn’t move anymore.',
      'Something stripped inside and now it just clicks.',
    ],
  },
  control_board: {
    name: 'Dead control board', partName: 'Control board', symptom: 'Erratic display, no response',
    game: 'solder', part: 'board', labor: 44, diff: 4, icon: 'board', tone: '#8fd3ff',
    tech: 'Diagnose the PCB and reflow or replace the controller.',
    complaints: [
      'The display flickers and the buttons do nothing.',
      'It starts a cycle then resets itself mid-way.',
      'The timer counts down but nothing actually happens.',
    ],
  },
  door_latch: {
    name: 'Broken door latch', partName: 'Door latch', symptom: 'Won’t start with door closed',
    game: 'replace', part: 'latch', labor: 16, diff: 1, icon: 'latch', tone: '#ffc55c',
    tech: 'Fit a new latch and striker so the safety switch engages.',
    complaints: [
      'The dryer thinks the door’s open, so it won’t start.',
      'I have to lean on the door to get the washer to run.',
      'The latch snapped off when I closed it too hard.',
    ],
  },
  water_valve: {
    name: 'Faulty water valve', partName: 'Water valve', symptom: 'No water or constant leak',
    game: 'replace', part: 'valve', labor: 30, diff: 3, icon: 'valve', tone: '#5fe3c4',
    tech: 'Replace the solenoid valve and check for leaks.',
    complaints: [
      'The washer fills with water and never stops.',
      'No water comes in at all, even though the taps are open.',
      'There’s a puddle under the dishwasher every morning.',
    ],
  },
  dead_psu: {
    name: 'Dead power supply', partName: 'Power supply', symptom: 'No lights, won’t POST',
    game: 'psu', part: 'psu', labor: 34, diff: 3, icon: 'psu', tone: '#ff5e5e',
    tech: 'Swap the failed PSU and test every voltage rail.',
    complaints: [
      'The PC is completely dead — fans don’t even twitch.',
      'There was a pop and a burnt smell, and now nothing turns on.',
      'It shuts off the instant I hit the power button.',
    ],
  },
  dead_gpu: {
    name: 'Dead graphics card', partName: 'Control board', symptom: 'No video, graphical artifacts',
    game: 'solder', part: 'board', labor: 46, diff: 4, icon: 'gpu', tone: '#ff7b6e',
    tech: 'Reflow or replace the GPU board and re-seat the cooler.',
    complaints: [
      'The fans spin, but there’s no picture on the screen.',
      'I get rainbow squares all over my games before it freezes.',
      'It worked fine until I tried to max the settings.',
    ],
  },
  overheating_cpu: {
    name: 'Overheating CPU', partName: 'CPU cooling kit', symptom: 'Shuts down under load',
    game: 'clean', part: 'cooling', labor: 26, diff: 2, icon: 'fan', tone: '#8fd3ff',
    tech: 'Clear the heatsink, re-paste the CPU and reseat the fan.',
    complaints: [
      'It runs for five minutes then just shuts off with a click.',
      'The fans sound like a turbine and the case gets hot enough to cook on.',
      'Any game I open crashes the whole machine after a minute.',
    ],
  },
  dead_disc_drive: {
    name: 'Faulty disc drive', partName: 'Disc drive', symptom: 'Discs won’t read, grinding',
    game: 'replace', part: 'disc', labor: 30, diff: 2, icon: 'disc', tone: '#b5a5ff',
    tech: 'Swap the disc mechanism and clean the lens rail.',
    complaints: [
      'It grinds and grumbles, then says “no disc” every time.',
      'My games won’t load at all anymore — the tray just spins.',
      'The disc comes out scratched and it never reads the label.',
    ],
  },
  controller_drift: {
    name: 'Drifting controller', partName: 'Analog stick', symptom: 'Character walks on its own',
    game: 'stick', part: 'stick', labor: 24, diff: 2, icon: 'stick', tone: '#a9b4ff',
    tech: 'Fit a fresh hall-effect stick module and recalibrate.',
    complaints: [
      'My character keeps wandering left when I’m not touching it.',
      'The camera spins in circles no matter what I do.',
      'The aim drifts off target whenever I let go of the stick.',
    ],
  },
  corrupt_os: {
    name: 'Corrupted system', partName: null, symptom: 'Boot loop, stuck on logo',
    game: 'flash', part: null, labor: 30, diff: 2, icon: 'chip', tone: '#a9b4ff',
    tech: 'Reflash the firmware and verify the boot partition.',
    complaints: [
      'It’s stuck on the logo screen doing the boot-loop thing.',
      'It froze during an update and now it won’t get past the splash screen.',
      'The screen keeps flashing the logo, dying, and starting over.',
    ],
  },
};

export const DEVICES = {
  small_appliance: {
    name: 'Small Appliance', unlockAt: 0, baseFee: 10, accent: '#ff9a62',
    models: ['Toaster', 'Kettle', 'Desk Fan', 'Hair Dryer', 'Blender'],
    faults: ['burnt_fuse', 'frayed_cord', 'bad_switch', 'burnt_heating_element'],
  },
  power_tool: {
    name: 'Power Tool', unlockAt: 3, baseFee: 16, accent: '#ff5e5e',
    models: ['Cordless Drill', 'Orbital Sander', 'Circular Saw', 'Angle Grinder'],
    faults: ['burnt_motor', 'worn_brushes', 'frayed_cord', 'bad_switch', 'seized_gear'],
  },
  desktop_pc: {
    name: 'Desktop PC', unlockAt: 5, baseFee: 24, accent: '#8fd3ff',
    models: ['Tower Rig', 'Office Mini', 'Gaming Battlestation', 'Workstation'],
    faults: ['dead_psu', 'dead_gpu', 'overheating_cpu', 'corrupt_os', 'control_board'],
  },
  kitchen_appliance: {
    name: 'Kitchen Appliance', unlockAt: 6, baseFee: 20, accent: '#8fd3ff',
    models: ['Microwave', 'Rice Cooker', 'Coffee Maker', 'Slow Cooker'],
    faults: ['burnt_fuse', 'burnt_heating_element', 'bad_switch', 'control_board', 'door_latch'],
  },
  game_console: {
    name: 'Game Console', unlockAt: 8, baseFee: 22, accent: '#ff8b7b',
    models: ['Orbit Deck', 'PixelPal Advance', 'Nova Switch', 'Blaze Go'],
    faults: ['dead_disc_drive', 'controller_drift', 'overheating_cpu', 'corrupt_os', 'burnt_fuse'],
  },
  major_appliance: {
    name: 'Major Appliance', unlockAt: 10, baseFee: 28, accent: '#5fe3c4',
    models: ['Fridge', 'Washing Machine', 'Dryer', 'Dishwasher'],
    faults: ['burnt_motor', 'control_board', 'burnt_heating_element', 'water_valve', 'seized_gear'],
  },
};

export const UPGRADES = {
  tools: {
    name: 'Electrician’s Kit', icon: 'wrench', tag: 'Better repairs',
    costs: [100, 200], maxLevel: 2,
    desc: 'Insulated drivers, a crimper, and a bench multimeter. Faster, safer fixes.',
    levelDesc: ['6 → 4 screws · wider solder window · simpler tests', '4 → 3 screws · wider window · quicker tests'],
  },
  comfort: {
    name: 'Waiting Area', icon: 'sofa', tag: 'Happier customers',
    costs: [90, 180], maxLevel: 2,
    desc: 'A couple of chairs and a coffee pot. Customers wait longer and tip more.',
    levelDesc: ['+35s patience · +2% tips', '+35s patience · +2% tips'],
  },
  marketing: {
    name: 'Shop Sign', icon: 'sign', tag: 'More walk-ins',
    costs: [110, 220], maxLevel: 2,
    desc: 'A hand-painted sign above the door. More foot traffic, bigger invoices.',
    levelDesc: ['+25% walk-ins · +5% invoice value', '+25% walk-ins · +5% invoice value'],
  },
  counter: {
    name: 'Intake Counter', icon: 'counter', tag: 'More seats',
    costs: [120, 240], maxLevel: 2,
    desc: 'Widen the drop-off counter so more jobs can wait their turn.',
    levelDesc: ['+1 queue seat · +18s patience', '+1 queue seat · +18s patience'],
  },
};

export const RANKS = [
  { at: 0, name: 'Backyard Fixer', short: 'Fixer' },
  { at: 5, name: 'Garage Tech', short: 'Garage Tech' },
  { at: 12, name: 'Journeyman', short: 'Journeyman' },
  { at: 22, name: 'Master Electrician', short: 'Master' },
  { at: 35, name: 'Shop Owner', short: 'Owner' },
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
  2: ['Looks good and runs great — thanks!', 'Back in business. Appreciate the quick turnaround.', 'Solid work! I’ll be back with my other appliances.'],
  1: ['It works… mostly. I appreciate the hustle.', 'Well, it turns on again. That’s a win, I guess.', 'It’s alive! A little rough around the edges, but alive.'],
};

export const MORNING_LINES = [
  'Fresh coffee, multimeter charged, let’s get to work.',
  'The shop sign is lit. Time to open up.',
  'New day, new pile of burnt-out appliances.',
  'Rise and shine, Fixwire. The bench is calling.',
];

export const GOAL_TARGET = 3;
export const GOAL_BONUS = 25;
export const DIAG_FEE = 8;
export const DAY_LENGTH = 360; // real seconds for a 9am–6pm shift
export const START_MINUTES = 9 * 60;
export const END_MINUTES = 18 * 60;
export const START_CASH = 40;
export const START_REP = 2.0;

export const START_PARTS = { fuse: 3, cord: 2, switch: 2, element: 1, motor: 0, brushes: 1, gear: 1, latch: 0, board: 0, valve: 0, psu: 0, cooling: 0, disc: 0, stick: 0 };

export const PART_ORDER = ['fuse', 'cord', 'switch', 'element', 'motor', 'brushes', 'gear', 'latch', 'board', 'valve', 'psu', 'cooling', 'disc', 'stick'];

export const GAME_LABELS = {
  replace: 'Part swap', clean: 'Deep clean', solder: 'Solder work', flash: 'Firmware flash',
  fuse: 'Fuse rating check', cord: 'Rewire plug', switch: 'Switch test', brushes: 'Brush service',
  gear: 'Gear timing', psu: 'Rail calibration', stick: 'Stick calibration',
};

export const BACKGROUNDS = [
  { id: 'tinkerer', name: 'Self-Taught Tinkerer', desc: 'You took apart your first toaster at nine. You know your way around a bench.', perk: '+1 starting fuse, +1 cord', bonus: { parts: { fuse: 1, cord: 1 } } },
  { id: 'apprentice', name: 'Shop Apprentice', desc: 'You swept floors and watched a master work. You learned the trade the slow way.', perk: '+1 starting switch, +1 gear', bonus: { parts: { switch: 1, gear: 1 } } },
  { id: 'tech', name: 'PC & Console Nerd', desc: 'You built your own PC and modded every console you own. Logic boards are home.', perk: '+1 starting board, +1 stick', bonus: { parts: { board: 1, stick: 1 } } },
];

export const AVATAR_SEEDS = ['Fix', 'Wire', 'Volt', 'Spark', 'Amp', 'Ohm', 'Watt', 'Joule'];

export const GENDERS = [
  { id: 'any', name: 'Any', desc: 'Surprise me with any look.' },
  { id: 'male', name: 'Male', desc: 'Shorter styles and a laid-back look.' },
  { id: 'female', name: 'Female', desc: 'Longer styles with earrings.' },
];

/* ------------------------------------------------------------------ */
/* Staff & job offers                                                 */
/* ------------------------------------------------------------------ */
export const STAFF_ROLES = {
  apprentice: {
    name: 'Apprentice', short: 'Apprentice', tag: 'Learning the ropes',
    wage: 12, seats: 1, skill: 1, cost: 0,
    output: { jobs: 1, revenue: 28 },
    desc: 'Works slow and makes the occasional mistake, but cheap and eager.',
  },
  technician: {
    name: 'Technician', short: 'Technician', tag: 'Dependable help',
    wage: 28, seats: 2, skill: 2, cost: 200,
    output: { jobs: 2, revenue: 64 },
    desc: 'Solid all-rounder. Handles most appliances and small electronics.',
  },
  master: {
    name: 'Master Tech', short: 'Master Tech', tag: 'Top-tier help',
    wage: 52, seats: 3, skill: 3, cost: 500,
    output: { jobs: 3, revenue: 112 },
    desc: 'Fast, precise, and can take on PCs, consoles and major appliances.',
  },
};

export const STAFF_NAMES = [
  'Jules Moretti', 'Darnell Hayes', 'Linh Pham', 'Omar Khalid', 'Tessa Crane',
  'Diego Ruiz', 'Amina Diallo', 'Eli Vance', 'Suki Park', 'Benji Cruz',
  'Mira Shah', 'Leo Graves', 'Nina Kowalski', 'Tariq Salem', 'Jesse Boone',
];

export function makeJobOffer(rngSeed) {
  const r = makeRng(rngSeed);
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const roleIds = Object.keys(STAFF_ROLES);
  const roleId = pick(roleIds);
  const role = STAFF_ROLES[roleId];
  const name = pick(STAFF_NAMES);
  return {
    id: 'offer-' + Math.floor(r() * 1e9),
    name, roleId, role,
    desc: role.desc,
    available: true,
  };
}

export const JOB_LISTING_FEE = 15;

/* ------------------------------------------------------------------ */
/* Small seeded RNG for job offer generation                          */
/* ------------------------------------------------------------------ */
export function makeRng(seed) {
  let s = (hashStr(String(seed)) || 1) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s >>> 8) / 16777216;
  };
}
