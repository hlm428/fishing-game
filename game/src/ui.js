// DOM HUD, tension meter, banners, mini-ledger, tackle shop overlay, club ledger end screen, and touch controls.

import {
  GAME_TITLE,
  MAX_CASTS,
  GREEN_MIN,
  GREEN_MAX,
  SHAKE_THRESHOLD,
  formatClock,
  getTimeBand,
} from './config.js';
import { SPOTS, getSpot } from './spots.js';
import { SHOP_ITEMS, canBuyItem, buyShopItem, getDaySummary } from './economy.js';
import { getFightBanner, getDistanceMeters } from './fishing.js';
import { getWalletBalance, switchSpot, resetDay } from './state.js';

function shopIconSvg(kind) {
  const icons = {
    rod: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 40 Q20 20 40 8" fill="none" stroke="#f2bf5e" stroke-width="4" stroke-linecap="round"/><path d="M6 42 L13 35" stroke="#b98756" stroke-width="6" stroke-linecap="round"/><circle cx="40" cy="8" r="3.5" fill="#f6eedb"/><path d="M40 11 L40 34" stroke="#f6eedb" stroke-width="1.8" stroke-dasharray="3 2"/></svg>`,
    reel: `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="14" fill="#173842" stroke="#f2bf5e" stroke-width="3.5"/><circle cx="24" cy="24" r="6" fill="#f6eedb"/><path d="M24 24 L37 15" stroke="#f2bf5e" stroke-width="3.5" stroke-linecap="round"/><circle cx="38" cy="14" r="3.5" fill="#f6eedb"/></svg>`,
    line: `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="10" y="10" width="28" height="28" rx="7" fill="#173842" stroke="#f2bf5e" stroke-width="3"/><line x1="14" y1="18" x2="34" y2="18" stroke="#f6eedb" stroke-width="3"/><line x1="14" y1="24" x2="34" y2="24" stroke="#f6eedb" stroke-width="3"/><line x1="14" y1="30" x2="34" y2="30" stroke="#f6eedb" stroke-width="3"/><path d="M34 30 Q43 32 42 40" fill="none" stroke="#f2bf5e" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    spinner: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 12 L34 34" stroke="#f6eedb" stroke-width="2.6"/><ellipse cx="27" cy="18" rx="9" ry="5" transform="rotate(-35 27 18)" fill="#f2bf5e" stroke="#0d2129" stroke-width="2"/><path d="M34 34 Q39 38 32 41 M34 34 Q30 39 27 35" fill="none" stroke="#ff6b57" stroke-width="3" stroke-linecap="round"/></svg>`,
    lure: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 26 Q22 12 37 22 Q24 36 9 26 Z" fill="#f2bf5e" stroke="#f6eedb" stroke-width="2.2"/><circle cx="30" cy="22" r="2.3" fill="#09181f"/><path d="M10 26 L4 20 L4 32 Z" fill="#e3873b"/><path d="M22 30 Q22 39 28 38" fill="none" stroke="#f6eedb" stroke-width="2.5" stroke-linecap="round"/></svg>`,
  };
  return icons[kind] ?? icons.lure;
}

