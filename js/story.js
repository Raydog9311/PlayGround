// FIXWIRE — story missions & customer stories (cozy narrative layer)
// No dependency on core state: pass state in as an argument.

import { DEVICES, FAULTS, PARTS, RANKS } from './data.js';

export const STORY_VERSION = 1;

/* ------------------------------------------------------------------ */
/* Story missions                                                     */
/* ------------------------------------------------------------------ */
/* Each mission has an unlock condition (evaluated against state),
 * a reward, and story text shown when it unlocks / completes. */
export const MISSIONS = [
  // ---------------------------------------------------------------- Chapter 1
  {
    id: 'first_fix',
    chapter: 1,
    chapterName: 'The First Spark',
    title: 'First Fix',
    unlock: { totalFixed: 1 },
    reward: { parts: { fuse: 2 }, cash: 0 },
    startText: `Maya's toaster died in the middle of breakfast. Her kids were counting on toast. You popped the fuse and the thing sang again — she left with a smile and said she'd send her neighbors your way.`,
    completeText: `Your first real fix. The bench feels a little less lonely now.`,
  },
  {
    id: 'daily_goal',
    chapter: 1,
    chapterName: 'The First Spark',
    title: 'A Full Day',
    unlock: { goalMet: true },
    reward: { parts: { cord: 1, switch: 1 }, cash: 10 },
    startText: `You kept the bench moving all shift and hit the daily goal. Word travels fast in this neighborhood.`,
    completeText: `A full day's work, done right.`,
  },
  {
    id: 'flawless',
    chapter: 1,
    chapterName: 'The First Spark',
    title: 'Flawless Work',
    unlock: { perfectShift: 1 },
    reward: { parts: { element: 1 }, cash: 15 },
    startText: `A customer picked up their appliance and said it ran better than the day they bought it. That's the kind of work that builds a reputation.`,
    completeText: `Pride in the craft.`,
  },
  // ---------------------------------------------------------------- Chapter 2
  {
    id: 'first_hire',
    chapter: 2,
    chapterName: 'Growing the Bench',
    title: 'First Hire',
    unlock: { staff: 1 },
    reward: { parts: { brushes: 2 }, cash: 20 },
    startText: `You hired your first helper. The shop's quieter now — someone else answers the door while you solder.`,
    completeText: `You're not working alone anymore.`,
  },
  {
    id: 'shelf_stocked',
    chapter: 2,
    chapterName: 'Growing the Bench',
    title: 'Shelf Stocked',
    unlock: { partsBoughtTotal: 5 },
    reward: { parts: { gear: 1 }, cash: 20 },
    startText: `The parts shelf is full. Fuses, cords, switches — whatever walks in the door, you're ready.`,
    completeText: `Prepared for anything.`,
  },
  {
    id: 'regulars',
    chapter: 2,
    chapterName: 'Growing the Bench',
    title: 'Regulars',
    unlock: { customersServed: 5 },
    reward: { parts: {}, cash: 25 },
    startText: `You're seeing familiar faces now. Customers come back not just because you fix things, but because you remember them.`,
    completeText: `The neighborhood is yours.`,
  },
  // ---------------------------------------------------------------- Chapter 3
  {
    id: 'first_upgrade',
    chapter: 3,
    chapterName: 'The Shop Takes Shape',
    title: 'First Upgrade',
    unlock: { upgrades: 1 },
    reward: { parts: { board: 1 }, cash: 30 },
    startText: `A new tool on the bench, a new sign on the door. The shop's starting to feel like a real business.`,
    completeText: `Room to grow.`,
  },
  {
    id: 'rank_up',
    chapter: 3,
    chapterName: 'The Shop Takes Shape',
    title: 'Rank Up',
    unlock: { rank: 2 }, // Garage Tech
    reward: { parts: {}, cash: 40 },
    startText: `Your repair count climbed and the rank board moved with it. Garage Tech — not bad for a backyard fixer.`,
    completeText: `Your name's getting around.`,
  },
  {
    id: 'quiet_day',
    chapter: 3,
    chapterName: 'The Shop Takes Shape',
    title: 'Quiet Day',
    unlock: { closedClean: true },
    reward: { parts: {}, cash: 15 },
    startText: `You closed up early with no walk-outs. Everyone left happy, and the shutters came down on a calm evening.`,
    completeText: `A peaceful close.`,
  },
  // ---------------------------------------------------------------- Chapter 4
  {
    id: 'journeyman',
    chapter: 4,
    chapterName: 'Master of the Craft',
    title: 'Journeyman',
    unlock: { rank: 3 }, // Master Electrician
    reward: { parts: { motor: 1 }, cash: 50 },
    startText: `Twelve repairs and counting. You're not just fixing appliances — you're fixing people's days.`,
    completeText: `You've earned your place at the bench.`,
  },
  {
    id: 'all_trades',
    chapter: 4,
    chapterName: 'Master of the Craft',
    title: 'Every Trade',
    unlock: { devicesFixed: 6 }, // all device types
    reward: { parts: {}, cash: 60 },
    startText: `From toasters to consoles, you've seen it all. Each device has its own quirks, and you know them by heart now.`,
    completeText: `A true generalist.`,
  },
  {
    id: 'perfect_shift',
    chapter: 4,
    chapterName: 'Master of the Craft',
    title: 'Perfect Shift',
    unlock: { peakDayFixed: 3, perfectShift: 3 },
    reward: { parts: {}, cash: 75 },
    startText: `Three items, three flawless fixes, zero complaints. A perfect day at Fixwire.`,
    completeText: `Perfection, for a day.`,
  },
  // ---------------------------------------------------------------- Chapter 5
  {
    id: 'shop_owner',
    chapter: 5,
    chapterName: 'Shop Owner',
    title: 'Shop Owner',
    unlock: { rank: 4 }, // top rank
    reward: { parts: {}, cash: 100 },
    startText: `You're the Shop Owner now. The sign says Fixwire Electric Repair Co. and the neighborhood trusts you with their broken things.`,
    completeText: `This is your shop.`,
  },
  {
    id: 'full_team',
    chapter: 5,
    chapterName: 'Shop Owner',
    title: 'Full Team',
    unlock: { staff: 3 },
    reward: { parts: {}, cash: 90 },
    startText: `Apprentice, technician, master tech — your bench has a full crew. The shop runs like clockwork.`,
    completeText: `A team you can count on.`,
  },
  {
    id: 'legend',
    chapter: 5,
    chapterName: 'Shop Owner',
    title: 'Legend',
    unlock: { totalFixed: 50 },
    reward: { parts: {}, cash: 150 },
    startText: `Fifty repairs and still going. People bring you their favorites now, not just their broken things.`,
    completeText: `Fixwire Legend.`,
  },
];

