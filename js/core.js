// FIXWIRE — game state, ticket generation, economy
import {
  DEVICES, FAULTS, PARTS, UPGRADES, RANKS, CUSTOMERS, BACKGROUNDS, GENDERS,
  STAFF_ROLES, makeJobOffer,
  GOAL_TARGET, GOAL_BONUS, DIAG_FEE, DAY_LENGTH, START_CASH, START_REP, START_PARTS,
  CONSOLES, GAMES, CONSOLE_ORDER, GAME_ORDER, START_CONSOLES, START_GAMES,
} from './data.js';
import { hashStr } from './art.js';
import {
  checkUnlocks, customerStoryFor, processStory, STORY_VERSION,
  STORY_CUSTOMERS, storyCustomerById,
} from './story.js';

export const SAVE_KEY = 'fixwire_save_v2';
export const SAVE_VERSION = 5;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const money = (n) => {
  const v = Math.round(n);
  return v < 0 ? `-$${Math.abs(v).toLocaleString('en-US')}` : `$${v.toLocaleString('en-US')}`;
};
export const signedMoney = (n) => `${n >= 0 ? '+' : '−'}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
export const signedNum = (n, d = 2) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(d)}`;
export const fmtPatience = (sec) => {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
export const patPct = (t) => clamp((t.patience / t.patienceMax) * 100, 0, 100);

// Customer visual state based on patience and repair progress.
export function customerState(t) {
  if (!t) return 'waiting';
  const fixed = t.faults.every((f) => f.fixed);
  const pct = patPct(t);
  if (fixed) return 'happy';
  if (pct < 20) return 'impatient';
  if (pct < 40) return 'worried';
  return 'waiting';
}

export const ACTION_LABELS = {
  burnt_fuse: 'Replace fuse', frayed_cord: 'Replace power cord', bad_switch: 'Replace switch',
  burnt_heating_element: 'Replace heating element', burnt_motor: 'Rewind motor', worn_brushes: 'Replace motor brushes',
  seized_gear: 'Replace drive gear', control_board: 'Replace control board', door_latch: 'Fit door latch',
  water_valve: 'Replace water valve', dead_psu: 'Replace power supply', dead_gpu: 'Reflow graphics board',
  overheating_cpu: 'Service CPU cooling', dead_disc_drive: 'Replace disc drive', controller_drift: 'Fit analog stick',
  corrupt_os: 'Reflash system',
};
export const PART_ICON = { fuse: 'bolt', cord: 'chip', switch: 'target', element: 'flame', motor: 'gear', brushes: 'brush', gear: 'gear', latch: 'latch', board: 'board', valve: 'drop', psu: 'bolt', cooling: 'fan', disc: 'disc', stick: 'stick' };

// Each customer gets a stable, independent look based on their own seed —
// never the player's chosen gender.
export function customerGenderFor(seed) {
  return Math.abs(hashStr(String(seed ?? 'customer') + 'cg')) % 2 === 0 ? 'male' : 'female';
}

export let state = null;

export function freshToday() {
  return {
    fixed: 0, invoice: 0, tips: 0, bonus: 0, spent: 0, lost: 0, perfect: 0, goalClaimed: false,
    retailSpent: 0, retailEarned: 0, depositCollected: 0,
    repStart: state ? state.reputation : START_REP,
    rankStart: state ? rankInfo(state.totalFixed).index : 0,
  };
}

export function newGameState() {
  return {
    v: SAVE_VERSION, day: 1, dayElapsed: 0, cash: START_CASH, reputation: START_REP,
    totalFixed: 0, totalEarned: 0, totalTips: 0,
    parts: { ...START_PARTS },
    consoles: { ...START_CONSOLES },
    games: { ...START_GAMES },
    upgrades: { tools: 0, comfort: 0, marketing: 0, counter: 0 },
    queue: [], activeId: null, nextSeq: 1042, nextArrival: 15,
    today: {
      fixed: 0, invoice: 0, tips: 0, bonus: 0, spent: 0, lost: 0, perfect: 0, goalClaimed: false,
      retailSpent: 0, retailEarned: 0, depositCollected: 0,
      repStart: START_REP, rankStart: 0,
    },
    closing: false, dayOver: false, lastSummary: null,
    settings: { sound: true },
    meta: {
      greeted: false, created: false, ownerCelebrated: false,
      playerName: 'Rookie', shopName: 'Fixwire',
      background: 'tinkerer', avatarSeed: 'Fix', gender: 'any',
      tutorial: { step: 0, completed: false },
    },
    story: {
      version: STORY_VERSION,
      unlocked: [], completed: [], seen: [],
      currentChapter: 1,
      partsBoughtTotal: 0,
      devicesFixed: [],
      customersServed: 0,
      peakDayFixed: 0,
      closedClean: false,
      specialCustomersServed: [],
    },
    staff: [],
    jobOffers: [],
    nextOfferId: 1001,
  };
}

export function setState(s) { state = s; }

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || s.v !== SAVE_VERSION || !Array.isArray(s.queue) || typeof s.cash !== 'number') return null;
    const base = newGameState();
    const st = {
      ...base, ...s,
      parts: { ...base.parts, ...(s.parts || {}) },
      consoles: { ...base.consoles, ...(s.consoles || {}) },
      games: { ...base.games, ...(s.games || {}) },
      upgrades: { ...base.upgrades, ...(s.upgrades || {}) },
      today: { ...base.today, ...(s.today || {}) },
      settings: { ...base.settings, ...(s.settings || {}) },
      meta: { ...base.meta, ...(s.meta || {}) },
      story: { ...base.story, ...(s.story || {}) },
    };
    st.story.completed = Array.isArray(st.story.completed) ? st.story.completed : [];
    st.story.devicesFixed = Array.isArray(st.story.devicesFixed) ? st.story.devicesFixed : [];
    st.story.specialCustomersServed = Array.isArray(st.story.specialCustomersServed) ? st.story.specialCustomersServed : [];
    st.queue = st.queue.filter((t) => t && Array.isArray(t.faults) && DEVICES[t.device]);
    for (const t of st.queue) {
      t.patienceMax = Number(t.patienceMax) || 180;
      t.patience = Number.isFinite(t.patience) ? t.patience : t.patienceMax;
      if (t.patience <= 0) t.patience = 1;
      t.faults = t.faults
        .filter((f) => f && FAULTS[f.id])
        .map((f) => ({ id: f.id, fixed: !!f.fixed, quality: f.fixed ? clamp(Number(f.quality) || 1, 1, 3) : 0 }));
      if (!t.faults.length) continue;
      if (!t.customer || typeof t.customer !== 'object') {
        t.customer = { name: 'Walk-in', seed: hashStr(t.id || 'ticket') };
      }
      t.customer.gender = t.customer.gender || customerGenderFor(t.customer.seed);
      if (!t.special && (typeof t.story !== 'string' || !t.story || t.storyModel !== t.model)) {
        t.story = customerStoryFor(t.device, t.model);
      } else if (typeof t.story !== 'string' || !t.story) {
        t.story = customerStoryFor(t.device, t.model);
      }
      t.special = t.special || null;
      if (!t.special) t.storyModel = t.model;
      t.revealed = !!t.revealed;
    }
    st.queue = st.queue.filter((t) => t.faults && t.faults.length);
    st.staff = (Array.isArray(st.staff) ? st.staff : [])
      .filter((s) => s && STAFF_ROLES[s.roleId])
      .map((s) => ({ ...s, skill: STAFF_ROLES[s.roleId].skill }));
    st.jobOffers = (Array.isArray(st.jobOffers) ? st.jobOffers : [])
      .filter((o) => o && o.available !== false && STAFF_ROLES[o.roleId]);
    st.nextOfferId = Number.isFinite(Number(st.nextOfferId)) ? Number(st.nextOfferId) : 1001;
    if (!st.queue.some((t) => t.id === st.activeId)) st.activeId = null;
    if (!st.dayOver && !st.closing && !st.activeId && st.queue.length) st.activeId = st.queue[0].id;
    if (st.dayOver && !st.lastSummary) st.dayOver = false;
    st.dayElapsed = clamp(Number(st.dayElapsed) || 0, 0, DAY_LENGTH);
    return st;
  } catch { return null; }
}

