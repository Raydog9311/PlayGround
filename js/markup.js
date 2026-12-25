// FIXWIRE — pure HTML/SVG markup builders
import {
  DEVICES, FAULTS, PARTS, PART_ORDER, UPGRADES, RANKS, DELIVERY_LINES,
  BACKGROUNDS, AVATAR_SEEDS, GENDERS, STAFF_ROLES, JOB_LISTING_FEE,
  GOAL_TARGET, GOAL_BONUS, DAY_LENGTH, GAME_LABELS,
  CONSOLES, GAMES, CONSOLE_ORDER, GAME_ORDER,
} from './data.js';
import { icon, starIcon, starsMarkup, deviceThumb, deviceArt, avatarSvg, hashStr, customerArt } from './art.js';
import {
  MISSIONS, checkUnlocks, customerStoryFor, STORY_CUSTOMERS,
} from './story.js';
import {
  state, rankInfo, invoiceBreakdown, deliveryNumbers, money, signedMoney, signedNum,
  fmtPatience, patPct, seatCount, ACTION_LABELS, PART_ICON, getActive, findTicket, clamp, pick,
  staffWagesTotal, staffOutputTotal, customerState, customerGenderFor, ticketProfitBreakdown,
} from './core.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const custGender = (t) => t.customer?.gender || customerGenderFor(t.customer?.seed);

/* ------------------------------------------------------------------ */
/* HUD                                                                 */
/* ------------------------------------------------------------------ */
export function repStarsMarkup(rep) {
  const pct = clamp(rep / 5, 0, 1) * 100;
  const row = (fill) => Array.from({ length: 5 }, () => starIcon(true)).join('');
  return `<span class="rep-stars-base" aria-hidden="true"><span class="rep-row off">${row()}</span></span>
    <span class="rep-stars-fill" style="width:${pct}%" aria-hidden="true"><span class="rep-row on">${row()}</span></span>`;
}