export function missionById(id) {
  return MISSIONS.find((m) => m.id === id);
}

export function missionsByChapter(chapter) {
  return MISSIONS.filter((m) => m.chapter === chapter);
}

/* ------------------------------------------------------------------ */
/* Unlock checking                                                    */
/* ------------------------------------------------------------------ */
function rankIndex(total) {
  let index = 0;
  for (let i = 0; i < RANKS.length; i++) if (total >= RANKS[i].at) index = i;
  return index;
}

function devicesFixedCount(devicesFixed) {
  return new Set(devicesFixed || []).size;
}

export function checkUnlocks(cond, state) {
  if (!cond) return false;
  const st = state.story || {};
  if (cond.totalFixed !== undefined && state.totalFixed < cond.totalFixed) return false;
  if (cond.day !== undefined && state.day < cond.day) return false;
  if (cond.staff !== undefined && (state.staff || []).length < cond.staff) return false;
  if (cond.rank !== undefined && rankIndex(state.totalFixed) < cond.rank) return false;
  if (cond.partsBoughtTotal !== undefined && (st.partsBoughtTotal || 0) < cond.partsBoughtTotal) return false;
  if (cond.devicesFixed !== undefined && devicesFixedCount(st.devicesFixed) < cond.devicesFixed) return false;
  if (cond.customersServed !== undefined && (st.customersServed || 0) < cond.customersServed) return false;
  if (cond.upgrades !== undefined) {
    const upTotal = Object.values(state.upgrades || {}).reduce((s, v) => s + (v || 0), 0);
    if (upTotal < cond.upgrades) return false;
  }
  if (cond.goalMet !== undefined && !state.today.goalClaimed) return false;
  if (cond.perfectShift !== undefined && (state.today.perfect || 0) < cond.perfectShift) return false;
  if (cond.peakDayFixed !== undefined) {
    const best = Math.max(st.peakDayFixed || 0, state.today.fixed || 0);
    if (best < cond.peakDayFixed) return false;
  }
  if (cond.closedClean !== undefined && !st.closedClean) return false;
  return true;
}

