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
    `It's my grandmother's toaster — she used it every morning for forty years. I couldn't bear to throw it out.`,
    `Burnt toast every time. My kids won't eat it, so I've been eating cereal for a week.`,
    `I bought this at a flea market. It's old, but it's mine.`,
  ],
  power_tool: [
    `My dad gave me this drill when I bought my first place. I want to keep it working for him.`,
    `I use this for my woodworking side gig. Every hour it's down is money I'm not making.`,
    `I dropped it off the ladder and it hasn't sounded right since.`,
  ],
  desktop_pc: [
    `This is my gaming rig — I built it myself. My entire save file is on that drive.`,
    `I work from home and this is my office. Without it I can't pay rent.`,
    `My kid uses this for school. They have a project due Monday.`,
  ],
  kitchen_appliance: [
    `My rice cooker broke the night before my sister's visit. She makes the best rice in the family.`,
    `This microwave has seen me through three apartments. I'm not ready to let go.`,
    `My coffee maker died and I've been buying coffee out every morning. It's adding up.`,
  ],
  game_console: [
    `My daughter saved her allowance for months to buy this. I can't tell her it's broken.`,
    `This is how I unwind after night shifts. Without it, I don't sleep.`,
    `My friends and I have game night every Friday. I can't let them down.`,
  ],
  major_appliance: [
    `The washing machine died with a full load inside. I've been doing laundry at the laundromat.`,
    `Our fridge is making a noise like a dying robot. All our food is at risk.`,
    `The dryer won't start and we have a newborn. Laundry piles up fast.`,
  ],
};

export function customerStoryFor(deviceId) {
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