/* ------------------------------------------------------------------ */
/* Workbench backdrop                                                  */
/* ------------------------------------------------------------------ */
export function stageDecorSvg() {
  const screwdrivers = [
    { x: 84, col: '#ff8a3c', len: 58 }, { x: 120, col: '#5fe3c4', len: 66 }, { x: 156, col: '#ffd166', len: 52 },
    { x: 42, col: '#a9b4ff', len: 48 }, { x: 192, col: '#ff7b6e', len: 44 },
  ].map((s) => `<g transform="translate(${s.x} 104)"><rect x="-5" y="0" width="10" height="${s.len}" rx="3" fill="#0f0b08" opacity=".35"/><rect x="-7" y="-4" width="14" height="36" rx="6" fill="${s.col}"/><rect x="-2.5" y="30" width="5" height="${s.len - 24}" rx="2" fill="#b9b2a5"/><path d="M-3 ${s.len + 4}h6v8h-6z" fill="#8f897d"/></g>`).join('');
  const coils = [];
  for (let i = 0; i < 7; i++) coils.push(`<path d="M${660 + i * 9} 388c6-16 14-16 20 0s-2 22-10 22" fill="none" stroke="#c2b5a2" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>`);
  return `<svg viewBox="0 0 800 660" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sd-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34261b"/><stop offset=".7" stop-color="#2b1f16"/><stop offset="1" stop-color="#1e150f"/></linearGradient>
      <pattern id="sd-peg" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="2.3" fill="#0c0805" opacity=".5"/><circle cx="12" cy="12" r=".8" fill="#8b6b4d" opacity=".25"/></pattern>
      <linearGradient id="sd-desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3d27"/><stop offset=".28" stop-color="#3d2a1b"/><stop offset="1" stop-color="#1d130d"/></linearGradient>
      <linearGradient id="sd-mat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#224640"/><stop offset="1" stop-color="#102622"/></linearGradient>
      <pattern id="sd-grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="#8de7d5" stroke-opacity=".16" stroke-width="1"/></pattern>
      <radialGradient id="sd-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcd82" stop-opacity=".95"/><stop offset=".45" stop-color="#ffae54" stop-opacity=".38"/><stop offset="1" stop-color="#ffae54" stop-opacity="0"/></radialGradient>
      <linearGradient id="sd-shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b85a26"/><stop offset=".5" stop-color="#f0954b"/><stop offset="1" stop-color="#a84e22"/></linearGradient>
      <linearGradient id="sd-mug" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dcccb2"/><stop offset=".6" stop-color="#f2e6d0"/><stop offset="1" stop-color="#b8a58a"/></linearGradient>
      <linearGradient id="sd-concrete" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2420"/><stop offset="1" stop-color="#181410"/></linearGradient>
      <linearGradient id="sd-toolbox" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d2e23"/><stop offset="1" stop-color="#251a12"/></linearGradient>
      <radialGradient id="sd-oil" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3a2e20" stop-opacity=".6"/><stop offset="1" stop-color="#150e08" stop-opacity="0"/></radialGradient>
      <linearGradient id="sd-window" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e2d3b"/><stop offset="1" stop-color="#3a5a6b"/></linearGradient>
    </defs>

    <!-- Concrete floor -->
    <rect width="800" height="342" fill="url(#sd-concrete)"/>
    <rect width="800" height="4" fill="#7d5838" opacity=".6"/>
    <!-- Oil stains -->
    <ellipse cx="200" cy="470" rx="40" ry="14" fill="url(#sd-oil)"/>
    <ellipse cx="560" cy="520" rx="30" ry="10" fill="url(#sd-oil)"/>
    <ellipse cx="640" cy="590" rx="24" ry="8" fill="url(#sd-oil)"/>
    <path d="M0 380H800M0 462H800M0 568H800" stroke="#1e140e" stroke-width="2" opacity=".33"/>

    <!-- Back wall -->
    <rect width="800" height="318" fill="url(#sd-wall)"/>
    <rect width="800" height="306" fill="url(#sd-peg)"/>
    <rect x="0" y="298" width="800" height="20" fill="#1a120c"/>
    <rect x="0" y="298" width="800" height="3" fill="#6d4c30" opacity=".55"/>
    <rect x="16" y="20" width="12" height="280" fill="#1c130d" opacity=".7"/><rect x="772" y="20" width="12" height="280" fill="#1c130d" opacity=".7"/>

    <!-- Window with light -->
    <g transform="translate(540 20)">
      <rect width="120" height="120" rx="6" fill="url(#sd-window)"/>
      <rect x="1" y="1" width="118" height="118" fill="none" stroke="#5a6b7c" stroke-width="2"/>
      <rect x="60" y="1" width="2" height="118" fill="#2a3a48"/>
      <rect x="1" y="60" width="118" height="2" fill="#2a3a48"/>
      <rect x="10" y="90" width="100" height="20" fill="#ffd666" opacity=".25"/>
      <path d="M10 90Q60 70 110 90" fill="none" stroke="#ffd666" stroke-width="2" opacity=".4"/>
    </g>

    <!-- Rolling tool chest (right side) -->
    <g transform="translate(600 330)">
      <rect width="190" height="110" rx="10" fill="url(#sd-toolbox)"/>
      <rect x="2" y="2" width="186" height="106" rx="9" fill="none" stroke="#5d4a38" stroke-width="1.5"/>
      <rect x="8" y="8" width="52" height="24" rx="4" fill="#2a1d14"/><rect x="10" y="10" width="48" height="20" rx="3" fill="#35261c" opacity=".6"/>
      <rect x="8" y="40" width="52" height="24" rx="4" fill="#2a1d14"/><rect x="10" y="42" width="48" height="20" rx="3" fill="#35261c" opacity=".6"/>
      <rect x="68" y="8" width="114" height="56" rx="4" fill="#2a1d14"/><rect x="70" y="10" width="110" height="52" rx="3" fill="#35261c" opacity=".6"/>
      <rect x="128" y="44" width="54" height="20" rx="3" fill="#3d2e23"/><circle cx="145" cy="54" r="2" fill="#ffd166"/>
      <!-- top handle -->
      <path d="M90 0Q95 -12 100 0M100 0Q105 -12 110 0" stroke="#8b7a68" stroke-width="2" stroke-linecap="round"/>
    </g>

    <!-- Parts bins shelf (left side) -->
    <g transform="translate(20 330)">
      <rect width="150" height="110" rx="8" fill="#1c1410"/>
      <rect x="2" y="2" width="146" height="106" fill="none" stroke="#4a3828" stroke-width="1.5"/>
      <rect x="8" y="8" width="44" height="26" rx="4" fill="#3d2e23"/><rect x="10" y="10" width="40" height="22" rx="3" fill="#4a3828" opacity=".5"/>
      <rect x="58" y="8" width="44" height="26" rx="4" fill="#3d2e23"/><rect x="60" y="10" width="40" height="22" rx="3" fill="#4a3828" opacity=".5"/>
      <rect x="8" y="42" width="44" height="26" rx="4" fill="#3d2e23"/><rect x="10" y="44" width="40" height="22" rx="3" fill="#4a3828" opacity=".5"/>
      <rect x="58" y="42" width="44" height="26" rx="4" fill="#3d2e23"/><rect x="60" y="44" width="40" height="22" rx="3" fill="#4a3828" opacity=".5"/>
      <rect x="8" y="76" width="134" height="26" rx="4" fill="#3d2e23"/><rect x="10" y="78" width="130" height="22" rx="3" fill="#4a3828" opacity=".5"/>
      <text x="20" y="30" font-family="Space Mono" font-size="8" fill="#bfa68d">FUSES</text>
      <text x="70" y="30" font-family="Space Mono" font-size="8" fill="#bfa68d">CORDS</text>
      <text x="20" y="64" font-family="Space Mono" font-size="8" fill="#bfa68d">SWITCHES</text>
      <text x="70" y="64" font-family="Space Mono" font-size="8" fill="#bfa68d">BRUSHES</text>
      <text x="20" y="98" font-family="Space Mono" font-size="8" fill="#bfa68d">MISC PARTS</text>
    </g>

    <!-- pegboard tools -->
    <rect x="58" y="132" width="148" height="10" rx="5" fill="#5e4630"/>
    <rect x="58" y="124" width="10" height="22" rx="3" fill="#3c2b1d"/><rect x="196" y="124" width="10" height="22" rx="3" fill="#3c2b1d"/>
    ${screwdrivers}
    <!-- multimeter -->
    <g transform="translate(330 110) rotate(-8)" opacity=".9">
      <rect width="52" height="34" rx="6" fill="#241d16"/><rect x="2" y="2" width="48" height="30" rx="4" fill="#2e261e" opacity=".7"/>
      <rect x="14" y="8" width="24" height="14" rx="2" fill="#121214"/><rect x="20" y="10" width="12" height="4" fill="#0f1012"/>
      <circle cx="26" cy="26" r="2.5" fill="#ffd166"/><circle cx="26" cy="26" r="1" fill="#2a1d14"/>
      <path d="M8 24h8M36 24h8" stroke="#8b7a68" stroke-width="1.5" stroke-linecap="round"/>
    </g>
    <!-- soldering iron stand -->
    <g transform="translate(390 100) rotate(12)" opacity=".85"><rect x="0" y="0" width="12" height="40" rx="5" fill="#e0665c"/><path d="M4 40v54h4V40z" fill="#a7a195"/><path d="M5 94h2v10H5z" fill="#7a756c"/></g>
    <g transform="translate(214 92) rotate(24)" opacity=".8"><path d="M2 0c9 0 12 8 12 12v34c0 4-6 8-6 14s8 12 8 22" fill="none" stroke="#b9b2a5" stroke-width="4" stroke-linecap="round"/></g>

    <!-- sticky note -->
    <g transform="translate(250 54) rotate(-5)">
      <rect x="2" y="3" width="86" height="68" rx="3" fill="#000" opacity=".25"/>
      <rect width="86" height="68" rx="3" fill="#efd486"/>
      <rect x="29" y="-7" width="28" height="14" fill="#f6ecd7" opacity=".7" transform="rotate(3 43 0)"/>
      <text x="10" y="27" font-family="'Space Mono', monospace" font-weight="700" font-size="10" fill="#3b2a1c">IF IT&#39;S</text>
      <text x="10" y="41" font-family="'Space Mono', monospace" font-weight="700" font-size="10" fill="#3b2a1c">BROKE,</text>
      <text x="10" y="56" font-family="'Space Mono', monospace" font-weight="700" font-size="11" fill="#b3511f">FIX IT!</text>
      <path d="M66 52c5 2 9 1 12-3" fill="none" stroke="#b3511f" stroke-width="2" stroke-linecap="round"/>
    </g>

    <!-- right wall bits -->
    <g opacity=".8"><circle cx="628" cy="68" r="24" fill="none" stroke="#5b6f7c" stroke-width="7"/><circle cx="628" cy="68" r="7" fill="#2a1d14"/><path d="M652 84c24 12 34 34 28 58-4 16-20 24-34 18" fill="none" stroke="#3c2b1d" stroke-width="5" stroke-linecap="round"/></g>
    <g transform="translate(598 190)"><rect width="86" height="14" rx="4" fill="#5e4630"/><rect x="10" y="-30" width="16" height="30" rx="3" fill="#8a6a47"/><rect x="34" y="-42" width="18" height="42" rx="3" fill="#b8683a"/><rect x="64" y="-24" width="14" height="24" rx="3" fill="#4e7a73"/></g>

    <!-- hanging lamp -->
    <circle cx="400" cy="128" r="258" fill="url(#sd-glow)" opacity=".55"/>
    <path d="M400 0v56" stroke="#0e0a07" stroke-width="5"/>
    <rect x="388" y="16" width="24" height="14" rx="4" fill="#3a2b20"/>
    <path d="M356 58h88l28 42H328Z" fill="url(#sd-shade)"/>
    <path d="M356 58h88l6 9H350Z" fill="#ffbf76" opacity=".4"/>
    <ellipse cx="400" cy="100" rx="44" ry="9" fill="#ffd695"/>
    <circle cx="400" cy="106" r="18" fill="#ffe8bd"/>
    <circle cx="400" cy="106" r="30" fill="#ffcf82" opacity=".55"/>

    <!-- workbench -->
    <rect x="0" y="318" width="800" height="342" fill="url(#sd-desk)"/>
    <rect x="0" y="318" width="800" height="4" fill="#7d5838" opacity=".6"/>
    <path d="M0 380H800M0 462H800M0 568H800" stroke="#1e140e" stroke-width="2" opacity=".33"/>
    <path d="M40 350c80-6 140 4 200 0M560 420c70-6 130 2 190-4M90 520c60-4 120 4 180 0" stroke="#6d4b30" stroke-width="1.5" fill="none" opacity=".28"/>
    <ellipse cx="400" cy="470" rx="330" ry="150" fill="#ffb35c" opacity=".09"/>

    <!-- anti-static mat -->
    <polygon points="150,354 650,354 744,642 56,642" fill="#06100d" opacity=".4" transform="translate(0 9)"/>
    <polygon points="150,354 650,354 744,642 56,642" fill="url(#sd-mat)" stroke="#427a6e" stroke-width="3"/>
    <polygon points="164,366 636,366 722,628 78,628" fill="url(#sd-grid)" stroke="#7ee0cb" stroke-opacity=".22" stroke-width="1.5"/>
    <g fill="#7ee0cb" opacity=".55"><circle cx="162" cy="364" r="4"/><circle cx="638" cy="364" r="4"/><circle cx="78" cy="628" r="4"/><circle cx="722" cy="628" r="4"/></g>
    <text x="174" y="386" font-family="'Space Mono', monospace" font-weight="700" font-size="10" letter-spacing="2" fill="#8de7d5" opacity=".55">FIXWIRE · ANTI-STATIC BENCH 01</text>
    <g transform="translate(400 540)" opacity=".14" stroke="#8de7d5" stroke-width="1.5" fill="none"><circle r="46"/><circle r="26"/><path d="M-62 0h124M0-62v124"/></g>

    <!-- parts cup -->
    <g transform="translate(74 350)">
      <g transform="translate(12 0) rotate(-13)"><rect width="9" height="78" rx="4" fill="#e0a23e"/><rect x="2" y="-14" width="5" height="18" rx="2" fill="#c9c1b3"/></g>
      <g transform="translate(36 0) rotate(8)"><rect width="8" height="86" rx="4" fill="#5fe3c4"/><rect x="1.5" y="-12" width="5" height="16" rx="2" fill="#c9c1b3"/></g>
      <g transform="translate(58 0) rotate(19)"><rect width="7" height="70" rx="3.5" fill="#ff7b6e"/><path d="M2-10c3-8 10-8 12 0" fill="none" stroke="#c9c1b3" stroke-width="3"/></g>
      <rect x="-4" y="58" width="76" height="96" rx="14" fill="url(#sd-mug)"/>
      <ellipse cx="34" cy="58" rx="38" ry="10" fill="#c9b79c"/>
      <ellipse cx="34" cy="58" rx="30" ry="7" fill="#2a1d15"/>
      <path d="M72 84c26-4 26 44 0 40" fill="none" stroke="#d9c8ad" stroke-width="10"/>
      <text x="34" y="118" text-anchor="middle" font-family="'Bricolage Grotesque', sans-serif" font-weight="800" font-size="27" fill="#3b2a1c">FIX</text>
      <text x="34" y="132" text-anchor="middle" font-family="'Space Mono', monospace" font-weight="700" font-size="7.5" letter-spacing="1.5" fill="#8a6a4c">OR ELSE</text>
    </g>

    <!-- soldering station -->
    <g transform="translate(648 372)">
      <ellipse cx="64" cy="132" rx="70" ry="16" fill="#0b0806" opacity=".45"/>
      <rect x="4" y="100" width="118" height="34" rx="10" fill="#3b3c46"/>
      <rect x="4" y="100" width="118" height="9" rx="4" fill="#666878" opacity=".7"/>
      <circle cx="24" cy="117" r="5" fill="#ff8a3c"/><rect x="38" y="113" width="46" height="8" rx="4" fill="#17171d"/>
      ${coils.join('')}
      <g transform="translate(34 0) rotate(26)"><rect x="0" y="0" width="20" height="56" rx="9" fill="#2f4f66"/><rect x="2" y="52" width="16" height="22" rx="4" fill="#e9dcc8"/><path d="M8 74h4l3 48h-10z" fill="#9a958c"/></g>
      <rect x="110" y="104" width="34" height="20" rx="5" fill="#c9a45a" opacity=".85"/>
    </g>

    <!-- loose screws -->
    <g fill="#cabfa9" opacity=".8"><circle cx="58" cy="540" r="5"/><circle cx="74" cy="552" r="3.5"/><circle cx="46" cy="564" r="4"/><rect x="84" y="532" width="20" height="5" rx="2.5" transform="rotate(24 94 534)"/><rect x="66" y="572" width="16" height="4" rx="2" transform="rotate(-18 74 574)"/></g>
  </svg>`;
}

