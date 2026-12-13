// Core fishing simulation: cast charging, bobber flight, waiting/bites, and tension/distance fight.

import {
  DAY_END_MIN,
  GAME_MIN_PER_REAL_SEC,
  FIGHT_START_TENSION,
  FIGHT_START_DISTANCE,
  GREEN_MIN,
  GREEN_MAX,
  GREEN_PROGRESS_MULT,
  BREAK_TENSION,
  ESCAPE_TENSION,
  ESCAPE_HOLD_SEC,
  BITE_WINDOW_SEC,
  TELEGRAPH_SEC,
  SHAKE_THRESHOLD,
  getTimeBand,
  formatClock,
} from './config.js';
import { pickWeighted, randRange } from './random.js';
import { getSpecies, getTrophyTier, computeCatchValue } from './species.js';
import { getSpot, getEffectiveSpeciesWeights } from './spots.js';
import { getGearModifiers } from './economy.js';
import { isClockPaused } from './state.js';

function rollFishForCast(state) {
  const spot = getSpot(state.spotId);
  const weights = getEffectiveSpeciesWeights(state.spotId, state.clockMin, state.ownedGear);
  const speciesId = pickWeighted(state.rng, weights) ?? 'bluegill';
  const sp = getSpecies(speciesId);

  // Weight rolled inside species range, nudged by spot weight multiplier
  const rawKg = randRange(state.rng, sp.minKg, sp.maxKg) * spot.weightMult;
  const clampedKg = Math.max(sp.minKg, Math.min(sp.maxKg, rawKg));
  const kg = Math.round(clampedKg * 10) / 10;
  const tier = getTrophyTier(sp, kg, state.inSweetSpot);
  const value = computeCatchValue(sp, kg, tier.mult);

  return {
    speciesId: sp.id,
    name: sp.name,
    shortName: sp.shortName,
    rarity: sp.rarity,
    kg,
    value,
    bonusLabel: tier.label,
    strength: sp.strength * (0.85 + 0.35 * ((kg - sp.minKg) / Math.max(0.01, sp.maxKg - sp.minKg))),
  };
}

function chooseNextFightState(state) {
  const r = state.rng();
  if (state.fishState === 'circling') {
    return r < 0.55 ? 'running' : 'diving';
  }
  if (state.fishState === 'running') {
    return r < 0.68 ? 'circling' : 'diving';
  }
  return r < 0.72 ? 'circling' : 'running';
}

function checkDayOver(state) {
  if (state.clockMin >= DAY_END_MIN || state.castsLeft <= 0) {
    state.phase = 'day_end';
    state.overlay = null;
    state.catchCard = null;
    return true;
  }
  return false;
}

export function startCharge(state, audio) {
  if (state.frozen || state.overlay !== null) return;
  if (state.phase === 'caught') {
    state.catchCard = null;
    state.phase = 'idle';
    if (checkDayOver(state)) return;
  }
  if (state.phase === 'idle') {
    if (state.castsLeft <= 0) {
      state.phase = 'day_end';
      return;
    }
    state.phase = 'charging';
    state.chargePower = 12;
    state.chargeDir = 1;
    audio?.playClick();
  } else if (state.phase === 'bite') {
    hookFish(state, audio);
  }
}

export function releaseCharge(state, audio) {
  if (state.frozen || state.overlay !== null) return;
  if (state.phase !== 'charging') return;

  const gear = getGearModifiers(state.ownedGear);
  const powerNorm = Math.max(0.18, Math.min(1.0, state.chargePower / 100));
  const target = Math.min(0.92, 0.22 + powerNorm * 0.64 * gear.castDistanceMult);

  state.castsLeft = Math.max(0, state.castsLeft - 1);
  state.castTargetNorm = target;
  state.castProgress = 0;
  state.bobberNorm = 0.08;
  state.inSweetSpot = Math.abs(target - state.sweetSpotNorm) <= 0.095;
  state.phase = 'casting';
  audio?.playCast();
}

export function hookFish(state, audio) {
  if (state.phase !== 'bite') return;
  const fish = rollFishForCast(state);
  state.fish = fish;
  state.tension = FIGHT_START_TENSION;
  state.distance = FIGHT_START_DISTANCE;
  state.maxMeters = Math.round((16 + state.bobberNorm * 20) * 10) / 10;
  state.fishState = 'circling';
  state.nextFishState = null;
  state.stateTimer = randRange(state.rng, 1.8, 2.7);
  state.telegraphTimer = 0;
  state.steerDir = state.rng() < 0.5 ? -1 : 1;
  state.lowTensionTimer = 0;
  state.splashIntensity = 0.75;
  state.fishJump = 0.25;
  state.phase = 'fighting';
  audio?.playHook();
}

