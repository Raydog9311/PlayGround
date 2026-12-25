// FIXWIRE — hands-on repair mini-games
import { icon, starsMarkup } from './art.js';
import { playSfx } from './audio.js';

const qs = (s, el = document) => el.querySelector(s);
const fmtTime = (s) => {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
};
const partIcon = (part) => ({ fuse: 'bolt', cord: 'chip', switch: 'target', element: 'flame', motor: 'gear', brushes: 'brush', gear: 'gear', board: 'board', valve: 'drop', psu: 'bolt', cooling: 'fan', disc: 'disc', stick: 'stick' }[part] || 'wrench');

let modal = null, body = null, titleEl = null, subEl = null, kickerEl = null, starsEl = null, timerEl = null;

function ensureModal() {
  if (modal) return;
  modal = qs('#minigameModal');
  body = qs('#mgBody', modal);
  titleEl = qs('#mgTitle', modal);
  subEl = qs('#mgSub', modal);
  kickerEl = qs('#mgKicker', modal);
  starsEl = qs('#mgStars', modal);
  timerEl = qs('#mgTimer', modal);
}

function setHeaderStars(n) {
  if (!starsEl) return;
  if (starsEl.dataset.n === String(n)) return;
  starsEl.dataset.n = String(n);
  starsEl.innerHTML = starsMarkup(n, 3, 'star-lg');
  starsEl.dataset.label = n === 3 ? 'Flawless' : n === 2 ? 'Solid' : 'It works';
}