/* ------------------------------------------------------------------ */
/* Queue                                                               */
/* ------------------------------------------------------------------ */
function queueCard(t) {
  const active = t.id === state.activeId;
  const pct = patPct(t);
  const inv = invoiceBreakdown(t);
  const urgent = pct < 24;
  return `<article class="ticket-card ${active ? 'is-active' : ''} ${urgent ? 'is-urgent' : ''}" data-ticket="${t.id}" role="button" tabindex="0" aria-pressed="${active}" aria-label="Ticket ${t.no}, ${esc(t.model)} for ${esc(t.customer.name)}">
    <span class="ticket-perf" aria-hidden="true"></span>
    <div class="tc-top">
      <span class="tc-no">No. ${t.no}</span>
      <span class="tc-device">${DEVICES[t.device].name}</span>
      ${t.special ? `<span class="tc-special">${icon('heart')} STORY</span>` : ''}
      ${active ? '<span class="tc-live"><i></i>ON BENCH</span>' : ''}
    </div>
    <div class="tc-main">
      <div class="tc-info">
        <h3>${esc(t.model)}</h3>
        <div class="tc-cust">${avatarSvg(t.customer.seed, 22, '', custGender(t))}<span>${esc(t.customer.name)}</span></div>
      </div>
      <div class="tc-thumb">${deviceThumb(t.device)}</div>
    </div>
    <p class="tc-quote">“${esc(t.quote)}”</p>
    <div class="tc-bottom">
      <div class="tc-pat">
        <span class="tc-pat-lab">${icon('clock')}<span data-pat-text="${t.id}">${fmtPatience(t.patience)}</span></span>
        <div class="tc-pat-bar"><i data-pat-bar="${t.id}" style="width:${pct}%"></i></div>
      </div>
      <span class="tc-price"><small>EST.</small>${money(inv.total)}</span>
    </div>
  </article>`;
}

export function queueListMarkup() {
  const seats = seatCount();
  const cards = state.queue.map(queueCard).join('');
  let empties = '';
  for (let i = state.queue.length; i < seats; i++) {
    const isNext = i === state.queue.length;
    empties += `<div class="empty-seat ${isNext ? 'is-next' : ''}">
      <span class="es-ico">${icon(isNext ? 'walk' : 'clock')}</span>
      <div><b>${isNext ? 'Next walk-in' : 'Open seat'}</b><small>${isNext ? (state.closing ? 'Closed for the day' : 'Arriving <span data-arrival>soon</span>') : 'Waiting for a customer'}</small></div>
    </div>`;
  }
  const emptyNote = state.queue.length === 0 ? `<div class="queue-empty-note">${icon('info')} It's quiet… for now. New walk-ins arrive every ~25 seconds.</div>` : '';
  return cards + emptyNote + empties;
}

export function queueFootMarkup() {
  const fixed = state.today.fixed;
  const met = fixed >= GOAL_TARGET;
  return `<div class="goal-card ${met ? 'is-met' : ''}">
      <div class="goal-top">
        <span class="eyebrow">${icon('target')} TODAY'S GOAL</span>
        <b>${Math.min(fixed, GOAL_TARGET)}/${GOAL_TARGET}</b>
      </div>
      <div class="goal-pips" aria-hidden="true">${Array.from({ length: GOAL_TARGET }, (_, i) => `<i class="${i < fixed ? 'on' : ''}"></i>`).join('')}</div>
      <p>${met ? `Goal smashed! Bonus of ${money(GOAL_BONUS)} is in the till.` : `Fix ${GOAL_TARGET} items today <span>+${money(GOAL_BONUS)} bonus</span>`}</p>
    </div>
    <div class="queue-meta">
      <span class="qm-hours">${icon('clock')} Open 9 AM – 6 PM</span>
      <button class="link-btn" id="btnCloseEarly" type="button" ${state.closing ? 'disabled' : ''}>${state.closing ? 'Closing time…' : 'Close shop early'}</button>
    </div>`;
}

