// FIXWIRE — main controller: clock, input, rendering glue
import {
  DEVICES, FAULTS, PARTS, MORNING_LINES, RANKS,
  DAY_LENGTH, START_MINUTES, END_MINUTES, JOB_LISTING_FEE,
} from './data.js';
import { icon, logoMark } from './art.js';
import { playSfx, FX } from './audio.js';
import { launchMinigame } from './minigames.js';
import {
  SAVE_KEY, state, setState, newGameState, loadState, saveState, clearSave, seedDayStart,
  getActive, findTicket, seatCount, rankInfo, invoiceBreakdown, deliveryNumbers, money, fmtPatience,
  patPct, clamp, pick, makeTicket, nextArrivalDelay, applyFaultFix, applyDelivery, buyPart, sellPart,
  buyUpgrade, removeExpired, endDayState, advanceDayState, createCharacter, generateJobOffers, hireStaff, dismissStaff,
  buyConsole, sellConsole, buyGame, sellGame, applyGuess, collectDeposit, ticketProfitBreakdown,
  PART_ICON, ACTION_LABELS,
} from './core.js';
import * as M from './markup.js';

const qs = (s, r = document) => r.querySelector(s);
const el = {};
const ui = {
  busy: null, scanTicketId: null, scanStart: 0, scanDur: 2100,
  modal: null, confirmAction: null, shopTab: 'parts', saveAcc: 0, lastT: 0,
  activeTab: 'bench',
  create: { playerName: '', shopName: '', background: 'tinkerer', avatarSeed: 'Fix', gender: 'any' },
  tutorial: { step: 0, active: false },
};

function cacheEls() {
  for (const id of ['hudDay', 'hudClock', 'hudClockFill', 'hudCash', 'hudRepNum', 'hudRank', 'hudRankFill', 'hudRankNext', 'hudRepStars',
    'queueCount', 'queueList', 'queueFoot', 'stageDecor', 'neonSign', 'stageChip', 'deviceWrap', 'scanOverlay', 'idleCard', 'benchDock',
    'stageStamp', 'ticketScroll', 'ticketFoot', 'toastStack', 'modalRoot', 'minigameModal', 'btnShop', 'btnStaff', 'btnStory', 'btnHelp', 'btnSound',
    'tabBar', 'tabBench', 'tabQueue', 'tabTicket', 'benchPanel', 'queuePanel', 'ticketPanel']) el[id] = document.getElementById(id);
}

function initChrome() {
  qs('#brandMark').innerHTML = logoMark(44);
  qs('#hudClockIco').innerHTML = icon('clock');
  qs('#hudCashIco').innerHTML = icon('coin');
  qs('#btnShopIco').innerHTML = icon('shop');
  qs('#btnStaffIco').innerHTML = icon('user');
  qs('#btnHelpIco').innerHTML = icon('help');
  el.stageDecor.innerHTML = M.stageDecorSvg();
  qs('#tabBenchIco').innerHTML = icon('wrench');
  qs('#tabQueueIco').innerHTML = icon('clock');
  qs('#tabTicketIco').innerHTML = icon('ticket');
}

function applyBrand() {
  const shop = (state.meta?.shopName || 'Fixwire').trim() || 'Fixwire';
  const owner = (state.meta?.playerName || 'Rookie').trim() || 'Rookie';
  const bs = qs('#brandShop'); if (bs) bs.textContent = shop.toUpperCase();
  const bo = qs('#brandOwner'); if (bo) bo.textContent = `${owner} · ELECTRIC REPAIR CO.`;
  const nm = qs('.neon-main'); if (nm) nm.textContent = shop.toUpperCase().slice(0, 12);
  document.title = `${shop} — Electric Repair Co.`;
}

/* ------------------------------------------------------------------ */
/* Character creation                                                   */
/* ------------------------------------------------------------------ */
function openCreate() {
  ui.create = {
    playerName: state.meta?.playerName || '',
    shopName: state.meta?.shopName || 'Fixwire',
    background: state.meta?.background || 'tinkerer',
    avatarSeed: state.meta?.avatarSeed || 'Fix',
    gender: state.meta?.gender || 'any',
  };
  openModal(M.createMarkup(ui.create), 'create');
}

function captureCreateInputs() {
  const nameEl = qs('#createName'), shopEl = qs('#createShop');
  if (nameEl) ui.create.playerName = nameEl.value;
  if (shopEl) ui.create.shopName = shopEl.value;
}

function rerenderCreate() {
  captureCreateInputs();
  el.modalRoot.innerHTML = M.createMarkup(ui.create);
}

function finishCreate() {
  captureCreateInputs();
  const res = createCharacter(ui.create);
  closeModal(true);
  applyBrand();
  saveState();
  renderAll();
  playSfx('levelUp');
  startTutorial();
  const shop = state.meta.shopName || 'Fixwire';
  toast(`Welcome, ${state.meta.playerName}! ${shop} is officially open. Maya’s toaster is on the bench — run diagnostics to get started.`, 'gold', 'sparkle', 6000);
}

