// Core constants, palette, timing, and balance configuration for LOWTIDE.

export const GAME_TITLE = 'LOWTIDE';
export const GAME_SUBTITLE = 'The Last Light Fishing Club';

export const DAY_START_MIN = 6 * 60;      // 06:00
export const DAY_END_MIN = 20 * 60;       // 20:00
export const GAME_MIN_PER_REAL_SEC = 2;   // 1 real sec = 2 game min while fishing
export const SPOT_SWITCH_COST_MIN = 30;   // switching spots costs 30 game-min
export const MAX_CASTS = 12;
export const START_MONEY = 50;

export const FIGHT_START_TENSION = 30;
export const FIGHT_START_DISTANCE = 100;  // abstract 100 -> 0, scaled to meters
export const GREEN_MIN = 35;
export const GREEN_MAX = 65;
export const GREEN_PROGRESS_MULT = 1.4;
export const BREAK_TENSION = 100;
export const ESCAPE_TENSION = 8;
export const ESCAPE_HOLD_SEC = 3.0;
export const BITE_WINDOW_SEC = 1.45;
export const TELEGRAPH_SEC = 0.6;
export const SHAKE_THRESHOLD = 90;

export const PALETTE = {
  cream: '#f6eedb',
  creamSoft: '#dfd4bc',
  gold: '#f2bf5e',
  amber: '#e3873b',
  tealDeep: '#09252d',
  tealMid: '#134652',
  tealLight: '#1f6773',
  green: '#39db7d',
  greenGlow: '#78f5ab',
  red: '#ff4d4d',
  redGlow: '#ff8a8a',
  panelBg: 'rgba(9, 22, 29, 0.86)',
  panelBorder: 'rgba(246, 238, 219, 0.24)',
  lineCream: '#fbf5e6',
  lineShadow: 'rgba(7, 17, 23, 0.72)',
};

export const TIME_BANDS = [
  { id: 'morning', label: 'Morning', start: 360, end: 630 },
  { id: 'midday', label: 'Midday', start: 630, end: 930 },
  { id: 'afternoon', label: 'Afternoon', start: 930, end: 1050 },
  { id: 'lastlight', label: 'Last Light', start: 1050, end: 1200 },
];

export const SKY_PALETTES = {
  morning: {
    skyTop: '#264152',
    skyMid: '#5a7f8e',
    skyHorizon: '#d9c89e',
    sunColor: '#fff1c7',
    sunGlow: 'rgba(255, 236, 179, 0.34)',
    sunX: 0.78,
    sunY: 0.28,
    hillFar: '#27434d',
    hillNear: '#19323a',
    waterTint: 'rgba(195, 220, 210, 0.14)',
  },
  midday: {
    skyTop: '#253c4f',
    skyMid: '#56788e',
    skyHorizon: '#9fb8c4',
    sunColor: '#eef5f7',
    sunGlow: 'rgba(225, 240, 248, 0.25)',
    sunX: 0.56,
    sunY: 0.16,
    hillFar: '#243a47',
    hillNear: '#182b36',
    waterTint: 'rgba(155, 195, 215, 0.12)',
  },
  afternoon: {
    skyTop: '#2a3d4f',
    skyMid: '#687b86',
    skyHorizon: '#e0b77c',
    sunColor: '#ffe09e',
    sunGlow: 'rgba(247, 199, 118, 0.34)',
    sunX: 0.32,
    sunY: 0.26,
    hillFar: '#293944',
    hillNear: '#1b2932',
    waterTint: 'rgba(235, 186, 112, 0.16)',
  },
  lastlight: {
    skyTop: '#162130',
    skyMid: '#4c3e4f',
    skyHorizon: '#e58b43',
    sunColor: '#ffd07b',
    sunGlow: 'rgba(239, 145, 68, 0.45)',
    sunX: 0.68,
    sunY: 0.37,
    hillFar: '#212734',
    hillNear: '#141a24',
    waterTint: 'rgba(242, 152, 73, 0.24)',
  },
};

export function getTimeBand(clockMin) {
  for (const band of TIME_BANDS) {
    if (clockMin >= band.start && clockMin < band.end) return band;
  }
  return TIME_BANDS[TIME_BANDS.length - 1];
}

export function formatClock(clockMin) {
  const clamped = Math.max(DAY_START_MIN, Math.min(DAY_END_MIN, Math.floor(clockMin)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