/* ------------------------------------------------------------------ */
/* Bench                                                               */
/* ------------------------------------------------------------------ */
export function deviceStageMarkup(t, scanning) {
  const active = t.faults.filter((f) => !f.fixed).map((f) => f.id);
  const allFixed = active.length === 0;
  const cState = customerState(t);
  return `<div class="bench-stage" data-device="${t.device}">
    <div class="device-wrap-art ${allFixed ? 'is-complete' : ''} ${scanning ? 'is-scanning' : ''}">
      <div class="device-halo" aria-hidden="true"></div>
      ${deviceArt(t.device, active)}
    </div>
    <div class="customer-panel ${cState}">
      ${customerArt(t.customer.seed, custGender(t), cState, t.model)}
      <div class="customer-name">${esc(t.customer.name)}</div>
      <div class="customer-state ${cState}">${cState === 'happy' ? 'Picked up!' : cState === 'impatient' ? 'Impatient' : cState === 'worried' ? 'Worried' : 'Waiting'}</div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Diagnosis guess — shown before scanning                            */
/* ------------------------------------------------------------------ */

export function diagnosisGuessMarkup(t) {
  const options = state ? [] : [];
  const faults = t.faults.map((f) => FAULTS[f.id]);
  const correctId = t.faults[0].id;
  const correct = FAULTS[correctId];
  // Build options: 1 correct + 2 wrong from same device
  const deviceFaults = DEVICES[t.device].faults;
  const wrongs = deviceFaults.filter((id) => id !== correctId);
  const picked = [];
  for (let i = 0; i < 2 && wrongs.length; i++) {
    const idx = Math.floor(Math.random() * wrongs.length);
    picked.push(wrongs[idx]);
    wrongs.splice(idx, 1);
  }
  const allOpts = [correctId, ...picked];
  for (let i = allOpts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [allOpts[i], allOpts[j]] = [allOpts[j], allOpts[i]];
  }
  const optsHtml = allOpts.map((fid) => {
    const def = FAULTS[fid];
    return `<button type="button" class="btn btn-soft btn-guess" data-guess="${fid}" style="min-height:48px">${icon(def.icon)} <span>${def.name}</span></button>`;
  }).join('');
  return `<div class="diag-guess">
    <span class="diag-ico">${icon('target')}</span>
    <div>
      <b>What’s wrong with the ${esc(t.model)}?</b>
      <p class="diag-symptom">${esc(faults[0].symptom)}</p>
      <p class="diag-hint">Customer says: “${esc(t.quote)}”</p>
    </div>
    <div class="guess-options">${optsHtml}</div>
    <p class="diag-note">Pick a fault, or skip to run a full scan.</p>
  </div>`;
}

export function scanOverlayMarkup() {
  return `<div class="scan-beam" aria-hidden="true"></div>
    <div class="scan-grid" aria-hidden="true"></div>
    <div class="scan-card">
      <div class="scan-card-top"><span>${icon('scan')} FULL DIAGNOSTIC</span><b id="scanPct">0%</b></div>
      <div class="scan-bar"><i id="scanFill"></i></div>
      <div class="scan-steps">
        <span class="is-on" data-scan-step="0">${icon('chip')} Power rail</span>
        <span data-scan-step="1">${icon('board')} Board scan</span>
        <span data-scan-step="2">${icon('target')} Sensors &amp; firmware</span>
      </div>
      <p class="scan-status" id="scanStep">Mapping the board…</p>
    </div>`;
}

export function idleCardMarkup() {
  const wait = Math.max(1, Math.ceil(state.nextArrival));
  return `<div class="idle-inner">
    <span class="idle-ico">${icon('ticket')}</span>
    <span class="eyebrow">BENCH 01 · ALL QUIET</span>
    <h2>The bench is clear.</h2>
    <p>${state.closing ? 'The shutters are coming down for the day.' : 'Grab a coffee, wipe down the mat. The next walk-in is on their way.'}</p>
    ${state.closing ? '' : `<div class="idle-arrival"><span class="idle-dot"></span>Next walk-in <b data-arrival>in ${wait}s</b></div>`}
    <div class="idle-actions">
      <button class="btn btn-primary" type="button" data-idle-action="shop">${icon('shop')} Browse supply shelf</button>
      <button class="btn btn-ghost" type="button" data-idle-action="help">${icon('help')} How to play</button>
    </div>
  </div>`;
}

export function dockMarkup(t, scanning) {
  if (!t) return '';
  const fixed = t.faults.filter((f) => f.fixed).length;
  const total = t.faults.length;
  const allFixed = fixed === total;
  const inv = invoiceBreakdown(t);
  const profit = ticketProfitBreakdown(t);
  let kicker, title, btn, iconName = 'arrowRight', disabled = false, extra = '';
  if (scanning) {
    kicker = 'DIAGNOSTIC RUNNING';
    title = 'Reading the board, sensors and firmware…';
    btn = `${icon('scan')} Scanning…`; disabled = true;
  } else if (!t.revealed) {
    kicker = 'STEP 1 OF 3 · DIAGNOSE';
    const hasGuess = t.guess !== null;
    if (hasGuess) {
      title = `Guess logged — ${icon('scan')} Run full diagnostics to confirm.`;
      btn = `${icon('scan')} Run full diagnostics`;
    } else {
      title = `${total} suspicious fault${total === 1 ? '' : 's'} logged. Guess the fault or run a full scan.`;
      btn = `${icon('target')} Guess the fault`;
    }
  } else if (!allFixed) {
    const next = t.faults.find((f) => !f.fixed);
    const def = FAULTS[next.id];
    kicker = `STEP 2 OF 3 · REPAIR · ${fixed}/${total} FIXED`;
    title = `Next up: ${def.name}. ${ACTION_LABELS[next.id]} at your own pace.`;
    btn = `${icon(def.icon)} ${ACTION_LABELS[next.id]}`; iconName = def.icon;
    // Deposit reminder
    if (t.deposit > 0) {
      extra = `<div class="dock-deposit">${icon('coin')} Parts deposit ${money(t.deposit)} collected upfront — deducted from final payout.</div>`;
    }
  } else {
    kicker = 'STEP 3 OF 3 · COLLECT';
    const due = profit.inv.total + (t.scanBonus || 0) + 0; // tip/goal handled in deliveryNumbers
    const deposit = t.deposit || 0;
    const remaining = Math.max(0, profit.payout - deposit);
    title = allFixed && inv ? `All ${total} fault${total === 1 ? '' : 's'} fixed. Hand it over and get paid!` : '';
    btn = `${icon('coin')} Hand back &amp; collect ${money(remaining)}${deposit > 0 ? ` (deposit ${money(deposit)} already paid)` : ''}`;
    if (remaining <= 0) {
      btn = `${icon('coin')} Hand back &amp; collect ${money(0)} (deposit covers full payout)`;
    }
  }
  return `<div class="dock-left">
      <div class="dock-tools" aria-hidden="true">
        <span class="${t.revealed ? 'on' : ''}">${icon('scan')}</span>
        <em></em>
        <span class="${fixed > 0 ? 'on' : ''}">${icon('wrench')}</span>
        <em></em>
        <span class="${allFixed ? 'on' : ''}">${icon('coin')}</span>
      </div>
      <div class="dock-copy">
        <span class="dock-kicker">${kicker}</span>
        <strong class="dock-title">${title}</strong>
      </div>
      ${extra}
    </div>
    <button class="btn btn-primary btn-lg dock-btn" id="dockPrimary" type="button" data-action="primary" ${disabled ? 'disabled' : ''}>${btn}</button>`;
}

/* ------------------------------------------------------------------ */
/* Ticket panel                                                        */
/* ------------------------------------------------------------------ */
export function ticketEmptyMarkup() {
  return `<div class="ticket-empty">
    <span class="eyebrow">WORK ORDER</span>
    <div class="te-art">${icon('ticket')}</div>
    <h2>No ticket on the bench.</h2>
    <p>When a walk-in arrives, pick their ticket and follow the three beats of every Fixwire repair:</p>
    <ol class="mini-steps">
      <li><b>1</b><div><strong>Diagnose</strong><span>Run the scanner to expose every hidden fault.</span></div></li>
      <li><b>2</b><div><strong>Repair</strong><span>Probe fuses, wire plugs, seat brushes, time gears — every fault has its own hands-on task.</span></div></li>
      <li><b>3</b><div><strong>Collect</strong><span>Hand the item back, get paid, and earn bigger tips for quick, clean work.</span></div></li>
    </ol>
    <div class="te-actions">
      <button class="btn btn-ghost" type="button" data-idle-action="help">${icon('help')} How to play</button>
      <button class="btn btn-soft" type="button" data-idle-action="shop">${icon('shop')} Parts shelf</button>
    </div>
  </div>`;
}

function faultRow(t, f, revealed) {
  const def = FAULTS[f.id];
  if (!revealed) {
    return `<div class="fault-row is-locked">
      <span class="fr-ic">${icon('lock')}</span>
      <div class="fr-main"><div class="fr-title"><b>Unidentified fault</b></div><small>Hidden until you run diagnostics</small></div>
      <span class="fr-locked-tag">???</span>
    </div>`;
  }
  const part = def.part ? PARTS[def.part] : null;
  const stock = part ? (state.parts[def.part] || 0) : 0;
  if (f.fixed) {
    return `<div class="fault-row is-fixed" data-fault="${f.id}">
      <span class="fr-ic" style="--tone:${def.tone}">${icon(def.icon)}</span>
      <div class="fr-main">
        <div class="fr-title"><b>${def.name}</b><span class="fr-stars">${starsMarkup(f.quality, 3)}</span></div>
        <small>${def.symptom}</small>
        <div class="fr-meta"><span>${icon('check')} Fixed${part ? ` · ${def.partName} used` : ' · no part needed'}</span><i>·</i><span>${money(def.labor)} labour</span></div>
      </div>
      <span class="fr-check">${icon('check')}</span>
    </div>`;
  }
  const needBuy = part && stock <= 0;
  const modeLabel = GAME_LABELS[def.game] || 'Hands-on repair';
  return `<div class="fault-row" data-fault="${f.id}">
    <span class="fr-ic" style="--tone:${def.tone}">${icon(def.icon)}</span>
    <div class="fr-main">
      <div class="fr-title"><b>${def.name}</b><span class="fr-mode">${esc(modeLabel)}</span></div>
      <small>${def.symptom}</small>
      <div class="fr-meta">
        <span>${money(def.labor)} labour${part ? ` + ${money(part.price)} ${part.short.toLowerCase()}` : ' · no part needed'}</span>
        ${part ? `<i>·</i><span class="${stock <= 0 ? 'is-out' : 'is-in'}">${stock > 0 ? `${stock} ${part.short.toLowerCase()} in stock` : 'out of stock — buy at cost'}</span>` : ''}
      </div>
    </div>
    <button class="btn btn-fix ${needBuy ? 'is-buy' : ''}" type="button" data-action="repair" data-fault="${f.id}">
      ${needBuy ? `${icon('cart')} Buy &amp; fix<small>${money(part.price)}</small>` : `Repair ${icon('arrowRight')}`}
    </button>
  </div>`;
}

export function ticketScrollMarkup(t) {
  if (!t) return ticketEmptyMarkup();
  const dev = DEVICES[t.device];
  const revealed = t.revealed;
  const fixed = t.faults.filter((f) => f.fixed).length;
  const total = t.faults.length;
  const allFixed = fixed === total;
  const profit = ticketProfitBreakdown(t);
  const pct = patPct(t);
  const stepState = allFixed ? 3 : revealed ? 2 : 1;
  const stepCls = (n) => (n < stepState ? 'is-done' : n === stepState ? 'is-active' : '');
  const stepIco = (n) => (n < stepState ? icon('check') : String(n));
  return `<div class="ticket-head">
      <div class="th-top">
        <span class="eyebrow">WORK ORDER · <b>No. ${t.no}</b></span>
        <span class="th-device-tag">${icon('wrench')} ${dev.name}</span>
      </div>
      <h2 class="th-model">${esc(t.model)}</h2>
      <div class="th-cust">
        ${avatarSvg(t.customer.seed, 36, '', custGender(t))}
        <div class="th-cust-txt"><b>${esc(t.customer.name)}</b><small>${t.special ? 'Story customer' : 'Walk-in customer'}</small></div>
        <div class="th-pat ${pct < 24 ? 'is-low' : ''}">
          <div class="th-pat-top">${icon('clock')}<span>Patience</span><b data-pat-text="${t.id}">${fmtPatience(t.patience)}</b></div>
          <div class="pat-track"><i data-pat-bar="${t.id}" style="width:${pct}%"></i></div>
        </div>
      </div>
    </div>
    <div class="t-steps" aria-label="Repair progress">
      <div class="t-step ${stepCls(1)}"><i>${stepIco(1)}</i><span>Diagnose</span></div>
      <em class="${stepState > 1 ? 'is-on' : ''}"></em>
      <div class="t-step ${stepCls(2)}"><i>${stepIco(2)}</i><span>Repair</span></div>
      <em class="${stepState > 2 ? 'is-on' : ''}"></em>
      <div class="t-step ${stepCls(3)}"><i>${stepIco(3)}</i><span>Collect</span></div>
    </div>
    <blockquote class="complaint">
      <span class="cq" aria-hidden="true">“</span>
      <p>${esc(t.quote)}</p>
      <cite>— ${esc(t.customer.name.split(' ')[0])}, at the counter</cite>
    </blockquote>
    ${t.story ? `<div class="cust-story ${t.special ? 'is-special' : ''}">
      <span class="cs-ico">${icon(t.special ? 'heart' : 'book')}</span>
      <div><b>${t.special ? 'Their story' : 'Why it matters'}</b><p>${esc(t.story)}</p></div>
    </div>` : ''}
    <div class="sec-head">
      <span class="eyebrow">FAULT LOG</span>
      <span class="sec-count">${revealed ? `${fixed}/${total} fixed` : `${total} to identify`}</span>
    </div>
    ${!revealed && t.guess === null ? `<div class="diag-guess-cta">
      ${diagnosisGuessMarkup(t)}
      <button class="btn btn-ghost" type="button" data-action="diagnose" style="margin-top:8px;width:100%;">${icon('scan')} Skip — full scan</button>
    </div>` : ''}
    ${!revealed && t.guess !== null ? `<div class="diag-guess-active">
      <span class="diag-ico">${icon('target')}</span>
      <div><b>Guess logged: ${FAULTS[t.guess]?.name ?? 'unknown'}</b><small>${icon('scan')} Run full diagnostics to confirm.</small></div>
      <button class="btn btn-mint" type="button" data-action="diagnose" style="width:100%;">Run full diagnostics</button>
    </div>` : ''}
    ${!revealed && t.guess === null ? '' : ''}
    ${revealed ? `<div class="profit-breakdown">
      <div class="pb-row"><span>${icon('coin')} Payout (customer pays)</span><strong>${money(profit.payout)}</strong></div>
      <div class="pb-row"><span>${icon('module')} Parts cost</span><strong>${money(profit.partCost)}</strong></div>
      <div class="pb-row"><span>${icon('wrench')} Labour</span><strong>${money(profit.labour)}</strong></div>
      <div class="pb-row ${profit.expectedProfit < 0 ? 'is-warn' : ''}"><span>${icon('target')} Expected profit</span><strong class="${profit.expectedProfit < 0 ? 'is-neg' : ''}">${money(profit.expectedProfit)}</strong></div>
      ${profit.expectedProfit < 0 ? `<p class="pb-warn">${icon('alert')} Warning: this repair loses money. Consider declining or sourcing cheaper parts.</p>` : ''}
      ${t.deposit > 0 ? `<div class="pb-deposit">${icon('coin')} Parts deposit ${money(t.deposit)} collected upfront.</div>` : ''}
    </div>` : ''}
    <div class="fault-list ${revealed ? '' : 'is-hidden'}">
      ${t.faults.map((f) => faultRow(t, f, revealed)).join('')}
    </div>
    ${allFixed ? `<div class="ready-banner">${icon('check')}<div><b>Running like new!</b><small>Hand it back at the dock to collect your invoice plus tip.</small></div></div>` : ''}`;
}

export function ticketFootMarkup(t) {
  if (!t) return '';
  const inv = invoiceBreakdown(t);
  const profit = ticketProfitBreakdown(t);
  const deposit = t.deposit || 0;
  const due = Math.max(0, profit.payout - deposit);
  return `<div class="tf-total">
      <div><span class="eyebrow">${t.revealed ? 'INVOICE TOTAL' : 'EST. INVOICE'}</span><small>${inv.bonus > 0 ? `Includes ${money(inv.bonus)} rank &amp; sign bonus` : 'Bench fee + labour + parts at cost'}</small></div>
      <strong>${money(profit.payout)}</strong>
    </div>
    ${deposit > 0 ? `<div class="tf-deposit"><span>${icon('coin')} Deposit paid</span><strong>-${money(deposit)}</strong></div>` : ''}
    <div class="tf-due"><span>${icon('arrowRight')} Amount due on hand-back</span><strong>${money(due)}</strong></div>
    <div class="tf-bar"><span>Paid on hand-back</span><span>Tip extra</span></div>`;
}

/* ------------------------------------------------------------------ */
/* Shop modal                                                          */
/* ------------------------------------------------------------------ */
export function shopMarkup(tab) {
  const stockTotal = PART_ORDER.reduce((s, id) => s + (state.parts[id] || 0), 0);
  const consoleTotal = CONSOLE_ORDER.reduce((s, id) => s + (state.consoles[id] || 0), 0);
  const gameTotal = GAME_ORDER.reduce((s, id) => s + (state.games[id] || 0), 0);
  const upTotal = Object.values(state.upgrades).reduce((s, v) => s + (v || 0), 0);
  let inner;
  if (tab === 'parts') {
    inner = `<div class="parts-grid">${PART_ORDER.map((id) => {
      const info = PARTS[id], stock = state.parts[id] || 0, can = state.cash >= info.price;
      return `<article class="part-card">
        <span class="part-ic" style="--tone:${info.tone}">${icon(PART_ICON[id])}</span>
        <div class="part-main">
          <div class="part-top"><h3>${info.name}</h3><span class="stock-pill ${stock === 0 ? 'is-out' : ''}">${stock} in stock</span></div>
          <p>${info.desc}</p>
        </div>
        <div class="part-actions">
          <strong>${money(info.price)}</strong>
          <button class="btn btn-buy" type="button" data-buy-part="${id}" ${can ? '' : 'disabled'}>${icon('plus')} Buy</button>
          ${stock > 0 ? `<button class="btn btn-sell" type="button" data-sell-part="${id}">${icon('minus')} Sell ${money(info.sellPrice || Math.round(info.price * 0.6))}</button>` : ''}
        </div>
      </article>`;
    }).join('')}</div>
    <div class="shop-note">${icon('info')} <span>Parts are charged at cost. Sell spare parts back for a small return. Your profit comes from labour, rank bonuses and tips. Going over to the shelf doesn’t stop the clock.</span></div>`;
  } else if (tab === 'consoles') {
    inner = `<div class="retail-grid">${CONSOLE_ORDER.map((id) => {
      const info = CONSOLES[id], stock = state.consoles[id] || 0, canBuy = state.cash >= info.price;
      return `<article class="retail-card retail-console">
        <span class="retail-ic" style="--tone:${info.tone}">${icon(info.icon)}</span>
        <div class="retail-main">
          <div class="retail-top"><h3>${info.name}</h3><span class="retail-platform">${info.platform}</span></div>
          <p>${info.desc}</p>
          <div class="retail-meta"><span class="stock-pill ${stock === 0 ? 'is-out' : ''}">${stock} in stock</span><small>Buy ${money(info.price)} · Sell ${money(info.sellPrice)}</small></div>
        </div>
        <div class="retail-actions">
          <button class="btn btn-buy" type="button" data-buy-console="${id}" ${canBuy ? '' : 'disabled'}>${icon('plus')} Buy</button>
          ${stock > 0 ? `<button class="btn btn-sell" type="button" data-sell-console="${id}">${icon('minus')} Sell ${money(info.sellPrice)}</button>` : ''}
        </div>
      </article>`;
    }).join('')}</div>
    <div class="shop-note">${icon('shop')} <span>Buy consoles wholesale and flip them at the counter. Consoles move slower than parts but carry much bigger margins.</span></div>`;
  } else if (tab === 'games') {
    inner = `<div class="retail-grid">${GAME_ORDER.map((id) => {
      const info = GAMES[id], stock = state.games[id] || 0, canBuy = state.cash >= info.price;
      return `<article class="retail-card retail-game">
        <span class="retail-ic" style="--tone:${info.tone}">${icon(info.icon)}</span>
        <div class="retail-main">
          <div class="retail-top"><h3>${info.name}</h3><span class="retail-platform">${info.platform}</span></div>
          <p>${info.desc}</p>
          <div class="retail-meta"><span class="stock-pill ${stock === 0 ? 'is-out' : ''}">${stock} in stock</span><small>Buy ${money(info.price)} · Sell ${money(info.sellPrice)}</small></div>
        </div>
        <div class="retail-actions">
          <button class="btn btn-buy" type="button" data-buy-game="${id}" ${canBuy ? '' : 'disabled'}>${icon('plus')} Buy</button>
          ${stock > 0 ? `<button class="btn btn-sell" type="button" data-sell-game="${id}">${icon('minus')} Sell ${money(info.sellPrice)}</button>` : ''}
        </div>
      </article>`;
    }).join('')}</div>
    <div class="shop-note">${icon('chip')} <span>Buy games cheap, sell them high. Walk-ins love grabbing a cartridge or disc while they wait for their repair.</span></div>`;
  } else {
    inner = `<div class="upgrade-grid">${Object.entries(UPGRADES).map(([key, up]) => {
      const lvl = state.upgrades[key] || 0, maxed = lvl >= up.maxLevel;
      const nextCost = maxed ? 0 : up.costs[lvl];
      const can = !maxed && state.cash >= nextCost;
      return `<article class="upgrade-card ${maxed ? 'is-maxed' : ''}">
        <div class="up-head">
          <span class="up-ic">${icon(up.icon)}</span>
          <div class="up-title"><span class="up-tag">${up.tag}</span><h3>${up.name}</h3></div>
          <div class="up-pips" aria-label="Level ${lvl} of ${up.maxLevel}">${Array.from({ length: up.maxLevel }, (_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('')}</div>
        </div>
        <p class="up-desc">${up.desc}</p>
        <div class="up-levels">
          ${up.levelDesc.map((d, i) => `<div class="up-lvl ${i < lvl ? 'is-owned' : ''} ${i === lvl ? 'is-next' : ''}">
            <span>LV ${i + 1}</span><p>${d}</p>${i < lvl ? `<i class="up-check">${icon('check')}</i>` : ''}
          </div>`).join('')}
        </div>
        <button class="btn btn-upgrade ${!can && !maxed ? 'is-poor' : ''}" type="button" data-buy-upgrade="${key}" ${maxed || !can ? 'disabled' : ''}>
          ${maxed ? `${icon('check')} Fully upgraded` : `${icon('bolt')} Upgrade to Lv ${lvl + 1} · ${money(nextCost)}`}
        </button>
      </article>`;
    }).join('')}</div>
    <div class="shop-note">${icon('info')} <span>Upgrades are permanent. Parts, consoles, games and upgrades are paid from cash on hand — the shop pauses while this window is open.</span></div>`;
  }
  return `<div class="modal-layer is-open" id="shopModal">
    <div class="modal-backdrop" data-close="shop"></div>
    <div class="modal shop-modal" role="dialog" aria-modal="true" aria-labelledby="shopTitle">
      <header class="modal-head">
        <div class="mh-title">
          <span class="mh-ico">${icon('shop')}</span>
          <div><span class="eyebrow">FIXWIRE PARTS CO.</span><h2 id="shopTitle">Parts &amp; retail</h2></div>
        </div>
        <div class="mh-right">
          <span class="modal-cash">${icon('coin')} <b>${money(state.cash)}</b></span>
          <button class="icon-btn modal-x" type="button" data-close="shop" aria-label="Close shop">${icon('close')}</button>
        </div>
      </header>
      <div class="shop-tabs" role="tablist">
        <button class="shop-tab ${tab === 'parts' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${tab === 'parts'}" data-shop-tab="parts">${icon('module')} Parts shelf <span>${stockTotal} in stock</span></button>
        <button class="shop-tab ${tab === 'consoles' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${tab === 'consoles'}" data-shop-tab="consoles">${icon('console')} Consoles <span>${consoleTotal} in stock</span></button>
        <button class="shop-tab ${tab === 'games' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${tab === 'games'}" data-shop-tab="games">${icon('cartridge')} Games <span>${gameTotal} in stock</span></button>
        <button class="shop-tab ${tab === 'upgrades' ? 'is-active' : ''}" type="button" role="tab" aria-selected="${tab === 'upgrades'}" data-shop-tab="upgrades">${icon('sparkle')} Shop upgrades <span>${upTotal}/8 installed</span></button>
      </div>
      <div class="shop-scroll" id="shopScroll">${inner}</div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Help modal                                                          */
/* ------------------------------------------------------------------ */
export function helpMarkup() {
  const rk = rankInfo(state.totalFixed);
  const soundOn = state.settings.sound !== false;
  return `<div class="modal-layer is-open" id="helpModal">
    <div class="modal-backdrop" data-close="help"></div>
    <div class="modal help-modal" role="dialog" aria-modal="true" aria-labelledby="helpTitle">
      <header class="modal-head">
        <div class="mh-title">
          <span class="mh-ico">${icon('help')}</span>
          <div><span class="eyebrow">THE FIXWIRE FIELD MANUAL</span><h2 id="helpTitle">How to run the shop</h2></div>
        </div>
        <div class="mh-right"><button class="icon-btn modal-x" type="button" data-close="help" aria-label="Close manual">${icon('close')}</button></div>
      </header>
      <div class="help-scroll">
        <div class="help-steps">
          <article><span class="hs-num">1</span><h3>${icon('scan')} Diagnose</h3><p>Select a walk-in ticket and hit <b>Run full diagnostics</b>. The scanner reveals every hidden fault — and timers pause while you work.</p></article>
          <article><span class="hs-num">2</span><h3>${icon('wrench')} Repair</h3><p>Pick any fault and play its mini-game. Flawless work earns <b>3★</b>, which feeds into your tip. Parts come off the shelf or are bought at cost.</p></article>
          <article><span class="hs-num">3</span><h3>${icon('coin')} Collect</h3><p>When every fault is fixed, <b>hand the item back</b> to collect the invoice and a tip. Customers who wait too long walk out and dent your reputation.</p></article>
          <article><span class="hs-num">4</span><h3>${icon('sparkle')} Grow</h3><p>Spend profit on parts, upgrades and staff, climb the ranks, and finish each day with your daily goal and rent covered. The clock runs 9 AM–6 PM.</p></article>
        </div>
        <div class="help-grid">
          <section>
            <h3>${icon('wrench')} Repair bench cheatsheet</h3>
            <ul>
              <li><b>Part swap:</b> press &amp; hold each screw to loosen it, click the open bay, grab the new part, then hold the screws to seal it up.</li>
              <li><b>Deep clean:</b> click &amp; drag the brush over every speck of grime. Don’t miss a corner.</li>
              <li><b>Solder work:</b> hold to heat. Let go when the needle sits in the green zone — too cold won’t flow, too hot ruins the pad.</li>
              <li><b>Firmware flash:</b> watch the pads light up, then repeat the pattern. Keys <kbd>1</kbd>–<kbd>4</kbd> work too.</li>
              <li><b>Fuse rating check:</b> hold the probe to test the old fuse, read its rating, then pick the matching replacement from the tray.</li>
              <li><b>Rewire plug:</b> pick a coloured wire, then click its matching terminal — brown to Live, blue to Neutral, green/yellow to Earth.</li>
              <li><b>Switch test:</b> cycle the tester by flipping the switch (or pressing <kbd>Space</kbd>) whenever the target signal changes.</li>
              <li><b>Brush service:</b> pull each worn brush, click in a fresh one, then press &amp; hold its spring until it seats.</li>
              <li><b>Gear timing:</b> click each gear to turn it one tooth (Shift-click reverses) until every timing dot lines up with the top pointer.</li>
              <li><b>Rail calibration:</b> nudge each voltage rail with − / + until it sits in the green band, then run the load test.</li>
              <li><b>Stick calibration:</b> drag on the pad (or use arrow keys) to fight the drift and hold the dot in the centre ring until calibration fills.</li>
            </ul>
          </section>
          <section>
            <h3>${icon('coin')} Money, tips &amp; ranks</h3>
            <ul>
              <li>Invoices cover a diagnostic/bench fee, labour, and parts at cost, plus any rank or Shop Sign bonus.</li>
              <li>Tips grow with 3★ work, fast turnarounds and the Waiting Area.</li>
              <li>Fix ${GOAL_TARGET} items in a day for a ${money(GOAL_BONUS)} bonus. Rent and staff wages are charged when you close up.</li>
              <li>Hiring: the Staff board refreshes each morning. A ${money(JOB_LISTING_FEE)} listing brings four candidates; hires add queue seats and overflow bench income that scales with your daily goal progress. Wages come out at close.</li>
              <li>Every delivered repair counts toward your next rank, from Backyard Fixer to Shop Owner — the top rank earns a place on the wall.</li>
            </ul>
          </section>
        </div>
        <div class="rank-ladder">
          ${RANKS.map((r, i) => `<div class="rank-step ${i === rk.index ? 'is-current' : ''} ${i < rk.index ? 'is-past' : ''}">
            <span>${i < rk.index ? icon('check') : i + 1}</span><b>${r.name}</b><small>${r.at} ${r.at === 1 ? 'repair' : 'repairs'}</small>
          </div>`).join('')}
        </div>
        <div class="help-settings">
          <button class="btn btn-ghost btn-sm" type="button" data-help-action="sound">${icon(soundOn ? 'sound' : 'mute')} Sound: ${soundOn ? 'On' : 'Off'}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-help-action="close">${icon('clock')} Close shop for today</button>
          <button class="btn btn-ghost btn-sm btn-danger-ghost" type="button" data-help-action="reset">${icon('rotate')} Start fresh (erase save)</button>
        </div>
        <p class="help-foot">Progress saves automatically in this browser. Keys: <kbd>Enter</kbd> confirm · <kbd>Esc</kbd> close menus · <kbd>Space</kbd> hold the soldering iron, <kbd>1</kbd>–<kbd>4</kbd> tap code pads.</p>
      </div>
      <footer class="help-footbar"><button class="btn btn-primary btn-lg" type="button" data-close="help">${icon('check')} Got it — back to the bench</button></footer>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Delivery modal                                                      */
/* ------------------------------------------------------------------ */
export function deliveryMarkup(t, nums) {
  const dev = DEVICES[t.device];
  const qStars = Math.round(nums.avgQ);
  const lines = DELIVERY_LINES[clamp(qStars, 1, 3)] || DELIVERY_LINES[2];
  const quote = lines[(t.seq || 0) % lines.length];
  const inv = nums.inv;
  return `<div class="modal-layer is-open" id="deliveryModal">
    <div class="modal delivery-modal" role="dialog" aria-modal="true" aria-labelledby="delTitle">
      <div class="delivery-ribbon"><span>${icon('check')} REPAIR COMPLETE</span><span>TICKET No. ${t.no}</span></div>
      <div class="delivery-cust">
        ${avatarSvg(t.customer.seed, 66, '', custGender(t))}
        <div class="delivery-say">
          <b>${esc(t.customer.name)}</b>
          <p>“${esc(quote)}”</p>
          ${t.special ? `<span class="delivery-special">${icon('heart')} Story customer — their ${esc(DEVICES[t.device].name.toLowerCase())} is back in safe hands.</span>` : ''}
        </div>
      </div>
      <div class="delivery-device">
        <span class="dd-thumb">${deviceThumb(t.device)}</span>
        <div class="dd-name"><h2 id="delTitle">${esc(t.model)}</h2><span>${dev.name} · ${t.faults.length} fault${t.faults.length === 1 ? '' : 's'} fixed</span></div>
        <div class="dd-stars">${starsMarkup(qStars, 3, 'star-lg')}<small>${Math.round(nums.avgQ * 10) / 10}★ average work</small></div>
      </div>
      <div class="receipt">
        <div class="receipt-head"><span>INVOICE · No. ${t.no}</span><span>PAID ON DELIVERY</span></div>
        <div class="r-row"><span>Diagnostic &amp; bench fee</span><b>${money(inv.bench)}</b></div>
        <div class="r-row"><span>Labour · ${t.faults.length} fault${t.faults.length === 1 ? '' : 's'}</span><b>${money(inv.labor)}</b></div>
        <div class="r-row"><span>Parts at cost</span><b>${money(inv.parts)}</b></div>
        ${inv.bonus > 0 ? `<div class="r-row is-plus"><span>Rank &amp; Shop Sign bonus</span><b>+${money(inv.bonus)}</b></div>` : ''}
        <div class="r-row is-sub"><span>Invoice total</span><b>${money(inv.total)}</b></div>
        <div class="r-row is-tip"><span>Tip <small>${nums.tipReason} · patience ${Math.round(nums.ratio * 100)}%</small></span><b>+${money(nums.tip)}</b></div>
        ${nums.goalBonus > 0 ? `<div class="r-row is-tip"><span>Daily goal bonus <small>${GOAL_TARGET} items fixed today</small></span><b>+${money(nums.goalBonus)}</b></div>` : ''}
        <div class="r-total"><span>TOTAL</span><strong>${money(nums.total)}</strong></div>
      </div>
      <div class="delivery-meta">
        <span>Reputation <b class="pos">+${nums.repDelta.toFixed(2)}</b></span>
        <span>Daily goal <b>${Math.min(state.today.fixed + 1, GOAL_TARGET)}/${GOAL_TARGET}</b></span>
        <span>Your 3★ work pays off in tips</span>
      </div>
      <button class="btn btn-primary btn-xl btn-collect" id="btnCollect" type="button" data-collect="${t.id}">Take payment ${money(nums.total)} ${icon('arrowRight')}</button>
      <p class="delivery-fine">Cash is added to the till immediately. ${state.closing ? 'Head back to the counter to close up for the day.' : state.queue.length > 1 ? 'The next walk-in is waiting.' : 'The next walk-in is on the way.'}</p>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Day summary modal                                                   */
/* ------------------------------------------------------------------ */
export function summaryMarkup(s) {
  const rk = rankInfo(state.totalFixed);
  const repDelta = s.repEnd - s.repStart;
  const rankUp = s.rankAfter > s.rankStart;
  const wages = s.wages || 0;
  const staffOut = s.staffOutput || { jobs: 0, revenue: 0 };
  const stats = [
    ['Items fixed', String(s.fixed), 'wrench'], ['Perfect 3★ jobs', String(s.perfect), 'star'],
    ['Invoices', money(s.invoice), 'ticket'], ['Tips', money(s.tips), 'heart'],
    ['Daily goal bonus', money(s.bonus), 'target'],
    [`Staff output${staffOut.jobs ? ` (${staffOut.jobs})` : ''}`, money(staffOut.revenue), 'user'],
    ['Retail sales', money(s.retailEarned || 0), 'shop'],
    ['Emergency parts', money(s.spent), 'module'],
    ['Retail purchases', money(s.retailSpent || 0), 'cart'],
    ['Staff wages', wages > 0 ? `−${money(wages)}` : money(0), 'coin'],
    ['Walked out', String(s.lost), 'walk'], ['Rolled to tomorrow', String(s.rolled), 'clock'],
    ['Rent', money(s.rent), 'shop'],
  ];
  return `<div class="modal-layer is-open" id="summaryModal">
    <div class="modal-backdrop"></div>
    <div class="modal summary-modal" role="dialog" aria-modal="true" aria-labelledby="sumTitle">
      <div class="summary-head">
        <span class="eyebrow">DAY ${s.day} · SHIFT REPORT · CLOSED FOR THE DAY</span>
        <h2 id="sumTitle">${s.goalMet ? 'What a shift!' : 'That’s a wrap!'}</h2>
        <p>${s.goalMet ? 'Daily goal smashed — the neighborhood is talking about Fixwire.' : 'Shutters down, soldering iron off. Count the till and rest those hands.'}</p>
        ${s.goalMet ? `<span class="goal-stamp">${icon('check')} DAILY GOAL COMPLETE · +${money(GOAL_BONUS)} BONUS</span>` : `<span class="goal-stamp is-missed">${icon('target')} DAILY GOAL · ${s.fixed}/${GOAL_TARGET} FIXED</span>`}
      </div>
      <div class="summary-hero">
        <div class="sum-big"><small>NET FOR THE DAY</small><strong class="${s.net >= 0 ? 'pos' : 'neg'}">${signedMoney(s.net)}</strong><span>after ${money(s.rent)} rent${wages > 0 ? ` + ${money(wages)} wages` : ''}${s.spent > 0 ? ` + ${money(s.spent)} emergency parts` : ''}</span></div>
        <div class="sum-hero-side">
          <div><small>EARNED</small><b>${money(s.earned)}</b></div>
          <div><small>CASH IN TILL</small><b>${money(s.cashAfter)}</b></div>
        </div>
      </div>
      ${(s.story?.newlyCompleted || []).length ? `<div class="summary-story">
        <span class="summary-story-ico">${icon('book')}</span>
        <div>
          <small>STORY MOMENT${s.story.newlyCompleted.length === 1 ? '' : 'S'} UNLOCKED${s.storyCash ? ` · +${money(s.storyCash)}` : ''}</small>
          ${s.story.newlyCompleted.map((m) => `<p><b>${esc(m.title)}</b> — ${esc(m.completeText)}</p>`).join('')}
        </div>
      </div>` : ''}
      <div class="summary-grid">
        ${stats.map(([lab, val, ic]) => `<div class="sum-stat"><span>${icon(ic)}</span><div><small>${lab}</small><b>${val}</b></div></div>`).join('')}
      </div>
      <div class="summary-bottom">
        <div class="sum-rep">
          <small>REPUTATION</small>
          <div><b>${s.repStart.toFixed(1)} → ${s.repEnd.toFixed(1)}</b><em class="${repDelta >= 0 ? 'pos' : 'neg'}">${signedNum(repDelta)}</em></div>
          <span>${repDelta >= 0 ? 'Customers are liking what they see.' : 'A few impatient walk-outs stung today.'}</span>
        </div>
        <div class="sum-rank">
          <small>RANK ${rankUp ? '· PROMOTED!' : ''}</small>
          <div><b>${rk.name}</b>${rankUp ? `<em class="pos">UP!</em>` : ''}</div>
          <span>${rk.nextAt !== null ? `${rk.toNext} more repair${rk.toNext === 1 ? '' : 's'} to ${rk.nextName}` : 'Top rank reached — you are the Shop Owner.'}</span>
          <div class="rank-bar"><i style="width:${rk.progress * 100}%"></i></div>
        </div>
      </div>
      <div class="summary-foot">
        <span class="sum-tip">${icon('sparkle')} Tip: a stocked shelf and upgraded tools make tomorrow’s rush smoother.</span>
        <button class="btn btn-primary btn-xl" id="btnNextDay" type="button">Open Day ${state.day + 1} ${icon('arrowRight')}</button>
      </div>
    </div>
  </div>`;
}

export function confirmMarkup({ title, text, confirmLabel, iconName = 'clock' }) {
  return `<div class="modal-layer is-open" id="confirmModal">
    <div class="modal-backdrop" data-confirm-cancel></div>
    <div class="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirmTitle">
      <span class="confirm-ico">${icon(iconName)}</span>
      <h2 id="confirmTitle">${title}</h2>
      <p>${text}</p>
      <div class="confirm-actions">
        <button class="btn btn-ghost" type="button" data-confirm-cancel>Never mind</button>
        <button class="btn btn-danger" type="button" data-confirm-ok>${confirmLabel}</button>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Shop Owner finale                                                    */
/* ------------------------------------------------------------------ */
export function finaleMarkup() {
  const shop = esc(state.meta.shopName || 'Fixwire');
  const owner = esc(state.meta.playerName || 'Rookie');
  const staffN = (state.staff || []).length;
  const upg = Object.entries(state.upgrades || {}).reduce((s, [key, v]) => {
    const max = UPGRADES[key]?.maxLevel || 0;
    return s + Math.min(max, v || 0);
  }, 0);
  return `<div class="modal-layer is-open" id="finaleModal">
    <div class="modal-backdrop"></div>
    <div class="modal finale-modal" role="dialog" aria-modal="true" aria-labelledby="finaleTitle">
      <div class="finale-glow" aria-hidden="true"></div>
      <span class="eyebrow">MILESTONE UNLOCKED · SHOP OWNER</span>
      <div class="finale-badge" aria-hidden="true">${icon('sparkle')}</div>
      <h2 id="finaleTitle">${shop} is a real repair shop!</h2>
      <p class="finale-lead">From a wobbly bench and one nervous toaster to the busiest counter on the block — ${owner}, you built it.</p>
      <div class="finale-stats">
        <div><small>DAYS OPEN</small><b>${state.day}</b></div>
        <div><small>ITEMS FIXED</small><b>${state.totalFixed}</b></div>
        <div><small>TOTAL EARNED</small><b>${money(state.totalEarned)}</b></div>
        <div><small>TEAM</small><b>${staffN} ${staffN === 1 ? 'helper' : 'helpers'}</b></div>
        <div><small>UPGRADES</small><b>${upg}/8</b></div>
        <div><small>REPUTATION</small><b>${state.reputation.toFixed(1)} / 5</b></div>
      </div>
      <blockquote class="finale-quote">“People don’t just bring you their broken things anymore — they bring you their favorites. That’s the ${shop} difference.”</blockquote>
      <button class="btn btn-primary btn-xl" type="button" data-close="finale">Keep the shop running ${icon('arrowRight')}</button>
      <p class="finale-foot">New walk-ins, bigger jobs and your daily goal will keep coming. The bench is yours, Owner.</p>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Story book                                                           */
/* ------------------------------------------------------------------ */
function unlockHint(m) {
  const c = m.unlock || {};
  const st = state.story || {};
  const parts = [];
  if (c.totalFixed !== undefined) parts.push(`Fix ${c.totalFixed} item${c.totalFixed === 1 ? '' : 's'} total`);
  if (c.day !== undefined) parts.push(`Reach day ${c.day}`);
  if (c.staff !== undefined) parts.push(`Hire ${c.staff} staff member${c.staff === 1 ? '' : 's'}`);
  if (c.rank !== undefined) parts.push(`Reach ${RANKS[c.rank]?.name || 'the next rank'}`);
  if (c.partsBoughtTotal !== undefined) parts.push(`Buy ${c.partsBoughtTotal} parts total`);
  if (c.devicesFixed !== undefined) parts.push(`Fix ${c.devicesFixed} different device types`);
  if (c.customersServed !== undefined) parts.push(`Serve ${c.customersServed} customers`);
  if (c.upgrades !== undefined) parts.push(`Buy ${c.upgrades} shop upgrades`);
  if (c.goalMet !== undefined) parts.push('Hit the daily goal');
  if (c.perfectShift !== undefined) parts.push(`Get ${c.perfectShift} flawless fixes in a day`);
  if (c.peakDayFixed !== undefined) parts.push(`Fix ${c.peakDayFixed} items in one day`);
  if (c.closedClean !== undefined) parts.push('Close a day with no walk-outs');
  return parts.length ? parts.join(' • ') : 'Available';
}

function rewardLine(m) {
  const r = m.reward || {};
  const bits = [];
  if (r.cash) bits.push(`${money(r.cash)}`);
  for (const [partId, n] of Object.entries(r.parts || {})) {
    const info = PARTS[partId];
    if (info) bits.push(`${n}× ${info.name}`);
  }
  return bits.length ? `Reward: ${bits.join(' · ')}` : 'Reward: the satisfaction of a job well done';
}

export function storyMarkup() {
  const st = state.story || {};
  const completed = new Set(st.completed || []);
  const chapters = [...new Set(MISSIONS.map((m) => m.chapter))].sort((a, b) => a - b);
  const maxChapter = chapters[chapters.length - 1] || 1;
  let derivedChapter = 1;
  for (const ch of chapters) {
    const allDone = MISSIONS.every((m) => m.chapter !== ch || completed.has(m.id));
    if (!allDone) break;
    derivedChapter = ch + 1;
  }
  const currentChapter = Math.min(maxChapter, Math.max(st.currentChapter || 1, derivedChapter));

  const chapterHTML = chapters.map((ch) => {
    const missions = MISSIONS.filter((m) => m.chapter === ch);
    const chapterDone = missions.every((m) => completed.has(m.id));
    const isCurrent = ch === currentChapter && !chapterDone;
    const missionHTML = missions.map((m) => {
      const done = completed.has(m.id);
      const avail = !done && checkUnlocks(m.unlock, state);
      let status, statusCls, body;
      if (done) {
        status = `${icon('check')} Completed`;
        statusCls = 'is-done';
        body = `<p class="mission-start">${m.startText}</p><p class="mission-complete">${m.completeText}</p><p class="mission-reward">${rewardLine(m)}</p>`;
      } else if (avail) {
        status = `${icon('sparkle')} Available`;
        statusCls = 'is-avail';
        body = `<p class="mission-start">${m.startText}</p><p class="mission-reward">${rewardLine(m)}</p>`;
      } else {
        status = `${icon('lock')} Locked`;
        statusCls = 'is-locked';
        body = `<p class="mission-locked">${unlockHint(m)}</p>`;
      }
      return `<article class="mission ${statusCls} ${isCurrent ? 'is-current' : ''}">
        <div class="mission-head">
          <span class="mission-status ${statusCls}">${status}</span>
          <span class="mission-ch">${ch}</span>
        </div>
        <h3 class="mission-title">${m.title}</h3>
        ${body}
      </article>`;
    }).join('');
    return `<section class="story-chapter ${chapterDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}">
      <div class="chapter-head">
        <span class="chapter-num">${icon('book')} Chapter ${ch}</span>
        <h2>${missions[0]?.chapterName || `Chapter ${ch}`}</h2>
        ${chapterDone ? `<span class="chapter-done">${icon('check')} Complete</span>` : ''}
      </div>
      <div class="mission-list">${missionHTML}</div>
    </section>`;
  }).join('');

  const servedSpecial = (st.specialCustomersServed || [])
    .map((id) => STORY_CUSTOMERS.find((c) => c.id === id))
    .filter(Boolean);
  const specialHTML = servedSpecial.length ? `<section class="story-special">
    <div class="chapter-head">
      <span class="chapter-num">${icon('heart')} Story customers</span>
      <h2>Regulars with a story</h2>
    </div>
    <div class="story-special-list">
      ${servedSpecial.map((c) => `<article class="special-card">
        <div class="special-card-top"><b>${esc(c.name)}</b><span>${esc(c.model)}</span></div>
        <p>${esc(c.story)}</p>
      </article>`).join('')}
    </div>
  </section>` : '';

  const doneCount = completed.size;
  return `<div class="modal-layer is-open" id="storyModal">
    <div class="modal-backdrop" data-close="story"></div>
    <div class="modal story-modal" role="dialog" aria-modal="true" aria-labelledby="storyTitle">
      <header class="modal-head">
        <div class="mh-title">
          <span class="mh-ico">${icon('book')}</span>
          <div><span class="eyebrow">THE FIXWIRE STORY BOOK</span><h2 id="storyTitle">Your shop, your story</h2></div>
        </div>
        <div class="mh-right"><button class="icon-btn modal-x" type="button" data-close="story" aria-label="Close story book">${icon('close')}</button></div>
      </header>
      <div class="story-scroll">
        <div class="story-progress">
          <span>${doneCount} / ${MISSIONS.length} moments</span>
          <div class="progress-track"><i style="width:${(doneCount / MISSIONS.length) * 100}%"></i></div>
        </div>
        <p class="story-intro">Every repair has a story behind it. These are the moments that shaped ${esc(state.meta.shopName || 'Fixwire')} — the customers, the fixes, and the milestones that turned a wobbly bench into a real repair shop.</p>
        ${chapterHTML}
        ${specialHTML}
      </div>
    </div>
  </div>`;
}
export function createMarkup({ playerName = '', shopName = '', background = 'tinkerer', avatarSeed = 'Fix', gender = 'any' } = {}) {
  const bg = BACKGROUNDS.find((b) => b.id === background) || BACKGROUNDS[0];
  const g = GENDERS.find((x) => x.id === gender) || GENDERS[0];
  return `<div class="modal-layer is-open" id="createModal">
    <div class="modal-backdrop"></div>
    <div class="modal create-modal" role="dialog" aria-modal="true" aria-labelledby="createTitle">
      <header class="modal-head">
        <div class="mh-title">
          <span class="mh-ico">${icon('user')}</span>
          <div><span class="eyebrow">NEW SHOP · NEW START</span><h2 id="createTitle">Create your character</h2></div>
        </div>
      </header>
      <div class="create-scroll">
        <div class="create-top">
          <div class="create-avatar-preview" id="createAvatar">${avatarSvg(hashStr(avatarSeed), 88, '', gender)}</div>
          <div class="create-fields">
            <label class="field"><span>Your name</span>
              <input id="createName" type="text" maxlength="20" value="${esc(playerName)}" placeholder="Rookie" autocomplete="off" spellcheck="false" />
            </label>
            <label class="field"><span>Shop name</span>
              <input id="createShop" type="text" maxlength="22" value="${esc(shopName)}" placeholder="Fixwire" autocomplete="off" spellcheck="false" />
            </label>
            <div class="create-look">
              <span class="create-look-label">Look</span>
              <div class="look-row">
                ${AVATAR_SEEDS.map((s) => `<button type="button" class="look-btn ${s === avatarSeed ? 'is-active' : ''}" data-seed="${s}" title="Look ${s}">${avatarSvg(hashStr(s), 34, '', gender)}</button>`).join('')}
              </div>
            </div>
          </div>
        </div>
        <div class="create-section">
          <h3>${icon('user')} Pick your gender</h3>
          <div class="create-genders">
            ${GENDERS.map((gd) => `<button type="button" class="gender-btn ${gd.id === g.id ? 'is-active' : ''}" data-gender="${gd.id}">
              <strong>${gd.name}</strong>
              <span>${gd.desc}</span>
            </button>`).join('')}
          </div>
        </div>
        <div class="create-section">
          <h3>${icon('wrench')} Pick your background</h3>
          <div class="create-bgs">
            ${BACKGROUNDS.map((b) => `<button type="button" class="bg-card ${b.id === bg.id ? 'is-active' : ''}" data-bg="${b.id}">
              <strong>${b.name}</strong>
              <span>${b.desc}</span>
              <em>${icon('sparkle')} ${b.perk}</em>
            </button>`).join('')}
          </div>
        </div>
        <div class="create-actions">
          <button class="btn btn-primary btn-xl" type="button" data-create-go>${icon('play')} Open my shop</button>
        </div>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Staff / job offers screen                                          */
/* ------------------------------------------------------------------ */
export function staffMarkup() {
  const staff = state.staff || [];
  const offers = state.jobOffers || [];
  const wages = staffWagesTotal();
  const output = staffOutputTotal();
  return `<div class="modal-layer is-open" id="staffModal">
    <div class="modal-backdrop" data-close="staff"></div>
    <div class="modal staff-modal" role="dialog" aria-modal="true" aria-labelledby="staffTitle">
      <header class="modal-head">
        <div class="mh-title">
          <span class="mh-ico">${icon('user')}</span>
          <div><span class="eyebrow">HELP WANTED</span><h2 id="staffTitle">Job offers &amp; staff</h2></div>
        </div>
        <div class="mh-right">
          <span class="modal-cash">${icon('coin')} ${money(state.cash)}</span>
          <button class="icon-btn modal-x" type="button" data-close="staff" aria-label="Close">${icon('close')}</button>
        </div>
      </header>
      <div class="staff-scroll">
        <section class="staff-section">
          <div class="sec-head"><span class="eyebrow">YOUR TEAM</span><span class="sec-count">${staff.length} hired · ${seatCount()} queue seat${seatCount() === 1 ? '' : 's'} total</span></div>
          <div class="staff-list">
            ${staff.length ? staff.map((s) => {
              const role = STAFF_ROLES[s.roleId];
              const out = role.output || { jobs: 0, revenue: 0 };
              return `<div class="staff-card">
                <div class="staff-avatar">${avatarSvg(hashStr(s.name), 40)}</div>
                <div class="staff-info">
                  <div class="staff-name">${esc(s.name)} <span class="staff-role">${role.name}</span></div>
                  <div class="staff-wage">${icon('coin')} ${money(role.wage)}/day</div>
                  <div class="staff-seats">${icon('counter')} +${role.seats} queue seat${role.seats === 1 ? '' : 's'} <i>·</i> ${icon('wrench')} up to ${out.jobs} overflow job${out.jobs === 1 ? '' : 's'} (${money(out.revenue)}/day at goal)</div>
                </div>
                <button class="btn btn-soft btn-sm" type="button" data-dismiss="${s.id}" title="Let ${esc(s.name)} go">${icon('walk')} Dismiss</button>
              </div>`;
            }).join('') : `<div class="empty-note">No staff yet. Post a listing and hire your first helper.</div>`}
          </div>
          <div class="staff-wages-note">${icon('coin')} Wages: <b>${money(wages)}/day</b>${staff.length ? ` · Overflow bench: up to <b>${money(output.revenue)}/day</b> from ${output.jobs} job${output.jobs === 1 ? '' : 's'}, scaling with your daily goal` : ' · Hires add queue seats and overflow bench income'} · wages paid at close</div>
        </section>

        <section class="staff-section">
          <div class="sec-head"><span class="eyebrow">JOB OFFERS</span><span class="sec-count">${offers.length} available · refreshes each morning</span></div>
          <div class="offer-list">
            ${offers.length ? offers.map((o) => {
              const role = STAFF_ROLES[o.roleId];
              const out = role.output || { jobs: 0, revenue: 0 };
              const affordable = state.cash >= role.cost;
              return `<div class="offer-card ${affordable ? '' : 'is-unaffordable'}">
                <div class="offer-left">
                  <div class="offer-avatar">${avatarSvg(hashStr(o.name), 36)}</div>
                  <div class="offer-info">
                    <div class="offer-name">${esc(o.name)} <span class="offer-role">${role.name}</span></div>
                    <div class="offer-desc">${role.desc}</div>
                    <div class="offer-meta">
                      <span>${icon('coin')} ${money(role.wage)}/day</span>
                      <span>${icon('counter')} +${role.seats} seat${role.seats === 1 ? '' : 's'}</span>
                      <span>${icon('wrench')} ${out.jobs} overflow job${out.jobs === 1 ? '' : 's'} · up to ${money(out.revenue)}/day at goal</span>
                    </div>
                  </div>
                </div>
                <div class="offer-right">
                  <div class="offer-cost">${icon('coin')} ${money(role.cost)} to hire</div>
                  <button class="btn ${affordable ? 'btn-primary' : 'btn-ghost'} btn-sm" type="button" data-hire="${o.id}" ${!affordable ? 'disabled' : ''}>
                    ${affordable ? icon('play') + ' Hire' : icon('coin') + ' Too pricey'}
                  </button>
                </div>
              </div>`;
            }).join('') : `<div class="empty-note">No offers on the board right now. Post a listing to attract candidates — fresh ones also arrive each morning.</div>`}
          </div>
          <div class="offer-actions">
            <button class="btn btn-soft" type="button" data-post-listing>${icon('sparkle')} Post a job listing · ${money(JOB_LISTING_FEE)}</button>
            <span class="offer-note">${icon('info')} A listing replaces the board with 4 fresh candidates.</span>
          </div>
        </section>
      </div>
    </div>
  </div>`;
}