/* ------------------------------------------------------------------ */
/* Customer stories                                                   */
/* ------------------------------------------------------------------ */
/* Narrative flavor attached to tickets so repairs feel personal. */
export const CUSTOMER_STORIES = {
  small_appliance: [
    `It's been with me for years — I'd hate to have to replace it.`,
    `It stopped working right in the middle of a busy morning.`,
    `I bought this second-hand. It's old, but it's mine.`,
  ],
  power_tool: [
    `I use this for my woodworking side gig. Every hour it's down is money I'm not making.`,
    `I dropped it off the ladder and it hasn't sounded right since.`,
    `This tool has gotten me through a dozen weekend projects.`,
  ],
  desktop_pc: [
    `This is my gaming rig — I built it myself. My entire save file is on that drive.`,
    `I work from home and this is my office. Without it I can't pay rent.`,
    `My kid uses this for school. They have a project due Monday.`,
  ],
  kitchen_appliance: [
    `This has seen me through three apartments. I'm not ready to let go.`,
    `It broke the night before my sister's visit. I need it working.`,
    `It died this morning and I've been grabbing takeout ever since. It's adding up.`,
  ],
  game_console: [
    `My daughter saved her allowance for months to buy this. I can't tell her it's broken.`,
    `This is how I unwind after night shifts. Without it, I don't sleep.`,
    `My friends and I have game night every Friday. I can't let them down.`,
  ],
  major_appliance: [
    `It died with a full load inside. I've been doing laundry at the laundromat.`,
    `It's making a noise like a dying robot. All our food is at risk.`,
    `It won't start and we have a newborn. Laundry piles up fast.`,
  ],
};

/* Stories tied to the exact model on the ticket, so a kettle never gets a
 * toaster story (and a sander never gets a drill story). */