export function updateFishing(state, input, dt, audio) {
  if (state.frozen) return;

  state.timeSec += dt;

  // Fade toast
  if (state.toast) {
    state.toast.timer -= dt;
    if (state.toast.timer <= 0) state.toast = null;
  }

  // Advance day clock while fishing
  if (!isClockPaused(state)) {
    state.clockMin += dt * GAME_MIN_PER_REAL_SEC;
    if (state.clockMin >= DAY_END_MIN && state.phase !== 'fighting') {
      state.clockMin = DAY_END_MIN;
      state.phase = 'day_end';
      state.overlay = null;
      return;
    }
  }

  if (state.overlay !== null || state.phase === 'day_end') return;

  // Decay visual impact values when not fighting
  if (state.phase !== 'fighting') {
    state.splashIntensity = Math.max(0, state.splashIntensity - dt * 1.4);
    state.shakeIntensity = Math.max(0, state.shakeIntensity - dt * 3.5);
    state.fishJump = Math.max(0, state.fishJump - dt * 1.8);
  }

  if (state.phase === 'charging') {
    state.chargePower += state.chargeDir * dt * 105;
    if (state.chargePower >= 100) {
      state.chargePower = 100;
      state.chargeDir = -1;
    } else if (state.chargePower <= 6) {
      state.chargePower = 6;
      state.chargeDir = 1;
    }
    return;
  }

  if (state.phase === 'casting') {
    state.castProgress += dt * 1.95;
    state.bobberNorm = 0.08 + (state.castTargetNorm - 0.08) * Math.min(1, state.castProgress);
    if (state.castProgress >= 1) {
      state.castProgress = 1;
      state.bobberNorm = state.castTargetNorm;
      state.splashIntensity = 0.48;
      state.phase = 'waiting';
      state.shadowPhase = state.rng() * Math.PI * 2;

      const spot = getSpot(state.spotId);
      const gear = getGearModifiers(state.ownedGear);
      const band = getTimeBand(state.clockMin);
      const timeMatch = band.id === spot.bestBand ? 1.25 : 1.0;
      const sweetMult = state.inSweetSpot ? 1.35 : 1.0;
      const rate = spot.biteRate * gear.biteRateMult * timeMatch * sweetMult;
      state.waitTimer = Math.max(1.3, randRange(state.rng, 2.2, 4.6) / rate);
      audio?.playSplash(0.5);
      if (state.inSweetSpot) {
        state.toast = { text: 'Sweet Spot! +Bite & Prime Bonus', timer: 1.5 };
      }
    }
    return;
  }

  if (state.phase === 'waiting') {
    state.shadowPhase += dt * 1.9;
    state.waitTimer -= dt;
    if (state.waitTimer <= 0) {
      state.phase = 'bite';
      state.biteTimer = BITE_WINDOW_SEC;
      state.splashIntensity = 0.8;
      audio?.playBite();
    }
    return;
  }

  if (state.phase === 'bite') {
    state.biteTimer -= dt;
    state.splashIntensity = 0.55 + Math.sin(state.timeSec * 22) * 0.2;
    if (state.biteTimer <= 0) {
      state.misses += 1;
      state.fish = null;
      state.catchCard = {
        title: 'BITE MISSED',
        detail: 'Fish darted away before hookset',
        value: '',
        tone: 'warn',
        timer: 1.7,
      };
      state.phase = 'caught';
      audio?.playMiss();
    }
    return;
  }

  if (state.phase === 'fighting') {
    updateFight(state, input, dt, audio);
    return;
  }

  if (state.phase === 'caught') {
    if (state.catchCard) {
      state.catchCard.timer -= dt;
      if (state.catchCard.timer <= 0) {
        state.catchCard = null;
        state.phase = 'idle';
        state.sweetSpotNorm = 0.42 + state.rng() * 0.4;
        checkDayOver(state);
      }
    } else {
      state.phase = 'idle';
      checkDayOver(state);
    }
  }
}

