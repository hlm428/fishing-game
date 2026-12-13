// Deterministic staged screenshot states triggered via ?shot=cover|fight|shop|phone&seed=N.

import { createRng } from './random.js';
import { getSpecies, computeCatchValue } from './species.js';

function makeLedgerEntry(speciesId, kg, bonusMult, spotId, timeStr) {
  const sp = getSpecies(speciesId);
  const value = computeCatchValue(sp, kg, bonusMult);
  const bonusLabel = bonusMult >= 1.25 ? 'TROPHY' : bonusMult >= 1.1 ? 'PRIME' : '';
  return {
    speciesId: sp.id,
    name: sp.name,
    shortName: sp.shortName,
    rarity: sp.rarity,
    kg,
    value,
    bonusLabel,
    spotId,
    timeStr,
  };
}

export function parseShotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seedRaw = params.get('seed');
  const seed = seedRaw !== null && Number.isFinite(Number(seedRaw)) ? Number(seedRaw) : null;
  return { shot, seed };
}

export function applyShotState(state, shotName, seed = 42) {
  state.seed = seed;
  state.rng = createRng(seed);
  state.shotMode = shotName;
  state.frozen = true;
  state.overlay = null;
  state.catchCard = null;
  state.toast = null;
  state.timeSec = 1.25;

  if (shotName === 'cover') {
    // 1280x800: Reedwater morning 08:24, huge leaping Pike, 3 catches = $142 (85 + 11 + 46 = 142)
    // Latest two shown: "Bass 2.1kg $46" and "Perch 0.9kg $11"
    state.spotId = 'reedwater';
    state.clockMin = 8 * 60 + 24; // 08:24
    state.castsLeft = 9;
    state.ledger = [
      makeLedgerEntry('bass', 3.4, 1.25, 'reedwater', '06:48'),   // 3.4 * 20 * 1.25 = $85
      makeLedgerEntry('perch', 0.9, 1.0, 'reedwater', '07:22'),   // 0.9 * 12 * 1.0  = $11
      makeLedgerEntry('bass', 2.1, 1.1, 'reedwater', '07:58'),    // 2.1 * 20 * 1.1  = $46
    ];
    state.earnedToday = state.ledger.reduce((s, e) => s + e.value, 0); // $142 exact
    state.spentToday = 0;
    state.phase = 'fighting';
    state.fish = {
      speciesId: 'pike',
      name: 'Northern Pike',
      shortName: 'Pike',
      rarity: 'rare',
      kg: 4.2,
      value: computeCatchValue(getSpecies('pike'), 4.2, 1.1),
      bonusLabel: 'PRIME',
      strength: 1.35,
    };
    state.tension = 48; // Green zone
    state.distance = 32;
    state.maxMeters = 28;
    state.fishState = 'circling';
    state.splashIntensity = 0.95;
    state.fishJump = 0.92;
    return true;
  }

  if (shotName === 'fight') {
    // 1280x800: Slatewater midday 13:15, zoomed pike running, tension 84% RED, 12.4 m, 5 catches = $231
    state.spotId = 'slatewater';
    state.clockMin = 13 * 60 + 15; // 13:15
    state.castsLeft = 6;
    state.ledger = [
      makeLedgerEntry('bluegill', 0.6, 1.0, 'reedwater', '06:40'),  // $5
      makeLedgerEntry('perch', 1.0, 1.1, 'reedwater', '07:35'),     // $13
      makeLedgerEntry('bass', 2.4, 1.1, 'slatewater', '10:50'),     // $53
      makeLedgerEntry('pike', 3.2, 1.0, 'slatewater', '11:42'),     // $90
      makeLedgerEntry('bass', 2.8, 1.25, 'slatewater', '12:38'),    // $70
    ];
    state.earnedToday = state.ledger.reduce((s, e) => s + e.value, 0); // $231 exact
    state.spentToday = 80;
    state.ownedGear = new Set(['carbon_rod']);
    state.phase = 'fighting';
    state.fish = {
      speciesId: 'pike',
      name: 'Northern Pike',
      shortName: 'Pike',
      rarity: 'rare',
      kg: 4.8,
      value: computeCatchValue(getSpecies('pike'), 4.8, 1.1),
      bonusLabel: 'PRIME',
      strength: 1.4,
    };
    state.tension = 84; // Red danger zone
    state.maxMeters = 31;
    state.distance = (12.4 / state.maxMeters) * 100; // displays exact 12.4 m
    state.fishState = 'running';
    state.splashIntensity = 1.0;
    state.fishJump = 0.35;
    return true;
  }

  if (shotName === 'shop') {
    // 1280x800: Old Willow Bend sunset 17:42, 4 catches = $186 exact, Spinner Bait owned ($30), balance $206, BRAIDED LINE highlighted
    state.spotId = 'willow';
    state.clockMin = 17 * 60 + 42; // 17:42
    state.castsLeft = 5;
    state.ledger = [
      makeLedgerEntry('perch', 1.1, 1.0, 'reedwater', '07:15'),     // $13
      makeLedgerEntry('bass', 1.7, 1.0, 'slatewater', '11:20'),     // $34
      makeLedgerEntry('bass', 2.5, 1.1, 'slatewater', '13:10'),     // $55
      makeLedgerEntry('pike', 3.0, 1.0, 'willow', '16:48'),         // $84
    ];
    state.earnedToday = state.ledger.reduce((s, e) => s + e.value, 0); // $186 exact
    state.ownedGear = new Set(['spinner_bait']);
    state.spentToday = 30; // Balance = 50 + 186 - 30 = $206
    state.selectedShopId = 'braided_line';
    state.phase = 'idle';
    state.overlay = 'shop';
    return true;
  }

  if (shotName === 'phone') {
    // 390x844: Portrait Old Willow Bend last light 19:12, hooked Golden Carp center, 7 catches = $318, tension 62%, banner "REEL!"
    state.spotId = 'willow';
    state.clockMin = 19 * 60 + 12; // 19:12
    state.castsLeft = 3;
    state.ledger = [
      makeLedgerEntry('bluegill', 0.7, 1.0, 'reedwater', '06:30'),  // $6
      makeLedgerEntry('perch', 1.1, 1.0, 'reedwater', '07:18'),     // $13
      makeLedgerEntry('perch', 0.7, 1.1, 'reedwater', '08:05'),     // $9
      makeLedgerEntry('bass', 2.2, 1.0, 'slatewater', '11:12'),     // $44
      makeLedgerEntry('bass', 2.6, 1.1, 'slatewater', '12:55'),     // $57
      makeLedgerEntry('pike', 3.1, 1.0, 'willow', '16:20'),         // $87
      makeLedgerEntry('carp', 2.9, 1.0, 'willow', '18:10'),         // $102
    ];
    state.earnedToday = state.ledger.reduce((s, e) => s + e.value, 0); // $318 exact
    state.ownedGear = new Set(['carbon_rod', 'braided_line']);
    state.spentToday = 200;
    state.phase = 'fighting';
    state.fish = {
      speciesId: 'carp',
      name: 'Golden Carp',
      shortName: 'Carp',
      rarity: 'rare',
      kg: 5.4,
      value: computeCatchValue(getSpecies('carp'), 5.4, 1.1),
      bonusLabel: 'PRIME',
      strength: 1.42,
    };
    state.tension = 62; // Green zone
    state.maxMeters = 24;
    state.distance = 36;
    state.fishState = 'circling';
    state.splashIntensity = 0.9;
    state.fishJump = 0.55;
    return true;
  }

  return false;
}