/* ================================================================== */
/* 1. REPLACE — hold to unscrew, swap the part, re-seat screws         */
/* ================================================================== */
function gameReplace(root, opts, api) {
  const tools = opts.toolsLevel || 0;
  const def = opts.def;
  const positions = [
    ['10%', '12%'], ['90%', '12%'], ['8%', '50%'], ['92%', '50%'], ['10%', '88%'], ['90%', '88%'],
  ];
  // 0:TL 1:TR 2:ML 3:MR 4:BL 5:BR
  let pick;
  if (tools >= 2) pick = [0, 3, 4];
  else if (tools >= 1) pick = [0, 1, 4, 5];
  else pick = [0, 1, 2, 3, 4, 5];
  const total = pick.length;
  const holdMs = tools >= 2 ? 330 : tools >= 1 ? 380 : 430;
  const t3 = 24 + total * 1.4;
  const t2 = t3 + 22;
  const pIcon = partIcon(def.part);
  const partName = def.partName || 'Replacement part';

  root.innerHTML = `
    <div class="mg-replace">
      <div class="mg-steps">
        <div class="mg-step is-active" data-step="remove"><b>1</b><span>Open the back</span><i class="mg-step-count" data-count="remove">0/${total}</i></div>
        <div class="mg-step" data-step="swap"><b>2</b><span>Swap the part</span><i class="mg-step-count">—</i></div>
        <div class="mg-step" data-step="reinstall"><b>3</b><span>Re-seat &amp; seal</span><i class="mg-step-count" data-count="reinstall">0/${total}</i></div>
      </div>
      <div class="mg-replace-stage">
        <div class="mg-chassis" id="mgChassis">
          <div class="mg-chassis-brand"><span>BACK PANEL</span><span>${partName.toUpperCase()}</span></div>
          ${pick.map((posIdx, i) => `<button class="mg-screw" type="button" data-i="${i}" style="left:${positions[posIdx][0]};top:${positions[posIdx][1]}" aria-label="Screw ${i + 1}"><span class="mg-screw-ring"></span><span class="mg-screw-head"><i></i></span></button>`).join('')}
          <button class="mg-bay is-locked" id="mgBay" type="button">
            <span class="mg-bay-tag" id="mgBayTag">LOCKED</span>
            <span class="mg-bay-icon" id="mgBayIcon">${icon(pIcon)}</span>
            <span class="mg-bay-name" id="mgBayName">${partName}</span>
            <span class="mg-bay-sub" id="mgBaySub">Remove every screw first</span>
          </button>
        </div>
        <div class="mg-tray">
          <div class="mg-tray-title">PARTS TRAY</div>
          <button class="mg-newpart" id="mgNewPart" type="button" disabled>
            <span class="mg-newpart-icon">${icon(pIcon)}</span>
            <span class="mg-newpart-txt"><b>NEW IN BOX</b><em>${partName}</em></span>
          </button>
          <div class="mg-tray-note">${icon('info')} Click the open bay, then pick the new part.</div>
        </div>
      </div>
      <p class="mg-hint" id="mgReplaceHint"><b>Press &amp; hold</b> each screw to loosen it.</p>
    </div>`;

  const chassis = qs('#mgChassis', root), bay = qs('#mgBay', root), bayTag = qs('#mgBayTag', root);
  const bayIcon = qs('#mgBayIcon', root), bayName = qs('#mgBayName', root), baySub = qs('#mgBaySub', root);
  const newPart = qs('#mgNewPart', root), newPartTxt = qs('.mg-newpart-txt', root), hint = qs('#mgReplaceHint', root);
  const screws = [...root.querySelectorAll('.mg-screw')];
  let phase = 'remove'; // remove | swap | swapNew | reinstall | done
  let removed = 0, reinstalled = 0, activeBtn = null, activeRaf = 0, holdStart = 0, holdTimer = null;
  let finished = false, stepRaf = 0;

  function setStep(name) {
    root.querySelectorAll('.mg-step').forEach((el) => {
      const s = el.dataset.step;
      el.classList.toggle('is-active', s === name);
      const order = ['remove', 'swap', 'reinstall'];
      el.classList.toggle('is-done', order.indexOf(s) < order.indexOf(name));
    });
  }

  function beginHold(btn) {
    if (finished || phase === 'swap' || phase === 'swapNew' || phase === 'done') return;
    if (btn.classList.contains('is-done')) return;
    if (activeBtn) endHold();
    activeBtn = btn;
    holdStart = performance.now();
    btn.classList.add('is-holding');
    playSfx('ratchet');
    const tick = (now) => {
      if (activeBtn !== btn) return;
      const p = Math.min(1, (now - holdStart) / holdMs);
      btn.style.setProperty('--p', p);
      if (p >= 1) { finishScrew(btn); return; }
      activeRaf = requestAnimationFrame(tick);
    };
    activeRaf = requestAnimationFrame(tick);
  }

  function endHold() {
    if (!activeBtn) return;
    cancelAnimationFrame(activeRaf);
    if (!activeBtn.classList.contains('is-done')) {
      activeBtn.classList.remove('is-holding');
      activeBtn.style.setProperty('--p', 0);
    }
    activeBtn = null;
  }

  function finishScrew(btn) {
    cancelAnimationFrame(activeRaf);
    activeBtn = null;
    btn.classList.remove('is-holding');
    btn.classList.add('is-done');
    btn.style.setProperty('--p', 1);
    playSfx('screwDone');
    if (phase === 'remove') {
      removed++;
      const c = qs('[data-count="remove"]', root); if (c) c.textContent = `${removed}/${total}`;
      if (removed >= total) {
        phase = 'swap';
        setStep('swap');
        bay.classList.remove('is-locked'); bay.classList.add('is-ready');
        bayTag.textContent = 'OPEN';
        baySub.textContent = 'Click to lift out the old part';
        hint.innerHTML = 'Back is open — <b>click the faulty part</b> to pull it out.';
        screws.forEach((s, i) => setTimeout(() => s.classList.add('is-gone'), i * 45));
      }
    } else if (phase === 'reinstall') {
      reinstalled++;
      const c = qs('[data-count="reinstall"]', root); if (c) c.textContent = `${reinstalled}/${total}`;
      if (reinstalled >= total) {
        phase = 'done';
        finished = true;
        hint.innerHTML = 'Sealed tight. <b>Running a quick power test…</b>';
        chassis.classList.add('is-tested');
        setTimeout(() => {
          api.finish({ quality: api.qualityAtTime(), elapsed: api.elapsed(), mistakes: 0, stats: [{ label: 'Time', value: fmtTime(api.elapsed()) }, { label: 'Screws', value: total }] });
        }, 650);
      }
    }
  }

  function onScrewDown(e) {
    const btn = e.currentTarget;
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    beginHold(btn);
  }
  function onScrewKey(e) {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (e.type === 'keydown') { if (!e.repeat) beginHold(e.currentTarget); } else endHold();
  }
  screws.forEach((s) => {
    s.addEventListener('pointerdown', onScrewDown);
    s.addEventListener('keydown', onScrewKey);
    s.addEventListener('keyup', onScrewKey);
    s.addEventListener('blur', () => { if (activeBtn === s) endHold(); });
    s.addEventListener('contextmenu', (e) => e.preventDefault());
  });
  window.addEventListener('pointerup', endHold);
  window.addEventListener('pointercancel', endHold);

  function onBayClick() {
    if (phase === 'swap') {
      phase = 'swapNew';
      bay.classList.remove('is-ready'); bay.classList.add('is-emptied');
      bayTag.textContent = 'EMPTY';
      bayIcon.innerHTML = '';
      bayName.textContent = 'Bay is empty';
      baySub.textContent = 'Grab the new part from the tray →';
      newPart.disabled = false; newPart.classList.add('is-ready');
      hint.innerHTML = 'Old part out. <b>Pick up the new part</b> from the tray.';
      playSfx('pop');
    } else if (phase === 'remove') {
      bay.classList.remove('is-shake'); void bay.offsetWidth; bay.classList.add('is-shake');
      playSfx('error');
      hint.innerHTML = 'Not yet — <b>hold every screw</b> to loosen the back panel.';
    }
  }
  bay.addEventListener('click', onBayClick);

  function onNewPartClick() {
    if (phase !== 'swapNew') {
      if (phase === 'swap') {
        newPart.classList.remove('is-shake'); void newPart.offsetWidth; newPart.classList.add('is-shake');
        playSfx('error');
        hint.innerHTML = 'Pop the <b>old part</b> out first — click the open bay.';
      }
      return;
    }
    phase = 'reinstall';
    newPart.disabled = true; newPart.classList.remove('is-ready'); newPart.classList.add('is-used');
    newPartTxt.innerHTML = '<b>INSTALLED</b><em>Looking good</em>';
    bay.classList.remove('is-emptied'); bay.classList.add('is-fresh');
    bayTag.textContent = 'NEW';
    bayIcon.innerHTML = icon(pIcon);
    bayName.textContent = partName;
    baySub.textContent = 'Seated. Now close it up.';
    setStep('reinstall');
    removed = 0; reinstalled = 0;
    screws.forEach((s, i) => {
      setTimeout(() => {
        s.classList.remove('is-gone', 'is-done');
        s.style.setProperty('--p', 0);
        s.classList.add('is-again');
        if (i === 0) { /* first glow ring is handled by CSS */ }
      }, 70 + i * 55);
    });
    hint.innerHTML = '<b>Press &amp; hold</b> every screw to fasten the back panel.';
    playSfx('install');
  }
  newPart.addEventListener('click', onNewPartClick);

  return {
    qualityAtTime() {
      const e = api.elapsed();
      return e <= t3 ? 3 : e <= t2 ? 2 : 1;
    },
    quality() { return this.qualityAtTime(); },
    destroy() {
      cancelAnimationFrame(activeRaf);
      window.removeEventListener('pointerup', endHold);
      window.removeEventListener('pointercancel', endHold);
      clearTimeout(holdTimer);
    },
  };
}