function updateFight(state, input, dt, audio) {
  const spot = getSpot(state.spotId);
  const gear = getGearModifiers(state.ownedGear);
  const fish = state.fish;
  const strength = fish ? fish.strength : 1.0;

  // State cycling with 0.6s telegraph
  if (state.telegraphTimer > 0) {
    state.telegraphTimer -= dt;
    if (state.telegraphTimer <= 0 && state.nextFishState) {
      state.fishState = state.nextFishState;
      state.nextFishState = null;
      state.stateTimer = randRange(state.rng, 1.4, 2.7);
      if (state.fishState === 'diving') {
        state.steerDir = state.rng() < 0.5 ? -1 : 1;
      }
      audio?.playSplash(state.fishState === 'running' ? 0.9 : 0.6);
    }
  } else {
    state.stateTimer -= dt;
    if (state.stateTimer <= 0) {
      state.nextFishState = chooseNextFightState(state);
      state.telegraphTimer = TELEGRAPH_SEC;
    }
  }

  const reeling = input.holdReel;
  const steer = (input.steerRight ? 1 : 0) - (input.steerLeft ? 1 : 0);
  const inGreen = state.tension >= GREEN_MIN && state.tension <= GREEN_MAX;
  const loadScale = spot.breakRisk * gear.tensionLoadMult;

  let tensionDelta = 0;
  let distanceDelta = 0;

  if (state.fishState === 'circling') {
    if (reeling) {
      tensionDelta = (15.5 * strength - 2) * loadScale;
      const greenMult = inGreen ? GREEN_PROGRESS_MULT : 1.0;
      distanceDelta = -22.5 * gear.reelProgressMult * greenMult / Math.sqrt(strength);
      audio?.tickReel(dt);
    } else {
      tensionDelta = -19.5;
      distanceDelta = 3.2 * strength;
    }
  } else if (state.fishState === 'running') {
    if (reeling) {
      // Fighting a run spikes tension fast
      tensionDelta = 46 * strength * loadScale;
      distanceDelta = -3.0;
      audio?.tickReel(dt);
    } else {
      // Releasing lets the fish run safely while easing tension
      tensionDelta = -15.5;
      distanceDelta = 9.5 * strength;
    }
  } else if (state.fishState === 'diving') {
    const steeringRightWay = steer === state.steerDir;
    if (steeringRightWay) {
      tensionDelta = reeling ? 5.5 * loadScale : -12.5;
      const greenMult = inGreen ? GREEN_PROGRESS_MULT : 1.0;
      distanceDelta = (reeling ? -17.5 : -6.5) * gear.reelProgressMult * greenMult;
      if (reeling) audio?.tickReel(dt);
    } else {
      // Wrong or missing steer raises tension steadily
      tensionDelta = (reeling ? 34 : 20) * strength * loadScale;
      distanceDelta = 5.5 * strength;
    }
  }

  state.tension = Math.max(0, Math.min(100, state.tension + tensionDelta * dt));
  state.distance = Math.max(0, Math.min(115, state.distance + distanceDelta * dt));

  // Visual drama curves
  const targetSplash = Math.min(1, 0.25 + (state.tension / 100) * 0.75 + (state.fishState === 'running' ? 0.2 : 0));
  state.splashIntensity += (targetSplash - state.splashIntensity) * Math.min(1, dt * 6);
  state.shakeIntensity = state.tension >= SHAKE_THRESHOLD ? ((state.tension - SHAKE_THRESHOLD) / 10) * 1.0 : 0;

  // Periodic leaping pulse when close or high tension
  const leapWave = Math.sin(state.timeSec * 3.8);
  const leapBoost = state.distance < 35 ? 0.55 : 0.22;
  state.fishJump = Math.max(0, leapWave * leapBoost + (state.fishState === 'running' ? 0.2 : 0));

  // Break check
  if (state.tension >= BREAK_TENSION) {
    state.breaks += 1;
    state.fish = null;
    state.shakeIntensity = 1.0;
    state.catchCard = {
      title: 'LINE SNAPPED!',
      detail: 'Tension hit 100% — release during runs',
      value: '',
      tone: 'danger',
      timer: 2.3,
    };
    state.phase = 'caught';
    audio?.playSnap();
    return;
  }

  // Slack escape check
  if (state.tension < ESCAPE_TENSION) {
    state.lowTensionTimer += dt;
    if (state.lowTensionTimer >= ESCAPE_HOLD_SEC) {
      state.escapes += 1;
      state.fish = null;
      state.catchCard = {
        title: 'FISH ESCAPED',
        detail: 'Line went slack for 3 seconds',
        value: '',
        tone: 'warn',
        timer: 2.1,
      };
      state.phase = 'caught';
      audio?.playMiss();
      return;
    }
  } else {
    state.lowTensionTimer = Math.max(0, state.lowTensionTimer - dt * 2);
  }

  // Landed check!
  if (state.distance <= 0) {
    const landed = state.fish;
    const entry = {
      speciesId: landed.speciesId,
      name: landed.name,
      shortName: landed.shortName,
      kg: landed.kg,
      value: landed.value,
      bonusLabel: landed.bonusLabel,
      rarity: landed.rarity,
      spotId: state.spotId,
      timeStr: formatClock(state.clockMin),
    };
    state.ledger.push(entry);
    state.earnedToday += entry.value;
    state.fishJump = 1.0;
    state.splashIntensity = 1.0;
    state.catchCard = {
      title: `${entry.name} ${entry.kg.toFixed(1)} kg · $${entry.value}`,
      detail: entry.bonusLabel
        ? `${entry.bonusLabel} ${entry.rarity.toUpperCase()} · Logged to Club Ledger`
        : `${entry.rarity.toUpperCase()} · Logged to Club Ledger`,
      value: `+$${entry.value}`,
      tone: 'success',
      timer: 2.5,
    };
    state.phase = 'caught';
    audio?.playLand();
  }
}

export function getFightBanner(state) {
  if (state.phase === 'bite') {
    return { text: 'BITE! HOLD TO HOOK!', tone: 'gold' };
  }
  if (state.phase !== 'fighting') return null;

  if (state.fishState === 'running') {
    return { text: 'RELEASE — FISH RUNNING!', tone: 'danger' };
  }
  if (state.fishState === 'diving') {
    const arrow = state.steerDir < 0 ? '◀ STEER LEFT (A)' : 'STEER RIGHT (D) ▶';
    return { text: arrow, tone: 'amber' };
  }
  return { text: 'REEL!', tone: 'green' };
}

export function getDistanceMeters(state) {
  return Math.max(0, (state.distance / 100) * state.maxMeters);
}
