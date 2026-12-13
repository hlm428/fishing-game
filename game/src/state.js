// Game state container, day lifecycle, spot travel, and reset helpers.

import {
  DAY_START_MIN,
  DAY_END_MIN,
  MAX_CASTS,
  START_MONEY,
  SPOT_SWITCH_COST_MIN,
} from './config.js';
import { createRng } from './random.js';
import { getSpot } from './spots.js';

export function createInitialState(seed = Date.now() & 0xffff) {
  const rng = createRng(seed);
  return {
    seed,
    rng,
    timeSec: 0,
    clockMin: DAY_START_MIN,
    castsLeft: MAX_CASTS,
    startMoney: START_MONEY,
    earnedToday: 0,
    spentToday: 0,
    spotId: 'reedwater',
    ownedGear: new Set(),
    ledger: [], // { speciesId, name, shortName, kg, value, bonusLabel, spotId, timeStr }
    breaks: 0,
    escapes: 0,
    misses: 0,

    // Active fishing cycle
    phase: 'idle', // 'idle' | 'charging' | 'casting' | 'waiting' | 'bite' | 'fighting' | 'caught' | 'day_end'
    chargePower: 0,
    chargeDir: 1,
    sweetSpotNorm: 0.62, // 0..1 water distance target
    castProgress: 0,
    castTargetNorm: 0.6,
    bobberNorm: 0.6,
    inSweetSpot: false,

    waitTimer: 0,
    biteTimer: 0,
    shadowPhase: 0,

    // Active fight state
    fish: null, // { speciesId, name, shortName, kg, value, bonusLabel, strength }
    tension: 30,
    distance: 100, // 100 -> 0
    maxMeters: 28,
    fishState: 'circling', // 'circling' | 'running' | 'diving'
    nextFishState: null,
    stateTimer: 2.0,
    telegraphTimer: 0,
    steerDir: 1, // -1 left, +1 right for diving
    lowTensionTimer: 0,
    splashIntensity: 0,
    shakeIntensity: 0,
    fishJump: 0, // 0..1 leap height for visual drama

    // Transient UI cards / overlays
    catchCard: null, // { title, detail, value, rarity, tone, timer }
    toast: null,     // { text, timer }
    overlay: null,   // null | 'shop' | 'ledger'
    selectedShopId: 'braided_line',
    muted: false,

    // Staged screenshot mode
    shotMode: null, // null | 'cover' | 'fight' | 'shop' | 'phone'
    frozen: false,
    cameraZoom: 1.0,
    cameraFocusX: 0.5,
    cameraFocusY: 0.5,
  };
}

export function getWalletBalance(state) {
  return state.startMoney + state.earnedToday - state.spentToday;
}

export function getNetProfit(state) {
  return state.earnedToday - state.spentToday;
}

export function isClockPaused(state) {
  if (state.frozen) return true;
  if (state.overlay !== null) return true;
  if (state.phase === 'day_end') return true;
  return false;
}

export function switchSpot(state, newSpotId) {
  if (state.frozen || state.phase === 'day_end') return false;
  if (state.phase !== 'idle' && state.phase !== 'caught') {
    state.toast = { text: 'Finish current cast before moving spots', timer: 1.8 };
    return false;
  }
  if (state.spotId === newSpotId) return false;
  const spot = getSpot(newSpotId);
  state.spotId = spot.id;
  state.phase = 'idle';
  state.catchCard = null;
  state.clockMin = Math.min(DAY_END_MIN, state.clockMin + SPOT_SWITCH_COST_MIN);
  state.sweetSpotNorm = 0.45 + state.rng() * 0.36;
  state.toast = { text: `Moved to ${spot.name} (+30 min)`, timer: 2.0 };
  if (state.clockMin >= DAY_END_MIN) {
    state.phase = 'day_end';
    state.overlay = null;
  }
  return true;
}

export function resetDay(state, newSeed = ((state.seed * 1664525 + 1013904223) >>> 0) % 100000) {
  const muted = state.muted;
  const fresh = createInitialState(newSeed);
  fresh.muted = muted;
  Object.assign(state, fresh);
}