export function saveState() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch { /* storage may be unavailable */ }
}
export function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* noop */ } }

export function createCharacter({ playerName = 'Rookie', shopName = 'Fixwire', background = 'tinkerer', avatarSeed = 'Fix', gender = 'any' } = {}) {
  if (!state) return null;
  const bg = BACKGROUNDS.find((b) => b.id === background) || BACKGROUNDS[0];
  const cleanName = String(playerName).trim().slice(0, 20) || 'Rookie';
  const cleanShop = String(shopName).trim().slice(0, 22) || 'Fixwire';
  state.meta.playerName = cleanName;
  state.meta.shopName = cleanShop;
  state.meta.background = bg.id;
  state.meta.avatarSeed = String(avatarSeed).slice(0, 20) || cleanName;
  state.meta.gender = GENDERS.find((g) => g.id === gender) ? gender : 'any';
  state.meta.created = true;
  const granted = {};
  for (const [id, n] of Object.entries(bg.bonus?.parts || {})) {
    state.parts[id] = (state.parts[id] || 0) + n;
    granted[id] = n;
  }
  return { bg, granted };
}

export function rankInfo(total) {
  let index = 0;
  for (let i = 0; i < RANKS.length; i++) if (total >= RANKS[i].at) index = i;
  const cur = RANKS[index], next = RANKS[index + 1] || null;
  return {
    index, name: cur.name, short: cur.short, at: cur.at,
    nextAt: next ? next.at : null, nextName: next ? next.name : null,
    toNext: next ? next.at - total : 0,
    progress: next ? clamp((total - cur.at) / (next.at - cur.at), 0, 1) : 1,
  };
}

