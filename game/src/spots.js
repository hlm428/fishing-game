// Three distinct lake locations with palettes, scenery traits, multipliers, and species pools.

export const SPOTS = [
  {
    id: 'reedwater',
    key: '1',
    name: 'Reedwater Cove',
    shortName: 'Reedwater',
    bestBand: 'morning',
    bestLabel: 'Best Morning',
    biteRate: 1.25,
    weightMult: 0.85,
    breakRisk: 0.8,
    palette: {
      waterTop: '#1c5a57',
      waterMid: '#124247',
      waterDeep: '#09262c',
      shimmer: 'rgba(222, 240, 212, 0.22)',
      flora: '#214738',
      floraLit: '#3a6e4c',
    },
    weights: {
      bluegill: 34,
      perch: 32,
      bass: 22,
      pike: 9,
      carp: 3,
      shadow: 0,
    },
  },
  {
    id: 'slatewater',
    key: '2',
    name: 'Slatewater Drop',
    shortName: 'Slatewater',
    bestBand: 'midday',
    bestLabel: 'Best Midday',
    biteRate: 1.0,
    weightMult: 1.1,
    breakRisk: 1.0,
    palette: {
      waterTop: '#163c52',
      waterMid: '#0d2a3d',
      waterDeep: '#061824',
      shimmer: 'rgba(182, 218, 236, 0.22)',
      flora: '#223340',
      floraLit: '#3c5363',
    },
    weights: {
      bluegill: 10,
      perch: 20,
      bass: 32,
      pike: 30,
      carp: 8,
      shadow: 0,
    },
  },
  {
    id: 'willow',
    key: '3',
    name: 'Old Willow Bend',
    shortName: 'Willow Bend',
    bestBand: 'lastlight',
    bestLabel: 'Best Evening',
    biteRate: 0.75,
    weightMult: 1.35,
    breakRisk: 1.2,
    palette: {
      waterTop: '#244d4f',
      waterMid: '#13353c',
      waterDeep: '#081d24',
      shimmer: 'rgba(247, 186, 98, 0.30)',
      flora: '#25382e',
      floraLit: '#54663c',
    },
    weights: {
      bluegill: 4,
      perch: 10,
      bass: 20,
      pike: 24,
      carp: 30,
      shadow: 12,
    },
  },
];

export const SPOTS_BY_ID = Object.fromEntries(SPOTS.map((s) => [s.id, s]));

export function getSpot(id) {
  return SPOTS_BY_ID[id] ?? SPOTS[0];
}

export function getEffectiveSpeciesWeights(spotId, clockMin, ownedGear) {
  const spot = getSpot(spotId);
  const isEvening = clockMin >= 960;      // 16:00+
  const isLastLight = clockMin >= 1050;   // 17:30+
  const hasSpinner = ownedGear.has('spinner_bait');
  const hasGolden = ownedGear.has('golden_lure');

  const result = [];
  for (const [speciesId, base] of Object.entries(spot.weights)) {
    let weight = base;
    if (speciesId === 'shadow') {
      // Old Shadow legendary catfish only hunts at Old Willow Bend during Last Light
      weight = (spot.id === 'willow' && isLastLight) ? base : 0;
    }
    if (speciesId === 'carp' && isEvening) {
      weight *= 1.45;
    }
    if (hasSpinner && (speciesId === 'bass' || speciesId === 'pike')) {
      weight *= 1.55;
    }
    if (hasGolden && (speciesId === 'pike' || speciesId === 'carp' || speciesId === 'shadow')) {
      weight *= 1.75;
    }
    if (weight > 0) {
      result.push({ item: speciesId, weight });
    }
  }
  return result;
}