/* ================================================================== */
/* 2. CLEAN — scrub grime off a board / fan with the brush             */
/* ================================================================== */
function gameClean(root, opts, api) {
  const tools = opts.toolsLevel || 0;
  const isFan = (opts.faultId || opts.def.id) === 'overheating_cpu';
  const W = 720, H = 420;
  const count = tools >= 2 ? 6 : tools >= 1 ? 7 : 8;
  const brushR = 58;
  const t3 = 20, t2 = 36;

  root.innerHTML = `
    <div class="mg-clean">
      <div class="mg-clean-head">
        <div><span class="mg-mini-label">${isFan ? 'COOLING ASSEMBLY · 12V' : 'MAINBOARD · REV 4.2'}</span><b id="mgCleanPct">0% clean</b></div>
        <div class="mg-clean-bar"><span id="mgCleanFill"></span></div>
      </div>
      <div class="mg-canvas-wrap" id="mgCanvasWrap">
        <canvas id="mgBase" width="${W}" height="${H}"></canvas>
        <canvas id="mgGrime" width="${W}" height="${H}"></canvas>
        <div class="mg-brush-ring" id="mgBrushRing"></div>
        <div class="mg-canvas-tag">${isFan ? 'SCRUB THE DUST BOG' : 'SCRUB THE CORROSION'}</div>
      </div>
      <p class="mg-hint"><b>Click &amp; drag</b> across the grime to scrub it away. Get every last spot.</p>
      <div class="mg-legend">
        <span><i style="background:${isFan ? '#8d8477' : '#b0932e'}"></i>${isFan ? 'Dust & lint' : 'Corrosion'}</span>
        <span>${icon('brush')} IPA + anti-static brush</span>
        <span>${icon('clock')} Be quick for 3★</span>
      </div>
    </div>`;

  const baseC = qs('#mgBase', root), grimeC = qs('#mgGrime', root), wrap = qs('#mgCanvasWrap', root);
  const ring = qs('#mgBrushRing', root), pctEl = qs('#mgCleanPct', root), fillEl = qs('#mgCleanFill', root);
  const bctx = baseC.getContext('2d'), gctx = grimeC.getContext('2d');

  // deterministic rng
  const rng = (seed) => { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const rr = rng(isFan ? 4471 : 9913);

  drawBase(bctx, isFan, W, H);

  const pools = isFan
    ? [[.30, .34], [.48, .22], [.68, .30], [.76, .52], [.66, .74], [.46, .80], [.26, .68], [.40, .50], [.58, .54], [.22, .44]]
    : [[.17, .30], [.33, .20], [.50, .32], [.67, .22], [.80, .40], [.27, .64], [.45, .58], [.66, .68], [.47, .83], [.78, .78]];
  const blobs = [];
  for (let i = 0; i < count; i++) {
    const [nx, ny] = pools[i % pools.length];
    const jx = (rr() - 0.5) * 0.06, jy = (rr() - 0.5) * 0.08;
    const r = 43 + rr() * 10;
    const parts = [];
    const n = 7;
    for (let k = 0; k < n; k++) {
      const ang = rr() * Math.PI * 2, dist = rr() * r * 0.55;
      parts.push({ dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist * 0.8, r: r * (0.36 + rr() * 0.34) });
    }
    parts.push({ dx: 0, dy: 0, r: r * 0.72 });
    blobs.push({ x: (nx + jx) * W, y: (ny + jy) * H, r, health: 1, parts, hue: rr() });
  }
  const grimeColors = isFan ? ['#9a9084', '#7c7367', '#b3aa9d', '#655e55'] : ['#b09024', '#7e6a1e', '#c9aa3e', '#544512'];
  const spotColors = ['#5fe3c4', '#ffd166', '#ffffff', '#ff9a62'];

  let scrubbing = false, pos = null, finished = false, actx = null, lastScrubSfx = 0;
  let raf = 0, lastT = performance.now(), sparks = [];
  const sparkRng = rng(1234);

  function markClean(blob) {
    playSfx('pop');
    for (let i = 0; i < 7; i++) {
      const a = sparkRng() * Math.PI * 2, sp = 60 + sparkRng() * 130;
      sparks.push({ x: blob.x, y: blob.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.55 + sparkRng() * 0.25, max: 0.8, col: spotColors[Math.floor(sparkRng() * spotColors.length)], size: 2 + sparkRng() * 3 });
    }
  }

  function drawGrime() {
    gctx.clearRect(0, 0, W, H);
    for (const b of blobs) {
      if (b.health <= 0) continue;
      // Keep leftover smears clearly visible until they're fully scrubbed off.
      const alpha = Math.min(1, 0.32 + b.health * 0.68);
      gctx.save();
      gctx.globalAlpha = alpha;
      gctx.fillStyle = grimeColors[Math.floor(b.hue * grimeColors.length)];
      for (const p of b.parts) {
        gctx.beginPath(); gctx.ellipse(b.x + p.dx, b.y + p.dy, p.r, p.r * 0.82, 0, 0, Math.PI * 2); gctx.fill();
      }
      gctx.fillStyle = grimeColors[2]; gctx.globalAlpha = alpha * 0.35;
      for (const p of b.parts.slice(0, 4)) {
        gctx.beginPath(); gctx.ellipse(b.x + p.dx - p.r * 0.2, b.y + p.dy - p.r * 0.25, p.r * 0.45, p.r * 0.3, -0.4, 0, Math.PI * 2); gctx.fill();
      }
      gctx.restore();
    }
    for (const s of sparks) {
      if (s.life <= 0) continue;
      gctx.save(); gctx.globalAlpha = Math.max(0, s.life / s.max); gctx.fillStyle = s.col;
      gctx.beginPath(); gctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); gctx.fill(); gctx.restore();
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (!finished) {
      if (scrubbing && pos) {
        let touched = false;
        for (const b of blobs) {
          if (b.health <= 0) continue;
          const dx = pos.x - b.x, dy = pos.y - b.y;
          if (Math.hypot(dx, dy) < brushR + b.r * 0.35) {
            b.health = Math.max(0, b.health - dt * 1.18);
            touched = true;
            if (b.health <= 0) markClean(b);
          }
        }
        if (touched && now - lastScrubSfx > 150) { playSfx('scrub'); lastScrubSfx = now; }
      }
      // particles
      for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; s.vx *= 0.98; }
      sparks = sparks.filter((s) => s.life > 0);
      drawGrime();
      const prog = blobs.reduce((a, b) => a + (1 - b.health), 0) / blobs.length;
      pctEl.textContent = `${Math.round(prog * 100)}% clean`;
      fillEl.style.width = `${prog * 100}%`;
      if (prog >= 0.992) {
        finished = true;
        scrubbing = false; ring.classList.remove('is-on');
        playSfx('cleanDone');
        actx = { qualityAtTime: () => 3 };
        setTimeout(() => {
          api.finish({ quality: api.qualityAtTime(), elapsed: api.elapsed(), mistakes: 0, stats: [{ label: 'Time', value: fmtTime(api.elapsed()) }, { label: 'Grime removed', value: '100%' }] });
        }, 420);
        drawGrime();
        return;
      }
    } else {
      for (const s of sparks) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 200 * dt; }
      sparks = sparks.filter((s) => s.life > 0);
      drawGrime();
    }
    gctx.globalAlpha = 1;
    raf = requestAnimationFrame(loop);
  }

  function setPos(e) {
    const rect = grimeC.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width, y = (e.clientY - rect.top) / rect.height;
    pos = { x: x * W, y: y * H, cx: e.clientX - rect.left, cy: e.clientY - rect.top, scale: rect.width / W };
    ring.classList.add('is-on');
    const size = brushR * 2 * pos.scale;
    ring.style.width = `${size}px`; ring.style.height = `${size}px`;
    ring.style.transform = `translate(${pos.cx - size / 2}px, ${pos.cy - size / 2}px)`;
  }
  function onDown(e) {
    if (finished) return;
    e.preventDefault();
    scrubbing = true; setPos(e); ring.classList.add('is-scrubbing');
    try { grimeC.setPointerCapture(e.pointerId); } catch { /* noop */ }
  }
  function onMove(e) {
    if (finished) return;
    if (scrubbing || e.pointerType === 'mouse') setPos(e);
  }
  function onUp() { scrubbing = false; ring.classList.remove('is-scrubbing'); }
  function onLeave() { if (!scrubbing) ring.classList.remove('is-on'); }
  wrap.addEventListener('pointerdown', onDown);
  wrap.addEventListener('pointermove', onMove);
  wrap.addEventListener('pointerup', onUp);
  wrap.addEventListener('pointercancel', onUp);
  wrap.addEventListener('pointerleave', onLeave);
  grimeC.style.touchAction = 'none';

  drawGrime();
  raf = requestAnimationFrame((t) => { lastT = t; loop(t); });

  return {
    qualityAtTime() { const e = api.elapsed(); return e <= t3 ? 3 : e <= t2 ? 2 : 1; },
    quality() { return this.qualityAtTime(); },
    destroy() { finished = true; cancelAnimationFrame(raf); },
  };
}