export function seatCount() {
  return 1 + (state.upgrades.counter || 0) + staffSeatBonus();
}
export function getActive() {
  if (!state || !state.activeId) return null;
  return state.queue.find((t) => t.id === state.activeId) || null;
}
export function findTicket(id) { return state.queue.find((t) => t.id === id) || null; }

export function nextArrivalDelay() {
  const mkt = state.upgrades.marketing || 0;
  const base = 27 - mkt * 3.5;
  return Math.max(12, base * (0.8 + Math.random() * 0.45));
}

/* ------------------------------------------------------------------ */
/* Ticket generation                                                   */
/* ------------------------------------------------------------------ */
function weightedPick(items, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < items.length; i++) { r -= weights[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

function pickDeviceId() {
  const progress = state.totalFixed;
  const pool = Object.entries(DEVICES).filter(([, d]) => progress >= d.unlockAt);
  const weights = pool.map(([id, d]) => {
    let w = 1;
    if (progress <= d.unlockAt + 2 && d.unlockAt > 0) w += 0.7;
    if (id === 'small_appliance') w += 0.2;
    if (id === 'power_tool') w += 0.1;
    return w;
  });
  return weightedPick(pool, weights)[0];
}

function chooseFaultCount(progress) {
  const r = Math.random();
  if (progress < 2) return 2;
  if (progress < 6) return r < 0.5 ? 2 : 3;
  if (progress < 14) return r < 0.28 ? 2 : r < 0.86 ? 3 : 4;
  return r < 0.18 ? 2 : r < 0.7 ? 3 : 4;
}

function pickFaultIds(deviceId, count) {
  const progress = state.totalFixed;
  let pool = [...DEVICES[deviceId].faults];
  const out = [];
  while (out.length < count && pool.length) {
    const weights = pool.map((id, i) => {
      const diff = FAULTS[id].diff;
      if (out.length === 0) return diff === 1 ? 3.2 : diff === 2 ? 1.9 : (progress < 4 ? 0.18 : 0.8);
      return diff === 1 ? 2.0 : diff === 2 ? 1.8 : (progress < 4 ? 0.25 : 1.0);
    });
    const chosen = weightedPick(pool.map((id, i) => ({ id, i })), weights).id;
    out.push(chosen);
    pool = pool.filter((x) => x !== chosen);
  }
  return out;
}

function pickCustomerName() {
  const used = new Set(state.queue.map((t) => t.customer.name));
  const free = CUSTOMERS.filter((n) => !used.has(n));
  return pick(free.length ? free : CUSTOMERS);
}

function pickSpecialCustomer() {
  const st = state.story || {};
  if (state.queue.some((t) => t.special)) return null;
  const served = new Set(st.specialCustomersServed || []);
  const usedNames = new Set(state.queue.map((t) => t.customer?.name));
  const available = STORY_CUSTOMERS.filter((c) => {
    const dev = DEVICES[c.device];
    return dev && state.totalFixed >= dev.unlockAt && !served.has(c.id) && !usedNames.has(c.name);
  });
  if (!available.length) return null;
  // The first story customer is guaranteed once the shop has found its feet;
  // after that they drop in occasionally.
  const noneServed = !(st.specialCustomersServed || []).length;
  const chance = noneServed ? (state.totalFixed >= 3 ? 1 : 0) : 0.16;
  if (Math.random() >= chance) return null;
  return pick(available);
}

export function makeTicket(overrides = {}) {
  const special = overrides.special === null
    ? null
    : overrides.special
      ? storyCustomerById(overrides.special)
      : (!overrides.faultIds && !overrides.customerName ? pickSpecialCustomer() : null);
  const deviceId = special?.device || overrides.device || pickDeviceId();
  const device = DEVICES[deviceId];
  const faultIds = special?.faults || overrides.faultIds || pickFaultIds(deviceId, chooseFaultCount(state.totalFixed));
  const seq = state.nextSeq++;
  const customerName = special?.name || overrides.customerName || pickCustomerName();
  const seed = hashStr(customerName) + seq * 7;
  const model = special?.model || overrides.model || pick(device.models);
  let quote;
  if (special) quote = special.quote;
  else {
    const complaints = FAULTS[faultIds[0]].complaints;
    quote = complaints[overrides.quoteIdx !== undefined ? overrides.quoteIdx : Math.floor(Math.random() * complaints.length)];
  }
  const n = faultIds.length;
  const comfort = state.upgrades.comfort || 0, counter = state.upgrades.counter || 0;
  const patienceMax = special?.patience || overrides.patience || Math.round(128 + 40 * n + 35 * comfort + 18 * counter + Math.random() * 22);
  return {
    id: `t-${seq}`, no: String(seq), seq, device: deviceId, model,
    customer: { name: customerName, seed, gender: customerGenderFor(seed) }, quote,
    story: special?.story || customerStoryFor(deviceId, model),
    storyModel: special ? null : model,
    special: special ? special.id : null,
    faults: faultIds.map((id) => ({ id, fixed: false, quality: 0 })),
    revealed: false, patience: patienceMax, patienceMax,
    deposit: 0, guess: null, guessCorrect: null, scanBonus: 0,
  };
}

export function seedDayStart() {
  const firstEver = state.day === 1 && state.totalFixed === 0 && state.nextSeq === 1042 && state.queue.length === 0;
  if (firstEver) {
    state.queue.push(makeTicket({ device: 'small_appliance', model: 'Toaster', customerName: 'Maya Chen', faultIds: ['burnt_fuse', 'frayed_cord'], patience: 270, quoteIdx: 0 }));
    state.nextArrival = 15;
  } else {
    state.queue.push(makeTicket());
    state.nextArrival = 15 + Math.random() * 6;
  }
  state.activeId = state.queue[0]?.id || null;
}

/* ------------------------------------------------------------------ */
/* Money                                                               */
/* ------------------------------------------------------------------ */
export function invoiceBreakdown(ticket) {
  const dev = DEVICES[ticket.device];
  const bench = dev.baseFee + DIAG_FEE;
  let labor = 0, parts = 0;
  for (const f of ticket.faults) {
    const def = FAULTS[f.id];
    labor += def.labor;
    if (def.part) parts += PARTS[def.part].price;
  }
  const rankIdx = rankInfo(state.totalFixed).index;
  const mult = 1 + 0.04 * rankIdx + 0.05 * (state.upgrades.marketing || 0);
  const raw = bench + labor + parts;
  const bonus = Math.round(raw * (mult - 1));
  return { bench, labor, parts, raw, bonus, mult, total: raw + bonus };
}

/* ------------------------------------------------------------------ */
/* Profit breakdown & parts deposit                                   */
/* ------------------------------------------------------------------ */

export function ticketProfitBreakdown(ticket) {
  const inv = invoiceBreakdown(ticket);
  const partCost = inv.parts;
  const labour = inv.labor;
  const payout = inv.total;
  const expectedProfit = payout - partCost;
  return { payout, partCost, labour, expectedProfit, inv };
}

export function collectDeposit(ticket) {
  const inv = invoiceBreakdown(ticket);
  const deposit = inv.parts;
  if (deposit <= 0) { ticket.deposit = 0; return 0; }
  state.cash += deposit;
  ticket.deposit = deposit;
  state.today.depositCollected = (state.today.depositCollected || 0) + deposit;
  state.totalEarned += deposit;
  return deposit;
}

/* ------------------------------------------------------------------ */
/* Diagnosis guess                                                    */
/* ------------------------------------------------------------------ */

export function makeGuessOptions(ticket) {
  const correct = ticket.faults[0].id;
  const deviceFaults = DEVICES[ticket.device].faults;
  const others = deviceFaults.filter((id) => id !== correct);
  const picked = [];
  // Pick up to 2 distinct wrong options
  for (let i = 0; i < 2 && others.length; i++) {
    const idx = Math.floor(Math.random() * others.length);
    picked.push(others[idx]);
    others.splice(idx, 1);
  }
  const options = [correct, ...picked];
  // Shuffle so correct isn't always first
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

export function applyGuess(ticket, guessId) {
  const correct = ticket.faults[0].id;
  const isCorrect = guessId === correct;
  ticket.guess = guessId;
  ticket.guessCorrect = isCorrect;
  if (isCorrect) {
    ticket.scanBonus = 5; // small tip bonus
    return { correct: true, scanDur: 1200, bonus: 5 };
  }
  // Wrong guess: lose a little time, but scan still completes
  return { correct: false, scanDur: 3000, bonus: 0 };
}

export function deliveryNumbers(ticket) {
  const inv = invoiceBreakdown(ticket);
  const avgQ = ticket.faults.reduce((s, f) => s + (f.quality || 0), 0) / Math.max(1, ticket.faults.length);
  const ratio = clamp(ticket.patience / ticket.patienceMax, 0, 1);
  const comfort = state.upgrades.comfort || 0;
  const rate = 0.03 + 0.025 * avgQ + 0.02 * comfort + ratio * 0.025;
  const tip = Math.max(2, Math.round(inv.total * rate));
  const goalBonus = (!state.today.goalClaimed && state.today.fixed + 1 >= GOAL_TARGET) ? GOAL_BONUS : 0;
  const repDelta = 0.03 + 0.02 * avgQ + (ratio > 0.3 ? 0.01 : -0.01);
  let tipReason = 'neat work';
  if (avgQ >= 2.6) tipReason = 'flawless work';
  else if (ratio > 0.55) tipReason = 'quick turnaround';
  else if (comfort > 0) tipReason = 'comfy lounge';
  const deposit = ticket.deposit || 0;
  const due = Math.max(0, inv.total + tip + goalBonus - deposit);
  return { inv, avgQ, ratio, tip, goalBonus, repDelta, tipReason, total: due, deposit, grossTotal: inv.total + tip + goalBonus };
}

export function applyFaultFix(ticket, faultId, result) {
  const def = FAULTS[faultId];
  const fault = ticket.faults.find((f) => f.id === faultId);
  if (!fault || fault.fixed) return null;
  fault.fixed = true;
  fault.quality = clamp(result.quality || 1, 1, 3);
  let boughtPart = null;
  if (def.part) {
    if ((state.parts[def.part] || 0) > 0) {
      state.parts[def.part]--;
    } else {
      const price = PARTS[def.part].price;
      state.cash -= price;
      state.today.spent += price;
      boughtPart = { part: def.part, price };
    }
  }
  return {
    remaining: ticket.faults.filter((f) => !f.fixed).length,
    allFixed: ticket.faults.every((f) => f.fixed),
    boughtPart, def,
  };
}

export function applyDelivery(ticket) {
  const nums = deliveryNumbers(ticket);
  const rankBefore = rankInfo(state.totalFixed).index;
  const repBefore = state.reputation;
  state.cash += nums.total;
  state.today.invoice += nums.inv.total;
  state.today.tips += nums.tip;
  state.today.bonus += nums.goalBonus;
  if (nums.goalBonus > 0) state.today.goalClaimed = true;
  state.today.fixed += 1;
  if (nums.avgQ >= 2.6) state.today.perfect += 1;
  state.totalFixed += 1;
  state.totalEarned += nums.grossTotal;
  state.totalTips += nums.tip;
  state.reputation = clamp(state.reputation + nums.repDelta, 1, 5);
  const rankAfter = rankInfo(state.totalFixed).index;
  // Story tracking
  const st = state.story || {};
  st.devicesFixed = (st.devicesFixed || []);
  if (!st.devicesFixed.includes(ticket.device)) st.devicesFixed.push(ticket.device);
  st.customersServed = (st.customersServed || 0) + 1;
  st.peakDayFixed = Math.max(st.peakDayFixed || 0, state.today.fixed);
  if (ticket.special) {
    st.specialCustomersServed = st.specialCustomersServed || [];
    if (!st.specialCustomersServed.includes(ticket.special)) st.specialCustomersServed.push(ticket.special);
  }
  const storyResult = processStory(state);
  for (const r of storyResult.rewards) {
    if (r.kind === 'cash') { state.cash += r.amount; state.totalEarned += r.amount; }
    else if (r.kind === 'part') { state.parts[r.part] = (state.parts[r.part] || 0) + r.n; }
  }
  state.queue = state.queue.filter((t) => t.id !== ticket.id);
  state.activeId = null;
  if (!state.closing) {
    state.activeId = state.queue[0]?.id || null;
    if (!state.activeId) {
      const wait = state.nextArrival > 1 ? state.nextArrival : 6;
      state.nextArrival = Math.min(wait, 5 + Math.random() * 3);
    }
  }
  return {
    ...nums, rankBefore, rankAfter, rankUp: rankAfter > rankBefore,
    topRankReached: rankBefore < RANKS.length - 1 && rankAfter >= RANKS.length - 1,
    rankName: RANKS[rankAfter].name,
    repBefore, repAfter: state.reputation, cashAfter: state.cash,
    special: ticket.special || null,
    story: { newlyCompleted: storyResult.newlyCompleted },
  };
}

export function buyPart(partId) {
  const info = PARTS[partId];
  if (!info || state.cash < info.price) return false;
  state.cash -= info.price;
  state.parts[partId] = (state.parts[partId] || 0) + 1;
  const st = state.story || {};
  st.partsBoughtTotal = (st.partsBoughtTotal || 0) + 1;
  return true;
}

export function sellPart(partId) {
  const info = PARTS[partId];
  if (!info) return false;
  const stock = state.parts[partId] || 0;
  if (stock <= 0) return false;
  const price = info.sellPrice || Math.round(info.price * 0.6);
  state.parts[partId] = stock - 1;
  state.cash += price;
  state.today.retailEarned = (state.today.retailEarned || 0) + price;
  return { part: partId, price, name: info.name };
}

/* ------------------------------------------------------------------ */
/* Retail — consoles                                                  */
/* ------------------------------------------------------------------ */

export function buyConsole(consoleId) {
  const info = CONSOLES[consoleId];
  if (!info || state.cash < info.price) return false;
  state.cash -= info.price;
  state.consoles[consoleId] = (state.consoles[consoleId] || 0) + 1;
  state.today.retailSpent = (state.today.retailSpent || 0) + info.price;
  return { id: consoleId, name: info.name, price: info.price };
}

export function sellConsole(consoleId) {
  const info = CONSOLES[consoleId];
  if (!info) return false;
  const stock = state.consoles[consoleId] || 0;
  if (stock <= 0) return false;
  const price = info.sellPrice;
  state.consoles[consoleId] = stock - 1;
  state.cash += price;
  state.today.retailEarned = (state.today.retailEarned || 0) + price;
  return { id: consoleId, name: info.name, price };
}

/* ------------------------------------------------------------------ */
/* Retail — games                                                     */
/* ------------------------------------------------------------------ */

export function buyGame(gameId) {
  const info = GAMES[gameId];
  if (!info || state.cash < info.price) return false;
  state.cash -= info.price;
  state.games[gameId] = (state.games[gameId] || 0) + 1;
  state.today.retailSpent = (state.today.retailSpent || 0) + info.price;
  return { id: gameId, name: info.name, price: info.price };
}

export function sellGame(gameId) {
  const info = GAMES[gameId];
  if (!info) return false;
  const stock = state.games[gameId] || 0;
  if (stock <= 0) return false;
  const price = info.sellPrice;
  state.games[gameId] = stock - 1;
  state.cash += price;
  state.today.retailEarned = (state.today.retailEarned || 0) + price;
  return { id: gameId, name: info.name, price };
}

export function buyUpgrade(key) {
  const up = UPGRADES[key];
  if (!up) return null;
  const lvl = state.upgrades[key] || 0;
  if (lvl >= up.maxLevel) return null;
  const cost = up.costs[lvl];
  if (state.cash < cost) return null;
  state.cash -= cost;
  state.upgrades[key] = lvl + 1;
  // Comfort & counter upgrades immediately help customers already waiting.
  let patienceBoost = 0;
  if (key === 'comfort') patienceBoost = 35;
  if (key === 'counter') patienceBoost = 18;
  if (patienceBoost) {
    for (const t of state.queue) { t.patienceMax += patienceBoost; t.patience += patienceBoost; }
  }
  return { key, up, level: lvl + 1, cost, patienceBoost };
}

/* ------------------------------------------------------------------ */
/* Staff & job offers                                                 */
/* ------------------------------------------------------------------ */
export function staffWagesTotal() {
  return (state.staff || []).reduce((sum, s) => sum + (STAFF_ROLES[s.roleId]?.wage || 0), 0);
}

export function staffSeatBonus() {
  return (state.staff || []).reduce((sum, s) => sum + (STAFF_ROLES[s.roleId]?.seats || 0), 0);
}

export function staffOutputTotal() {
  return (state.staff || []).reduce((acc, s) => {
    const out = STAFF_ROLES[s.roleId]?.output;
    if (!out) return acc;
    acc.jobs += out.jobs;
    acc.revenue += out.revenue;
    return acc;
  }, { jobs: 0, revenue: 0 });
}

// Staff only get through overflow jobs while the shop is actually busy:
// output scales with how many items you fixed today and maxes out at the daily goal.
export function staffOutputFor(fixed = 0) {
  const full = staffOutputTotal();
  const factor = clamp((fixed || 0) / GOAL_TARGET, 0, 1);
  const revenue = Math.round(full.revenue * factor);
  const jobs = revenue > 0 ? Math.min(full.jobs, Math.max(1, Math.ceil(full.jobs * factor))) : 0;
  return { jobs, revenue, fullJobs: full.jobs, fullRevenue: full.revenue };
}

export function generateJobOffers(count = 3) {
  const usedNames = new Set((state.staff || []).map((s) => s.name));
  const offers = [];
  let attempts = 0;
  while (offers.length < count && attempts < count * 12) {
    const offer = makeJobOffer(state.day * 1000 + state.nextOfferId * 13 + attempts * 101);
    attempts += 1;
    if (usedNames.has(offer.name)) continue;
    usedNames.add(offer.name);
    offer.id = 'offer-' + state.nextOfferId;
    state.nextOfferId += 1;
    offers.push(offer);
  }
  state.jobOffers = offers;
  return offers;
}

export function hireStaff(offerId) {
  const offer = (state.jobOffers || []).find((o) => o.id === offerId && o.available);
  if (!offer) return null;
  const role = STAFF_ROLES[offer.roleId];
  if (!role) return null;
  if (state.cash < role.cost) return { ok: false, reason: 'cash' };
  state.cash -= role.cost;
  if (!Array.isArray(state.staff)) state.staff = [];
  state.staff.push({
    id: 'staff-' + Date.now() + Math.floor(Math.random() * 1000),
    name: offer.name,
    roleId: offer.roleId,
    hiredDay: state.day,
    skill: role.skill,
  });
  offer.available = false;
  state.jobOffers = state.jobOffers.filter((o) => o.id !== offerId);
  saveState();
  return { ok: true, name: offer.name, role: role.name, cost: role.cost };
}

export function dismissStaff(staffId) {
  const idx = (state.staff || []).findIndex((s) => s.id === staffId);
  if (idx < 0) return null;
  const removed = state.staff.splice(idx, 1)[0];
  saveState();
  return removed;
}

export function removeExpired(ticket, wasActive) {
  state.queue = state.queue.filter((t) => t.id !== ticket.id);
  if (state.activeId === ticket.id) state.activeId = null;
  state.today.lost += 1;
  state.reputation = clamp(state.reputation - (wasActive ? 0.16 : 0.12), 1, 5);
  if (!state.closing && !state.activeId && state.queue.length) state.activeId = state.queue[0].id;
}

export function endDayState() {
  if (state.dayOver) return null;
  const t = state.today;
  const rent = 30 + state.day * 5;
  const wages = staffWagesTotal();
  const staffOutput = staffOutputFor(t.fixed);
  const rolled = state.queue.length;
  const cashBefore = state.cash;
  state.cash += staffOutput.revenue;
  state.totalEarned += staffOutput.revenue;
  state.cash -= rent + wages;
  // Story: a clean close (no walk-outs) unlocks the Quiet Day mission, and
  // any mission unlocked by closing time is scored right now rather than
  // waiting for the next delivery.
  const st = state.story || {};
  st.closedClean = t.lost === 0;
  const storyResult = processStory(state);
  let storyCash = 0;
  for (const r of storyResult.rewards) {
    if (r.kind === 'cash') { storyCash += r.amount; state.cash += r.amount; state.totalEarned += r.amount; }
    else if (r.kind === 'part') { state.parts[r.part] = (state.parts[r.part] || 0) + r.n; }
  }
  const earnedBeforeRent = t.invoice + t.tips + t.bonus + staffOutput.revenue + storyCash + (t.retailEarned || 0);
  const summary = {
    day: state.day, fixed: t.fixed, perfect: t.perfect, lost: t.lost, rolled,
    invoice: t.invoice, tips: t.tips, bonus: t.bonus, spent: t.spent, rent, wages, staffOutput,
    retailSpent: t.retailSpent || 0, retailEarned: t.retailEarned || 0, depositCollected: t.depositCollected || 0,
    storyCash, story: { newlyCompleted: storyResult.newlyCompleted },
    earned: earnedBeforeRent, net: earnedBeforeRent - t.spent - (t.retailSpent || 0) - rent - wages,
    cashBefore, cashAfter: state.cash,
    repStart: t.repStart, repEnd: state.reputation,
    goalMet: t.fixed >= GOAL_TARGET,
    rankStart: t.rankStart, rankAfter: rankInfo(state.totalFixed).index,
  };
  state.dayOver = true;
  state.lastSummary = summary;
  return summary;
}

export function advanceDayState() {
  state.day += 1;
  state.dayElapsed = 0;
  state.closing = false;
  state.dayOver = false;
  state.lastSummary = null;
  // Unfinished tickets from yesterday carry over with a fresh patience timer.
  const carry = (state.queue || []).map((t) => ({
    ...t,
    patienceMax: Number(t.patienceMax) || 180,
    patience: Number(t.patienceMax) || 180,
  }));
  state.queue = carry;
  state.activeId = null;
  state.today = freshToday();
  if (carry.length) {
    state.activeId = carry[0].id;
    state.nextArrival = 15 + Math.random() * 6;
  } else {
    seedDayStart();
  }
  generateJobOffers();
}