export const MODEL_STORIES = {
  toaster: [
    `It's my grandmother's toaster — she used it every morning for forty years. I couldn't bear to throw it out.`,
    `Burnt toast every time. My kids won't eat it, so I've been eating cereal for a week.`,
    `I bought this toaster at a flea market. It's old, but it's mine.`,
  ],
  kettle: [
    `My kettle takes forever to boil, then clicks off before the water is even warm.`,
    `My flatmate borrowed my kettle and brought it back dead. I need my morning tea.`,
    `This kettle was a housewarming gift. It still looks fine, it just won't heat up.`,
  ],
  'desk fan': [
    `My desk fan started rattling and now it barely spins. The office gets stuffy by noon.`,
    `I've had this fan since college. It got me through every summer, and now it's dead quiet.`,
    `The fan wobbles and cuts out whenever I tilt it. I can't sleep without the white noise.`,
  ],
  'hair dryer': [
    `My hair dryer only blows cold air now. I've got an early meeting and no plan B.`,
    `It sparked at the plug and stopped. I unplugged it fast, but I really need it back.`,
    `My old hair dryer has been through a decade of mornings. Help me keep it going.`,
  ],
  blender: [
    `My blender smells like hot plastic when I turn it on, then it just stops.`,
    `I make smoothies every morning. Without this blender my breakfast is a sad banana.`,
    `The blades spin for a second and then everything stops. Smoothie hour is in danger.`,
  ],
  'cordless drill': [
    `My dad gave me this drill when I bought my first place. I want to keep it working for him.`,
    `The battery is fine, but the drill barely turns. I have shelves to hang this weekend.`,
    `It was working fine until I tried to drive a screw into oak. Now it just whines.`,
  ],
  'orbital sander': [
    `My sander leaves swirl marks and then stalls out. I'm refinishing a table for my sister.`,
    `The pad barely moves. I need it smooth before the varnish goes on this weekend.`,
    `I borrowed this sander from a neighbor and it died on the first board. Help me out.`,
  ],
  'circular saw': [
    `The saw spins up, then cuts out halfway through a sheet of plywood.`,
    `I've got a deck to finish and my circular saw won't hold speed under load.`,
    `It started smoking on the last cut. I need it fixed before the crew shows up.`,
  ],
  'angle grinder': [
    `My angle grinder vibrates hard and then stops. I'm restoring an old bike frame.`,
    `It bogged down and died in the middle of grinding a weld. I need it back in action.`,
    `The disc spins for a moment, then nothing. I've got a fence to prep this week.`,
  ],
  'tower rig': [
    `This is my gaming rig — I built it myself. My entire save file is on that drive.`,
    `It's my tower rig and it won't wake up. I work from home, so I'm stuck.`,
    `My friends and I have a raid tonight. The tower refuses to power on.`,
  ],
  'office mini': [
    `This little office mini runs our shop's booking system. Without it we're writing receipts by hand.`,
    `It shuts down every time I open the spreadsheet. I need it stable for Monday.`,
    `I use it for schoolwork. It has my whole thesis draft on it.`,
  ],
  'gaming battlestation': [
    `My gaming battlestation froze mid-match and now there's no picture at all.`,
    `I saved up a long time for this rig. It boots up, then loops right back to the logo.`,
    `The fans spin like a jet and it shuts off after five minutes of play.`,
  ],
  workstation: [
    `My workstation is where I edit video. Without it, I can't deliver this project.`,
    `It crashes under load and the case gets hot enough to cook on.`,
    `I work from home and this machine is my entire office. Please bring it back.`,
  ],
  microwave: [
    `This microwave has seen me through three apartments. It runs, but nothing gets hot.`,
    `It hums and stops, and the door latch feels loose. I'm not ready to let go.`,
    `My microwave spins the plate but stays cold. Dinner is on hold.`,
  ],
  'rice cooker': [
    `My rice cooker broke the night before my sister's visit. She makes the best rice in the family.`,
    `It clicks on, then gives up before the water even warms.`,
    `My family uses this rice cooker every single day. Please get it back to us.`,
  ],
  'coffee maker': [
    `My coffee maker died and I've been buying coffee out every morning. It's adding up.`,
    `It powers on, then nothing comes out. I can't start the day like this.`,
    `The switch feels stuck and the pot stays cold. I miss my morning brew.`,
  ],
  'slow cooker': [
    `My slow cooker won't heat up and Sunday dinner is counting on it.`,
    `The lid latch is broken and the switch sticks. I've got a stew planned for the weekend.`,
    `It warmed up for a minute and then quit. I need it for a family gathering.`,
  ],
  'orbit deck': [
    `My daughter saved her allowance for months to buy this Orbit Deck. I can't tell her it's broken.`,
    `The Orbit Deck grinds and won't read a single cartridge. Game night is Friday.`,
    `It boots up but the controller drifts all over the menu.`,
  ],
  'pixelpal advance': [
    `My PixelPal Advance won't load cartridges anymore. I've had it since I was a kid.`,
    `The screen flickers and the sound dies, but I still love this little handheld.`,
    `My nephew is visiting this weekend and the PixelPal is the only game he plays.`,
  ],
  'nova switch': [
    `The Nova Switch overheats after a few minutes and shuts down mid-game.`,
    `It froze on the boot logo and now it won't start. My weekly game night needs it.`,
    `The dock works, but the Nova Switch has no picture at all.`,
  ],
  'blaze go': [
    `My Blaze Go is stuck on the logo screen. I take it on every train ride.`,
    `The disc drive clicks and groans, then gives up. I need it fixed before the weekend.`,
    `It runs hot and the controller sticks. Help me get it back in shape.`,
  ],
  fridge: [
    `Our fridge is making a noise like a dying robot. All our food is at risk.`,
    `The fridge runs for a minute and then quits. I've already lost a carton of milk.`,
    `It's warm inside and the motor won't kick in. Please hurry.`,
  ],
  'washing machine': [
    `The washing machine died with a full load inside. I've been doing laundry at the laundromat.`,
    `It fills with water, then just stops. I have two kids and zero clean shirts.`,
    `The drum won't spin and the door latch is stuck. Help me get laundry going again.`,
  ],
  dryer: [
    `The dryer won't start and we have a newborn. Laundry piles up fast.`,
    `It tumbles but never heats up. Every load comes out damp.`,
    `The dryer smells hot and shuts off after a few minutes. I don't dare leave it running.`,
  ],
  dishwasher: [
    `Our dishwasher puddles water and won't drain. The kitchen is a disaster.`,
    `It runs through the cycle but the dishes come out dirty and cold.`,
    `The door won't latch and the control board is dead. Please help.`,
  ],
};