function drawBase(ctx, isFan, W, H) {
  ctx.clearRect(0, 0, W, H);
  const r = (x, y, w, h, rad = 0) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, rad); };
  // backdrop
  let g = ctx.createLinearGradient(0, 0, W, H);
  if (isFan) { g.addColorStop(0, '#17242f'); g.addColorStop(1, '#0b1219'); }
  else { g.addColorStop(0, '#123f39'); g.addColorStop(1, '#082823'); }
  ctx.fillStyle = g; r(14, 14, W - 28, H - 28, 26); ctx.fill();
  ctx.strokeStyle = isFan ? 'rgba(140,180,210,.22)' : 'rgba(120,230,205,.22)'; ctx.lineWidth = 2; ctx.stroke();

  if (!isFan) {
    // PCB traces
    const trace = (pts, col = '#2c7a6a', w = 4) => {
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
      ctx.fillStyle = '#d8b45a';
      for (const [x, y] of [pts[0], pts[pts.length - 1]]) { ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#0a2420'; ctx.beginPath(); ctx.arc(pts[pts.length - 1][0], pts[pts.length - 1][1], 2, 0, Math.PI * 2); ctx.fill();
    };
    trace([[70, 90], [150, 90], [170, 70], [270, 70]], '#2f806f', 5);
    trace([[80, 330], [160, 330], [185, 305], [300, 305], [320, 285]], '#2f806f', 5);
    trace([[430, 80], [430, 130], [470, 170], [560, 170]], '#2b7465', 4);
    trace([[390, 350], [470, 350], [510, 310], [600, 310]], '#2b7465', 4);
    trace([[90, 180], [90, 260], [130, 300]], '#255f54', 3);
    trace([[640, 110], [640, 200], [600, 240]], '#255f54', 3);
    trace([[330, 215], [380, 215], [405, 190]], '#3a9582', 4);
    trace([[550, 250], [590, 250], [620, 280]], '#3a9582', 4);
    // chips
    const chip = (x, y, w, h, label, sub = '') => {
      ctx.fillStyle = '#0b1218'; r(x + 4, y + 5, w, h, 9); ctx.fill();
      ctx.fillStyle = '#1d2a33'; r(x, y, w, h, 9); ctx.fill();
      ctx.strokeStyle = '#3f5463'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#d9b45f';
      for (let i = 0; i < Math.floor(w / 16); i++) {
        const px = x + 8 + i * 16;
        ctx.fillRect(px, y - 6, 7, 6); ctx.fillRect(px, y + h, 7, 6);
      }
      ctx.fillStyle = '#dce8ee'; ctx.font = '700 15px "Space Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText(label, x + w / 2, y + h / 2 + 2);
      if (sub) { ctx.fillStyle = '#7fa0b0'; ctx.font = '700 9px "Space Mono", monospace'; ctx.fillText(sub, x + w / 2, y + h / 2 + 16); }
      ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.arc(x + 10, y + 10, 3, 0, Math.PI * 2); ctx.fill();
    };
    chip(300, 150, 118, 94, 'FW-240', 'MAIN PMIC');
    chip(175, 78, 74, 54, 'CPU', 'A12');
    chip(470, 100, 84, 58, 'PWR', 'MGR');
    chip(480, 272, 76, 46, 'AUDIO', 'CODEC');
    chip(186, 276, 86, 44, 'MEM', '8GB');
    // small SMD bits
    for (const [x, y, col] of [[138, 136, '#c9a45a'], [150, 136, '#2c3740'], [420, 96, '#c9a45a'], [420, 112, '#2c3740'], [330, 296, '#c9a45a'], [346, 296, '#2c3740'], [580, 190, '#c9a45a'], [580, 206, '#2c3740'], [96, 130, '#c9a45a'], [96, 144, '#2c3740']]) {
      ctx.fillStyle = col; r(x, y, 9, 14, 2); ctx.fill(); ctx.fillStyle = '#d9b45f'; ctx.fillRect(x, y - 2, 9, 2); ctx.fillRect(x, y + 14, 9, 2);
    }
    // capacitors
    for (const [x, y, rad] of [[150, 190, 17], [150, 232, 17], [420, 300, 13], [578, 250, 12]]) {
      ctx.fillStyle = '#1a2630'; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c8d3da'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.arc(x, y, rad * 0.36, 0, Math.PI * 2); ctx.fill();
    }
    // connector
    ctx.fillStyle = '#1c262e'; r(650, 140, 42, 96, 8); ctx.fill(); ctx.strokeStyle = '#6c7f8a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#0b1116'; r(658, 156, 26, 64, 4); ctx.fill();
    ctx.fillStyle = '#d9b45f'; r(658, 150, 26, 6, 2); ctx.fill();
    // mounting holes
    for (const [x, y] of [[44, 44], [676, 44], [44, 376], [676, 376]]) {
      ctx.fillStyle = '#d9b45f'; ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0b1a17'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(190,240,226,.55)'; ctx.font = '700 12px "Space Mono", monospace';
    ctx.fillText('FW-240 REV 4.2', 62, 390); ctx.textAlign = 'right'; ctx.fillText('FIXWIRE LABS', 600, 52);
  } else {
    // fan housing
    const cx = W / 2, cy = H / 2 + 4, R = 160;
    ctx.fillStyle = '#0d161d'; ctx.beginPath(); ctx.arc(cx, cy, R + 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3d5567'; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = '#0a1218'; ctx.beginPath(); ctx.arc(cx, cy, R + 4, 0, Math.PI * 2); ctx.fill();
    // blades
    const blades = 7;
    for (let i = 0; i < blades; i++) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((i / blades) * Math.PI * 2);
      const bg = ctx.createLinearGradient(20, -20, 150, 55);
      bg.addColorStop(0, '#4a657a'); bg.addColorStop(0.55, '#2d4558'); bg.addColorStop(1, '#1d3040');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(24, -14);
      ctx.bezierCurveTo(62, -54, 122, -42, 150, -8);
      ctx.bezierCurveTo(128, 22, 86, 42, 34, 22);
      ctx.bezierCurveTo(44, 8, 38, -4, 24, -14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(160,200,230,.22)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
    // grille crosses
    ctx.strokeStyle = 'rgba(180,210,230,.22)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI; ctx.beginPath();
      ctx.moveTo(cx - Math.cos(a) * (R - 8), cy - Math.sin(a) * (R - 8)); ctx.lineTo(cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8)); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(180,210,230,.16)'; ctx.lineWidth = 2;
    for (const rad of [R * 0.55, R * 0.82]) { ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke(); }
    // hub
    ctx.fillStyle = '#1b2a36'; ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5b778c'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dce8ee'; ctx.font = '700 13px "Space Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('FW-FAN', cx, cy + 32);
    // corner screws + side vents
    for (const [x, y] of [[52, 50], [668, 50], [52, 370], [668, 370]]) {
      ctx.fillStyle = '#3b4f5f'; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#0c161e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5); ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5); ctx.stroke();
    }
    ctx.fillStyle = '#1c2d3a'; r(28, 150, 26, 110, 8); ctx.fill(); r(666, 150, 26, 110, 8); ctx.fill();
    ctx.fillStyle = 'rgba(190,220,240,.5)'; ctx.font = '700 12px "Space Mono", monospace'; ctx.textAlign = 'left'; ctx.fillText('COOLING FAN · 12V · 0.45A', 66, 392);
  }
  ctx.textAlign = 'left';
}

/* ================================================================== */
/* 3. SOLDER — hold to heat, release in the green zone                 */
/* ================================================================== */
function gameSolder(root, opts, api) {
  const tools = opts.toolsLevel || 0;
  const jointsN = 4;
  const zoneW = Math.min(0.3, 0.16 + tools * 0.05);
  const speed = Math.max(0.42, 0.58 - tools * 0.045);
  const rand = () => Math.random();

  root.innerHTML = `
    <div class="mg-solder" id="mgSolder">
      <div class="mg-joints" id="mgJoints">
        ${Array.from({ length: jointsN }, (_, i) => `<div class="mg-joint" data-i="${i}"><span class="mg-joint-pad"></span><span class="mg-joint-label">J${i + 1}</span><span class="mg-joint-state">COLD</span></div>`).join('')}
      </div>
      <div class="mg-solder-scene">
        <div class="mg-pcb-strip"><span>TRACE R4</span><span>GND</span><span>5V</span><span>FW-240</span></div>
        <div class="mg-iron" id="mgIron" aria-hidden="true"><span class="mg-iron-tip"></span><span class="mg-iron-shaft"></span><span class="mg-iron-grip"></span></div>
        <div class="mg-gauge" id="mgGauge">
          <div class="mg-gauge-track"></div>
          <div class="mg-gauge-zone" id="mgZone"></div>
          <div class="mg-gauge-needle" id="mgNeedle"></div>
          <span class="mg-gauge-lab cold">COLD</span><span class="mg-gauge-lab flow">FLOW ZONE</span><span class="mg-gauge-lab hot">TOO HOT</span>
        </div>
        <div class="mg-temp"><span id="mgTemp">24°C</span><small>IRON TEMP</small></div>
      </div>
      <button class="mg-heat" id="mgHeat" type="button">
        <span class="mg-heat-key">HOLD</span>
        <span class="mg-heat-txt"><b>Press &amp; hold to heat the joint</b><small>Let go when the needle is in the green zone · Space works too</small></span>
      </button>
      <p class="mg-hint" id="mgSolderHint">Joint <b>1 of ${jointsN}</b> — heat it up, then pull back at the right moment.</p>
    </div>`;

  const stage = qs('#mgSolder', root), gauge = qs('#mgGauge', root), zoneEl = qs('#mgZone', root), needleEl = qs('#mgNeedle', root);
  const tempEl = qs('#mgTemp', root), iron = qs('#mgIron', root), hint = qs('#mgSolderHint', root), heatBtn = qs('#mgHeat', root);
  const joints = [...root.querySelectorAll('.mg-joint')];
  let jointIndex = 0, misses = 0, holding = false, needle = 0, finished = false, phase = 'ready';
  let zone = { a: 0.5, b: 0.5 + zoneW }, raf = 0, lastT = performance.now(), flashTimer = null, nextTimer = null;

  function newZone() {
    const a = 0.4 + rand() * (0.9 - zoneW - 0.4);
    zone = { a, b: a + zoneW };
    zoneEl.style.left = `${zone.a * 100}%`;
    zoneEl.style.width = `${(zone.b - zone.a) * 100}%`;
  }
  function highlightJoint() {
    joints.forEach((j, i) => {
      j.classList.toggle('is-current', i === jointIndex);
      j.classList.toggle('is-done', i < jointIndex);
      const st = qs('.mg-joint-state', j);
      st.textContent = i < jointIndex ? 'FLOWED' : i === jointIndex ? 'HEATING' : 'COLD';
    });
  }
  function pressStart(e) {
    if (finished || holding || phase !== 'ready') return;
    if (e && e.type === 'pointerdown') { if (e.button !== undefined && e.button !== 0) return; e.preventDefault(); }
    if (e && e.type === 'keydown') { if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return; e.preventDefault(); }
    holding = true; phase = 'heating';
    stage.classList.add('is-heating');
    playSfx('solderStart');
  }
  function pressEnd() {
    if (!holding) return;
    holding = false; stage.classList.remove('is-heating');
    if (needle < 0.035) { phase = 'ready'; return; }
    if (needle >= zone.a && needle <= zone.b) {
      // success
      phase = 'cooling';
      joints[jointIndex].classList.add('is-done', 'is-just');
      const st = qs('.mg-joint-state', joints[jointIndex]); st.textContent = 'FLOWED';
      playSfx('solderGood');
      stage.classList.add('is-good');
      setTimeout(() => stage.classList.remove('is-good'), 420);
      jointIndex++;
      if (jointIndex >= jointsN) {
        phase = 'done';
        setTimeout(() => {
          api.finish({ quality: quality(), elapsed: api.elapsed(), mistakes: misses, stats: [{ label: 'Mistakes', value: misses }, { label: 'Joints', value: `${jointsN}/${jointsN}` }] });
        }, 520);
        return;
      }
      nextTimer = setTimeout(() => {
        needle = 0; newZone(); phase = 'ready';
        highlightJoint(); hint.innerHTML = `Joint <b>${jointIndex + 1} of ${jointsN}</b> — heat it up, then pull back at the right moment.`;
      }, 520);
    } else {
      // too cold or too hot
      misses++;
      phase = 'ready';
      playSfx(needle > zone.b ? 'overheat' : 'error');
      gauge.classList.remove('is-bad'); void gauge.offsetWidth; gauge.classList.add('is-bad');
      flashTimer = setTimeout(() => gauge.classList.remove('is-bad'), 380);
      const msg = needle > zone.b ? 'Too hot! The pad lifted — let it cool and try again.' : 'Too cold — the solder didn’t flow. Hold a touch longer.';
      hint.innerHTML = `<b>${msg}</b>`;
      api.stars(quality());
    }
  }
  function quality() { return misses === 0 ? 3 : misses === 1 ? 2 : 1; }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (!finished) {
      if (holding && phase === 'heating') {
        needle += dt * speed;
        if (needle >= 1) {
          needle = 1; holding = false; phase = 'ready'; stage.classList.remove('is-heating');
          misses++;
          playSfx('overheat');
          gauge.classList.remove('is-bad'); void gauge.offsetWidth; gauge.classList.add('is-bad');
          hint.innerHTML = '<b>Too hot!</b> The joint overheated — wait for the needle to cool, then try again.';
          api.stars(quality());
          flashTimer = setTimeout(() => gauge.classList.remove('is-bad'), 500);
        }
      } else if (!holding && phase !== 'cooling' && phase !== 'done') {
        needle = Math.max(0, needle - dt * 2.4);
      }
      needleEl.style.left = `${needle * 100}%`;
      const temp = Math.round(24 + needle * 330);
      tempEl.textContent = `${temp}°C`;
      gauge.style.setProperty('--hot', needle.toFixed(3));
      stage.classList.toggle('is-ready', needle >= zone.a && needle <= zone.b);
      raf = requestAnimationFrame(loop);
    }
  }

  stage.addEventListener('pointerdown', pressStart);
  heatBtn.addEventListener('pointerdown', pressStart);
  heatBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  const keyDown = (e) => pressStart(e);
  const keyUp = (e) => { if (e.key === ' ' || e.key === 'Enter') pressEnd(); };
  window.addEventListener('pointerup', pressEnd);
  window.addEventListener('pointercancel', pressEnd);
  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);

  newZone(); highlightJoint();
  raf = requestAnimationFrame((t) => { lastT = t; loop(t); });

  return {
    quality,
    destroy() {
      finished = true; cancelAnimationFrame(raf); clearTimeout(flashTimer); clearTimeout(nextTimer);
      window.removeEventListener('pointerup', pressEnd); window.removeEventListener('pointercancel', pressEnd);
      window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp);
    },
  };
}