/* ------------------------------------------------------------------ */
/* Toasts                                                              */
/* ------------------------------------------------------------------ */
function toast(msg, tone = 'info', ico = 'info', ms = 3600) {
  const node = document.createElement('div');
  node.className = `toast toast-${tone}`;
  node.innerHTML = `<span class="toast-ico">${icon(ico)}</span><span class="toast-msg"></span><button class="toast-x" type="button" aria-label="Dismiss">${icon('close')}</button>`;
  qs('.toast-msg', node).textContent = msg;
  el.toastStack.appendChild(node);
  requestAnimationFrame(() => node.classList.add('is-in'));
  const kill = () => { node.classList.remove('is-in'); node.classList.add('is-out'); setTimeout(() => node.remove(), 280); };
  const timer = setTimeout(kill, ms);
  qs('.toast-x', node).addEventListener('click', () => { clearTimeout(timer); kill(); });
  while (el.toastStack.children.length > 4) el.toastStack.firstElementChild.remove();
}

/* ------------------------------------------------------------------ */
/* Render                                                              */
/* ------------------------------------------------------------------ */
function fmtClock(mins) {
  const h24 = Math.floor(mins / 60) % 24, m = mins % 60;
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

function renderHud() {
  el.hudDay.textContent = state.day;
  el.hudCash.textContent = money(state.cash);
  el.hudCash.classList.toggle('is-neg', state.cash < 0);
  const rk = rankInfo(state.totalFixed);
  el.hudRank.textContent = rk.name;
  el.hudRepNum.textContent = state.reputation.toFixed(1);
  el.hudRepStars.innerHTML = M.repStarsMarkup(state.reputation);
  el.hudRankFill.style.width = `${rk.progress * 100}%`;
  el.hudRankNext.textContent = rk.nextAt !== null ? `${state.totalFixed - rk.at}/${rk.nextAt - rk.at}` : 'MAX';
  el.hudRepStars.parentElement.title = rk.nextAt !== null ? `${rk.toNext} more repair${rk.toNext === 1 ? '' : 's'} to ${rk.nextName}` : 'Top rank reached';
  const soundOn = state.settings.sound !== false;
  qs('#btnSoundIco').innerHTML = icon(soundOn ? 'sound' : 'mute');
  el.btnSound.setAttribute('aria-label', soundOn ? 'Mute sound' : 'Enable sound');
  el.btnSound.classList.toggle('is-off', !soundOn);
  applyBrand();
}

function renderQueue() {
  el.queueCount.textContent = `${state.queue.length}/${seatCount()}`;
  const prevScroll = el.queueList.scrollTop;
  el.queueList.innerHTML = M.queueListMarkup();
  el.queueList.scrollTop = prevScroll;
  el.queueList.classList.toggle('is-closing', !!state.closing);
  el.queueFoot.innerHTML = M.queueFootMarkup();
}

function renderBench() {
  const t = getActive();
  const scanning = ui.busy === 'scan' && ui.scanTicketId === t?.id;
  if (t) {
    el.deviceWrap.innerHTML = M.deviceStageMarkup(t, scanning);
    el.deviceWrap.classList.remove('is-empty');
    el.idleCard.hidden = true; el.idleCard.innerHTML = '';
    el.benchDock.innerHTML = M.dockMarkup(t, scanning);
    el.benchDock.classList.remove('is-hidden');
    el.stageChip.className = `stage-chip ${scanning ? 'is-scanning' : 'is-live'} ${state.closing ? 'is-closing' : ''}`;
    el.stageChip.innerHTML = `<i></i><span>BENCH 01 · ${scanning ? 'DIAGNOSING' : state.closing ? 'LAST TICKET' : `TICKET No. ${t.no}`}</span>`;
    el.scanOverlay.className = `scan-overlay ${scanning ? 'is-on' : ''}`;
    el.scanOverlay.innerHTML = scanning ? M.scanOverlayMarkup() : '';
    el.stageStamp.hidden = false;
  } else {
    el.deviceWrap.innerHTML = ''; el.deviceWrap.classList.add('is-empty');
    el.idleCard.hidden = false; el.idleCard.innerHTML = M.idleCardMarkup();
    el.benchDock.innerHTML = ''; el.benchDock.classList.add('is-hidden');
    el.stageChip.className = 'stage-chip';
    el.stageChip.innerHTML = '<i></i><span>BENCH 01 · WAITING FOR A WALK-IN</span>';
    el.scanOverlay.className = 'scan-overlay'; el.scanOverlay.innerHTML = '';
    el.stageStamp.hidden = true;
  }
}

function renderTicket() {
  const t = getActive();
  el.ticketScroll.innerHTML = M.ticketScrollMarkup(t);
  el.ticketFoot.innerHTML = M.ticketFootMarkup(t);
  el.ticketFoot.hidden = !t;
}

/* ------------------------------------------------------------------ */
/* Bottom tab bar (phone layout)                                      */
/* ------------------------------------------------------------------ */

function setTab(tab) {
  ui.activeTab = tab;
  if (el.tabBench) el.tabBench.classList.toggle('is-active', tab === 'bench');
  if (el.tabQueue) el.tabQueue.classList.toggle('is-active', tab === 'queue');
  if (el.tabTicket) el.tabTicket.classList.toggle('is-active', tab === 'ticket');
  const bench = el.benchPanel; const queue = el.queuePanel; const ticket = el.ticketPanel;
  if (bench) bench.hidden = tab !== 'bench';
  if (queue) queue.hidden = tab !== 'queue';
  if (ticket) ticket.hidden = tab !== 'ticket';
  if (tab === 'bench') { renderBench(); renderTicket(); }
  else if (tab === 'queue') { renderQueue(); }
  else if (tab === 'ticket') { renderTicket(); }
  updateLiveDom();
}

function initTabs() {
  if (!el.tabBar) return;
  el.tabBench.addEventListener('click', () => setTab('bench'));
  el.tabQueue.addEventListener('click', () => setTab('queue'));
  el.tabTicket.addEventListener('click', () => setTab('ticket'));
  // Default to bench on phone
  if (window.innerWidth <= 640) setTab('bench');
}

/* ------------------------------------------------------------------ */
/* Guided first repair (tutorial)                                     */
/* ------------------------------------------------------------------ */

function startTutorial() {
  if (!state || !state.meta || state.meta.tutorial.completed) return;
  const firstEver = state.day === 1 && state.totalFixed === 0 && state.queue.length === 1;
  if (!firstEver) return;
  ui.tutorial.active = true;
  ui.tutorial.step = 0;
  renderTutorialOverlay();
}

function renderTutorialOverlay() {
  if (!ui.tutorial.active) { el.modalRoot.innerHTML = ''; return; }
  const step = ui.tutorial.step;
  const t = getActive();
  let highlight, title, body, skip;
  if (step === 0) {
    highlight = '[data-action="diagnose"]';
    title = 'Step 1: Diagnose';
    body = 'Run the scanner to uncover every hidden fault before you pick up a tool.';
  } else if (step === 1) {
    highlight = '[data-action="repair"]';
    title = 'Step 2: Repair';
    body = 'Pick a fault and play its mini-game to fix it.';
  } else if (step === 2) {
    highlight = '#dockPrimary';
    title = 'Step 3: Hand back & collect';
    body = 'All faults fixed. Hand the item back to get paid.';
  } else {
    ui.tutorial.active = false;
    ui.tutorial.completed = true;
    state.meta.tutorial.completed = true;
    ui.modal = null;
    saveState();
    renderTutorialOverlay();
    return;
  }
  skip = step < 2 ? `<button class="btn btn-ghost" type="button" data-tutorial-skip style="margin-top:10px">Skip tutorial</button>` : '';
  const html = `<div class="tutorial-overlay">
    <div class="tutorial-card">
      <div class="tutorial-head"><span class="tutorial-step">Step ${step + 1} of 3</span>${skip}</div>
      <h3>${title}</h3>
      <p>${body}</p>
      <button class="btn btn-primary btn-lg" type="button" data-tutorial-next>Got it</button>
    </div>
  </div>`;
  el.modalRoot.innerHTML = html;
  document.body.classList.add('modal-open');
  ui.modal = 'tutorial';
}

function advanceTutorial() {
  if (!ui.tutorial.active) return;
  ui.tutorial.step += 1;
  if (ui.tutorial.step >= 3) {
    ui.tutorial.completed = true;
    state.meta.tutorial.completed = true;
    ui.modal = null;
    saveState();
  }
  renderTutorialOverlay();
}

function bindTutorialEvents() {
  el.modalRoot.addEventListener('click', (e) => {
    if (ui.modal !== 'tutorial') return;
    if (e.target.closest('[data-tutorial-next]')) { advanceTutorial(); return; }
    if (e.target.closest('[data-tutorial-skip]')) {
      ui.tutorial.active = false;
      ui.tutorial.completed = true;
      state.meta.tutorial.completed = true;
      ui.modal = null;
      saveState();
      renderTutorialOverlay();
      return;
    }
  });
}

function renderAll() {
  renderHud(); renderQueue(); renderBench(); renderTicket(); updateLiveDom();
}

function updateLiveDom() {
  const frac = clamp(state.dayElapsed / DAY_LENGTH, 0, 1);
  const mins = Math.floor(START_MINUTES + (END_MINUTES - START_MINUTES) * frac);
  const txt = fmtClock(mins);
  if (el.hudClock.textContent !== txt) el.hudClock.textContent = txt;
  el.hudClockFill.style.width = `${frac * 100}%`;
  el.hudClockFill.classList.toggle('is-closing', !!state.closing);
  el.hudDay.closest('.hud-day').classList.toggle('is-closing', !!state.closing);
  document.querySelectorAll('[data-pat-bar]').forEach((bar) => {
    const t = findTicket(bar.dataset.patBar); if (!t) return;
    const pct = patPct(t);
    bar.style.width = `${pct}%`;
    bar.parentElement?.classList.toggle('is-low', pct < 24);
    bar.closest('.ticket-card')?.classList.toggle('is-urgent', pct < 24);
  });
  document.querySelectorAll('[data-pat-text]').forEach((x) => {
    const t = findTicket(x.dataset.patText); if (t) x.textContent = fmtPatience(t.patience);
  });
  const arrTxt = state.closing || state.dayOver ? '—' : state.nextArrival > 0 ? `in ${Math.max(1, Math.ceil(state.nextArrival))}s` : 'any second now';
  document.querySelectorAll('[data-arrival]').forEach((x) => { if (x.textContent !== arrTxt) x.textContent = arrTxt; });
  const thPat = qs('.th-pat'), act = getActive();
  if (thPat && act) thPat.classList.toggle('is-low', patPct(act) < 24);
}

/* ------------------------------------------------------------------ */
/* Modal helpers                                                       */
/* ------------------------------------------------------------------ */
function openModal(html, kind) {
  ui.modal = kind; ui.confirmAction = null;
  el.modalRoot.innerHTML = html;
  document.body.classList.add('modal-open');
}
function closeModal(silent = false) {
  el.modalRoot.innerHTML = '';
  ui.modal = null; ui.confirmAction = null;
  document.body.classList.remove('modal-open');
  if (!silent) { /* callers play their own sound */ }
}
function openConfirm({ title, text, confirmLabel, iconName = 'clock', onConfirm }) {
  openModal(M.confirmMarkup({ title, text, confirmLabel, iconName }), 'confirm');
  ui.confirmAction = onConfirm;
}

function openShop(tab = 'parts') {
  if (state.dayOver) return;
  if (ui.busy === 'scan') { toast('Hold that thought — diagnostics are still running.', 'info', 'scan'); return; }
  ui.shopTab = tab;
  openModal(M.shopMarkup(tab), 'shop');
  playSfx('click');
  if (tab === 'upgrades') {
    const sc = qs('#shopScroll'); // upgrades tab starts scrolled to top
    if (sc) sc.scrollTop = 0;
  }
}
function rerenderShop(keepScroll = false) {
  const sc = qs('#shopScroll');
  const top = keepScroll && sc ? sc.scrollTop : 0;
  el.modalRoot.innerHTML = M.shopMarkup(ui.shopTab);
  const sc2 = qs('#shopScroll');
  if (sc2) sc2.scrollTop = top;
}
function openStaff() {
  if (state.dayOver) return;
  if (ui.busy === 'scan') { toast('Hold that thought — diagnostics are still running.', 'info', 'scan'); return; }
  openModal(M.staffMarkup(), 'staff');
  playSfx('click');
}
function rerenderStaff() {
  el.modalRoot.innerHTML = M.staffMarkup();
}
function openStory() {
  if (state.dayOver) return;
  openModal(M.storyMarkup(), 'story');
  playSfx('click');
}
function openHelp() {
  if (state.dayOver) return;
  if (ui.busy === 'scan') { toast('Hold that thought — diagnostics are still running.', 'info', 'scan'); return; }
  openModal(M.helpMarkup(), 'help');
  playSfx('click');
}
function rerenderHelp() {
  const sc = qs('.help-scroll');
  const top = sc ? sc.scrollTop : 0;
  el.modalRoot.innerHTML = M.helpMarkup();
  const sc2 = qs('.help-scroll');
  if (sc2) sc2.scrollTop = top;
}
function toggleSound() {
  state.settings.sound = !(state.settings.sound !== false);
  window.__fixwireSound = state.settings.sound;
  if (state.settings.sound) { FX.unlock(); playSfx('click'); }
  saveState(); renderHud();
  const hb = el.modalRoot.querySelector('[data-help-action="sound"]');
  if (hb) hb.innerHTML = `${icon(state.settings.sound ? 'sound' : 'mute')} Sound: ${state.settings.sound ? 'On' : 'Off'}`;
}

/* ------------------------------------------------------------------ */
/* Timing                                                              */
/* ------------------------------------------------------------------ */
function isPaused() {
  return !!ui.modal || document.body.classList.contains('mg-open') || document.body.classList.contains('modal-open') || !!state.dayOver || document.hidden;
}

function tick(dt) {
  if (state.dayOver) return;
  let dirty = false;
  if (state.closing) {
    const active = getActive();
    if (!active) { endDay(); return; }
    active.patience -= dt * 0.85;
    if (active.patience <= 0) {
      removeExpired(active, true);
      toast(`${active.customer.name} gave up waiting and left.`, 'bad', 'walk');
      playSfx('fail');
      endDay();
    }
    return;
  }
  state.dayElapsed += dt;
  const expired = [];
  for (const t of state.queue) {
    const rate = t.id === state.activeId ? 0.85 : 1;
    t.patience -= dt * rate;
    if (t.patience <= 0) expired.push(t);
  }
  for (const t of expired) {
    const wasActive = t.id === state.activeId;
    removeExpired(t, wasActive);
    toast(`${t.customer.name} ran out of patience and left with their ${DEVICES[t.device].name.toLowerCase()}.`, 'bad', 'walk');
    playSfx('fail');
    dirty = true;
  }
  if (state.dayElapsed < DAY_LENGTH) {
    state.nextArrival -= dt;
    if (state.nextArrival <= 0) {
      if (state.queue.length < seatCount()) {
        const t = makeTicket();
        state.queue.push(t);
        if (!state.activeId) state.activeId = t.id;
        state.nextArrival = nextArrivalDelay();
        toast(`New walk-in · ${t.customer.name} with a ${DEVICES[t.device].name.toLowerCase()}.`, 'info', 'walk', 3000);
        playSfx('arrive');
        dirty = true;
      } else {
        state.nextArrival = 4 + Math.random() * 3;
      }
    }
  }
  if (state.dayElapsed >= DAY_LENGTH) {
    state.dayElapsed = DAY_LENGTH;
    if (getActive()) {
      state.closing = true;
      toast('6:00 PM — closing time! Finish the ticket on the bench.', 'gold', 'clock', 4600);
      playSfx('arrive');
      dirty = true;
    } else { endDay(); return; }
  }
  if (dirty) { saveState(); renderAll(); }
}

function endDay() {
  if (state.dayOver) return;
  closeModal(true);
  if (ui.busy === 'scan') { ui.busy = null; ui.scanTicketId = null; }
  const summary = endDayState();
  saveState();
  renderAll();
  if (summary) {
    openModal(M.summaryMarkup(summary), 'summary');
    playSfx('arrive');
  }
}

function maybeShowFinale() {
  if (state.dayOver || ui.modal || state.meta.ownerCelebrated) return;
  if (rankInfo(state.totalFixed).index < RANKS.length - 1) return;
  state.meta.ownerCelebrated = true;
  saveState();
  openModal(M.finaleMarkup(), 'finale');
  playSfx('levelUp');
}

function advanceDay() {
  closeModal(true);
  const carried = state.queue.length;
  advanceDayState();
  saveState();
  renderAll();
  playSfx('arrive');
  const msg = carried
    ? `Day ${state.day} · ${carried} ticket${carried === 1 ? '' : 's'} rolled over from yesterday with a fresh patience timer.`
    : `Day ${state.day} · ${pick(MORNING_LINES)}`;
  toast(msg, 'gold', 'sparkle', 4200);
  maybeShowFinale();
}

function loop(now) {
  const dt = Math.min(0.1, Math.max(0, (now - ui.lastT) / 1000)); ui.lastT = now;
  if (ui.busy === 'scan') updateScan(now);
  else if (!isPaused()) tick(dt);
  updateLiveDom();
  ui.saveAcc += dt;
  if (ui.saveAcc > 3) { ui.saveAcc = 0; if (!state.dayOver) saveState(); }
  requestAnimationFrame(loop);
}

/* ------------------------------------------------------------------ */
/* Diagnostics                                                         */
/* ------------------------------------------------------------------ */
function runDiagnostics(t) {
  if (!t || t.revealed || ui.busy || ui.modal || state.dayOver) return;
  if (t.id !== state.activeId) return;
  // If a guess was made, apply it to adjust scan duration
  let scanDur = ui.scanDur;
  let scanBonus = 0;
  if (t.guess !== null && t.guessCorrect !== null) {
    const guessResult = { correct: t.guessCorrect, scanDur: t.guessCorrect ? 1200 : 3000, bonus: t.guessCorrect ? 5 : 0 };
    scanDur = guessResult.scanDur;
    scanBonus = guessResult.bonus;
  }
  ui.busy = 'scan'; ui.scanTicketId = t.id; ui.scanStart = performance.now(); ui.scanDur = scanDur;
  ui.scanBonus = scanBonus;
  playSfx('scanStart');
  renderBench(); updateLiveDom();
}

function updateScan(now) {
  const t = findTicket(ui.scanTicketId) || getActive();
  if (!t) { ui.busy = null; ui.scanTicketId = null; renderAll(); return; }
  const p = clamp((now - ui.scanStart) / ui.scanDur, 0, 1);
  const pctEl = qs('#scanPct'); if (pctEl) pctEl.textContent = `${Math.round(p * 100)}%`;
  const fill = qs('#scanFill'); if (fill) fill.style.width = `${p * 100}%`;
  const stepTxt = qs('#scanStep');
  if (stepTxt) stepTxt.textContent = p < 0.34 ? 'Mapping the board…' : p < 0.68 ? 'Reading resistance & power rails…' : 'Checking sensors and firmware…';
  document.querySelectorAll('[data-scan-step]').forEach((s) => {
    const i = Number(s.dataset.scanStep);
    s.classList.toggle('is-on', p >= [0.02, 0.36, 0.7][i]);
  });
  if (p >= 1) {
    t.revealed = true;
    // Collect parts deposit upfront — prevents cash softlock
    const deposit = collectDeposit ? collectDeposit(t) : 0;
    if (ui.scanBonus) { t.scanBonus = ui.scanBonus; }
    ui.busy = null; ui.scanTicketId = null; ui.scanDur = 2100; ui.scanBonus = 0;
    playSfx('scanDone');
    const depMsg = deposit > 0 ? ` Deposit ${money(deposit)} collected upfront.` : '';
    toast(`Diagnosis complete — ${t.faults.length} fault${t.faults.length === 1 ? '' : 's'} found on the ${t.model}.${depMsg}`, 'good', 'scan');
    saveState(); renderAll();
    // Start tutorial step 2 after diagnosis
    if (ui.tutorial.active && ui.tutorial.step === 1) { ui.tutorial.step = 2; startTutorial(); }
  }
}

/* ------------------------------------------------------------------ */
/* Repairs & delivery                                                  */
/* ------------------------------------------------------------------ */
function primaryAction() {
  const t = getActive();
  if (!t || ui.busy || ui.modal || state.dayOver) return;
  if (!t.revealed) {
    if (t.guess === null) return runDiagnostics(t);
    return runDiagnostics(t);
  }
  const next = t.faults.find((f) => !f.fixed);
  if (next) return startRepair(t, next.id);
  handBack(t);
}

function startRepair(t, faultId) {
  if (!t || !t.revealed || ui.busy || ui.modal || state.dayOver) return;
  if (document.body.classList.contains('mg-open')) return;
  const fault = t.faults.find((f) => f.id === faultId);
  if (!fault || fault.fixed) return;
  const def = FAULTS[faultId];
  if (def.part) {
    const stock = state.parts[def.part] || 0, price = PARTS[def.part].price;
    if (stock <= 0 && state.cash < price) {
      toast(`Not enough cash for a ${PARTS[def.part].name} (${money(price)}). Deliver a repair first!`, 'bad', 'cart', 4200);
      playSfx('error'); return;
    }
  }
  playSfx('click');
  launchMinigame({
    def, faultId, deviceLabel: DEVICES[t.device].name, model: t.model, ticketNo: `No. ${t.no}`,
    toolsLevel: state.upgrades.tools || 0,
    onFixed: (res) => {
      const info = applyFaultFix(t, faultId, res);
      if (!info) {
        return {
          remaining: t.faults.filter((f) => !f.fixed).length,
          allFixed: t.faults.every((f) => f.fixed),
          boughtPart: null, def: FAULTS[faultId],
        };
      }
      saveState(); renderAll();
      if (info.boughtPart) toast(`${PARTS[info.boughtPart.part].name} bought at cost for ${money(info.boughtPart.price)}.`, 'info', 'cart');
      return info;
    },
    onDone: () => {
      saveState(); renderAll();
      const a = getActive();
      if (a && a.revealed && a.faults.every((f) => f.fixed)) toast('All faults fixed — hand it back at the dock to collect!', 'good', 'coin', 3200);
    },
  });
}

function handBack(t) {
  if (!t || !t.faults.every((f) => f.fixed)) return;
  const nums = deliveryNumbers(t);
  openModal(M.deliveryMarkup(t, nums), 'delivery');
  playSfx('select');
}

function completeDelivery(t) {
  if (!t) return;
  const wasClosing = state.closing;
  const nums = applyDelivery(t);
  closeModal(true);
  saveState();
  renderAll();
  playSfx('cash');
  toast(`+${money(nums.total)} collected · ${t.customer.name} is stoked!`, 'good', 'coin', 3800);
  for (const m of (nums.story?.newlyCompleted || [])) {
    setTimeout(() => {
      toast(`${m.title} · ${m.completeText}`, 'gold', 'sparkle', 5000);
    }, 700);
  }
  if (nums.goalBonus > 0) setTimeout(() => toast(`Daily goal complete! ${money(nums.goalBonus)} bonus added.`, 'gold', 'target', 4200), 420);
  if (nums.rankUp) setTimeout(() => { playSfx('levelUp'); toast(`Rank up! You’re now a ${nums.rankName}.`, 'gold', 'sparkle', 4600); }, 650);
  if (wasClosing) endDay();
  else if (nums.topRankReached) setTimeout(maybeShowFinale, 900);
}

function requestCloseEarly() {
  if (state.dayOver) return;
  if (ui.busy === 'scan') { toast('Let the diagnostic finish first.', 'info', 'scan'); return; }
  const n = state.queue.length;
  openConfirm({
    title: 'Close up early?',
    text: n ? `${n} open ticket${n === 1 ? '' : 's'} will roll over to tomorrow with a fresh patience timer. You’ll still pay today’s rent and wages and see the shift report.` : 'Nothing is on the bench. Close the shutters, pay rent and see today’s shift report?',
    confirmLabel: 'Close shop for today', iconName: 'clock',
    onConfirm: () => endDay(),
  });
}

/* ------------------------------------------------------------------ */
/* Selection & events                                                  */
/* ------------------------------------------------------------------ */
function selectTicket(id) {
  if (ui.busy || ui.modal || state.dayOver) return;
  if (state.closing) { toast('It’s closing time — wrap up the ticket on the bench.', 'info', 'clock'); return; }
  const t = findTicket(id); if (!t || state.activeId === id) return;
  state.activeId = id;
  playSfx('select'); saveState(); renderAll();
}

function handleIdleAction(e) {
  const b = e.target.closest('[data-idle-action]'); if (!b) return;
  if (b.dataset.idleAction === 'shop') openShop('parts');
  else if (b.dataset.idleAction === 'help') openHelp();
}

function onModalClick(e) {
  const bgBtn = e.target.closest('[data-bg]');
  if (bgBtn) {
    captureCreateInputs();
    ui.create.background = bgBtn.dataset.bg;
    rerenderCreate(); playSfx('click'); return;
  }
  const seedBtn = e.target.closest('[data-seed]');
  if (seedBtn) {
    captureCreateInputs();
    ui.create.avatarSeed = seedBtn.dataset.seed;
    rerenderCreate(); playSfx('click'); return;
  }
  const genderBtn = e.target.closest('[data-gender]');
  if (genderBtn) {
    captureCreateInputs();
    ui.create.gender = genderBtn.dataset.gender;
    rerenderCreate(); playSfx('click'); return;
  }
  if (e.target.closest('[data-create-go]')) { finishCreate(); return; }
  const closeEl = e.target.closest('[data-close]');
  if (closeEl) { closeModal(); playSfx('close'); return; }
  const cancel = e.target.closest('[data-confirm-cancel]');
  if (cancel) { closeModal(); playSfx('close'); return; }
  const ok = e.target.closest('[data-confirm-ok]');
  if (ok) { const fn = ui.confirmAction; closeModal(true); playSfx('click'); if (fn) fn(); return; }
  const tab = e.target.closest('[data-shop-tab]');
  if (tab) { ui.shopTab = tab.dataset.shopTab; rerenderShop(false); playSfx('click'); return; }
  const bp = e.target.closest('[data-buy-part]');
  if (bp) {
    const id = bp.dataset.buyPart;
    if (buyPart(id)) {
      playSfx('pop');
      toast(`${PARTS[id].name} added to the shelf.`, 'good', PART_ICON[id], 2200);
      saveState(); renderHud(); renderQueue(); renderTicket(); updateLiveDom(); rerenderShop(true);
    }
    return;
  }
  const sp = e.target.closest('[data-sell-part]');
  if (sp) {
    const id = sp.dataset.sellPart;
    const res = sellPart(id);
    if (res) {
      playSfx('pop');
      toast(`Sold ${res.name} for ${money(res.price)}.`, 'good', PART_ICON[id], 2200);
      saveState(); renderHud(); renderQueue(); renderTicket(); updateLiveDom(); rerenderShop(true);
    }
    return;
  }
  const bc = e.target.closest('[data-buy-console]');
  if (bc) {
    const id = bc.dataset.buyConsole;
    const res = buyConsole(id);
    if (res) {
      playSfx('pop');
      toast(`${res.name} added to stock.`, 'good', 'console', 2200);
      saveState(); renderHud(); rerenderShop(true);
    }
    return;
  }
  const sc = e.target.closest('[data-sell-console]');
  if (sc) {
    const id = sc.dataset.sellConsole;
    const res = sellConsole(id);
    if (res) {
      playSfx('pop');
      toast(`Sold ${res.name} for ${money(res.price)}.`, 'good', 'console', 2200);
      saveState(); renderHud(); rerenderShop(true);
    }
    return;
  }
  const bg = e.target.closest('[data-buy-game]');
  if (bg) {
    const id = bg.dataset.buyGame;
    const res = buyGame(id);
    if (res) {
      playSfx('pop');
      toast(`${res.name} added to stock.`, 'good', 'cartridge', 2200);
      saveState(); renderHud(); rerenderShop(true);
    }
    return;
  }
  const sg = e.target.closest('[data-sell-game]');
  if (sg) {
    const id = sg.dataset.sellGame;
    const res = sellGame(id);
    if (res) {
      playSfx('pop');
      toast(`Sold ${res.name} for ${money(res.price)}.`, 'good', 'cartridge', 2200);
      saveState(); renderHud(); rerenderShop(true);
    }
    return;
  }
  const bu = e.target.closest('[data-buy-upgrade]');
  if (bu) {
    const res = buyUpgrade(bu.dataset.buyUpgrade);
    if (res) {
      playSfx('levelUp');
      toast(`${res.up.name} upgraded to Lv ${res.level}!`, 'gold', 'sparkle', 3600);
      saveState(); renderHud(); renderQueue(); renderTicket(); updateLiveDom(); rerenderShop(true);
    }
    return;
  }
  const ha = e.target.closest('[data-help-action]');
  if (ha) {
    const act = ha.dataset.helpAction;
    if (act === 'sound') { toggleSound(); return; }
    if (act === 'close') { requestCloseEarly(); return; }
    if (act === 'reset') {
      openConfirm({
        title: 'Start a fresh save?', iconName: 'rotate', confirmLabel: 'Erase save & restart',
        text: 'This wipes your shop, cash, parts, upgrades, rank and every ticket. There is no undo.',
        onConfirm: () => { clearSave(); location.reload(); },
      });
    }
    return;
  }
  const hire = e.target.closest('[data-hire]');
  if (hire) {
    const res = hireStaff(hire.dataset.hire);
    if (res?.ok) {
      playSfx('levelUp');
      toast(`Hired ${res.name} as a ${res.role}!`, 'good', 'user', 3600);
    } else if (res && res.reason === 'cash') {
      playSfx('error');
      toast('Not enough cash to hire this candidate.', 'bad', 'coin', 3600);
    }
    renderHud(); renderQueue(); rerenderStaff(); return;
  }
  const dismiss = e.target.closest('[data-dismiss]');
  if (dismiss) {
    const removed = dismissStaff(dismiss.dataset.dismiss);
    if (removed) {
      playSfx('close');
      toast(`${removed.name} left the shop.`, 'info', 'walk', 3000);
    }
    renderHud(); renderQueue(); rerenderStaff(); return;
  }
  const post = e.target.closest('[data-post-listing]');
  if (post) {
    if (state.cash < JOB_LISTING_FEE) { playSfx('error'); toast('Not enough cash to post a listing.', 'bad', 'coin', 3000); return; }
    state.cash -= JOB_LISTING_FEE;
    const offers = generateJobOffers(4);
    saveState(); renderHud(); renderQueue();
    playSfx('click');
    toast(`Posted a listing — ${offers.length} new offers on the board.`, 'good', 'sparkle', 3000);
    rerenderStaff(); return;
  }
  const collect = e.target.closest('[data-collect]');
  if (collect) { const t = findTicket(collect.dataset.collect); if (t) completeDelivery(t); return; }
  if (e.target.closest('#btnNextDay')) { advanceDay(); return; }
}

function bindEvents() {
  el.queueList.addEventListener('click', (e) => { const c = e.target.closest('[data-ticket]'); if (c) selectTicket(c.dataset.ticket); });
  el.queueList.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const c = e.target.closest('[data-ticket]'); if (c) { e.preventDefault(); selectTicket(c.dataset.ticket); }
  });
  el.queueFoot.addEventListener('click', (e) => { if (e.target.closest('#btnCloseEarly')) requestCloseEarly(); });
  el.benchDock.addEventListener('click', (e) => { if (e.target.closest('[data-action="primary"]')) primaryAction(); });
  el.idleCard.addEventListener('click', handleIdleAction);
  el.ticketScroll.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    const guessBtn = e.target.closest('[data-guess]');
    const t = getActive();
    if (guessBtn && t) {
      const fid = guessBtn.dataset.guess;
      const guessResult = applyGuess ? applyGuess(t, fid) : null;
      if (guessResult) {
        playSfx('select');
        toast(guessResult.correct ? 'Good guess — scan will be faster!' : 'Wrong guess — scan takes a bit longer.', guessResult.correct ? 'good' : 'info', guessResult.correct ? 'target' : 'alert', 2500);
        saveState(); renderAll();
      }
      return;
    }
    if (btn && t) {
      if (btn.dataset.action === 'repair') startRepair(t, btn.dataset.fault);
      else if (btn.dataset.action === 'diagnose') runDiagnostics(t);
      return;
    }
    handleIdleAction(e);
  });
  el.btnShop.addEventListener('click', () => openShop('parts'));
  el.btnStaff.addEventListener('click', () => openStaff());
  el.btnStory.addEventListener('click', () => openStory());
  el.btnHelp.addEventListener('click', openHelp);
  el.btnSound.addEventListener('click', toggleSound);
  el.modalRoot.addEventListener('click', onModalClick);
  window.addEventListener('pointerdown', () => FX.unlock(), { once: true });
  bindTutorialEvents();
  window.addEventListener('keydown', (e) => {
    if (ui.modal === 'create' && e.key === 'Enter') {
      const t = e.target;
      if (t && (t.id === 'createName' || t.id === 'createShop')) { e.preventDefault(); finishCreate(); }
      return;
    }
    if (e.key !== 'Escape') return;
    if (document.body.classList.contains('mg-open')) return;
    if (ui.modal === 'shop' || ui.modal === 'help' || ui.modal === 'confirm' || ui.modal === 'staff' || ui.modal === 'finale' || ui.modal === 'story') { closeModal(); playSfx('close'); }
  });
  window.addEventListener('beforeunload', () => { if (state && !state.dayOver) saveState(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state && !state.dayOver) saveState(); });
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */
function init() {
  cacheEls();
  initChrome();
  let hadSave = false;
  try { hadSave = !!localStorage.getItem(SAVE_KEY); } catch { /* noop */ }
  const loaded = loadState();
  let needCreate = false;
  if (loaded) {
    setState(loaded);
    // Saves from before the staff board existed have no offers yet.
    if (!state.jobOffers.length && state.nextOfferId === 1001) {
      generateJobOffers();
      saveState();
    }
  } else {
    setState(newGameState());
    seedDayStart();
    generateJobOffers();
    saveState();
    needCreate = true;
  }
  window.__fixwireSound = state.settings.sound !== false;
  bindEvents();
  initTabs();
  renderAll();
  if (state.dayOver && state.lastSummary) {
    openModal(M.summaryMarkup(state.lastSummary), 'summary');
  } else if (needCreate || !state.meta.created) {
    openCreate();
  } else {
    // Saves that reached the top rank before the finale existed still get their celebration.
    maybeShowFinale();
    if (!hadSave) {
      setTimeout(() => toast('Welcome to Fixwire! Maya’s toaster is on the bench — run diagnostics to get started.', 'gold', 'sparkle', 5600), 500);
      state.meta.greeted = true; saveState();
    }
  }
  ui.lastT = performance.now();
  requestAnimationFrame(loop);
}

init();