export function customerStoryFor(deviceId, model = '') {
  const key = String(model || '').trim().toLowerCase();
  if (key && MODEL_STORIES[key]) {
    const pool = MODEL_STORIES[key];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const pool = CUSTOMER_STORIES[deviceId] || CUSTOMER_STORIES.small_appliance;
  return pool[Math.floor(Math.random() * pool.length)];
}

/* ------------------------------------------------------------------ */
/* Special / story customers                                          */
/* ------------------------------------------------------------------ */
/* Rare customers with unique devices and multi-visit story arcs.     */
export const STORY_CUSTOMERS = [
  {
    id: 'elder_mender',
    name: 'Mrs. Gable',
    device: 'small_appliance',
    model: 'Sunbeam Radiant Toaster (1958)',
    quote: `This toaster belonged to my late husband. He fixed it himself in '73. Can you bring it back to life?`,
    story: `Mrs. Gable comes in every few weeks with an heirloom appliance. Each one has a story, and each one she treats like family.`,
    faults: ['burnt_fuse', 'burnt_heating_element'],
    patience: 420,
    quoteIdx: 0,
  },
  {
    id: 'student_dev',
    name: 'Sam Rivera',
    device: 'desktop_pc',
    model: 'Custom-Built Rig',
    quote: `I built this PC for my senior thesis. The deadline is Friday and it won't boot. Please.`,
    story: `Sam is a computer science student who built their first PC. They're nervous but eager to learn — they watch you work and ask questions.`,
    faults: ['dead_psu', 'corrupt_os'],
    patience: 300,
    quoteIdx: 0,
  },
  {
    id: 'musician',
    name: 'Lena Vogt',
    device: 'kitchen_appliance',
    model: 'Vintage Mixer',
    quote: `My stand mixer is older than I am. It kneaded dough for my bakery until last week.`,
    story: `Lena runs a small bakery down the street. Her mixer is her livelihood, and she brings cookies when she picks up her repairs.`,
    faults: ['burnt_motor', 'seized_gear'],
    patience: 360,
    quoteIdx: 0,
  },
];

export function storyCustomerById(id) {
  return STORY_CUSTOMERS.find((c) => c.id === id);
}

/* ------------------------------------------------------------------ */
/* Mission processing (state passed in to avoid a circular import)    */
/* ------------------------------------------------------------------ */
/* Evaluates every not-yet-completed mission against state. Returns
 * newly completed missions plus raw rewards (applied by the caller). */
export function processStory(state) {
  const st = state.story || {};
  const newlyCompleted = [];
  const rewards = []; // { kind:'cash', amount } | { kind:'part', part, n }
  st.completed = st.completed || [];

  for (const m of MISSIONS) {
    if (st.completed.includes(m.id)) continue;
    if (!checkUnlocks(m.unlock, state)) continue;
    st.completed.push(m.id);
    newlyCompleted.push(m);
    if (m.reward.cash) rewards.push({ kind: 'cash', amount: m.reward.cash });
    for (const [partId, n] of Object.entries(m.reward.parts || {})) {
      rewards.push({ kind: 'part', part: partId, n });
    }
  }

  // Advance the chapter marker past every fully completed chapter. This is
  // derived from completed missions, so saves that were stuck on chapter 1
  // also catch up the next time story progress is processed.
  const chapters = [...new Set(MISSIONS.map((m) => m.chapter))].sort((a, b) => a - b);
  const maxChapter = chapters[chapters.length - 1] || 1;
  let current = 1;
  for (const ch of chapters) {
    const allDone = MISSIONS.every((m) => m.chapter !== ch || st.completed.includes(m.id));
    if (!allDone) break;
    current = ch + 1;
  }
  st.currentChapter = Math.min(current, maxChapter);
  return { newlyCompleted, rewards };
}

/* Missions unlocked (condition met) but not yet completed — for the story book. */
export function availableMissions(state) {
  const st = state.story || {};
  const completed = new Set(st.completed || []);
  return MISSIONS.filter((m) => !completed.has(m.id) && checkUnlocks(m.unlock, state));
}

/* Completed missions, for the story book. */
export function completedMissions(state) {
  const st = state.story || {};
  const completed = new Set(st.completed || []);
  return MISSIONS.filter((m) => completed.has(m.id));
}

export function currentChapterName(state) {
  const st = state.story || {};
  const completed = new Set(st.completed || []);
  const chapters = [...new Set(MISSIONS.map((m) => m.chapter))].sort((a, b) => a - b);
  let ch = 1;
  for (const id of chapters) {
    const allDone = MISSIONS.every((m) => m.chapter !== id || completed.has(m.id));
    if (!allDone) break;
    ch = id + 1;
  }
  ch = Math.min(ch, chapters[chapters.length - 1] || 1);
  const m = MISSIONS.find((mm) => mm.chapter === ch);
  return m ? m.chapterName : `Chapter ${ch}`;
}