/* ================================================================== */
/* 4. FLASH / CALIBRATE — watch the boot pattern, then repeat it       */
/* ================================================================== */
function gameFlash(root, opts, api) {
  const tools = opts.toolsLevel || 0;
  const isCalib = (opts.faultId || opts.def.id) === 'calibration';
  const seqLen = tools >= 1 ? 3 : 4;
  const onMs = 480 + tools * 70, gap = 210 + tools * 20;
  const pads = [
    { cls: 'p-amber', ic: 'bolt', name: 'PWR' },
    { cls: 'p-mint', ic: 'chip', name: 'SYS' },
    { cls: 'p-coral', ic: 'target', name: 'I/O' },
    { cls: 'p-blue', ic: 'sparkle', name: 'MEM' },
  ];
  const seq = [];
  for (let i = 0; i < seqLen; i++) {
    let v; do { v = Math.floor(Math.random() * 4); } while (seqLen > 1 && i > 0 && v === seq[i - 1] && Math.random() < 0.7);
    seq.push(v);
  }
  let phase = 'show', inputIndex = 0, mistakes = 0, token = 0, finished = false;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

  root.innerHTML = `
    <div class="mg-flash">
      <div class="mg-flash-top">
        <div class="mg-code-dots" id="mgDots"></div>
        <span class="mg-flash-badge" id="mgBadge">WATCH</span>
      </div>
      <div class="mg-simon" id="mgSimon">
        ${pads.map((p, i) => `<button class="mg-pad ${p.cls}" type="button" data-pad="${i}" aria-label="Pad ${i + 1}"><span class="mg-pad-ico">${icon(p.ic)}</span><span class="mg-pad-name">${p.name}</span><span class="mg-pad-kbd">${i + 1}</span></button>`).join('')}
        <div class="mg-simon-center"><span class="mg-sim-logo">${icon('bolt')}</span><b>${isCalib ? 'TOUCH' : 'BOOT'}</b><small>${isCalib ? 'CALIBRATOR' : 'LOADER v4.2'}</small></div>
      </div>
      <div class="mg-flash-status" id="mgStatus">Watch the ${isCalib ? 'calibration' : 'boot'} sequence…</div>
      <p class="mg-hint">Tap the pads in the same order. Keys <kbd>1</kbd>–<kbd>4</kbd> work too.</p>
    </div>`;

  const padEls = [...root.querySelectorAll('.mg-pad')];
  const dotsEl = qs('#mgDots', root), badge = qs('#mgBadge', root), status = qs('#mgStatus', root);

  function renderDots(state = 'idle') {
    dotsEl.innerHTML = seq.map((_, i) => `<span class="mg-dot ${i < inputIndex ? 'is-on' : ''} ${state === 'bad' ? 'is-bad' : ''} ${state === 'show' ? 'is-watch' : ''}"></span>`).join('');
  }
  function quality() { return mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1; }
  function flash(i, ms) {
    const el = padEls[i]; if (!el) return;
    el.classList.add('is-lit'); playSfx('padTone', i);
    later(() => el.classList.remove('is-lit'), ms);
  }
  function lockPads(lock) { padEls.forEach((p) => { p.disabled = lock; p.classList.toggle('is-locked', lock); }); }

  function showSeq() {
    if (finished) return;
    const my = ++token;
    phase = 'show'; inputIndex = 0; lockPads(true);
    dotsEl.classList.remove('is-complete');
    badge.textContent = 'WATCH'; badge.className = 'mg-flash-badge is-watch';
    status.textContent = `Watch the ${isCalib ? 'calibration' : 'boot'} sequence…`;
    renderDots('show');
    seq.forEach((pad, i) => {
      later(() => { if (token === my) flash(pad, onMs); }, 520 + i * (onMs + gap));
    });
    later(() => {
      if (token !== my) return;
      phase = 'input'; inputIndex = 0; lockPads(false); renderDots('idle');
      badge.textContent = 'REPEAT'; badge.className = 'mg-flash-badge is-input';
      status.textContent = 'Your turn — repeat the pattern.';
    }, 520 + seq.length * (onMs + gap) + 80);
  }

  function hit(pad) {
    if (finished || phase !== 'input') return;
    flash(pad, 230);
    if (pad === seq[inputIndex]) {
      inputIndex++; renderDots('idle');
      if (inputIndex >= seq.length) {
        phase = 'done'; lockPads(true);
        badge.textContent = 'PASS'; badge.className = 'mg-flash-badge is-pass';
        status.textContent = isCalib ? 'Calibration locked in. Touch is crisp.' : 'Firmware verified. Boot is clean.';
        dotsEl.classList.add('is-complete');
        later(() => {
          api.finish({ quality: quality(), elapsed: api.elapsed(), mistakes, stats: [{ label: 'Mistakes', value: mistakes }, { label: 'Code length', value: seq.length }] });
        }, 640);
      }
    } else {
      mistakes++; phase = 'wait'; inputIndex = 0; lockPads(true);
      playSfx('error');
      badge.textContent = 'RETRY'; badge.className = 'mg-flash-badge is-bad';
      status.textContent = 'Oops — wrong pad. Watch it once more.';
      renderDots('bad'); api.stars(quality());
      later(() => { if (!finished) showSeq(); }, 1000);
    }
  }

  padEls.forEach((el) => el.addEventListener('click', () => hit(Number(el.dataset.pad))));
  const onKey = (e) => {
    if (e.repeat) return;
    const n = ['1', '2', '3', '4'].indexOf(e.key);
    if (n >= 0) { e.preventDefault(); hit(n); }
  };
  window.addEventListener('keydown', onKey);

  showSeq();
  return {
    quality,
    destroy() { finished = true; token++; timers.forEach(clearTimeout); window.removeEventListener('keydown', onKey); },
  };
}

