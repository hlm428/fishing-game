// Economy, tackle shop items, purchase validation, club ranks, and ledger calculations.

import { getWalletBalance, getNetProfit } from './state.js';

export const SHOP_ITEMS = [
  {
    id: 'carbon_rod',
    name: 'Carbon Rod',
    price: 80,
    icon: 'rod',
    shortEffect: '+20% Cast · +18% Bite',
    detail: 'Longer casts and faster strikes across all spots.',
  },
  {
    id: 'precision_reel',
    name: 'Precision Reel',
    price: 100,
    icon: 'reel',
    shortEffect: '+28% Reel Speed',
    detail: 'Pulls heavy fish to the dock noticeably faster.',
  },
  {
    id: 'braided_line',
    name: 'Braided Line',
    price: 120,
    icon: 'line',
    shortEffect: '+25% Tension Margin',
    detail: 'Absorbs sudden runs and reduces line-break risk.',
  },
  {
    id: 'spinner_bait',
    name: 'Spinner Bait',
    price: 30,
    icon: 'spinner',
    shortEffect: 'Bass & Pike +55%',
    detail: 'Flashing blade draws aggressive predators.',
  },
  {
    id: 'golden_lure',
    name: 'Golden Lure',
    price: 60,
    icon: 'lure',
    shortEffect: 'Rare & Trophy +75%',
    detail: 'Attracts Northern Pike, Golden Carp, and Old Shadow.',
  },
];

export const CLUB_RANKS = [
  { min: 500, title: 'Lake Legend', badge: 'LEGEND', color: '#f2bf5e' },
  { min: 300, title: 'Gold Angler', badge: 'GOLD', color: '#f5cb6c' },
  { min: 150, title: 'Silver Angler', badge: 'SILVER', color: '#c8dbe3' },
  { min: 50,  title: 'Member', badge: 'MEMBER', color: '#78e3a2' },
  { min: -Infinity, title: 'Visitor', badge: 'VISITOR', color: '#a5b5bd' },
];

export function getClubRank(profit) {
  for (const r of CLUB_RANKS) {
    if (profit >= r.min) return r;
  }
  return CLUB_RANKS[CLUB_RANKS.length - 1];
}

export function getGearModifiers(ownedGear) {
  return {
    castDistanceMult: ownedGear.has('carbon_rod') ? 1.2 : 1.0,
    biteRateMult: ownedGear.has('carbon_rod') ? 1.18 : 1.0,
    reelProgressMult: ownedGear.has('precision_reel') ? 1.28 : 1.0,
    tensionLoadMult: ownedGear.has('braided_line') ? 0.78 : 1.0,
  };
}

export function canBuyItem(state, itemId) {
  const item = SHOP_ITEMS.find((it) => it.id === itemId);
  if (!item) return { ok: false, reason: 'Unknown item' };
  if (state.ownedGear.has(item.id)) return { ok: false, reason: 'Owned' };
  if (getWalletBalance(state) < item.price) return { ok: false, reason: 'Not enough funds' };
  return { ok: true, item };
}

export function buyShopItem(state, itemId) {
  const check = canBuyItem(state, itemId);
  if (!check.ok) return false;
  state.ownedGear.add(check.item.id);
  state.spentToday += check.item.price;
  state.selectedShopId = check.item.id;
  state.toast = { text: `Equipped ${check.item.name} (-$${check.item.price})`, timer: 2.0 };
  return true;
}

export function getDaySummary(state) {
  const profit = getNetProfit(state);
  const rank = getClubRank(profit);
  let biggest = null;
  for (const entry of state.ledger) {
    if (!biggest || entry.kg > biggest.kg) biggest = entry;
  }
  return {
    catches: state.ledger.length,
    earnedToday: state.earnedToday,
    spentToday: state.spentToday,
    startMoney: state.startMoney,
    balance: getWalletBalance(state),
    profit,
    rank,
    biggest,
    breaks: state.breaks,
    escapes: state.escapes,
    misses: state.misses,
  };
}