export function createUI(state, audio, inputController) {
  const el = {
    hudTop: document.getElementById('hud-top'),
    brandTitle: document.getElementById('brand-title'),
    spotName: document.getElementById('hud-spot-name'),
    spotTabs: document.getElementById('spot-tabs'),
    clock: document.getElementById('hud-clock'),
    band: document.getElementById('hud-band'),
    casts: document.getElementById('hud-casts'),
    catches: document.getElementById('hud-catches'),
    earned: document.getElementById('hud-earned'),
    btnShop: document.getElementById('btn-shop'),
    btnLedger: document.getElementById('btn-ledger'),
    btnMute: document.getElementById('btn-mute'),

    banner: document.getElementById('fight-banner'),
    bannerText: document.getElementById('banner-text'),
    bannerDist: document.getElementById('banner-dist'),

    tensionPanel: document.getElementById('tension-panel'),
    tensionPct: document.getElementById('tension-pct'),
    tensionFill: document.getElementById('tension-fill'),
    tensionNeedle: document.getElementById('tension-needle'),
    tensionDist: document.getElementById('tension-dist'),
    tensionZoneLabel: document.getElementById('tension-zone-label'),

    miniLedger: document.getElementById('mini-ledger'),
    miniLedgerTotal: document.getElementById('mini-ledger-total'),
    miniLedgerRows: document.getElementById('mini-ledger-rows'),
    miniLedgerNote: document.getElementById('mini-ledger-note'),

    catchCard: document.getElementById('catch-card'),
    catchTitle: document.getElementById('catch-title'),
    catchDetail: document.getElementById('catch-detail'),

    toast: document.getElementById('hud-toast'),
    controlsBar: document.getElementById('controls-bar'),

    touchDock: document.getElementById('touch-dock'),
    btnHold: document.getElementById('btn-hold'),
    btnSteerL: document.getElementById('btn-steer-left'),
    btnSteerR: document.getElementById('btn-steer-right'),

    overlayBackdrop: document.getElementById('overlay-backdrop'),
    overlayContent: document.getElementById('overlay-content'),
  };

  let lastOverlayKey = '';

  function toggleOverlay(kind) {
    if (state.frozen || state.phase === 'day_end') return;
    state.overlay = state.overlay === kind ? null : kind;
    audio.playClick();
    lastOverlayKey = '';
  }

  function toggleMute() {
    state.muted = !state.muted;
    el.btnMute.textContent = state.muted ? 'SOUND OFF' : 'SOUND ON';
  }

  // Build spot tabs
  el.spotTabs.innerHTML = SPOTS.map(
    (s) => `<button type="button" class="spot-tab" data-spot="${s.id}"><span class="tab-key">${s.key}</span>${s.shortName}</button>`
  ).join('');

  el.spotTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-spot]');
    if (!btn) return;
    if (switchSpot(state, btn.dataset.spot)) audio.playClick();
  });

  el.btnShop.addEventListener('click', () => toggleOverlay('shop'));
  el.btnLedger.addEventListener('click', () => toggleOverlay('ledger'));
  el.btnMute.addEventListener('click', () => toggleMute());

  // Touch / Mouse hold buttons
  el.btnHold.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    inputController.pressAction();
  });
  el.btnHold.addEventListener('pointerup', (e) => {
    e.preventDefault();
    inputController.releaseAction();
  });
  el.btnHold.addEventListener('pointerleave', () => {
    inputController.releaseAction();
  });

  el.btnSteerL.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    inputController.setSteerLeft(true);
  });
  el.btnSteerL.addEventListener('pointerup', () => inputController.setSteerLeft(false));
  el.btnSteerL.addEventListener('pointerleave', () => inputController.setSteerLeft(false));

  el.btnSteerR.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    inputController.setSteerRight(true);
  });
  el.btnSteerR.addEventListener('pointerup', () => inputController.setSteerRight(false));
  el.btnSteerR.addEventListener('pointerleave', () => inputController.setSteerRight(false));

  // Delegate overlay clicks (Shop buy, card select, close, restart day)
  el.overlayContent.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-action="close"]');
    if (closeBtn) {
      state.overlay = null;
      lastOverlayKey = '';
      audio.playClick();
      return;
    }
    const restartBtn = e.target.closest('[data-action="restart"]');
    if (restartBtn) {
      resetDay(state);
      lastOverlayKey = '';
      audio.playClick();
      return;
    }
    const buyBtn = e.target.closest('[data-buy]');
    if (buyBtn) {
      const id = buyBtn.dataset.buy;
      if (buyShopItem(state, id)) {
        audio.playBuy();
        lastOverlayKey = '';
      } else {
        audio.playMiss();
      }
      return;
    }
    const card = e.target.closest('[data-select-shop]');
    if (card) {
      state.selectedShopId = card.dataset.selectShop;
      lastOverlayKey = '';
      audio.playClick();
    }
  });

  function renderShopOverlay() {
    const balance = getWalletBalance(state);
    const rows = state.ledger.length > 0
      ? [...state.ledger].reverse().map((c) => `
          <div class="ledger-row">
            <span class="ledger-species">${c.name}</span>
            <span class="ledger-kg">${c.kg.toFixed(1)} kg</span>
            <span class="ledger-val">$${c.value}</span>
          </div>
        `).join('')
      : `<div class="ledger-empty">No catches logged yet — cast your line!</div>`;

    const cards = SHOP_ITEMS.map((item) => {
      const owned = state.ownedGear.has(item.id);
      const check = canBuyItem(state, item.id);
      const selected = state.selectedShopId === item.id;
      return `
        <div class="shop-card ${selected ? 'is-selected' : ''} ${owned ? 'is-owned' : ''}" data-select-shop="${item.id}">
          <div class="shop-icon">${shopIconSvg(item.icon)}</div>
          <div class="shop-meta">
            <div class="shop-name">${item.name.toUpperCase()}</div>
            <div class="shop-effect">${item.shortEffect}</div>
          </div>
          <div class="shop-buy-col">
            <div class="shop-price">$${item.price}</div>
            ${owned
              ? `<span class="shop-owned-tag">OWNED</span>`
              : `<button type="button" class="shop-buy-btn ${check.ok ? '' : 'is-disabled'}" data-buy="${item.id}" ${check.ok ? '' : 'disabled'}>BUY</button>`
            }
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="split-overlay">
        <section class="overlay-col ledger-col">
          <div class="col-eyebrow">TODAY'S LEDGER</div>
          <div class="col-hero-num">$${state.earnedToday} <span class="col-hero-unit">EARNED</span></div>
          <div class="ledger-list">${rows}</div>
          <div class="ledger-math">
            <span>Start $${state.startMoney}</span>
            <span>+ Earned $${state.earnedToday}</span>
            <span>− Gear $${state.spentToday}</span>
            <strong>= $${balance}</strong>
          </div>
        </section>
        <section class="overlay-col shop-col">
          <div class="shop-head">
            <div>
              <div class="col-eyebrow">TACKLE SHOP</div>
              <div class="col-hero-num balance-num">BALANCE $${balance}</div>
            </div>
            <button type="button" class="overlay-close" data-action="close">RESUME [S]</button>
          </div>
          <div class="shop-grid">${cards}</div>
        </section>
      </div>
    `;
  }

  function renderLedgerOverlay() {
    const sum = getDaySummary(state);
    const rows = state.ledger.length > 0
      ? [...state.ledger].reverse().map((c, idx) => `
          <div class="ledger-row">
            <span class="ledger-species">#${state.ledger.length - idx} ${c.name} ${c.bonusLabel ? `<em class="tag-pill">${c.bonusLabel}</em>` : ''}</span>
            <span class="ledger-kg">${c.kg.toFixed(1)} kg · ${c.timeStr}</span>
            <span class="ledger-val">$${c.value}</span>
          </div>
        `).join('')
      : `<div class="ledger-empty">No catches recorded yet today.</div>`;

    return `
      <div class="single-overlay">
        <div class="shop-head">
          <div>
            <div class="col-eyebrow">THE LAST LIGHT FISHING CLUB</div>
            <div class="col-hero-num">TODAY'S LEDGER · $${sum.earnedToday}</div>
          </div>
          <button type="button" class="overlay-close" data-action="close">RESUME [L]</button>
        </div>
        <div class="summary-stats">
          <div class="stat-pill"><span>CATCHES</span><strong>${sum.catches}</strong></div>
          <div class="stat-pill"><span>BALANCE</span><strong>$${sum.balance}</strong></div>
          <div class="stat-pill"><span>NET PROFIT</span><strong>$${sum.profit}</strong></div>
          <div class="stat-pill"><span>PACE RANK</span><strong style="color:${sum.rank.color}">${sum.rank.title}</strong></div>
        </div>
        <div class="ledger-list">${rows}</div>
      </div>
    `;
  }

  function renderDayEndOverlay() {
    const sum = getDaySummary(state);
    const rows = state.ledger.length > 0
      ? state.ledger.map((c, i) => `
          <div class="ledger-row">
            <span class="ledger-species">${i + 1}. ${c.name}</span>
            <span class="ledger-kg">${c.kg.toFixed(1)} kg</span>
            <span class="ledger-val">$${c.value}</span>
          </div>
        `).join('')
      : `<div class="ledger-empty">Quiet water today — zero fish landed.</div>`;

    return `
      <div class="single-overlay end-overlay">
        <div class="end-header">
          <div>
            <div class="col-eyebrow">CLUB LEDGER · FINAL TALLY</div>
            <div class="col-hero-num">${sum.rank.title}</div>
          </div>
          <div class="rank-badge" style="border-color:${sum.rank.color};color:${sum.rank.color}">${sum.rank.badge}</div>
        </div>
        <div class="summary-stats">
          <div class="stat-pill"><span>CATCHES</span><strong>${sum.catches}</strong></div>
          <div class="stat-pill"><span>EARNED</span><strong>$${sum.earnedToday}</strong></div>
          <div class="stat-pill"><span>GEAR SPENT</span><strong>$${sum.spentToday}</strong></div>
          <div class="stat-pill"><span>NET PROFIT</span><strong>$${sum.profit}</strong></div>
        </div>
        <div class="ledger-list">${rows}</div>
        <div class="end-footer">
          <div class="end-notes">
            Ending Balance: <strong>$${sum.balance}</strong> (Start $${sum.startMoney}) · Breaks: ${sum.breaks} · Escapes: ${sum.escapes}
            ${sum.biggest ? ` · Best: ${sum.biggest.name} ${sum.biggest.kg.toFixed(1)} kg` : ''}
          </div>
          <button type="button" class="btn-restart" data-action="restart">NEW DAY [R]</button>
        </div>
      </div>
    `;
  }

  function sync() {
    const spot = getSpot(state.spotId);
    const band = getTimeBand(state.clockMin);
    const isPhoneLayout = window.innerWidth < 640;

    // Root shot-mode helper classes
    document.body.dataset.shot = state.shotMode ?? '';
    document.body.dataset.phase = state.phase;

    el.brandTitle.textContent = GAME_TITLE;
    el.spotName.textContent = isPhoneLayout ? spot.shortName : spot.name;
    el.clock.textContent = formatClock(state.clockMin);
    el.band.textContent = band.label;
    el.casts.textContent = `${state.castsLeft}/${MAX_CASTS}`;
    el.catches.textContent = String(state.ledger.length);
    el.earned.textContent = `$${state.earnedToday}`;
    el.btnMute.textContent = state.muted ? 'SOUND OFF' : 'SOUND ON';

    // Active spot tab highlight
    for (const btn of el.spotTabs.querySelectorAll('.spot-tab')) {
      btn.classList.toggle('is-active', btn.dataset.spot === state.spotId);
    }

    // Center-top fight banner (hidden on cover shot for uncluttered hero composition)
    const banner = state.shotMode === 'cover' ? null : getFightBanner(state);
    if (banner && state.overlay === null && state.phase !== 'day_end') {
      el.banner.classList.remove('is-hidden');
      el.banner.dataset.tone = banner.tone;
      el.bannerText.textContent = banner.text;
      if (state.phase === 'fighting') {
        el.bannerDist.textContent = `${getDistanceMeters(state).toFixed(1)} m`;
        el.bannerDist.classList.remove('is-hidden');
      } else {
        el.bannerDist.classList.add('is-hidden');
      }
    } else {
      el.banner.classList.add('is-hidden');
    }

    // Tension meter (visible during fight, including cover/fight/phone shots)
    const showTension = state.phase === 'fighting' && state.overlay === null;
    el.tensionPanel.classList.toggle('is-hidden', !showTension);
    if (showTension) {
      const pct = Math.round(state.tension);
      const inGreen = pct >= GREEN_MIN && pct <= GREEN_MAX;
      const inDanger = pct >= 78;
      el.tensionPct.textContent = `${pct}%`;
      el.tensionFill.style.width = `${Math.max(2, Math.min(100, pct))}%`;
      el.tensionNeedle.style.left = `${Math.max(0, Math.min(100, pct))}%`;
      el.tensionPanel.dataset.zone = inDanger ? 'danger' : inGreen ? 'green' : 'warn';
      el.tensionPanel.classList.toggle('is-critical', pct >= SHAKE_THRESHOLD);
      el.tensionZoneLabel.textContent = inDanger ? 'DANGER' : inGreen ? 'GREEN 1.4x' : 'TENSION';
      el.tensionDist.textContent = `${getDistanceMeters(state).toFixed(1)} m`;
    }

    // Mini bottom-right ledger card (shown in normal play & cover shot; hidden in fight/shop/phone shots)
    const showMiniLedger = state.overlay === null
      && state.phase !== 'day_end'
      && state.shotMode !== 'fight'
      && state.shotMode !== 'phone'
      && (!isPhoneLayout)
      && (state.ledger.length > 0 || state.shotMode === 'cover');
    el.miniLedger.classList.toggle('is-hidden', !showMiniLedger);
    if (showMiniLedger) {
      el.miniLedgerTotal.textContent = `$${state.earnedToday}`;
      const latestTwo = state.ledger.slice(-2).reverse();
      el.miniLedgerRows.innerHTML = latestTwo.map((c) => `
        <div class="mini-row">
          <span class="mini-name">${c.shortName} ${c.kg.toFixed(1)}kg</span>
          <span class="mini-val">$${c.value}</span>
        </div>
      `).join('');
      const earlier = state.ledger.length - latestTwo.length;
      el.miniLedgerNote.textContent = earlier > 0
        ? `${state.ledger.length} catches · +${earlier} earlier`
        : `${state.ledger.length} ${state.ledger.length === 1 ? 'catch' : 'catches'} today`;
    }

    // Catch / result card
    const showCard = Boolean(state.catchCard) && state.overlay === null && state.phase !== 'day_end';
    el.catchCard.classList.toggle('is-hidden', !showCard);
    if (showCard) {
      el.catchCard.dataset.tone = state.catchCard.tone;
      el.catchTitle.textContent = state.catchCard.title;
      el.catchDetail.textContent = state.catchCard.detail;
    }

    // Toast
    const showToast = Boolean(state.toast) && !state.frozen && state.overlay === null;
    el.toast.classList.toggle('is-hidden', !showToast);
    if (showToast) {
      el.toast.textContent = state.toast.text;
    }

    // Touch controls label
    if (state.phase === 'fighting') {
      el.btnHold.textContent = state.fishState === 'running' ? 'RELEASE!' : 'HOLD TO REEL';
      el.btnHold.dataset.tone = state.fishState === 'running' ? 'danger' : 'green';
    } else if (state.phase === 'bite') {
      el.btnHold.textContent = 'TAP TO HOOK!';
      el.btnHold.dataset.tone = 'gold';
    } else if (state.phase === 'charging') {
      el.btnHold.textContent = 'RELEASE TO CAST';
      el.btnHold.dataset.tone = 'gold';
    } else {
      el.btnHold.textContent = 'HOLD TO CAST';
      el.btnHold.dataset.tone = 'primary';
    }

    // Hide desktop controls hint during overlays / day end / fight/shop/phone shots
    const showControls = state.overlay === null && state.phase !== 'day_end' && !isPhoneLayout && state.shotMode !== 'phone';
    el.controlsBar.classList.toggle('is-hidden', !showControls);

    // Overlays (re-render only when state signature changes so buttons remain clickable cleanly)
    const showOverlay = state.overlay !== null || state.phase === 'day_end';
    el.overlayBackdrop.classList.toggle('is-hidden', !showOverlay);
    if (showOverlay) {
      const key = `${state.phase}|${state.overlay}|${state.ledger.length}|${state.earnedToday}|${state.spentToday}|${state.selectedShopId}|${state.ownedGear.size}`;
      if (key !== lastOverlayKey) {
        lastOverlayKey = key;
        if (state.phase === 'day_end') {
          el.overlayContent.innerHTML = renderDayEndOverlay();
        } else if (state.overlay === 'shop') {
          el.overlayContent.innerHTML = renderShopOverlay();
        } else if (state.overlay === 'ledger') {
          el.overlayContent.innerHTML = renderLedgerOverlay();
        }
      }
    } else {
      lastOverlayKey = '';
    }
  }

  return {
    sync,
    toggleOverlay,
    toggleMute,
  };
}