const GAMES = { replace: gameReplace, clean: gameClean, solder: gameSolder, flash: gameFlash };

/* ================================================================== */
/* Launcher                                                            */
/* ================================================================== */
export function launchMinigame(opts) {
  ensureModal();
  const def = opts.def;
  kickerEl.textContent = `REPAIR BENCH · TICKET ${opts.ticketNo || ''}`;
  titleEl.textContent = def.name;
  subEl.textContent = `${opts.model} · ${opts.deviceLabel}`;
  timerEl.textContent = '0:00';
  starsEl.dataset.n = '';
  setHeaderStars(3);
  document.body.classList.add('mg-open');
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  body.innerHTML = '';

  const startAt = performance.now();
  let elapsed = 0, finished = false, raf = 0, resultShown = false, game = null;
  let lastShownStar = -1;

  const api = {
    elapsed: () => elapsed,
    stars(n) {
      if (n === lastShownStar) return;
      lastShownStar = n; setHeaderStars(n);
    },
    qualityAtTime() { return game && game.qualityAtTime ? game.qualityAtTime() : 3; },
    finish(result) {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      const q = Math.max(1, Math.min(3, result.quality || 3));
      setHeaderStars(q);
      const info = opts.onFixed({ quality: q, elapsed, mistakes: result.mistakes || 0 }) || {};
      playSfx('success');
      renderResult({ ...result, quality: q, info });
    },
  };

  function tick(now) {
    elapsed = (now - startAt) / 1000;
    if (timerEl) timerEl.textContent = fmtTime(elapsed);
    if (game && !finished) {
      const q = game.qualityAtTime ? game.qualityAtTime() : game.quality();
      if (q !== lastShownStar) { lastShownStar = q; setHeaderStars(q); }
    }
    if (!finished) raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);

  // build the game after api exists
  try {
    game = GAMES[def.game](body, { ...opts, def }, api);
  } catch (err) {
    console.error('Mini-game failed to start', err);
    api.finish({ quality: 2, elapsed: 0, mistakes: 0, stats: [] });
    return;
  }

  function renderResult(res) {
    resultShown = true;
    body.innerHTML = `
      <div class="mg-result">
        <div class="mg-result-burst" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
        <div class="mg-result-badge">${icon('check')}</div>
        <span class="mg-result-kicker">${res.info.allFixed ? 'ALL FAULTS FIXED' : 'FAULT FIXED'}</span>
        <h3 class="mg-result-title">${res.quality === 3 ? 'Flawless work!' : res.quality === 2 ? 'Solid fix!' : 'It’s working!'}</h3>
        <p class="mg-result-sub">${def.name} · <b>${opts.model}</b></p>
        <div class="mg-result-stars">${starsMarkup(res.quality, 3, 'star-xl')}</div>
        <div class="mg-result-stats">
          ${(res.stats || []).map((s) => `<div><small>${s.label}</small><b>${s.value}</b></div>`).join('')}
          <div><small>Quality</small><b>${res.quality === 3 ? 'Perfect' : res.quality === 2 ? 'Good' : 'Rough'}</b></div>
        </div>
        <p class="mg-result-note">${res.info.allFixed
          ? `Every fault is sorted. Hand the ${opts.deviceLabel.toLowerCase()} back at the counter to get paid.`
          : res.info.remaining ? `${res.info.remaining} fault${res.info.remaining === 1 ? '' : 's'} left on this ticket. Keep going!` : 'Fault fixed. Back to the bench!'}</p>
        <button class="btn btn-primary btn-lg mg-done-btn" id="mgDoneBtn" type="button">Back to the bench ${icon('arrowRight')}</button>
        <small class="mg-result-enter">or press Enter</small>
      </div>`;
    const btn = qs('#mgDoneBtn', body);
    btn.addEventListener('click', close);
    setTimeout(() => btn.focus({ preventScroll: true }), 60);
  }

  function onKey(e) {
    if (resultShown && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); close(); }
  }
  window.addEventListener('keydown', onKey);

  function close() {
    if (!resultShown) return;
    window.removeEventListener('keydown', onKey);
    cancelAnimationFrame(raf);
    try { game?.destroy(); } catch { /* noop */ }
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('mg-open');
    body.innerHTML = '';
    opts.onDone?.();
  }

  // focus first control
  setTimeout(() => { const f = body.querySelector('button:not([disabled])'); if (f) f.focus({ preventScroll: true }); }, 80);
}
