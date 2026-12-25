/* Metro Mogul — a cozy single-page city tycoon. No dependencies, no build step. */
(() => {
  'use strict';

  /* =====================================================================
     Data & constants
     ===================================================================== */
  const KEY = 'metro-mogul-v2';
  const OLD_KEY = 'metro-mogul-v1';
  const BIZ_ORDER = ['cafe', 'hotel', 'shop', 'arena'];
  const BIZ = {
    cafe: {
      name: 'Corner Café', district: 'Riverside', emoji: '☕',
      income: 18, cost: 160, growth: 1.62, unlock: 0, max: 10,
      blurb: 'Coffee and pastries for the morning crowd.',
      c1: '#f3b47a', c2: '#dc8552', shadow: 'rgba(220,133,82,.32)'
    },
    hotel: {
      name: 'Grand Hotel', district: 'Greenpark', emoji: '🏨',
      income: 42, cost: 340, growth: 1.66, unlock: 0, max: 10,
      blurb: 'Beds for weekend explorers, busy all year round.',
      c1: '#7fb2ec', c2: '#4d7fc4', shadow: 'rgba(77,127,196,.32)'
    },
    shop: {
      name: 'Boutique', district: 'Old Town', emoji: '🛍️',
      income: 150, cost: 1100, growth: 1.70, unlock: 4200, max: 10,
      blurb: 'Designer racks and big-spender foot traffic.',
      c1: '#7fd0bb', c2: '#46a18c', shadow: 'rgba(70,161,140,.32)'
    },
    arena: {
      name: 'Music Hall', district: 'Riverside', emoji: '🎭',
      income: 520, cost: 4200, growth: 1.74, unlock: 16000, max: 10,
      blurb: 'Sold-out shows light up the city after dark.',
      c1: '#d58a99', c2: '#a85a6c', shadow: 'rgba(168,90,108,.32)'
    }
  };

  const BIZ_COLORS = {
    cafe:   { wallTop: '#f3b47a', wallBot: '#d77a47', accent: '#ff8a5c' },
    hotel:  { wallTop: '#78a9e4', wallBot: '#4677bd', accent: '#ff7a62' },
    shop:   { wallTop: '#75cab5', wallBot: '#3f9783', accent: '#f07f95' },
    arena:  { wallTop: '#bf7385', wallBot: '#8e4a60', accent: '#ffd166' }
  };
  const GOAL_IDS = ['firstTip', 'firstUpgrade', 'tourists250', 'unlockShop', 'level3', 'income500', 'arenaOpen', 'allLv5'];

  const PROJECTS = [
    {
      id: 'marketing', name: 'Marketing Blitz', icon: '📣', max: 5,
      c1: '#ffe5bf', c2: '#ffc97a',
      desc: 'Bold posters and billboards get every business noticed.',
      cost: lv => ({ cash: Math.round(600 * Math.pow(1.9, lv)), tourists: Math.round(60 * Math.pow(1.7, lv)) }),
      effect(lv, maxed) {
        const now = lv * 20, next = (lv + 1) * 20;
        if (maxed) return `Cash income <b>+${now}%</b> — fully boosted`;
        return lv === 0
          ? `Next: <b>+${next}%</b> cash income from all businesses`
          : `Now <b>+${now}%</b> → next <b>+${next}%</b> cash income`;
      }
    },
    {
      id: 'transit', name: 'Tour Bus Fleet', icon: '🚌', max: 5,
      c1: '#fff0ba', c2: '#ffd766',
      desc: 'Hop-on hop-off buses bring more visitors to your doors.',
      cost: lv => ({ cash: Math.round(900 * Math.pow(1.85, lv)), tourists: 0 }),
      effect(lv, maxed) {
        const now = lv * 25, next = (lv + 1) * 25;
        if (maxed) return `Tourist visits <b>+${now}%</b> — fully boosted`;
        return lv === 0
          ? `Next: <b>+${next}%</b> tourist visits`
          : `Now <b>+${now}%</b> → next <b>+${next}%</b> tourist visits`;
      }
    },
    {
      id: 'nightmarket', name: 'Night Market', icon: '🏮', max: 5,
      c1: '#ffe0d8', c2: '#ffb5aa',
      desc: 'Lantern-lit stalls make every guest tip more generous.',
      cost: lv => ({ cash: 0, tourists: Math.round(80 * Math.pow(1.75, lv)) }),
      effect(lv, maxed) {
        const tipNow = lv * 15, tipNext = (lv + 1) * 15;
        const fNow = lv * 12, fNext = (lv + 1) *12;
        if (maxed) return `Tips <b>+${tipNow}%</b> · bubble rate <b>+${fNow}%</b> — maxed`;
        return lv === 0
          ? `Next: <b>+${tipNext}%</b> tip value & <b>+${fNext}%</b> bubble rate`
          : `Tips <b>+${tipNow}%→+${tipNext}%</b> · bubbles +${fNow}%→+${fNext}%`;
      }
    }
  ];

  /* =====================================================================
     Tiny helpers
     ===================================================================== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  const rand = (a, b) => a + Math.random() * (b - a);

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }
  function compact(n) {
    n = Math.floor(Math.max(0, n) + 1e-7);
    if (n < 1000) return String(n);
    if (n < 1e6) return n.toLocaleString('en-US');
    const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']];
    for (const [v, u] of units) {
      if (n >= v) {
        const x = n / v;
        let s = x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2);
        s = s.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
        return s + u;
      }
    }
    return String(n);
  }
  function money(n) { return '$' + compact(n); }
  function rateNum(n) {
    if (n >= 1e6) return compact(n);
    return (Math.round(n * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 });
  }
  function rewardText(r) {
    const parts = [];
    if (r.cash) parts.push(money(r.cash));
    if (r.tourists) parts.push('★ ' + compact(r.tourists));
    return parts.join(' + ');
  }
  function formatDuration(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    if (m > 0) return `${m}m`;
    return `${sec}s`;
  }
  function relayoutSoon() {
    if (typeof relayout === 'function') relayout();
  }

  /* =====================================================================
     State, formulas, persistence
     ===================================================================== */
  function freshState() {
    return {
      v: 2,
      cash: 1240,
      tourists: 0,
      totalTourists: 0,
      buildings: {
        hotel: { level: 1, owned: true },
        cafe: { level: 1, owned: true },
        shop: { level: 0, owned: false },
        arena: { level: 0, owned: false }
      },
      projects: { marketing: 0, transit: 0, nightmarket: 0 },
      goalsClaimed: [],
      stats: { tips: 0, upgrades: 0 },
      sound: true,
      lastSeen: Date.now(),
      created: Date.now()
    };
  }

  function num(v, fallback, min, max) {
    const n = (typeof v === 'number' && Number.isFinite(v)) ? v : fallback;
    return clamp(n, min, max);
  }

  function sanitize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const s = freshState();
    s.cash = num(raw.cash, s.cash, 0, 1e15);
    s.tourists = num(raw.tourists, 0, 0, 1e15);
    s.totalTourists = num(raw.totalTourists, 0, 0, 1e15);
    if (raw.buildings && typeof raw.buildings === 'object') {
      for (const k of BIZ_ORDER) {
        const b = raw.buildings[k];
        if (!b || typeof b !== 'object') continue;
        const owned = !!b.owned;
        s.buildings[k] = {
          owned,
          level: owned ? Math.floor(num(b.level, 1, 1, BIZ[k].max)) : 0
        };
      }
    }
    if (raw.projects && typeof raw.projects === 'object') {
      for (const p of PROJECTS) {
        s.projects[p.id] = Math.floor(num(raw.projects[p.id], 0, 0, p.max));
      }
    }
    if (Array.isArray(raw.goalsClaimed)) {
      s.goalsClaimed = [...new Set(raw.goalsClaimed.filter(id => GOAL_IDS.includes(id)))];
    }
    if (raw.stats && typeof raw.stats === 'object') {
      s.stats.tips = Math.floor(num(raw.stats.tips, 0, 0, 1e9));
      s.stats.upgrades = Math.floor(num(raw.stats.upgrades, 0, 0, 1e9));
    }
    s.sound = raw.sound !== false;
    s.lastSeen = num(raw.lastSeen, Date.now(), 0, 9e15);
    s.created = num(raw.created, Date.now(), 0, 9e15);
    s.v = 2;
    return s;
  }

  function legacyState() {
    try {
      const raw = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
      if (!raw || typeof raw !== 'object' || typeof raw.cash !== 'number') return null;
      const s = freshState();
      s.cash = num(raw.cash, 1240, 0, 1e15);
      s.tourists = num(raw.tourists, 0, 0, 1e15);
      s.totalTourists = s.tourists;
      for (const k of BIZ_ORDER) {
        const old = raw[k];
        if (old && old.owned) {
          s.buildings[k] = { owned: true, level: Math.max(1, Math.floor(num(old.level, 1, 1, BIZ[k].max))) };
        }
      }
      return s;
    } catch (e) { return null; }
  }

  function loadInitial() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = sanitize(JSON.parse(raw));
        if (s) return { state: s, restored: true };
      }
    } catch (e) { /* ignore corrupt save */ }
    const legacy = legacyState();
    if (legacy) return { state: legacy, restored: false, migrated: true };
    return { state: freshState(), restored: false };
  }

  function calcIncome(s) {
    let total = 0;
    for (const k of BIZ_ORDER) {
      const b = s.buildings[k];
      if (b.owned) total += BIZ[k].income * b.level;
    }
    return total * (1 + 0.20 * s.projects.marketing);
  }
  function touristRateOf(s) {
    return (calcIncome(s) / 12) * (1 + 0.25 * s.projects.transit);
  }
  function incomePerSec() { return calcIncome(state); }
  function incomeMult() { return 1 + 0.20 * state.projects.marketing; }
  function bizRate(k) {
    const b = state.buildings[k];
    return b.owned ? BIZ[k].income * b.level * incomeMult() : 0;
  }
  function touristRate() { return touristRateOf(state); }
  function tipMult() { return 1 + 0.15 * state.projects.nightmarket; }
  function tipFreq() { return 1 + 0.12 * state.projects.nightmarket; }
  function upgradeCost(k) {
    const b = state.buildings[k];
    return Math.round(BIZ[k].cost * Math.pow(BIZ[k].growth, Math.max(0, b.level - 1)));
  }
  function projectCost(p) { return p.cost(state.projects[p.id]); }
  function ownedCount() { return BIZ_ORDER.filter(k => state.buildings[k].owned).length; }
  function totalLevels() { return BIZ_ORDER.reduce((n, k) => n + (state.buildings[k].owned ? state.buildings[k].level : 0), 0); }

  const initial = loadInitial();
  let state = initial.state;
  let isResetting = false;
  let offlineOffer = null;
  if (initial.restored && state.lastSeen > 0) {
    const elapsed = clamp((Date.now() - state.lastSeen) / 1000, 0, 4 * 3600);
    if (elapsed > 90) {
      const amount = Math.floor(calcIncome(state) * elapsed * 0.35);
      if (amount >= 10) offlineOffer = { seconds: elapsed, amount };
    }
  }
  state.lastSeen = Date.now();

  function saveNow(announce) {
    if (isResetting) return;
    try {
      state.lastSeen = Date.now();
      localStorage.setItem(KEY, JSON.stringify(state));
      lastSavedAt = Date.now();
    } catch (e) { /* storage can be unavailable in private mode */ }
    if (announce) toast('Progress saved', 'success', '💾');
    updateSaveLabel();
  }

  /* =====================================================================
     Goals
     ===================================================================== */
  const GOAL_ICONS = {
    tip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.2"/><path d="M12 7.4v9.2M14.4 9.4c-.5-.6-1.3-1-2.3-1-1.3 0-2.2.7-2.2 1.7 0 1.1.9 1.5 2.3 1.8 1.5.3 2.4.7 2.4 1.9s-1 1.9-2.4 1.9c-1.1 0-2-.4-2.6-1.2"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
    shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9.5L5.6 4.5h12.8L20 9.5M5 10v9.5h14V10M9.5 19.5v-5h5v5"/></svg>',
    rising: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16M6 15l4-4 3 3 5-6M15 8h3v3"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 19.5V12M10 19.5V6M15 19.5v-9M20 19.5V4"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M9 18.5V6l10-2v12.5"/><circle cx="6.5" cy="18.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 8.5l4.3 3.6L12 5l3.7 7.1L20 8.5l-1.6 10H5.6z"/><path d="M6.4 20.5h11.2"/></svg>'
  };

  const GOALS = [
    {
      id: 'firstTip', icon: 'tip', tone: 'blue', title: 'First Impressions',
      desc: 'Collect a guest tip bubble floating above one of your businesses.',
      reward: { cash: 150 },
      eval() {
        const cur = Math.min(state.stats.tips, 1);
        return { cur, target: 1, text: `${cur} / 1 tip collected` };
      }
    },
    {
      id: 'firstUpgrade', icon: 'up', tone: 'orange', title: 'Fresh Coat of Paint',
      desc: 'Upgrade any business to the next level.',
      reward: { cash: 300 },
      eval() {
        const cur = Math.min(state.stats.upgrades, 1);
        return { cur, target: 1, text: `${cur} / 1 upgrade made` };
      }
    },
    {
      id: 'tourists250', icon: 'star', tone: 'green', title: 'Tourist Trail',
      desc: 'Earn 250 tourists over the life of your city.',
      reward: { cash: 600 },
      eval() {
        const cur = Math.floor(state.totalTourists);
        return { cur, target: 250, text: `${compact(Math.min(cur, 250))} / 250 earned` };
      }
    },
    {
      id: 'unlockShop', icon: 'shop', tone: 'pink', title: 'Retail Therapy',
      desc: 'Unlock the Boutique over in Old Town.',
      reward: { cash: 1200 },
      eval() {
        const owned = state.buildings.shop.owned;
        return { cur: owned ? 1 : 0, target: 1, text: owned ? 'Boutique unlocked' : 'Boutique still locked' };
      }
    },
    {
      id: 'level3', icon: 'rising', tone: 'orange', title: 'Rising Star',
      desc: 'Raise any business to Level 3.',
      reward: { tourists: 120 },
      eval() {
        const best = Math.max(...BIZ_ORDER.map(k => state.buildings[k].owned ? state.buildings[k].level : 0));
        return { cur: Math.min(best, 3), target: 3, text: `Best business: level ${best} / 3` };
      }
    },
    {
      id: 'income500', icon: 'chart', tone: 'green', title: 'Boom Town',
      desc: 'Reach a total income of $500 per second.',
      reward: { cash: 4000 },
      eval() {
        const inc = incomePerSec();
        return { cur: Math.min(inc, 500), target: 500, text: `${money(Math.min(inc, 500))} / $500 per sec` };
      }
    },
    {
      id: 'arenaOpen', icon: 'music', tone: 'pink', title: 'Showtime',
      desc: 'Open the Music Hall by the river.',
      reward: { tourists: 350 },
      eval() {
        const owned = state.buildings.arena.owned;
        return { cur: owned ? 1 : 0, target: 1, text: owned ? 'Music Hall is open' : 'Music Hall still locked' };
      }
    },
    {
      id: 'allLv5', icon: 'crown', tone: 'orange', title: 'Metro Mogul',
      desc: 'Own all four businesses and raise each one to Level 5.',
      reward: { cash: 25000 },
      eval() {
        let sum = 0;
        for (const k of BIZ_ORDER) {
          const b = state.buildings[k];
          if (b.owned) sum += Math.min(b.level, 5);
        }
        return { cur: sum, target: 20, text: `${sum} / 20 business levels` };
      }
    }
  ];
  const GOAL_BY_ID = Object.fromEntries(GOALS.map(g => [g.id, g]));

  function goalState(g) {
    const r = g.eval();
    const claimed = state.goalsClaimed.includes(g.id);
    const done = r.cur >= r.target;
    return { done, claimed, pct: clamp(r.cur / r.target, 0, 1), text: r.text };
  }
  function allGoalsClaimed() { return state.goalsClaimed.length >= GOALS.length; }

  /* =====================================================================
     Sound (tiny synth, unlocked on first gesture)
     ===================================================================== */
  const Sfx = (() => {
    let ctx = null;
    function ac() {
      if (!state.sound) return null;
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          ctx = new AC();
        }
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
      } catch (e) { return null; }
    }
    function tone(freq, start, dur, type, vol, slideTo) {
      const c = ac();
      if (!c) return;
      try {
        const t0 = c.currentTime + start;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.04);
      } catch (e) { /* audio is optional */ }
    }
    function arp(notes, step, dur, type, vol) {
      notes.forEach((f, i) => tone(f, i * step, dur, type || 'triangle', vol || 0.05));
    }
    return {
      unlock() { ac(); },
      tap() { tone(420, 0, 0.06, 'sine', 0.03, 540); },
      tip() { tone(760, 0, 0.09, 'triangle', 0.06, 1140); tone(1180, 0.07, 0.16, 'sine', 0.045, 1560); },
      upgrade() { arp([523.25, 659.25, 783.99, 1046.5], 0.07, 0.17, 'triangle', 0.05); },
      unlock() { arp([392, 523.25, 659.25, 783.99, 1046.5], 0.075, 0.2, 'triangle', 0.055); },
      claim() { arp([659.25, 783.99, 987.77, 1318.5], 0.07, 0.18, 'triangle', 0.055); tone(1568, 0.3, 0.35, 'sine', 0.04, 1976); },
      goalReady() { tone(880, 0, 0.11, 'sine', 0.035, 1100); tone(1100, 0.1, 0.16, 'sine', 0.03, 1318); },
      error() { tone(190, 0, 0.12, 'sawtooth', 0.02, 140); },
      save() { tone(660, 0, 0.07, 'sine', 0.025); tone(880, 0.06, 0.1, 'sine', 0.025); },
      finale() {
        arp([523.25, 659.25, 783.99, 1046.5, 1318.5, 1568], 0.11, 0.24, 'triangle', 0.055);
        tone(1046.5, 0.72, 0.9, 'sine', 0.04);
        tone(1318.5, 0.72, 0.9, 'sine', 0.035);
        tone(1568, 0.72, 0.9, 'triangle', 0.03);
      },
      coinN() { tone(988, 0, 0.05, 'sine', 0.02, 1318); }
    };
  })();

  /* =====================================================================
     DOM references & small UI helpers
     ===================================================================== */
  const els = {};
  function cacheEls() {
    const ids = ['app', 'cashValue', 'cashRate', 'tourValue', 'tourRate', 'trophyChip', 'stage', 'cityCanvas',
      'goalsCard', 'goalsList', 'goalsCount', 'goalsCountBtn', 'goalsAllDone', 'hintPill', 'hintText',
      'cityChip', 'cityChipText', 'scrim', 'sheet', 'sheetKicker', 'sheetTitle', 'sheetClose', 'sheetBody',
      'dialogLayer', 'dialogArt', 'dialogTitle', 'dialogText', 'dialogAmount', 'dialogBtn', 'toast',
      'bizBadge', 'projBadge'];
    for (const id of ids) els[id] = document.getElementById(id);
    els.navBtns = Array.from(document.querySelectorAll('.nav-btn'));
  }
  function el(sel, root = document) { return root.querySelector(sel); }

  let toastTimer = 0;
  function toast(message, type, icon) {
    if (!els.toast) return;
    const t = els.toast;
    t.className = 'toast is-show' + (type === 'error' ? ' is-error' : type === 'success' ? ' is-success' : '');
    t.innerHTML = (icon ? `<span class="toast-ic" aria-hidden="true">${icon}</span>` : '') + `<span>${escapeHtml(message)}</span>`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-show'), 2300);
  }
  function bumpElement(elm) {
    if (!elm) return;
    elm.classList.remove('is-bump');
    void elm.offsetWidth;
    elm.classList.add('is-bump');
  }
  function flashReward(reward) {
    if (reward.cash) { bumpElement(els.cashValue); bumpElement(els.cashRate); }
    if (reward.tourists) bumpElement(els.tourValue);
  }

  /* =====================================================================
     HUD
     ===================================================================== */
  const hudCache = {};
  function setText(key, node, text) {
    if (hudCache[key] !== text) { node.textContent = text; hudCache[key] = text; }
  }
  function affordableBizCount() {
    let n = 0;
    for (const k of BIZ_ORDER) {
      const b = state.buildings[k];
      if (!b.owned) { if (state.cash >= BIZ[k].unlock) n++; }
      else if (b.level < BIZ[k].max && state.cash >= upgradeCost(k)) n++;
    }
    return n;
  }
  function affordableProjectCount() {
    let n = 0;
    for (const p of PROJECTS) {
      if (state.projects[p.id] >= p.max) continue;
      const c = projectCost(p);
      if (state.cash >= c.cash && state.tourists >= c.tourists) n++;
    }
    return n;
  }
  function refreshBadges() {
    const b = affordableBizCount(), p = affordableProjectCount();
    if (els.bizBadge) {
      els.bizBadge.hidden = b === 0;
      els.bizBadge.textContent = b > 9 ? '9+' : String(b);
    }
    if (els.projBadge) {
      els.projBadge.hidden = p === 0;
      els.projBadge.textContent = p > 9 ? '9+' : String(p);
    }
  }
  function refreshTrophy() {
    if (els.trophyChip) els.trophyChip.hidden = !allGoalsClaimed();
  }
  function updateHud() {
    const inc = incomePerSec();
    const tr = touristRate();
    setText('cash', els.cashValue, money(state.cash));
    setText('tour', els.tourValue, compact(state.tourists));
    setText('cashRate', els.cashRate, `+${money(inc)}/s`);
    setText('tourRate', els.tourRate, `+${rateNum(tr)}/s`);
    setText('cityChip', els.cityChipText, `City Lv ${totalLevels()}`);
    refreshBadges();
  }

  /* =====================================================================
     Goals panel + all-goals list
     ===================================================================== */
  let pendingAnnounce = new Set();

  function goalRowHTML(g, gs) {
    const action = gs.done
      ? `<button class="claim-btn" type="button" data-claim="${g.id}" aria-label="Claim ${g.title} reward: ${rewardText(g.reward)}">Claim</button>`
      : '';
    return `<div class="goal-row ${gs.done ? 'is-claimable' : ''}" data-goal="${g.id}" data-tone="${g.tone}">
      <div class="goal-icon" aria-hidden="true">${GOAL_ICONS[g.icon]}</div>
      <div class="goal-main">
        <div class="goal-name">${g.title}</div>
        <div class="goal-progress" role="progressbar" aria-label="${g.title}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(gs.pct * 100)}"><span style="width:${(gs.pct * 100).toFixed(1)}%"></span></div>
        <div class="goal-foot"><span class="goal-text">${escapeHtml(gs.text)}</span><span class="goal-reward">${rewardText(g.reward)}</span></div>
      </div>${action}</div>`;
  }

  function orderedPendingGoals() {
    const pending = GOALS.filter(g => !state.goalsClaimed.includes(g.id));
    const ready = pending.filter(g => goalState(g).done);
    const rest = pending.filter(g => !goalState(g).done);
    return ready.concat(rest);
  }

  function renderGoals() {
    if (!els.goalsList) return;
    const compactHud = document.body.classList.contains('compact-hud');
    const limit = compactHud ? 1 : 3;
    const pending = orderedPendingGoals();
    const moreReady = pending.slice(limit).filter(g => goalState(g).done).length;
    els.goalsCount.textContent = `${state.goalsClaimed.length}/${GOALS.length}`;
    els.goalsCountBtn.classList.toggle('needs-attention', moreReady > 0);
    els.goalsCountBtn.setAttribute('aria-label', moreReady > 0
      ? `View all city goals — ${moreReady} more reward${moreReady > 1 ? 's' : ''} ready to claim`
      : 'View all city goals');
    if (pending.length === 0) {
      els.goalsList.innerHTML = '';
      els.goalsAllDone.hidden = false;
      return;
    }
    els.goalsAllDone.hidden = true;
    els.goalsList.innerHTML = pending.slice(0, limit).map(g => goalRowHTML(g, goalState(g))).join('');
  }

  function updateGoalUI() {
    const update = root => {
      if (!root) return;
      root.querySelectorAll('[data-goal]').forEach(row => {
        const g = GOAL_BY_ID[row.dataset.goal];
        if (!g) return;
        const gs = goalState(g);
        const bar = row.querySelector('.goal-progress > span');
        if (bar) bar.style.width = (gs.pct * 100).toFixed(1) + '%';
        const track = row.querySelector('.goal-progress');
        if (track) track.setAttribute('aria-valuenow', String(Math.round(gs.pct * 100)));
        const txt = row.querySelector('.goal-text');
        if (txt && txt.textContent !== gs.text) txt.textContent = gs.text;
      });
    };
    update(els.goalsList);
    if (sheetState.open && sheetState.kind === 'goals') update(els.sheetBody);
  }

  function allGoalHTML(g) {
    const gs = goalState(g);
    const action = gs.claimed
      ? '<span class="claimed-tag">Claimed ✓</span>'
      : gs.done
        ? `<button class="claim-btn" type="button" data-claim="${g.id}" aria-label="Claim ${g.title} reward: ${rewardText(g.reward)}">Claim</button>`
        : `<span class="goal-reward">${rewardText(g.reward)}</span>`;
    return `<div class="all-goal ${gs.claimed ? 'is-claimed' : ''} ${gs.done && !gs.claimed ? 'is-claimable' : ''}" data-goal="${g.id}" data-tone="${g.tone}">
      <div class="goal-icon" aria-hidden="true">${GOAL_ICONS[g.icon]}</div>
      <div class="goal-main">
        <div class="goal-title">${g.title}</div>
        <p class="goal-desc">${g.desc}</p>
        <div class="goal-progress" role="progressbar" aria-label="${g.title}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(gs.pct * 100)}"><span style="width:${(gs.pct * 100).toFixed(1)}%"></span></div>
        <div class="goal-foot"><span class="goal-text">${escapeHtml(gs.text)}</span><span class="goal-reward">Reward: ${rewardText(g.reward)}</span></div>
      </div>${action}</div>`;
  }

  let goalDoneCache = new Map();
  function initGoalCache() {
    goalDoneCache = new Map(GOALS.map(g => [g.id, goalState(g).done]));
  }
  function checkGoalTransitions() {
    let newlyDone = null;
    for (const g of GOALS) {
      const gs = goalState(g);
      const was = goalDoneCache.get(g.id) || false;
      if (gs.done && !was && !gs.claimed) {
        newlyDone = newlyDone || [];
        newlyDone.push(g);
      }
      goalDoneCache.set(g.id, gs.done);
    }
    if (newlyDone) {
      pendingAnnounce = new Set(newlyDone.map(g => g.id));
      renderGoals();
      relayout();
      const first = newlyDone[0];
      toast(newlyDone.length > 1 ? `${newlyDone.length} goals ready to claim!` : `Goal ready: ${first.title}`, 'success', '🏁');
      Sfx.goalReady();
      if (sheetState.open && sheetState.kind === 'goals') renderSheet(true);
    } else {
      updateGoalUI();
    }
  }

  function claimGoal(id) {
    const g = GOAL_BY_ID[id];
    if (!g || state.goalsClaimed.includes(id)) return;
    const gs = goalState(g);
    if (!gs.done) return;
    state.goalsClaimed.push(id);
    if (g.reward.cash) state.cash += g.reward.cash;
    if (g.reward.tourists) { state.tourists += g.reward.tourists; state.totalTourists += 0; }
    pendingAnnounce.delete(id);
    const finished = allGoalsClaimed();
    flashReward(g.reward);
    if (finished) {
      Sfx.finale();
      toast('Metro Mogul! Every goal complete — enjoy your trophy', 'success', '🏆');
      celebrate();
    } else {
      Sfx.claim();
      toast(`Goal reward collected: ${rewardText(g.reward)}`, 'success', '🎉');
    }
    saveNow(false);
    afterStateChange({ goalsRebuild: true, sheetRerender: sheetState.open && sheetState.kind === 'goals' });
  }

  /* =====================================================================
     Sheet (businesses / projects / goals / menu)
     ===================================================================== */
  const SHEET_META = {
    biz: { kicker: 'Your Empire', title: 'Businesses' },
    projects: { kicker: 'Invest', title: 'City Projects' },
    goals: { kicker: 'Milestones', title: 'City Goals' },
    menu: { kicker: 'City Hall', title: 'Menu' }
  };
  const sheetState = { open: false, kind: null, focusBiz: null };
  let lastFocused = null;
  let lastSavedAt = null;

  function setActiveNav(tab) {
    els.navBtns.forEach(btn => btn.classList.toggle('is-active', btn.dataset.tab === tab));
  }

  const LOCK_SVG = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.8a3 3 0 016 0V9"/></svg>';
  const BOLT_SVG = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 16.5V4M5 9l5-5 5 5"/></svg>';

  function bizSheetHTML() {
    let html = '<p class="sheet-sub">Upgrade your businesses to raise income. Locked spots open when your budget allows.</p><div class="biz-list">';
    for (const k of BIZ_ORDER) {
      const def = BIZ[k], b = state.buildings[k];
      const focus = sheetState.focusBiz === k ? ' is-focus' : '';
      if (b.owned) {
        const maxed = b.level >= def.max;
        const rate = bizRate(k);
        const nextRate = def.income * (b.level + 1) * incomeMult();
        const cost = upgradeCost(k);
        const roi = Math.max(1, Math.ceil(cost / Math.max(0.01, nextRate - rate)));
        const action = maxed
          ? '<div class="buy-btn is-max"><span class="buy-label">★ Max level reached</span></div>'
          : `<button class="buy-btn" type="button" data-buy="biz" data-act="upgrade" data-key="${k}">
               <span class="buy-label"><span class="tick-dot" aria-hidden="true"></span>Upgrade to Level ${b.level + 1}</span>
               <span class="buy-cost">${money(cost)}</span>
             </button>`;
        html += `<article class="biz-card${focus}" data-bizcard="${k}" style="--c1:${def.c1};--c2:${def.c2};--c-shadow:${def.shadow}">
          <div class="biz-visual" aria-hidden="true">${def.emoji}</div>
          <div class="biz-main">
            <div class="biz-top"><h3 class="biz-name">${def.name}<span class="lv-chip">Lv ${b.level}</span></h3><span class="biz-rate">+${money(rate)}/s</span></div>
            <p class="biz-desc">${def.district} · ${def.blurb}</p>
            <div class="lvl-track" aria-hidden="true"><span style="width:${(b.level / def.max * 100).toFixed(1)}%"></span></div>
            <div class="biz-meta"><span>Level ${b.level} of ${def.max}</span>${maxed ? '<span>All upgrades complete</span>' : `<span>Level ${b.level + 1}: <b>+${money(nextRate)}/s</b></span>`}</div>
            <div class="biz-action">${action}</div>
            ${maxed ? '' : `<div class="biz-projection"><span>Adds <b>+${money(nextRate - rate)}/s</b></span><span class="payback">pays back in ~${roi}s</span></div>`}
          </div>
        </article>`;
      } else {
        html += `<article class="biz-card is-locked${focus}" data-bizcard="${k}" style="--c1:${def.c1};--c2:${def.c2};--c-shadow:${def.shadow}">
          <div class="biz-visual" aria-hidden="true">${def.emoji}</div>
          <div class="biz-main">
            <div class="biz-top"><h3 class="biz-name">${def.name}<span class="lv-chip">Locked</span></h3><span class="biz-rate" style="color:#7c8595">+${money(def.income)}/s at Lv 1</span></div>
            <p class="biz-desc">${def.district} · ${def.blurb} Upgrades cost ${money(def.cost)} and rise ×${def.growth.toFixed(2)} per level.</p>
            <div class="biz-action">
              <button class="buy-btn" type="button" data-buy="biz" data-act="unlock" data-key="${k}">
                <span class="buy-label">${LOCK_SVG}Unlock ${def.name}</span>
                <span class="buy-cost">${money(def.unlock)}</span>
              </button>
              <div class="biz-projection"><span>Starts at <b>+${money(def.income * incomeMult())}/s</b> at Level 1</span><span class="payback">max level ${def.max}</span></div>
            </div>
          </div>
        </article>`;
      }
    }
    return html + '</div>';
  }

  function projectSheetHTML() {
    let html = '<p class="sheet-sub">City-wide upgrades that lift every business. Tourists arrive as your income grows — spend them wisely.</p><div class="project-list">';
    for (const p of PROJECTS) {
      const lv = state.projects[p.id];
      const maxed = lv >= p.max;
      const cost = projectCost(p);
      const pips = Array.from({ length: p.max }, (_, i) => `<span class="pip${i < lv ? ' is-on' : ''}"></span>`).join('');
      let action;
      if (maxed) {
        action = '<div class="buy-btn is-max"><span class="buy-label">★ Fully upgraded</span></div>';
      } else {
        const chips = [];
        if (cost.tourists) chips.push(`<span class="buy-cost"><span class="tstar" aria-hidden="true">★</span>${compact(cost.tourists)}</span>`);
        if (cost.cash) chips.push(`<span class="buy-cost">${money(cost.cash)}</span>`);
        action = `<button class="buy-btn" type="button" data-buy="project" data-act="project" data-key="${p.id}">
            <span class="buy-label">${BOLT_SVG}Upgrade to Level ${lv + 1}</span>
            <span class="cost-chips">${chips.join('')}</span>
          </button>`;
      }
      html += `<article class="project-card" style="--c1:${p.c1};--c2:${p.c2}">
        <div class="project-icon" aria-hidden="true">${p.icon}</div>
        <div class="project-main">
          <div class="project-top"><h3 class="project-name">${p.name}</h3><span class="pips" aria-label="Level ${lv} of ${p.max}">${pips}</span></div>
          <p class="project-desc">${p.desc}</p>
          <div class="project-effect">${p.effect(lv, maxed)}</div>
          <div class="project-action">${action}</div>
        </div>
      </article>`;
    }
    return html + '</div>';
  }

  function goalsSheetHTML() {
    const claimed = state.goalsClaimed.length;
    const summary = claimed === GOALS.length ? 'Metro Mogul status reached!' : 'Claim rewards as you go';
    return `<div class="goal-summary"><b>${claimed} of ${GOALS.length} goals complete</b><span>${summary}</span></div><div class="all-goals">${GOALS.map(allGoalHTML).join('')}</div>`;
  }

  function saveStatusLabel() {
    if (!lastSavedAt) return 'Auto-save is on — progress is stored in this browser';
    const d = new Date(lastSavedAt);
    return `Last saved at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
  function updateSaveLabel() {
    const node = document.getElementById('saveState');
    if (node) node.textContent = saveStatusLabel();
  }

  function menuSheetHTML() {
    return `<div class="menu-stack">
      <section class="menu-card">
        <h3>How to play</h3>
        <ol class="how-list">
          <li class="how-step"><span class="how-num">1</span><span>Your businesses earn <b>cash every second</b>, even while you plan your next move.</span></li>
          <li class="how-step"><span class="how-num">2</span><span>Tap <b>gold $ bubbles</b> above buildings to collect guest tips, then tap a building to upgrade it.</span></li>
          <li class="how-step"><span class="how-num">3</span><span>Spend <b>tourists</b> on City Projects, claim City Goals, and turn your corner café into an empire.</span></li>
        </ol>
      </section>
      <section class="menu-card">
        <h3>Settings</h3>
        <div class="setting-row">
          <div><div class="setting-label">Sound effects</div><div class="setting-hint">Soft chimes for tips, upgrades and goals.</div></div>
          <button class="switch" id="soundSwitch" type="button" role="switch" aria-checked="${state.sound ? 'true' : 'false'}" aria-label="Sound effects"><span class="sr-only">Toggle sound effects</span></button>
        </div>
        <div class="setting-row" style="display:block">
          <button class="btn btn-soft btn-block" id="saveNowBtn" type="button">Save progress now</button>
          <div class="save-state" id="saveState">${saveStatusLabel()}</div>
        </div>
      </section>
      <section class="menu-card">
        <h3>Danger zone</h3>
        <button class="btn btn-danger btn-block" id="resetOpenBtn" type="button">Reset city</button>
        <div class="reset-box" id="resetBox" hidden>
          <p><b>Reset everything?</b> This permanently clears your businesses, tourists, projects, goals and trophy.</p>
          <div class="reset-actions">
            <button class="btn btn-soft" id="resetCancelBtn" type="button">Keep my city</button>
            <button class="btn btn-danger" id="resetConfirmBtn" type="button">Reset everything</button>
          </div>
        </div>
      </section>
      <p class="menu-foot">Metro Mogul · Progress saves automatically in this browser.<br/>Offline earnings collect up to 4 hours of city income at 35%.</p>
    </div>`;
  }

  function renderSheet(keepScroll) {
    if (!sheetState.open) return;
    const kind = sheetState.kind;
    const meta = SHEET_META[kind] || SHEET_META.biz;
    els.sheetKicker.textContent = meta.kicker;
    els.sheetTitle.textContent = meta.title;
    els.sheet.dataset.kind = kind;
    const prevScroll = els.sheetBody.scrollTop;
    if (kind === 'biz') els.sheetBody.innerHTML = bizSheetHTML();
    else if (kind === 'projects') els.sheetBody.innerHTML = projectSheetHTML();
    else if (kind === 'goals') els.sheetBody.innerHTML = goalsSheetHTML();
    else els.sheetBody.innerHTML = menuSheetHTML();
    els.sheetBody.scrollTop = keepScroll ? prevScroll : 0;
    updateSheetAffordability();
  }

  function canAffordButton(btn) {
    const act = btn.dataset.act, key = btn.dataset.key;
    if (act === 'upgrade') return state.cash >= upgradeCost(key);
    if (act === 'unlock') return state.cash >= BIZ[key].unlock;
    if (act === 'project') {
      const p = PROJECTS.find(x => x.id === key);
      if (!p || state.projects[key] >= p.max) return false;
      const c = projectCost(p);
      return state.cash >= c.cash && state.tourists >= c.tourists;
    }
    return false;
  }
  function updateSheetAffordability() {
    if (!sheetState.open) return;
    els.sheetBody.querySelectorAll('[data-buy]').forEach(btn => {
      const ok = canAffordButton(btn);
      btn.classList.toggle('is-short', !ok);
      btn.setAttribute('aria-disabled', ok ? 'false' : 'true');
    });
  }

  function openSheet(kind, opts = {}) {
    if (!SHEET_META[kind]) kind = 'biz';
    const active = document.activeElement;
    if (active && active !== document.body && !els.sheet.contains(active)) lastFocused = active;
    sheetState.open = true;
    sheetState.kind = kind;
    sheetState.focusBiz = opts.biz || null;
    els.sheet.removeAttribute('inert');
    els.sheet.setAttribute('aria-hidden', 'false');
    els.scrim.classList.add('is-open');
    els.sheet.classList.add('is-open');
    renderSheet(false);
    setActiveNav(kind === 'goals' ? null : kind);
    requestAnimationFrame(() => {
      if (kind === 'biz' && sheetState.focusBiz) {
        const card = els.sheetBody.querySelector(`[data-bizcard="${sheetState.focusBiz}"]`);
        if (card) card.scrollIntoView({ block: 'center' });
        const buy = card && card.querySelector('[data-buy]');
        if (buy) buy.focus({ preventScroll: true }); else els.sheetClose.focus({ preventScroll: true });
      } else {
        els.sheetClose.focus({ preventScroll: true });
      }
    });
  }

  function closeSheet() {
    if (!sheetState.open) return;
    sheetState.open = false;
    sheetState.kind = null;
    sheetState.focusBiz = null;
    els.scrim.classList.remove('is-open');
    els.sheet.classList.remove('is-open');
    els.sheet.setAttribute('inert', '');
    els.sheet.setAttribute('aria-hidden', 'true');
    setActiveNav('map');
    if (lastFocused && document.contains(lastFocused)) {
      try { lastFocused.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }
    lastFocused = null;
  }
  function isSheetOpen() { return sheetState.open; }

  /* =====================================================================
     Purchases, claims, toasts, dialog
     ===================================================================== */
  function shakeButton(btn) {
    if (!btn) return;
    btn.classList.remove('is-shake');
    void btn.offsetWidth;
    btn.classList.add('is-shake');
    setTimeout(() => btn.classList.remove('is-shake'), 360);
  }
  function deny(btn, message) {
    Sfx.error();
    shakeButton(btn);
    toast(message, 'error', '✋');
  }

  function handleBuy(btn) {
    if (btn.classList.contains('is-max')) return;
    const act = btn.dataset.act, key = btn.dataset.key;
    if (act === 'upgrade') {
      const def = BIZ[key], b = state.buildings[key];
      if (!b || !b.owned || b.level >= def.max) return;
      const cost = upgradeCost(key);
      if (state.cash < cost) { deny(btn, `Need ${money(cost - state.cash)} more to upgrade`); return; }
      state.cash -= cost;
      b.level += 1;
      state.stats.upgrades += 1;
      Sfx.upgrade();
      bumpBuilding(key, 1);
      emitBurst(key, 16, 'coin');
      addFloaterAtBuilding(key, `Level ${b.level}!`, '#fff6d4');
      toast(`${def.name} reached Level ${b.level}`, 'success', '⬆️');
      saveNow(false);
      sheetState.focusBiz = null;
      afterStateChange({ goalsRebuild: pendingAnnounce.size > 0, sheetRerender: true });
    } else if (act === 'unlock') {
      const def = BIZ[key];
      if (!def || state.buildings[key].owned) return;
      const cost = def.unlock;
      if (state.cash < cost) { deny(btn, `Need ${money(cost - state.cash)} more to unlock ${def.name}`); return; }
      state.cash -= cost;
      state.buildings[key] = { level: 1, owned: true };
      if (runtime[key]) { runtime[key].bubble = null; runtime[key].nextIn = 1.1; }
      Sfx.unlock();
      bumpBuilding(key, 1);
      emitBurst(key, 26, 'coin');
      addFloaterAtBuilding(key, `${def.name} is open!`, '#fff6d4');
      toast(`${def.name} is now open for business`, 'success', '🎉');
      saveNow(false);
      sheetState.focusBiz = null;
      afterStateChange({ goalsRebuild: pendingAnnounce.size > 0, sheetRerender: true });
    } else if (act === 'project') {
      const p = PROJECTS.find(x => x.id === key);
      if (!p) return;
      const lv = state.projects[key];
      if (lv >= p.max) return;
      const c = projectCost(p);
      if (state.cash < c.cash || state.tourists < c.tourists) {
        let msg = 'Need more ';
        if (state.tourists < c.tourists) msg += `tourists (${compact(Math.ceil(c.tourists - state.tourists))} short)`;
        else msg += `cash (${money(c.cash - state.cash)} short)`;
        deny(btn, msg);
        return;
      }
      state.cash -= c.cash;
      state.tourists -= c.tourists;
      state.projects[key] = lv + 1;
      Sfx.upgrade();
      toast(`${p.name} upgraded to Level ${lv + 1}`, 'success', '⭐');
      saveNow(false);
      afterStateChange({ goalsRebuild: pendingAnnounce.size > 0, sheetRerender: true });
    }
  }

  function toggleSound() {
    state.sound = !state.sound;
    const sw = document.getElementById('soundSwitch');
    if (sw) sw.setAttribute('aria-checked', state.sound ? 'true' : 'false');
    saveNow(false);
    if (state.sound) Sfx.tap();
    toast(state.sound ? 'Sound effects on' : 'Sound effects off', 'info', state.sound ? '🔊' : '🔇');
  }

  function resetCity() {
    isResetting = true;
    try { localStorage.removeItem(KEY); localStorage.removeItem(OLD_KEY); } catch (e) { /* noop */ }
    location.reload();
  }

  function afterStateChange(opts = {}) {
    if (opts.goalsRebuild) {
      renderGoals();
      relayout();
    } else {
      updateGoalUI();
    }
    updateHud();
    refreshTrophy();
    if (sheetState.open) {
      if (opts.sheetRerender) renderSheet(true);
      else updateSheetAffordability();
    }
  }

  /* =====================================================================
     Dialog (offline earnings)
     ===================================================================== */
  function showDialog({ art, title, text, amount, button, onAction }) {
    els.dialogArt.textContent = art;
    els.dialogTitle.textContent = title;
    els.dialogText.textContent = text;
    els.dialogAmount.textContent = amount;
    els.dialogBtn.textContent = button;
    els.dialogLayer.removeAttribute('inert');
    els.dialogLayer.classList.add('is-open');
    els.dialogLayer.setAttribute('aria-hidden', 'false');
    els.dialogBtn.onclick = () => {
      els.dialogLayer.classList.remove('is-open');
      els.dialogLayer.setAttribute('aria-hidden', 'true');
      els.dialogLayer.setAttribute('inert', '');
      if (typeof onAction === 'function') onAction();
    };
    setTimeout(() => els.dialogBtn.focus({ preventScroll: true }), 80);
  }

  /* =====================================================================
     Canvas scene — shared state & layout
     ===================================================================== */
  const FONT_STACK = '"Inter","Avenir Next","Segoe UI",system-ui,sans-serif';
  const TAU = Math.PI * 2;
  const CAR_COLORS = ['#ff8f6b', '#ffd166', '#63a9e8', '#f6f1e9', '#7fd4b0', '#c79bea', '#f58ca0', '#ffb35c'];
  const FLOWER_COLORS = ['#fff7fa', '#ffd166', '#ff9db1', '#d7c4ff', '#ffffff', '#ffb18a'];

  let ctx = null;
  let W = 0, H = 0, DPR = 1;
  let scene = null;
  let sceneItems = [];
  let bgCanvas = null;
  let goalsRect = { left: 0, top: 0, width: 0, height: 0 };
  let compactHudCache = null;
  let cars = [];
  let particles = [];
  let floaters = [];
  let hoverTarget = null;
  let lastFrameTime = 0;
  let uiAccum = 0;
  let saveAccum = 0;
  let hintDismissed = false;
  let hintTimer = 0;
  let hiddenAt = 0;
  let resizeQueued = false;

  const runtime = {};
  BIZ_ORDER.forEach((key, idx) => {
    runtime[key] = {
      bubble: null,
      nextIn: state.buildings[key].owned ? 1.6 + idx * 1.1 : Infinity,
      pulse: 0
    };
  });

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function rrPath(c, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function circleFill(c, x, y, r, fill) {
    if (r <= 0) return;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill();
  }
  function ellipseFill(c, x, y, rx, ry, fill, rot) {
    if (rx <= 0 || ry <= 0) return;
    c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fillStyle = fill; c.fill();
  }
  function vGrad(c, y0, y1, c0, c1) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    return g;
  }
  function starPath(c, cx, cy, outer, inner, points) {
    const n = points || 5;
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const rr = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + i * Math.PI / n;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }

  function buildingMetrics(key, level, owned) {
    const lv = owned ? Math.max(1, level) : 1;
    const vis = Math.min(lv, 5);
    if (key === 'hotel') { const bodyH = 88 + (vis - 1) * 10; return { bodyH, bw: 92, total: bodyH + 48 }; }
    if (key === 'cafe') { const bodyH = 68 + (vis - 1) * 7; return { bodyH, bw: 104, total: bodyH + 46 }; }
    if (key === 'shop') { const bodyH = 82 + (vis - 1) * 8; return { bodyH, bw: 96, total: bodyH + 44 }; }
    const bodyH = 92 + (vis - 1) * 10;
    return { bodyH, bw: 122, total: bodyH + 46 };
  }

  function roadYAt(road, x) { return road.a.y + (road.b.y - road.a.y) * ((x - road.a.x) / (road.b.x - road.a.x)); }
  function roadXAt(road, y) { return road.a.x + (road.b.x - road.a.x) * ((y - road.a.y) / (road.b.y - road.a.y)); }
  function lineIntersection(r1, r2) {
    const d1x = r1.b.x - r1.a.x, d1y = r1.b.y - r1.a.y;
    const d2x = r2.b.x - r2.a.x, d2y = r2.b.y - r2.a.y;
    const denom = d1x * d2y - d1y * d2x;
    if (Math.abs(denom) < 1e-6) return { x: r1.a.x, y: r1.a.y };
    const ax = r2.a.x - r1.a.x, ay = r2.a.y - r1.a.y;
    const t = (ax * d2y - ay * d2x) / denom;
    return { x: r1.a.x + d1x * t, y: r1.a.y + d1y * t };
  }
  function distToRoad(road, x, y) {
    const t = clamp(((x - road.a.x) * road.dx + (y - road.a.y) * road.dy) / (road.len * road.len), 0, 1);
    return Math.hypot(x - (road.a.x + road.dx * t), y - (road.a.y + road.dy * t));
  }

  function computeLayout() {
    const gBottom = goalsRect.top + goalsRect.height;
    const portrait = W / H < 1.08;
    const items = [];
    let s, roadH, roadV, river, topPad = 0, topRow = 0;
    const totalHotel = buildingMetrics('hotel', 1, true).total;
    const totalArena = buildingMetrics('arena', 1, true).total;
    const totalCafe = buildingMetrics('cafe', 1, true).total;

    if (portrait) {
      topPad = gBottom + 12;
      s = clamp(Math.min(W / 470, (H - topPad - 176) / 332), 0.54, 1.02);
      topRow = topPad + totalHotel * s + 50;
      const bottomRow = H - 46;
      const arenaTop = bottomRow - totalArena * s;
      const gap = arenaTop - (topRow + 44);
      const half = clamp((gap - 14) / 2, 13, 27 * s + 6);
      const centerY = (topRow + 44 + arenaTop) / 2;
      roadH = { a: { x: -70, y: centerY }, b: { x: W + 70, y: centerY }, half };
      roadV = { a: { x: W * 0.5, y: -70 }, b: { x: W * 0.5, y: H + 70 }, half: half * 0.86 };
      const leftX = W * 0.27, rightX = W * 0.73;
      items.push({ key: 'hotel', x: leftX, y: topRow, floorY: topPad + 28 });
      items.push({ key: 'shop', x: rightX, y: topRow, floorY: topPad + 28 });
      items.push({ key: 'cafe', x: leftX, y: bottomRow, floorY: topRow + 54 });
      items.push({ key: 'arena', x: rightX, y: bottomRow, floorY: topRow + 54 });
      river = { x0: -50, y0: H * 0.947, cx: W * 0.5, cy: H * 1.03, x1: W + 50, y1: H * 0.943, half: Math.max(11, 17 * s) };
    } else {
      s = clamp(Math.min(W / 1280, H / 720), 0.62, 1.28);
      roadH = { a: { x: -80, y: H * 0.665 }, b: { x: W + 80, y: H * 0.57 }, half: 27 * s };
      roadV = { a: { x: W * 0.455, y: -80 }, b: { x: W * 0.555, y: H + 80 }, half: 25 * s };
      const hx = Math.max(W * 0.27, 336 + 66 * s);
      items.push({ key: 'hotel', x: hx, y: roadYAt(roadH, hx) - roadH.half - 14, floorY: 40 });
      const sx = Math.min(W - 90, W * 0.79);
      items.push({ key: 'shop', x: sx, y: roadYAt(roadH, sx) - roadH.half - 14, floorY: 40 });
      const cx = clamp(roadXAt(roadV, H * 0.8) - roadV.half - 26 - 55 * s, W * 0.24, W * 0.47);
      items.push({ key: 'cafe', x: cx, y: roadYAt(roadH, cx) + roadH.half + 14 + totalCafe * s, floorY: 40 });
      const ax = Math.min(W - 94, W * 0.76);
      items.push({ key: 'arena', x: ax, y: roadYAt(roadH, ax) + roadH.half + 14 + totalArena * s, floorY: 40 });
      river = { x0: -60, y0: H * 0.89, cx: W * 0.12, cy: H * 0.99, x1: W * 0.39, y1: H * 1.04, half: 28 * s + 6 };
    }
    for (const r of [roadH, roadV]) {
      r.dx = r.b.x - r.a.x; r.dy = r.b.y - r.a.y; r.len = Math.hypot(r.dx, r.dy);
      r.nx = -r.dy / r.len; r.ny = r.dx / r.len;
    }
    river.crossY = 0.25 * river.y0 + 0.5 * river.cy + 0.25 * river.y1;
    scene = { s, portrait, topPad, topRow, roadH, roadV, river, intersection: lineIntersection(roadH, roadV) };
    sceneItems = items.map(it => ({
      ...it, rt: runtime[it.key], bubblePos: { x: -999, y: -999, r: 34 },
      hit: { x: 0, y: 0, w: 0, h: 0 }, drawnTop: 0, badgeRect: null, lockY: null
    }));
    buildCars();
    hoverTarget = null;
  }

  function sizeCanvas() {
    const rect = els.stage.getBoundingClientRect();
    W = Math.max(280, Math.floor(rect.width));
    H = Math.max(420, Math.floor(rect.height));
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    els.cityCanvas.width = Math.round(W * DPR);
    els.cityCanvas.height = Math.round(H * DPR);
    els.cityCanvas.style.width = W + 'px';
    els.cityCanvas.style.height = H + 'px';
    ctx = els.cityCanvas.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const gr = els.goalsCard.getBoundingClientRect();
    goalsRect = { left: gr.left - rect.left, top: gr.top - rect.top, width: gr.width, height: gr.height };
    computeLayout();
    buildBackground();
  }

  function relayout() {
    if (!els.stage) return;
    const sw = els.stage.clientWidth, sh = els.stage.clientHeight;
    if (!sw || !sh) return;
    const compact = sw < 980 || sh < 540;
    if (compact !== compactHudCache) {
      compactHudCache = compact;
      document.body.classList.toggle('compact-hud', compact);
      renderGoals();
    }
    sizeCanvas();
  }

  function riverPath(g, r) {
    g.beginPath(); g.moveTo(r.x0, r.y0); g.quadraticCurveTo(r.cx, r.cy, r.x1, r.y1);
  }
  function drawRiver(g) {
    const r = scene.river;
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    riverPath(g, r); g.strokeStyle = '#e2e4cc'; g.lineWidth = 2 * r.half + (scene.portrait ? 10 : 16); g.stroke();
    const grad = g.createLinearGradient(0, r.y0 - 34, 0, Math.min(H, r.y0 + 60));
    grad.addColorStop(0, '#93d7e8'); grad.addColorStop(1, '#5faed1');
    riverPath(g, r); g.strokeStyle = grad; g.lineWidth = 2 * r.half; g.stroke();
    riverPath(g, r); g.strokeStyle = 'rgba(255,255,255,0.34)'; g.lineWidth = 2.2; g.setLineDash([14, 22]); g.lineDashOffset = 6; g.stroke();
    riverPath(g, r); g.setLineDash([9, 26]); g.lineDashOffset = 19; g.strokeStyle = 'rgba(255,255,255,0.2)'; g.stroke();
    g.setLineDash([]);
    g.restore();
  }
  function lineSeg(g, road, width, color) {
    g.beginPath(); g.moveTo(road.a.x, road.a.y); g.lineTo(road.b.x, road.b.y);
    g.strokeStyle = color; g.lineWidth = width; g.stroke();
  }
  function drawRoadNetwork(g) {
    const { roadH, roadV, s, intersection } = scene;
    g.save();
    g.lineCap = 'butt';
    for (const [w, col] of [[12, '#c7c3b2'], [8, '#f1ebdc']]) {
      lineSeg(g, roadH, 2 * (roadH.half + w * s), col);
      lineSeg(g, roadV, 2 * (roadV.half + w * s), col);
    }
    lineSeg(g, roadH, 2 * roadH.half, '#5c6675');
    lineSeg(g, roadV, 2 * roadV.half, '#5c6675');
    lineSeg(g, roadH, 2 * roadH.half * 0.46, 'rgba(255,255,255,0.045)');
    lineSeg(g, roadV, 2 * roadV.half * 0.46, 'rgba(255,255,255,0.045)');
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2.4 * s; g.setLineDash([15 * s, 14 * s]);
    g.beginPath(); g.moveTo(roadH.a.x, roadH.a.y); g.lineTo(roadH.b.x, roadH.b.y); g.stroke();
    g.beginPath(); g.moveTo(roadV.a.x, roadV.a.y); g.lineTo(roadV.b.x, roadV.b.y); g.stroke();
    g.setLineDash([]);
    const ix = intersection.x, iy = intersection.y;
    g.save(); g.translate(ix, iy);
    g.fillStyle = '#5c6675';
    g.fillRect(-roadV.half, -roadH.half, roadV.half * 2, roadH.half * 2);
    g.restore();
    const cw = 13 * s, bar = 4.2 * s, gap = 5 * s;
    g.fillStyle = 'rgba(255,255,255,0.7)';
    for (const side of [-1, 1]) {
      const y = iy + side * (roadH.half + 9 * s + cw / 2);
      for (let x = ix - roadV.half + 9 * s; x <= ix + roadV.half - 9 * s - bar; x += bar + gap) {
        rrPath(g, x, y - cw / 2, bar, cw, 1.4 * s); g.fill();
      }
      const x = ix + side * (roadV.half + 9 * s + cw / 2);
      for (let y2 = iy - roadH.half + 9 * s; y2 <= iy + roadH.half - 9 * s - bar; y2 += bar + gap) {
        rrPath(g, x - cw / 2, y2, cw, bar, 1.4 * s); g.fill();
      }
    }
    if (scene.portrait) {
      const by = scene.river.crossY;
      for (const dx of [-1, 1]) {
        const x = roadV.a.x + dx * (roadV.half + 7 * s);
        rrPath(g, x - 3 * s, by - 22 * s, 6 * s, 44 * s, 2.5 * s); g.fillStyle = '#8a7a61'; g.fill();
        rrPath(g, x - 4.5 * s, by - 25 * s, 9 * s, 6 * s, 2 * s); g.fillStyle = '#f3e7cb'; g.fill();
        rrPath(g, x - 4.5 * s, by + 19 * s, 9 * s, 6 * s, 2 * s); g.fillStyle = '#f3e7cb'; g.fill();
      }
    }
    g.restore();
  }

  function buildBackground() {
    if (!scene) return;
    const c = document.createElement('canvas');
    c.width = Math.round(W * DPR);
    c.height = Math.round(H * DPR);
    const g = c.getContext('2d');
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    const bg = g.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, '#c3e2c3'); bg.addColorStop(0.48, '#a9d3b2'); bg.addColorStop(1, '#90c4ae');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const patches = [
      { x: W * 0.14, y: H * 0.30, rx: W * 0.23, ry: H * 0.22, c: 'rgba(200,227,168,0.4)', rot: -0.25 },
      { x: W * 0.86, y: H * 0.72, rx: W * 0.2, ry: H * 0.24, c: 'rgba(124,181,154,0.32)', rot: 0.2 },
      { x: W * 0.62, y: H * 0.10, rx: W * 0.25, ry: H * 0.15, c: 'rgba(216,236,184,0.32)', rot: 0.1 },
      { x: W * 0.08, y: H * 0.86, rx: W * 0.22, ry: H * 0.2, c: 'rgba(120,176,155,0.28)', rot: 0.1 }
    ];
    for (const p of patches) ellipseFill(g, p.x, p.y, p.rx, p.ry, p.c, p.rot);
    // faint mowing stripes across the grass
    g.save();
    g.globalAlpha = 0.045; g.fillStyle = '#ffffff';
    for (let x = -H; x < W + H; x += 110) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 44, 0); g.lineTo(x + 44 + H * 0.35, H); g.lineTo(x + H * 0.35, H); g.closePath(); g.fill();
    }
    g.restore();
    drawRiver(g);
    drawRoadNetwork(g);
    scatterDecor(g, mulberry32(20260326));
    const vg = g.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0, 'rgba(255,255,255,0.1)'); vg.addColorStop(0.22, 'rgba(255,255,255,0)'); vg.addColorStop(1, 'rgba(18,56,42,0.11)');
    g.fillStyle = vg; g.fillRect(0, 0, W, H);
    bgCanvas = c;
  }

  function riverBlocked(x, y, r) {
    const rv = scene.river;
    const pad = rv.half + 14 * scene.s + r;
    if (scene.portrait) return y > H - pad - 2;
    return x < W * 0.42 + r && y > H * 0.855 - r;
  }
  function inBuildingZone(x, y, pad) {
    const s = scene.s;
    for (const it of sceneItems) {
      const b = state.buildings[it.key];
      const total = buildingMetrics(it.key, b.owned ? b.level : 1, b.owned).total * s;
      const halfW = 64 * s + pad;
      if (x > it.x - halfW && x < it.x + halfW && y > it.y - total - 26 - pad && y < it.y + 44 + pad) return true;
    }
    return false;
  }
  function decorFree(x, y, r, roadPad, small) {
    const s = scene.s;
    if (x < r + 6 || x > W - r - 6 || y < r + 10 || y > H - r - 6) return false;
    if (x > goalsRect.left - r - 6 && x < goalsRect.left + goalsRect.width + r + 6 &&
        y > goalsRect.top - r - 6 && y < goalsRect.top + goalsRect.height + r + 6) return false;
    const pad = (roadPad + 3) * s + r * 0.35;
    if (distToRoad(scene.roadH, x, y) < scene.roadH.half + pad) return false;
    if (distToRoad(scene.roadV, x, y) < scene.roadV.half + pad) return false;
    if (riverBlocked(x, y, r)) return false;
    if (inBuildingZone(x, y, (small ? 2 : 8) + r * 0.25)) return false;
    return true;
  }

  function drawTreeShape(g, x, y, r) {
    g.save();
    ellipseFill(g, x + r * 0.28, y + r * 0.72, r * 1.05, r * 0.42, 'rgba(28,66,48,0.18)');
    rrPath(g, x - r * 0.13, y - r * 0.14, r * 0.26, r * 0.88, r * 0.12); g.fillStyle = '#816142'; g.fill();
    rrPath(g, x - r * 0.13, y - r * 0.14, r * 0.09, r * 0.88, r * 0.045); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill();
    circleFill(g, x - r * 0.34, y - r * 0.34, r * 0.66, '#3e8760');
    circleFill(g, x + r * 0.38, y - r * 0.30, r * 0.60, '#3e8760');
    circleFill(g, x, y - r * 0.74, r * 0.78, '#4b9a69');
    circleFill(g, x - r * 0.30, y - r * 0.88, r * 0.50, '#63ae78');
    circleFill(g, x - r * 0.38, y - r * 0.98, r * 0.25, '#8cc78e');
    circleFill(g, x + r * 0.30, y - r * 0.72, r * 0.11, 'rgba(255,255,255,0.3)');
    circleFill(g, x - r * 0.02, y - r * 0.34, r * 0.10, 'rgba(255,255,255,0.22)');
    g.restore();
  }
  function drawBushShape(g, x, y, r) {
    ellipseFill(g, x + r * 0.2, y + r * 0.5, r * 1.1, r * 0.4, 'rgba(28,66,48,0.16)');
    circleFill(g, x - r * 0.4, y - r * 0.2, r * 0.7, '#3e8760');
    circleFill(g, x + r * 0.4, y - r * 0.15, r * 0.62, '#4b9a69');
    circleFill(g, x, y - r * 0.55, r * 0.72, '#63ae78');
    circleFill(g, x - r * 0.25, y - r * 0.65, r * 0.26, '#8cc78e');
  }
  function drawFlower(g, x, y, r, color) {
    g.strokeStyle = 'rgba(52,110,72,0.65)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + r * 2.5); g.lineTo(x, y); g.stroke();
    circleFill(g, x - r * 0.75, y, r * 0.72, color);
    circleFill(g, x + r * 0.75, y, r * 0.72, color);
    circleFill(g, x, y - r * 0.75, r * 0.72, color);
    circleFill(g, x, y + r * 0.75, r * 0.72, color);
    circleFill(g, x, y, r * 0.55, '#ffd166');
  }
  function drawTuft(g, x, y, tr, rng) {
    g.strokeStyle = 'rgba(58,122,80,0.55)'; g.lineWidth = 1.6; g.lineCap = 'round';
    const lean = (rng() - 0.5) * 3;
    g.beginPath();
    g.moveTo(x, y); g.quadraticCurveTo(x - 2, y - 4 * tr, x - 4 * tr, y - 6 * tr);
    g.moveTo(x, y); g.lineTo(x + lean, y - 7 * tr);
    g.moveTo(x, y); g.quadraticCurveTo(x + 2, y - 4 * tr, x + 4 * tr, y - 6 * tr);
    g.stroke();
  }

  function scatterDecor(g, rng) {
    const s = scene.s, tr = clamp(s, 0.75, 1.18);
    const trees = [], bushes = [], flowers = [], tufts = [];
    const maxTrees = scene.portrait ? 20 : 40;
    for (let i = 0; i < 560 && trees.length < maxTrees; i++) {
      const r = (11 + rng() * 9) * tr;
      const x = rng() * W, y = rng() * H;
      if (!decorFree(x, y, r, 8, false)) continue;
      if (trees.some(t => Math.hypot(t.x - x, t.y - y) < (t.r + r) * 1.35)) continue;
      trees.push({ x, y, r });
    }
    for (let i = 0; i < 300 && bushes.length < (scene.portrait ? 12 : 22); i++) {
      const r = (6 + rng() * 5) * tr;
      const x = rng() * W, y = rng() * H;
      if (!decorFree(x, y, r * 0.9, 6, true)) continue;
      if (trees.some(t => Math.hypot(t.x - x, t.y - y) < t.r + r + 4)) continue;
      if (bushes.some(b => Math.hypot(b.x - x, b.y - y) < b.r + r + 4)) continue;
      bushes.push({ x, y, r });
    }
    for (let i = 0; i < 380 && flowers.length < (scene.portrait ? 14 : 30); i++) {
      const cx = rng() * W, cy = rng() * H;
      if (!decorFree(cx, cy, 10, 4, true)) continue;
      if (trees.some(t => Math.hypot(t.x - cx, t.y - cy) < t.r * 0.85)) continue;
      if (flowers.some(f => Math.hypot(f.x - cx, f.y - cy) < 24)) continue;
      const n = 3 + Math.floor(rng() * 4), pts = [];
      for (let j = 0; j < n; j++) {
        pts.push({ dx: (rng() - 0.5) * 24, dy: (rng() - 0.5) * 15, c: FLOWER_COLORS[Math.floor(rng() * FLOWER_COLORS.length)], r: 1.7 + rng() * 1.3 });
      }
      flowers.push({ x: cx, y: cy, pts });
      if (rng() < 0.6) tufts.push({ x: cx + (rng() * 18 - 9), y: cy + 5 });
    }
    for (let i = 0; i < 180 && tufts.length < (scene.portrait ? 24 : 46); i++) {
      const x = rng() * W, y = rng() * H;
      if (!decorFree(x, y, 6, 3, true)) continue;
      tufts.push({ x, y });
    }
    for (const f of flowers) {
      drawTuft(g, f.x - 2, f.y + 9, tr, rng);
      for (const p of f.pts) drawFlower(g, f.x + p.dx, f.y + p.dy, p.r, p.c);
    }
    for (const tf of tufts) drawTuft(g, tf.x, tf.y, tr, rng);
    bushes.sort((a, b) => a.y - b.y);
    for (const b of bushes) drawBushShape(g, b.x, b.y, b.r);
    trees.sort((a, b) => a.y - b.y);
    for (const t of trees) drawTreeShape(g, t.x, t.y, t.r);
  }

  function drawHotel(g, lvl, t) {
    const pal = BIZ_COLORS.hotel;
    const vis = Math.min(lvl, 5);
    const bodyH = 88 + (vis - 1) * 10;
    const bw = 92;
    ellipseFill(g, 0, 4, 62, 13, 'rgba(24,52,42,0.2)');
    g.save();
    g.shadowColor = 'rgba(18,40,55,0.32)'; g.shadowBlur = 15; g.shadowOffsetY = 9;
    rrPath(g, -bw / 2, -bodyH, bw, bodyH + 4, 7);
    g.fillStyle = vGrad(g, -bodyH, 4, pal.wallTop, pal.wallBot); g.fill();
    g.restore();
    g.save(); rrPath(g, -bw / 2, -bodyH, bw, bodyH + 4, 7); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(-bw / 2, -bodyH, 16, bodyH + 4);
    g.fillStyle = 'rgba(10,25,60,0.10)'; g.fillRect(bw / 2 - 16, -bodyH, 16, bodyH + 4);
    g.restore();
    // cornice
    rrPath(g, -bw / 2 - 4, -bodyH - 6, bw + 8, 9, 3); g.fillStyle = '#ead9b0'; g.fill();
    if (vis >= 4) { rrPath(g, -bw / 2 - 4, -bodyH - 9, bw + 8, 4, 2); g.fillStyle = '#ffd166'; g.fill(); }
    // penthouse
    if (vis >= 3) {
      rrPath(g, -24, -bodyH - 19, 48, 15, 4); g.fillStyle = '#3d6aa8'; g.fill();
      rrPath(g, -16, -bodyH - 15, 12, 8, 2); g.fillStyle = '#ffeaad'; g.fill();
      rrPath(g, 4, -bodyH - 15, 12, 8, 2); g.fillStyle = '#a5c9ef'; g.fill();
    } else {
      rrPath(g, -16, -bodyH - 9, 32, 4, 2); g.fillStyle = '#3d6aa8'; g.fill();
    }
    // flag
    const poleBase = vis >= 3 ? -bodyH - 19 : -bodyH - 5;
    g.strokeStyle = '#2f3f5c'; g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, poleBase); g.lineTo(0, poleBase - 25); g.stroke();
    circleFill(g, 0, poleBase - 25.5, 2.8, '#ffd166');
    const wave = Math.sin(t * 4) * 2;
    g.beginPath(); g.moveTo(1.5, poleBase - 24);
    g.quadraticCurveTo(10, poleBase - 27 + wave, 22, poleBase - 23.5 + Math.sin(t * 4 + 0.7) * 2.2);
    g.quadraticCurveTo(11, poleBase - 19.5, 1.5, poleBase - 16);
    g.closePath(); g.fillStyle = pal.accent; g.fill();
    // windows
    const cols = [-28, 0, 28];
    const rows = 2 + (vis >= 3 ? 1 : 0) + (vis >= 5 ? 1 : 0);
    const winW = 15, winH = 11.5;
    for (let r = 0; r < rows; r++) {
      const wy = -bodyH + 15 + r * 21;
      for (let ci = 0; ci < cols.length; ci++) {
        const wx = cols[ci] - winW / 2;
        const lit = ((r * 3 + ci * 2 + lvl) % 5 !== 0);
        rrPath(g, wx - 1.4, wy - 1.4, winW + 2.8, winH + 2.8, 3); g.fillStyle = 'rgba(20,45,85,0.28)'; g.fill();
        rrPath(g, wx, wy, winW, winH, 2.2); g.fillStyle = lit ? '#ffecad' : '#a5c8ec'; g.fill();
        if (lit) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(wx + 2, wy + 2, winW - 4, 2); }
        g.fillStyle = 'rgba(30,60,100,0.24)'; g.fillRect(wx + winW / 2 - 0.8, wy, 1.6, winH);
      }
    }
    // entrance
    rrPath(g, -22, -31, 44, 33, 5); g.fillStyle = '#294672'; g.fill();
    rrPath(g, -10, -25, 20, 24, 4); g.fillStyle = '#ffe7a6'; g.fill();
    rrPath(g, -10, -25, 20, 24, 4); g.strokeStyle = '#ffd166'; g.lineWidth = 1.8; g.stroke();
    g.beginPath(); g.moveTo(0, -24); g.lineTo(0, -2); g.strokeStyle = 'rgba(120,80,10,0.4)'; g.lineWidth = 1.1; g.stroke();
    // striped canopy
    const sy = -36;
    for (let i = 0; i < 5; i++) {
      const x = -25 + i * 10, col = i % 2 === 0 ? '#ff8c6b' : '#fff3dc';
      rrPath(g, x, sy, 10, 8, 1.2); g.fillStyle = col; g.fill();
      g.beginPath(); g.arc(x + 5, sy + 8, 5, 0, Math.PI); g.fillStyle = col; g.fill();
    }
    // shrubs
    circleFill(g, -42, -3, 8, '#3e8a5e'); circleFill(g, -46, -7, 5.5, '#5aa873');
    circleFill(g, 42, -3, 8, '#3e8a5e'); circleFill(g, 46, -7, 5.5, '#5aa873');
  }

  function drawCafe(g, lvl, t) {
    const pal = BIZ_COLORS.cafe;
    const vis = Math.min(lvl, 5);
    const bodyH = 68 + (vis - 1) * 7;
    const bw = 104;
    ellipseFill(g, 0, 3, 66, 13, 'rgba(24,52,42,0.2)');
    // parasol table on the left
    const tx = -bw / 2 - 19;
    ellipseFill(g, tx, 2, 18, 5.5, 'rgba(24,52,42,0.16)');
    g.strokeStyle = '#8a6a4a'; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(tx, 0); g.lineTo(tx, -42); g.stroke();
    g.save(); g.beginPath(); g.ellipse(tx, -44, 21, 11.5, 0, 0, TAU); g.clip();
    for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 === 0 ? '#ff8a5c' : '#fff1dc'; g.fillRect(tx - 22 + i * 8.8, -60, 9.4, 30); }
    g.restore();
    g.beginPath(); g.ellipse(tx, -44, 21, 11.5, 0, 0, TAU); g.strokeStyle = 'rgba(105,55,25,0.25)'; g.lineWidth = 1.2; g.stroke();
    circleFill(g, tx, -56.5, 2.6, '#ffd166');
    g.fillStyle = '#8a6a4a'; g.fillRect(tx - 1.6, -20, 3.2, 20);
    g.beginPath(); g.ellipse(tx, -20, 15, 5.2, 0, 0, TAU); g.fillStyle = '#fff3dc'; g.fill();
    g.strokeStyle = '#dcbb8d'; g.lineWidth = 1.3; g.stroke();
    circleFill(g, tx - 3, -23.5, 2.3, '#ffffff');
    // body
    g.save();
    g.shadowColor = 'rgba(60,30,15,0.32)'; g.shadowBlur = 15; g.shadowOffsetY = 8;
    rrPath(g, -bw / 2, -bodyH, bw, bodyH + 4, 7); g.fillStyle = vGrad(g, -bodyH, 4, pal.wallTop, pal.wallBot); g.fill();
    g.restore();
    g.save(); rrPath(g, -bw / 2, -bodyH, bw, bodyH + 4, 7); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(-bw / 2, -bodyH, 16, bodyH + 4);
    g.fillStyle = 'rgba(90,35,10,0.10)'; g.fillRect(bw / 2 - 16, -bodyH, 16, bodyH + 4);
    g.restore();
    // parapet
    rrPath(g, -bw / 2 - 5, -bodyH - 6, bw + 10, 10, 3); g.fillStyle = '#f7e7c9'; g.fill();
    if (vis >= 4) { rrPath(g, -bw / 2 - 5, -bodyH - 9, bw + 10, 4, 2); g.fillStyle = '#ffd166'; g.fill(); }
    // rooftop sign
    const signY = -bodyH - 34;
    g.fillStyle = '#c9a87a'; g.fillRect(-15, -bodyH - 12, 3, 7); g.fillRect(12, -bodyH - 12, 3, 7);
    g.save(); g.shadowColor = 'rgba(60,30,15,0.25)'; g.shadowBlur = 8; g.shadowOffsetY = 4;
    rrPath(g, -23, signY, 46, 22, 7); g.fillStyle = '#fffaf0'; g.fill(); g.restore();
    rrPath(g, -23, signY, 46, 22, 7); g.strokeStyle = '#e5cda8'; g.lineWidth = 1.6; g.stroke();
    rrPath(g, -9, signY + 8, 14, 9, 2.5); g.fillStyle = '#9a5a2b'; g.fill();
    g.strokeStyle = '#9a5a2b'; g.lineWidth = 2; g.beginPath(); g.arc(5.8, signY + 12.5, 3.4, -Math.PI / 2, Math.PI / 2); g.stroke();
    g.lineWidth = 1.8; g.beginPath(); g.moveTo(-12, signY + 18.5); g.lineTo(10, signY + 18.5); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.8; g.lineCap = 'round';
    for (let k = 0; k < 2; k++) {
      const sx = -4 + k * 8, ph = t * 2.4 + k * 1.5;
      g.beginPath(); g.moveTo(sx, signY - 1);
      g.quadraticCurveTo(sx + Math.sin(ph) * 4, signY - 5, sx + Math.sin(ph + 1) * 2, signY - 9.5); g.stroke();
    }
    // striped awning
    const ay = -bodyH + 5, stripes = 6, sw = (bw + 8) / stripes;
    for (let i = 0; i < stripes; i++) {
      const x = -bw / 2 - 4 + i * sw, col = i % 2 === 0 ? '#fff1dc' : '#ff8a5c';
      rrPath(g, x, ay, sw, 11, 1.5); g.fillStyle = col; g.fill();
      g.beginPath(); g.arc(x + sw / 2, ay + 11, sw / 2, 0, Math.PI); g.fillStyle = col; g.fill();
    }
    // big window
    const wy = -bodyH + 30, wh = bodyH - 46;
    rrPath(g, -40, wy, 41, wh, 8); g.fillStyle = vGrad(g, wy, wy + wh, '#ffefc4', '#ffd27f'); g.fill();
    g.strokeStyle = 'rgba(120,65,30,0.32)'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(150,85,40,0.42)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-19.5, wy); g.lineTo(-19.5, wy + wh); g.moveTo(-40, wy + wh / 2); g.lineTo(1, wy + wh / 2); g.stroke();
    g.save(); rrPath(g, -40, wy, 41, wh, 8); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(-30, wy); g.lineTo(-20, wy); g.lineTo(-34, wy + wh); g.lineTo(-44, wy + wh); g.closePath(); g.fill();
    g.restore();
    // door
    rrPath(g, 10, -31, 29, 33, 6); g.fillStyle = '#7d4a2c'; g.fill();
    rrPath(g, 14, -26, 21, 17, 4); g.fillStyle = '#ffe2a4'; g.fill();
    circleFill(g, 33, -12, 2.2, '#ffd166');
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(14, -7); g.lineTo(35, -7); g.stroke();
    // plinth
    rrPath(g, -bw / 2 - 2, -5, bw + 4, 7, 3); g.fillStyle = 'rgba(95,48,22,0.16)'; g.fill();
    // chalkboard
    const bx = bw / 2 + 19;
    g.save(); g.translate(bx, -12); g.rotate(-0.08);
    g.fillStyle = '#8b6a48'; g.fillRect(-8, -16, 3, 30); g.fillRect(5, -16, 3, 30);
    rrPath(g, -13, -16, 26, 25, 3); g.fillStyle = '#35443f'; g.fill(); g.strokeStyle = '#c9a77a'; g.lineWidth = 1.8; g.stroke();
    g.fillStyle = '#ffd166'; g.font = '900 12px ' + FONT_STACK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, -3);
    g.restore();
    // potted plants
    for (const px of [-bw / 2 - 1, bw / 2 - 2]) {
      rrPath(g, px - 6, -14, 12, 14, 3); g.fillStyle = '#e2a06d'; g.fill();
      circleFill(g, px, -18, 8.5, '#3e8760'); circleFill(g, px - 3.5, -21, 6, '#5aa873');
      circleFill(g, px + 3, -22, 2.2, '#ff9db1');
    }
  }

  function drawShop(g, lvl, t) {
    const pal = BIZ_COLORS.shop;
    const vis = Math.min(lvl, 5);
    const bodyH = 82 + (vis - 1) * 8;
    const bw = 96;
    ellipseFill(g, 0, 4, 64, 13, 'rgba(24,52,42,0.2)');
    g.save();
    g.shadowColor = 'rgba(14,50,48,0.3)'; g.shadowBlur = 15; g.shadowOffsetY = 9;
    rrPath(g, -bw / 2, -bodyH, bw, bodyH + 4, 7);
    g.fillStyle = vGrad(g, -bodyH, 4, pal.wallTop, pal.wallBot); g.fill();
    g.restore();
    g.save(); rrPath(g, -bw / 2, -bodyH, bw, bodyH + 4, 7); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.13)'; g.fillRect(-bw / 2, -bodyH, 16, bodyH + 4);
    g.fillStyle = 'rgba(8,45,45,0.11)'; g.fillRect(bw / 2 - 16, -bodyH, 16, bodyH + 4);
    g.restore();
    // cornice
    rrPath(g, -bw / 2 - 5, -bodyH - 6, bw + 10, 9, 4); g.fillStyle = '#f6e7d2'; g.fill();
    if (vis >= 4) { rrPath(g, -bw / 2 - 5, -bodyH - 9, bw + 10, 4, 2); g.fillStyle = '#ffd166'; g.fill(); }
    // rooftop shopping bag sign
    const bagTop = -bodyH - 33, bagW = 27, bagH = 22;
    g.strokeStyle = '#fff3e2'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.arc(0, bagTop, 8, Math.PI, 0); g.stroke();
    rrPath(g, -bagW / 2, bagTop, bagW, bagH, 5);
    g.fillStyle = vGrad(g, bagTop, bagTop + bagH, '#ffa0b3', '#e9778e'); g.fill();
    g.strokeStyle = 'rgba(150,50,75,0.25)'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.32)'; g.fillRect(-bagW / 2 + 4, bagTop + 4, 3, bagH - 8);
    starPath(g, 0, bagTop + 11, 5, 2, 4); g.fillStyle = '#ffe7a6'; g.fill();
    // striped awning
    const ay = -bodyH + 5, stripes = 6, sw = (bw + 8) / stripes;
    for (let i = 0; i < stripes; i++) {
      const x = -bw / 2 - 4 + i * sw, col = i % 2 === 0 ? '#ef7f95' : '#fff1dc';
      rrPath(g, x, ay, sw, 11, 1.5); g.fillStyle = col; g.fill();
      g.beginPath(); g.arc(x + sw / 2, ay + 11, sw / 2, 0, Math.PI); g.fillStyle = col; g.fill();
    }
    // display window with a dress
    const wy = -bodyH + 28, wh = bodyH - 44;
    rrPath(g, -40, wy, 42, wh, 8); g.fillStyle = vGrad(g, wy, wy + wh, '#fff0cf', '#ffd88e'); g.fill();
    g.strokeStyle = 'rgba(110,60,40,0.3)'; g.lineWidth = 2; g.stroke();
    const dx = -19, dyBottom = wy + wh - 5, dh = Math.min(wh - 16, 34), topY = dyBottom - dh;
    g.strokeStyle = '#b07a52'; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(dx, dyBottom); g.lineTo(dx, topY + 2); g.stroke();
    g.beginPath(); g.arc(dx, topY + 1.4, 2.2, Math.PI * 0.15, Math.PI * 1.2); g.stroke();
    g.beginPath(); g.moveTo(dx - 6, topY + 4); g.lineTo(dx + 6, topY + 4); g.lineTo(dx + 5, topY + dh * 0.38); g.lineTo(dx - 5, topY + dh * 0.38); g.closePath(); g.fillStyle = '#ef7f95'; g.fill();
    g.beginPath(); g.moveTo(dx - 5, topY + dh * 0.38); g.lineTo(dx + 5, topY + dh * 0.38); g.lineTo(dx + 11, dyBottom); g.lineTo(dx - 11, dyBottom); g.closePath(); g.fillStyle = '#f58ba0'; g.fill();
    g.fillStyle = '#ffe7a6'; g.fillRect(dx - 5.5, topY + dh * 0.35, 11, 2.2);
    g.strokeStyle = 'rgba(160,55,80,0.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(dx, topY + dh * 0.42); g.lineTo(dx, dyBottom); g.stroke();
    g.save(); rrPath(g, -40, wy, 42, wh, 8); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.24)'; g.beginPath(); g.moveTo(-31, wy); g.lineTo(-23, wy); g.lineTo(-37, wy + wh); g.lineTo(-45, wy + wh); g.closePath(); g.fill();
    g.restore();
    // door
    rrPath(g, 10, -35, 30, 37, 7); g.fillStyle = '#2f7f70'; g.fill();
    rrPath(g, 14, -30, 22, 20, 4); g.fillStyle = '#ffecb8'; g.fill();
    g.strokeStyle = 'rgba(20,70,60,0.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(25, -30); g.lineTo(25, -10); g.stroke();
    circleFill(g, 34, -13, 2.2, '#ffd166');
    g.strokeStyle = 'rgba(255,255,255,0.2)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(14, -5); g.lineTo(36, -5); g.stroke();
    // plinth
    rrPath(g, -bw / 2 - 2, -5, bw + 4, 7, 3); g.fillStyle = 'rgba(15,65,55,0.16)'; g.fill();
    // topiary pots
    for (const px of [-bw / 2 - 8, bw / 2 + 8]) {
      rrPath(g, px - 6, -14, 12, 14, 3); g.fillStyle = '#f3e0c2'; g.fill();
      circleFill(g, px, -19, 8.5, '#3e8760'); circleFill(g, px - 3.5, -22, 6, '#5aa873');
      circleFill(g, px + 2.5, -24, 2, '#ff9db1'); circleFill(g, px - 2.5, -27, 1.7, '#fff1f6');
    }
  }

  function drawArena(g, lvl, t) {
    const pal = BIZ_COLORS.arena;
    const vis = Math.min(lvl, 5);
    const bodyH = 92 + (vis - 1) * 10;
    const bw = 122;
    ellipseFill(g, 0, 5, 78, 15, 'rgba(24,42,44,0.2)');
    // red carpet spilling out front
    g.beginPath(); g.moveTo(-26, 0); g.lineTo(26, 0); g.lineTo(36, 12); g.lineTo(-36, 12); g.closePath(); g.fillStyle = '#cf4d5f'; g.fill();
    g.strokeStyle = 'rgba(255,220,160,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-32, 7.5); g.lineTo(32, 7.5); g.stroke();
    // body
    g.save();
    g.shadowColor = 'rgba(45,15,28,0.34)'; g.shadowBlur = 16; g.shadowOffsetY = 9;
    rrPath(g, -bw / 2, -bodyH, bw, bodyH + 4, 11);
    g.fillStyle = vGrad(g, -bodyH, 4, pal.wallTop, pal.wallBot); g.fill();
    g.restore();
    g.save(); rrPath(g, -bw / 2, -bodyH, bw, bodyH + 4, 11); g.clip();
    g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(-bw / 2, -bodyH, 17, bodyH + 4);
    g.fillStyle = 'rgba(35,8,20,0.12)'; g.fillRect(bw / 2 - 17, -bodyH, 17, bodyH + 4);
    g.restore();
    // cornice
    rrPath(g, -bw / 2 - 4, -bodyH - 5, bw + 8, 9, 4); g.fillStyle = '#f2ddc7'; g.fill();
    if (vis >= 4) { rrPath(g, -bw / 2 - 4, -bodyH - 8, bw + 8, 4, 2); g.fillStyle = '#ffd166'; g.fill(); }
    // pediment + star
    rrPath(g, -28, -bodyH - 14, 56, 11, 5); g.fillStyle = '#7e3f55'; g.fill();
    rrPath(g, -17, -bodyH - 21, 34, 9, 4); g.fillStyle = '#8e4a60'; g.fill();
    starPath(g, 0, -bodyH - 32, 11, 4.8, 5); g.fillStyle = '#ffd166'; g.fill();
    g.strokeStyle = '#dfa339'; g.lineWidth = 1.4; g.stroke();
    // pilasters
    for (const px of [-bw / 2 + 9, bw / 2 - 19]) {
      rrPath(g, px, -bodyH + 8, 10, bodyH - 8, 4); g.fillStyle = '#f2ddc7'; g.fill();
      rrPath(g, px - 1.5, -bodyH + 7, 13, 5, 2); g.fillStyle = '#ffd166'; g.fill();
      rrPath(g, px - 1.5, -6, 13, 5, 2); g.fillStyle = '#ffd166'; g.fill();
      g.strokeStyle = 'rgba(150,100,80,0.28)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(px + 3.3, -bodyH + 14); g.lineTo(px + 3.3, -9); g.moveTo(px + 6.6, -bodyH + 14); g.lineTo(px + 6.6, -9); g.stroke();
    }
    // arched double doors
    rrPath(g, -23, -52, 46, 54, 10); g.fillStyle = '#452634'; g.fill();
    rrPath(g, -20, -48, 19, 48, 6); g.fillStyle = '#6b3a4b'; g.fill();
    rrPath(g, 1, -48, 19, 48, 6); g.fillStyle = '#5a3040'; g.fill();
    rrPath(g, -16, -43, 11, 17, 4); g.fillStyle = '#ffdf9e'; g.fill();
    rrPath(g, 5, -43, 11, 17, 4); g.fillStyle = '#ffdf9e'; g.fill();
    g.fillStyle = 'rgba(20,10,15,0.35)'; g.fillRect(-1, -48, 2, 48);
    circleFill(g, -4, -22, 2, '#ffd166'); circleFill(g, 4, -22, 2, '#ffd166');
    rrPath(g, -23, -52, 46, 54, 10); g.strokeStyle = 'rgba(255,209,102,0.75)'; g.lineWidth = 2; g.stroke();
    // marquee
    const my = -bodyH + 10;
    g.save(); g.shadowColor = 'rgba(30,12,20,0.3)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
    rrPath(g, -44, my, 88, 26, 7); g.fillStyle = '#fff4dc'; g.fill(); g.restore();
    rrPath(g, -44, my, 88, 26, 7); g.fillStyle = '#fff4dc'; g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 2.2; g.stroke();
    g.fillStyle = '#8e3a4c'; g.font = '900 10px ' + FONT_STACK; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('SHOWTIME', 0, my + 13.6);
    let bi = 0;
    const phase = Math.floor(t * 4);
    const bulb = (x, y) => { circleFill(g, x, y, 2, ((bi++ + phase) % 2 === 0) ? '#ffc93d' : '#d3b184'); };
    for (let i = 0; i < 6; i++) { const x = -37.5 + i * 15; bulb(x, my + 3.5); bulb(x, my + 22.5); }
    for (const yy of [my + 8.2, my + 17.8]) { bulb(-40.3, yy); bulb(40.3, yy); }
  }

  function drawTinyLock(g, cx, cy, size, color) {
    g.save();
    g.strokeStyle = color; g.fillStyle = color; g.lineWidth = Math.max(1.5, size * 0.2); g.lineCap = 'round';
    g.beginPath(); g.arc(cx, cy - size * 0.12, size * 0.3, Math.PI, 0); g.stroke();
    rrPath(g, cx - size * 0.46, cy - size * 0.1, size * 0.92, size * 0.7, size * 0.16); g.fill();
    circleFill(g, cx, cy + size * 0.24, size * 0.1, 'rgba(255,255,255,0.75)');
    g.restore();
  }
  function drawLockDisc(g, cx, cy, r, hovered) {
    g.save();
    g.shadowColor = 'rgba(20,40,32,0.24)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
    circleFill(g, cx, cy, r, hovered ? '#fff8e9' : '#fffdf6');
    g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.lineWidth = 1.5; g.strokeStyle = '#e4dccd'; g.beginPath(); g.arc(cx, cy, r - 0.75, 0, TAU); g.stroke();
    drawTinyLock(g, cx, cy + 1, r * 0.95, '#4a5566');
    g.restore();
  }
  function badgeWidth(key, owned) {
    // cached text metrics are measured while drawing; these are safe fallback bounds
    return owned ? BIZ[key].name.length * 6.4 + 60 : BIZ[key].name.length * 6.2 + 88;
  }
  function drawBadgeFor(g, item, m, owned, key) {
    const lvl = state.buildings[key].level;
    const text = owned ? `${BIZ[key].name} · Lv ${lvl}` : `${BIZ[key].name} · ${money(BIZ[key].unlock)}`;
    const fs = W < 400 ? 10.5 : 11.5;
    g.save();
    g.font = `800 ${fs}px ${FONT_STACK}`;
    const tw = g.measureText(text).width;
    const padL = owned ? 21 : 31, padR = 11;
    const bw = tw + padL + padR, bh = 25;
    const x = item.x - bw / 2, y = item.y + 15;
    g.shadowColor = 'rgba(20,40,32,0.2)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
    rrPath(g, x, y, bw, bh, 12.5); g.fillStyle = owned ? 'rgba(255,253,247,0.97)' : 'rgba(244,243,236,0.96)'; g.fill();
    g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0;
    g.lineWidth = 1; g.strokeStyle = owned ? 'rgba(210,218,208,0.9)' : 'rgba(200,204,200,0.9)';
    rrPath(g, x + 0.5, y + 0.5, bw - 1, bh - 1, 12); g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'left';
    if (owned) {
      circleFill(g, x + 13, y + bh / 2, 4, BIZ[key].c2);
      g.fillStyle = '#1b2539'; g.fillText(text, x + padL, y + bh / 2 + 0.5);
    } else {
      drawTinyLock(g, x + 14.5, y + bh / 2, 9.5, '#5f6b77');
      g.fillStyle = '#606c78'; g.fillText(text, x + padL, y + bh / 2 + 0.5);
    }
    g.restore();
    item.badgeRect = { x, y, w: bw, h: bh };
  }

  function drawBubble(g, item, time, hovered) {
    const bub = item.rt.bubble;
    if (!bub) return;
    const s = scene.s;
    const minGap = Math.max(36, 46 * s);
    const cy = Math.max(item.floorY, item.y - item.metrics.total * s - minGap) + Math.sin(time * 2.3 + bub.seed) * 3.2;
    const cx = item.x + Math.sin(time * 1.4 + bub.seed * 1.7) * 2.5;
    const r = 21.5 * (hovered ? 1.09 : 1) * (W < 420 ? 1.04 : 1);
    const age = bub.age, life = bub.life;
    let alpha = 1;
    if (age > life - 2.2) alpha = 0.55 + 0.45 * Math.abs(Math.sin(age * 9));
    const appear = age < 0.3 ? easeOutBack(clamp(age / 0.3, 0, 1)) : 1;
    g.save();
    g.globalAlpha = alpha;
    g.translate(cx, cy); g.scale(appear, appear);
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.4 + bub.seed);
    const halo = g.createRadialGradient(0, 0, r * 0.55, 0, 0, r * 1.6 + pulse * 5);
    halo.addColorStop(0, 'rgba(255,214,102,0.45)'); halo.addColorStop(1, 'rgba(255,214,102,0)');
    g.fillStyle = halo; g.beginPath(); g.arc(0, 0, r * 1.6 + pulse * 5, 0, TAU); g.fill();
    if (age < 0.9) {
      const q = age / 0.9;
      g.strokeStyle = `rgba(255,255,255,${((1 - q) * 0.7).toFixed(3)})`; g.lineWidth = 2.5;
      g.beginPath(); g.arc(0, 0, r + q * 18, 0, TAU); g.stroke();
    }
    g.fillStyle = 'rgba(20,40,35,0.22)';
    g.beginPath(); g.ellipse(2, r * 0.95, r * 0.7, r * 0.26, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-6, r * 0.8); g.lineTo(6, r * 0.8); g.lineTo(1.5, r * 1.32); g.closePath();
    g.fillStyle = '#efa11c'; g.fill();
    const coinGrad = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.15, 0, 0, r * 1.05);
    coinGrad.addColorStop(0, '#fff3bf'); coinGrad.addColorStop(0.55, '#ffd15c'); coinGrad.addColorStop(1, '#f1a31c');
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = coinGrad; g.fill();
    g.lineWidth = 2; g.strokeStyle = '#dd8f12'; g.stroke();
    g.beginPath(); g.arc(0, 0, r * 0.78, 0, TAU); g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.stroke();
    g.fillStyle = '#8a4f06'; g.font = `900 ${Math.round(r * 1.08)}px ${FONT_STACK}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('$', 0, 1.5);
    const sp = 0.62 + 0.38 * Math.sin(time * 4.2 + bub.seed);
    g.globalAlpha = alpha * sp;
    starPath(g, r * 0.72, -r * 0.72, 6, 2.4, 4); g.fillStyle = '#fffdf2'; g.fill();
    g.restore();
    item.bubblePos.x = cx; item.bubblePos.y = cy - 2; item.bubblePos.r = r + 13;
  }

  function drawSceneBuilding(g, item, time) {
    const key = item.key, b = state.buildings[key], owned = b.owned;
    const lv = owned ? b.level : 1;
    const m = buildingMetrics(key, lv, owned);
    const s = scene.s;
    const hovered = !!(hoverTarget && hoverTarget.type === 'building' && hoverTarget.key === key);
    const pulse = Math.min(1, item.rt.pulse);
    const lift = (hovered ? 4 : 0) + pulse * 4;
    const sc = 1 + pulse * 0.03 + (hovered ? 0.015 : 0);
    const topY = item.y - m.total * s;
    item.drawnTop = topY; item.metrics = m; item.curLv = lv; item.owned = owned;

    if (hovered) {
      const glow = g.createRadialGradient(item.x, item.y - 6, 4, item.x, item.y - 6, 96 * s);
      glow.addColorStop(0, owned ? 'rgba(255,255,255,0.44)' : 'rgba(255,255,255,0.3)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = glow; g.beginPath(); g.ellipse(item.x, item.y - 6, 96 * s, 60 * s, 0, 0, TAU); g.fill();
    }
    g.save();
    g.translate(item.x, item.y - lift);
    g.scale(s * sc, s * sc);
    if (key === 'hotel') drawHotel(g, lv, time);
    else if (key === 'cafe') drawCafe(g, lv, time);
    else if (key === 'shop') drawShop(g, lv, time);
    else drawArena(g, lv, time);
    g.restore();

    if (!owned) {
      const half = (key === 'cafe' ? 80 : key === 'arena' ? 82 : key === 'shop' ? 72 : 62) * s;
      const left = item.x - half, right = item.x + half;
      const top = topY - lift - 8, bottom = item.y - lift + 10;
      g.save();
      g.beginPath(); g.rect(left, top, right - left, bottom - top); g.clip();
      g.globalCompositeOperation = 'saturation'; g.fillStyle = 'hsl(0,0%,50%)';
      g.fillRect(left, top, right - left, bottom - top);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(244,246,240,0.36)';
      g.fillRect(left, top, right - left, bottom - top);
      g.restore();
      item.lockY = topY - lift - 24;
      drawLockDisc(g, item.x, item.lockY, 17, hovered);
    } else {
      item.lockY = null;
    }
    drawBadgeFor(g, item, m, owned, key);
    if (!owned || !item.rt.bubble) {
      item.bubblePos.x = -999; item.bubblePos.y = -999;
      item.bubblePos.r = 0;
    }
    const halfW = (key === 'cafe' ? 80 : key === 'arena' ? 82 : key === 'shop' ? 72 : 62) * s;
    const hitTop = owned ? topY - 16 : (item.lockY - 24);
    item.hit = { x: item.x - halfW, y: hitTop, w: halfW * 2, h: (item.y + 43) - hitTop };
  }

  /* =====================================================================
     Animated traffic, particles, floaters
     ===================================================================== */
  function buildCars() {
    const rng = mulberry32(20260401);
    const out = [];
    const addRoad = (road, count) => {
      for (let i = 0; i < count; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const spread = (Math.floor(i / 2) + rng() * 0.55 + 0.15) / Math.ceil(count / 2);
        out.push({
          road, dir,
          u: dir > 0 ? spread : 1 - spread,
          speed: (road.len > 760 ? 170 : 130) * (0.82 + rng() * 0.42),
          color: CAR_COLORS[Math.floor(rng() * CAR_COLORS.length)],
          style: rng() < 0.22 ? 'van' : 'car'
        });
      }
    };
    addRoad(scene.roadH, 5);
    addRoad(scene.roadV, 4);
    cars = out;
  }

  function updateCars(dt) {
    for (const car of cars) {
      car.u += car.dir * car.speed * dt / car.road.len;
      if (car.u > 1.1) car.u = -0.1;
      else if (car.u < -0.1) car.u = 1.1;
    }
  }

  function drawCars(g) {
    const s = scene.s;
    for (const car of cars) {
      const road = car.road;
      const offset = road.half * 0.44 * car.dir;
      const x = road.a.x + road.dx * car.u + road.nx * offset;
      const y = road.a.y + road.dy * car.u + road.ny * offset;
      const angle = Math.atan2(road.dy, road.dx) + (car.dir < 0 ? Math.PI : 0);
      const len = (car.style === 'van' ? 40 : 32) * s;
      const wid = (car.style === 'van' ? 20 : 17) * s;
      g.save();
      g.translate(x, y);
      g.rotate(angle);
      ellipseFill(g, 1.5, 3, len * 0.62, wid * 0.66, 'rgba(18,32,42,0.24)');
      g.fillStyle = '#26303b';
      rrPath(g, -len * 0.33, -wid / 2 - 1.4, len * 0.23, 3 * s, 1.5 * s); g.fill();
      rrPath(g, len * 0.13, -wid / 2 - 1.4, len * 0.23, 3 * s, 1.5 * s); g.fill();
      rrPath(g, -len * 0.33, wid / 2 - 1.6, len * 0.23, 3 * s, 1.5 * s); g.fill();
      rrPath(g, len * 0.13, wid / 2 - 1.6, len * 0.23, 3 * s, 1.5 * s); g.fill();
      const body = g.createLinearGradient(0, -wid / 2, 0, wid / 2);
      body.addColorStop(0, '#ffffff'); body.addColorStop(0.18, car.color); body.addColorStop(1, car.color);
      rrPath(g, -len / 2, -wid / 2, len, wid, 5.5 * s);
      g.fillStyle = body; g.fill();
      g.strokeStyle = 'rgba(20,35,45,0.2)'; g.lineWidth = 1; g.stroke();
      // roof + glass
      rrPath(g, -len * 0.2, -wid * 0.36, len * 0.46, wid * 0.72, 3.2 * s);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fill();
      rrPath(g, len * 0.04, -wid * 0.32, len * 0.16, wid * 0.64, 2.2 * s);
      g.fillStyle = '#354b63'; g.fill();
      rrPath(g, -len * 0.19, -wid * 0.3, len * 0.12, wid * 0.6, 2 * s);
      g.fillStyle = '#48627f'; g.fill();
      // lights
      circleFill(g, len / 2 - 1.5 * s, -wid * 0.3, 1.6 * s, '#fff0a8');
      circleFill(g, len / 2 - 1.5 * s, wid * 0.3, 1.6 * s, '#fff0a8');
      circleFill(g, -len / 2 + 1.2 * s, -wid * 0.3, 1.3 * s, '#ff6b5f');
      circleFill(g, -len / 2 + 1.2 * s, wid * 0.3, 1.3 * s, '#ff6b5f');
      g.restore();
    }
  }

  const COIN_COLORS = ['#ffd15c', '#ffbf3f', '#ffe08a', '#ffc94a'];
  const SPARK_COLORS = ['#fff6cf', '#ffe08a', '#ffffff', '#ffd166'];
  const CONFETTI_COLORS = ['#ff8f6b', '#ffd166', '#63a9e8', '#7fd4b0', '#c79bea', '#f58ca0', '#ffb35c'];

  function bumpBuilding(key, strength) {
    const item = sceneItems.find(it => it.key === key);
    if (item) item.rt.pulse = Math.max(item.rt.pulse, 0.85 * (strength || 1));
  }

  function emitBurstAt(x, y, count, type) {
    for (let i = 0; i < count; i++) {
      const angle = rand(0, TAU);
      const speed = type === 'coin' ? rand(70, 230) : rand(40, 180);
      const life = rand(0.55, 1.05);
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (type === 'coin' ? 110 : 60),
        gravity: type === 'coin' ? 420 : 260,
        life, maxLife: life,
        size: type === 'coin' ? rand(4, 6.5) : rand(3, 6),
        rot: rand(0, TAU), vr: rand(-7, 7),
        kind: type || 'spark',
        color: type === 'coin' ? COIN_COLORS[Math.floor(Math.random() * COIN_COLORS.length)] : SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)]
      });
    }
  }
  function emitBurst(key, count, type) {
    const item = sceneItems.find(it => it.key === key);
    if (!item) return;
    const m = buildingMetrics(key, state.buildings[key].owned ? state.buildings[key].level : 1, state.buildings[key].owned);
    const y = item.y - Math.min(item.metrics ? item.metrics.total : m.total, m.total) * scene.s * 0.6;
    emitBurstAt(item.x, y, count, type || 'coin');
  }
  function emitConfetti() {
    const s = scene.s;
    for (let i = 0; i < 110; i++) {
      const life = rand(2.2, 4.2);
      particles.push({
        x: rand(0, W), y: rand(-H * 0.2, H * 0.18),
        vx: rand(-45, 45), vy: rand(40, 150),
        gravity: rand(40, 90),
        life, maxLife: life,
        size: rand(4, 8) * Math.max(0.85, s * 0.9),
        rot: rand(0, TAU), vr: rand(-6, 6),
        kind: 'confetti',
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        sway: rand(0, TAU)
      });
    }
  }
  function celebrate() {
    emitConfetti();
    for (const it of sceneItems) {
      if (state.buildings[it.key].owned) emitBurst(it.key, 30, 'spark');
    }
  }
  function addFloaterAt(x, y, text, color, size) {
    floaters.push({ x, y, text, color: color || '#fff6d4', size: size || 15, life: 1.25, maxLife: 1.25, vy: 42 });
  }
  function addFloaterAtBuilding(key, text, color) {
    const item = sceneItems.find(it => it.key === key);
    if (!item) return;
    const s = scene.s;
    const total = item.metrics ? item.metrics.total : buildingMetrics(key, state.buildings[key].owned ? state.buildings[key].level : 1, true).total;
    addFloaterAt(item.x, Math.max(item.floorY + 16, item.y - total * s - 20), text, color, 16);
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      if (p.kind === 'confetti') p.vx += Math.sin((p.life * 3 + p.sway)) * 26 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  }
  function drawParticles(g) {
    for (const p of particles) {
      const alpha = clamp(p.life / Math.min(0.35, p.maxLife * 0.4), 0, 1);
      g.save();
      g.globalAlpha = alpha;
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      if (p.kind === 'coin') {
        ellipseFill(g, 1, 1.5, p.size, p.size * 0.86, 'rgba(40,30,5,0.22)');
        circleFill(g, 0, 0, p.size, p.color);
        g.strokeStyle = 'rgba(170,105,10,0.65)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, p.size - 0.7, 0, TAU); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.arc(-p.size * 0.3, -p.size * 0.32, p.size * 0.24, 0, TAU); g.fill();
      } else if (p.kind === 'confetti') {
        const scaleX = Math.cos(p.rot * 1.7 + p.sway);
        g.fillStyle = p.color;
        rrPath(g, -p.size, -p.size * 0.5, p.size * 2, p.size, 1.5); g.fill();
        g.globalAlpha = alpha * 0.35; g.fillStyle = '#fff';
        rrPath(g, -p.size, -p.size * 0.5, p.size * 2 * Math.abs(scaleX), p.size, 1.5); g.fill();
      } else {
        starPath(g, 0, 0, p.size, p.size * 0.42, 4);
        g.fillStyle = p.color; g.fill();
      }
      g.restore();
    }
  }

  function updateFloaters(dt) {
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      if (f.life <= 0) { floaters.splice(i, 1); continue; }
      f.y -= f.vy * dt;
      f.vy *= Math.pow(0.35, dt);
    }
  }
  function drawFloaters(g) {
    for (const f of floaters) {
      const age = f.maxLife - f.life;
      const inScale = age < 0.22 ? easeOutBack(clamp(age / 0.22, 0, 1)) : 1;
      const alpha = f.life < 0.35 ? clamp(f.life / 0.35, 0, 1) : 1;
      g.save();
      g.globalAlpha = alpha;
      g.translate(f.x, f.y);
      g.scale(inScale, inScale);
      g.font = `900 ${f.size}px ${FONT_STACK}`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = 4.2; g.strokeStyle = 'rgba(24,36,32,0.62)';
      g.strokeText(f.text, 0, 0);
      g.fillStyle = f.color;
      g.fillText(f.text, 0, 0);
      g.restore();
    }
  }

  /* =====================================================================
     Gameplay loop helpers: bubbles, offline earnings, input
     ===================================================================== */
  let goalAccum = 0;

  function nextBubbleDelay() { return rand(4.4, 7.2) / tipFreq(); }
  function bubbleValue(key) {
    return Math.max(12, Math.round(bizRate(key) * 2.4 * tipMult()));
  }
  function spawnBubble(item) {
    const b = state.buildings[item.key];
    if (!b || !b.owned) return;
    item.rt.bubble = {
      amount: bubbleValue(item.key),
      age: 0,
      life: 10.5 + state.projects.nightmarket * 0.6,
      seed: Math.random() * 20
    };
    item.rt.nextIn = Infinity;
  }
  function updateBubbles(dt) {
    for (const item of sceneItems) {
      const rt = item.rt;
      const b = state.buildings[item.key];
      if (!b.owned) { rt.bubble = null; rt.nextIn = Infinity; continue; }
      if (rt.bubble) {
        rt.bubble.age += dt;
        if (rt.bubble.age >= rt.bubble.life) {
          rt.bubble = null;
          rt.nextIn = rand(2.2, 4.2) / tipFreq();
        }
      } else {
        if (rt.nextIn === Infinity) rt.nextIn = 1.2 + Math.random() * 1.4;
        rt.nextIn -= dt;
        if (rt.nextIn <= 0) spawnBubble(item);
      }
    }
  }

  function collectBubble(item) {
    const rt = item.rt;
    if (!rt.bubble || !state.buildings[item.key].owned) return false;
    const amount = rt.bubble.amount;
    const x = item.bubblePos.x > -900 ? item.bubblePos.x : item.x;
    const y = item.bubblePos.y > -900 ? item.bubblePos.y : Math.max(item.floorY, item.y - 150);
    state.cash += amount;
    state.stats.tips += 1;
    rt.bubble = null;
    rt.nextIn = nextBubbleDelay();
    rt.pulse = 1;
    emitBurstAt(x, y, 14, 'coin');
    addFloaterAt(x, y - 22, `+${money(amount)}`, '#ffe08a', 17);
    bumpElement(els.cashValue);
    bumpElement(els.cashRate);
    Sfx.tip();
    dismissHint();
    afterStateChange({ goalsRebuild: false });
    checkGoalTransitions();
    saveNow(false);
    return true;
  }

  function pointOnStage(evt) {
    const rect = els.cityCanvas.getBoundingClientRect();
    return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
  }
  function hitTestPoint(x, y) {
    // Bubbles float on top of everything, so test them first.
    for (const item of sceneItems) {
      if (!item.rt.bubble) continue;
      const bp = item.bubblePos;
      if (bp.x < -900) continue;
      if (Math.hypot(x - bp.x, y - bp.y) <= bp.r) return { type: 'bubble', item };
    }
    let best = null;
    for (const item of sceneItems) {
      const h = item.hit;
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        if (!best || item.y > best.y) best = item;
      }
    }
    return best ? { type: 'building', item: best } : null;
  }

  function onCanvasMove(evt) {
    if (evt.pointerType === 'touch') return;
    const p = pointOnStage(evt);
    const hit = hitTestPoint(p.x, p.y);
    hoverTarget = hit ? { type: hit.type, key: hit.item.key } : null;
    els.cityCanvas.style.cursor = hit ? 'pointer' : 'default';
  }
  function onCanvasLeave() {
    hoverTarget = null;
    els.cityCanvas.style.cursor = 'default';
  }
  function onCanvasClick(evt) {
    Sfx.unlock();
    const p = pointOnStage(evt);
    const hit = hitTestPoint(p.x, p.y);
    if (!hit) { dismissHint(); return; }
    if (hit.type === 'bubble') {
      collectBubble(hit.item);
      hoverTarget = null;
      return;
    }
    dismissHint();
    Sfx.tap();
    openSheet('biz', { biz: hit.item.key });
  }

  function dismissHint() {
    if (hintDismissed) return;
    hintDismissed = true;
    clearTimeout(hintTimer);
    if (els.hintPill) els.hintPill.classList.add('is-hidden');
  }
  function armHint() {
    hintDismissed = false;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(dismissHint, 18000);
  }

  function offlineAmountFor(seconds) {
    return Math.floor(calcIncome(state) * clamp(seconds, 0, 4 * 3600) * 0.35);
  }
  function showOfflineEarnings(seconds, amount) {
    const capped = seconds > 4 * 3600;
    showDialog({
      art: '🌙',
      title: 'Welcome back, Mogul!',
      text: `Your city kept earning while you were away for ${formatDuration(seconds)}${capped ? ' (up to 4 hours counted)' : ''}.`,
      amount: `+${money(amount)}`,
      button: 'Collect earnings',
      onAction() {
        state.cash += amount;
        flashReward({ cash: amount });
        Sfx.claim();
        toast(`Collected ${money(amount)} in offline earnings`, 'success', '🌙');
        afterStateChange({ goalsRebuild: false });
        saveNow(false);
      }
    });
  }

  /* =====================================================================
     Frame loop, rendering, events & boot
     ===================================================================== */
  function updateFrame(dt) {
    const inc = incomePerSec();
    if (inc > 0) state.cash += inc * dt;
    const tr = touristRate();
    if (tr > 0) {
      const gain = tr * dt;
      state.tourists += gain;
      state.totalTourists += gain;
    }
    updateBubbles(dt);
    updateCars(dt);
    updateParticles(dt);
    updateFloaters(dt);
    for (const item of sceneItems) {
      if (item.rt.pulse > 0) item.rt.pulse = Math.max(0, item.rt.pulse - dt * 2.3);
    }
    uiAccum += dt;
    if (uiAccum >= 0.12) {
      uiAccum = 0;
      updateHud();
      refreshTrophy();
      updateSheetAffordability();
    }
    goalAccum += dt;
    if (goalAccum >= 0.25) {
      goalAccum = 0;
      checkGoalTransitions();
      updateGoalUI();
    }
    saveAccum += dt;
    if (saveAccum >= 5) {
      saveAccum = 0;
      saveNow(false);
    }
  }

  function renderFrame(time) {
    if (!ctx || !bgCanvas || !scene) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bgCanvas, 0, 0, W, H);
    drawCars(ctx);
    const ordered = sceneItems.slice().sort((a, b) => a.y - b.y);
    for (const item of ordered) drawSceneBuilding(ctx, item, time);
    // Bubbles sit above every building so they never tuck behind another roof.
    for (const item of sceneItems) {
      if (item.owned && item.rt.bubble) {
        const bh = !!(hoverTarget && hoverTarget.type === 'bubble' && hoverTarget.key === item.key);
        drawBubble(ctx, item, time, bh);
      }
    }
    drawParticles(ctx);
    drawFloaters(ctx);
  }

  function frame(now) {
    const dt = Math.min(0.1, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    if (!document.hidden && dt > 0) updateFrame(dt);
    renderFrame(now / 1000);
    requestAnimationFrame(frame);
  }

  function queueRelayout() {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => {
      resizeQueued = false;
      relayout();
    });
  }

  function onSheetClick(evt) {
    const claim = evt.target.closest('[data-claim]');
    if (claim) { claimGoal(claim.dataset.claim); return; }
    const buy = evt.target.closest('[data-buy]');
    if (buy) { handleBuy(buy); return; }
    const btn = evt.target.closest('button');
    if (!btn) return;
    if (btn.id === 'soundSwitch') { toggleSound(); return; }
    if (btn.id === 'saveNowBtn') { Sfx.save(); saveNow(true); return; }
    if (btn.id === 'resetOpenBtn') {
      const box = document.getElementById('resetBox');
      if (box) box.hidden = false;
      btn.hidden = true;
      Sfx.tap();
      return;
    }
    if (btn.id === 'resetCancelBtn') {
      const box = document.getElementById('resetBox');
      if (box) box.hidden = true;
      const open = document.getElementById('resetOpenBtn');
      if (open) open.hidden = false;
      Sfx.tap();
      return;
    }
    if (btn.id === 'resetConfirmBtn') { resetCity(); }
  }

  function trapFocus(evt, container) {
    if (evt.key !== 'Tab' || !container) return;
    const focusable = Array.from(container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter(node => !node.disabled && !node.hidden && node.getClientRects().length > 0);
    if (!focusable.length) { evt.preventDefault(); return; }
    const first = focusable[0], last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (evt.shiftKey) {
      if (active === first || !container.contains(active)) { evt.preventDefault(); last.focus(); }
    } else if (active === last || !container.contains(active)) {
      evt.preventDefault(); first.focus();
    }
  }

  function onKeyDown(evt) {
    if (els.dialogLayer.classList.contains('is-open')) {
      if (evt.key === 'Tab') { evt.preventDefault(); els.dialogBtn.focus(); }
      return;
    }
    if (evt.key === 'Escape' && sheetState.open) {
      evt.preventDefault();
      closeSheet();
      return;
    }
    if (sheetState.open) trapFocus(evt, els.sheet);
  }

  function onVisibilityChange() {
    if (isResetting) return;
    if (document.hidden) {
      hiddenAt = Date.now();
      saveNow(false);
      return;
    }
    lastFrameTime = performance.now();
    saveAccum = 0;
    if (!hiddenAt) return;
    const elapsed = (Date.now() - hiddenAt) / 1000;
    hiddenAt = 0;
    if (elapsed > 90) {
      const amount = offlineAmountFor(elapsed);
      if (amount >= 10) {
        showOfflineEarnings(elapsed, amount);
        return;
      }
    }
    if (elapsed > 1) {
      const inc = incomePerSec();
      const gain = touristRate() * elapsed;
      state.cash += inc * elapsed;
      state.tourists += gain;
      state.totalTourists += gain;
      afterStateChange({ goalsRebuild: false });
    }
  }

  function bindEvents() {
    els.navBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        if (tab === 'map') { closeSheet(); return; }
        if (sheetState.open && sheetState.kind === tab) { closeSheet(); return; }
        Sfx.unlock();
        Sfx.tap();
        openSheet(tab);
      });
    });
    els.goalsCountBtn.addEventListener('click', () => {
      Sfx.unlock();
      Sfx.tap();
      openSheet('goals');
    });
    els.goalsList.addEventListener('click', evt => {
      const btn = evt.target.closest('[data-claim]');
      if (!btn) return;
      Sfx.unlock();
      claimGoal(btn.dataset.claim);
    });
    els.sheetClose.addEventListener('click', closeSheet);
    els.scrim.addEventListener('click', closeSheet);
    els.sheetBody.addEventListener('click', onSheetClick);
    els.cityCanvas.addEventListener('pointermove', onCanvasMove);
    els.cityCanvas.addEventListener('pointerleave', onCanvasLeave);
    els.cityCanvas.addEventListener('click', onCanvasClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', queueRelayout);
    window.addEventListener('orientationchange', queueRelayout);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', () => saveNow(false));
    if ('ResizeObserver' in window) {
      try { new ResizeObserver(queueRelayout).observe(els.stage); } catch (e) { /* noop */ }
    }
  }

  function init() {
    cacheEls();
    initGoalCache();
    renderGoals();
    refreshTrophy();
    updateHud();
    relayout();
    bindEvents();
    armHint();
    lastFrameTime = performance.now();
    requestAnimationFrame(frame);
    saveAccum = 0;
    saveNow(false);
    if (offlineOffer) {
      const offer = offlineOffer;
      offlineOffer = null;
      setTimeout(() => showOfflineEarnings(offer.seconds, offer.amount), 240);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
