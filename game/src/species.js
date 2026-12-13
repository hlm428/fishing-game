// Species definitions, value computation, and high-craft procedural 2D fish renderer.

export const SPECIES = [
  {
    id: 'bluegill',
    name: 'Bluegill',
    shortName: 'Bluegill',
    minKg: 0.2,
    maxKg: 0.8,
    pricePerKg: 8,
    rarity: 'common',
    strength: 0.72,
    bodyAspect: 0.56,
    colors: { top: '#1d6970', mid: '#3a9ca3', belly: '#d7c77a', fin: '#27646c', accent: '#122730' },
  },
  {
    id: 'perch',
    name: 'Yellow Perch',
    shortName: 'Perch',
    minKg: 0.3,
    maxKg: 1.2,
    pricePerKg: 12,
    rarity: 'common',
    strength: 0.85,
    bodyAspect: 0.36,
    colors: { top: '#5a6b28', mid: '#dfbb42', belly: '#f4e39c', fin: '#d9692b', accent: '#232e14' },
  },
  {
    id: 'bass',
    name: 'Largemouth Bass',
    shortName: 'Bass',
    minKg: 0.8,
    maxKg: 3.5,
    pricePerKg: 20,
    rarity: 'uncommon',
    strength: 1.05,
    bodyAspect: 0.38,
    colors: { top: '#2b522a', mid: '#568545', belly: '#e4e8cf', fin: '#446b39', accent: '#19301a' },
  },
  {
    id: 'pike',
    name: 'Northern Pike',
    shortName: 'Pike',
    minKg: 1.5,
    maxKg: 6.0,
    pricePerKg: 28,
    rarity: 'rare',
    strength: 1.26,
    bodyAspect: 0.24,
    colors: { top: '#1f4f3c', mid: '#3f8760', belly: '#e9ebd2', fin: '#9e5332', accent: '#f0ebc1' },
  },
  {
    id: 'carp',
    name: 'Golden Carp',
    shortName: 'Carp',
    minKg: 2.0,
    maxKg: 8.0,
    pricePerKg: 35,
    rarity: 'rare',
    strength: 1.38,
    bodyAspect: 0.44,
    colors: { top: '#b86814', mid: '#f2b838', belly: '#fae3a5', fin: '#d97622', accent: '#753907' },
  },
  {
    id: 'shadow',
    name: 'Old Shadow',
    shortName: 'Old Shadow',
    minKg: 4.0,
    maxKg: 12.0,
    pricePerKg: 50,
    rarity: 'legendary',
    strength: 1.65,
    bodyAspect: 0.30,
    colors: { top: '#141c24', mid: '#2d3b48', belly: '#697885', fin: '#1d2730', accent: '#f2bf5e' },
  },
];

export const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s) => [s.id, s]));

export function getSpecies(id) {
  return SPECIES_BY_ID[id] ?? SPECIES[0];
}

export function getTrophyTier(species, kg, sweetSpotBonus = false) {
  const pct = (kg - species.minKg) / Math.max(0.01, species.maxKg - species.minKg);
  if (pct >= 0.82) return { mult: 1.25, label: 'TROPHY' };
  if (pct >= 0.55 || sweetSpotBonus) return { mult: 1.1, label: 'PRIME' };
  return { mult: 1.0, label: '' };
}

export function computeCatchValue(species, kg, bonusMult = 1.0) {
  return Math.max(1, Math.round(kg * species.pricePerKg * bonusMult));
}

export function drawFish(ctx, speciesId, lengthPx, opts = {}) {
  const sp = getSpecies(speciesId);
  const {
    angle = 0,
    flipX = false,
    bend = 0,
    mouthOpen = 0.25,
    highlight = true,
  } = opts;

  const L = lengthPx;
  const H = L * sp.bodyAspect;
  const c = sp.colors;

  ctx.save();
  ctx.rotate(angle);
  if (flipX) ctx.scale(-1, 1);

  // Subtle silhouette drop shadow so the fish pops against dark teal water
  ctx.save();
  ctx.shadowColor = 'rgba(4, 14, 18, 0.55)';
  ctx.shadowBlur = Math.max(6, L * 0.06);
  ctx.shadowOffsetY = Math.max(3, L * 0.025);

  // Tail (caudal fin)
  const tailX = -L * 0.44;
  const tailY = bend * L * 0.08;
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  ctx.moveTo(tailX + L * 0.04, tailY);
  ctx.quadraticCurveTo(tailX - L * 0.14, tailY - H * 0.52, tailX - L * 0.19, tailY - H * 0.62);
  ctx.quadraticCurveTo(tailX - L * 0.09, tailY, tailX - L * 0.19, tailY + H * 0.62);
  ctx.quadraticCurveTo(tailX - L * 0.12, tailY + H * 0.48, tailX + L * 0.04, tailY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10, 18, 22, 0.55)';
  ctx.lineWidth = Math.max(1.4, L * 0.008);
  ctx.stroke();

  // Dorsal fin(s)
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  if (sp.id === 'pike') {
    // Pike has rear-set dorsal fin
    ctx.moveTo(-L * 0.34, -H * 0.36);
    ctx.quadraticCurveTo(-L * 0.24, -H * 0.92, -L * 0.12, -H * 0.42);
  } else if (sp.id === 'bluegill' || sp.id === 'carp') {
    ctx.moveTo(-L * 0.28, -H * 0.36);
    ctx.quadraticCurveTo(-L * 0.02, -H * 0.86, L * 0.18, -H * 0.42);
  } else if (sp.id === 'shadow') {
    ctx.moveTo(L * 0.02, -H * 0.4);
    ctx.quadraticCurveTo(L * 0.1, -H * 0.96, L * 0.16, -H * 0.44);
  } else {
    // Spiny + soft dorsal for perch/bass
    ctx.moveTo(-L * 0.26, -H * 0.35);
    ctx.quadraticCurveTo(-L * 0.14, -H * 0.78, -L * 0.02, -H * 0.42);
    ctx.quadraticCurveTo(L * 0.08, -H * 0.85, L * 0.2, -H * 0.42);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower anal & pelvic fins
  ctx.beginPath();
  ctx.moveTo(-L * 0.28, H * 0.35);
  ctx.quadraticCurveTo(-L * 0.18, H * 0.82, -L * 0.08, H * 0.38);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(L * 0.02, H * 0.38);
  ctx.quadraticCurveTo(L * 0.12, H * 0.84, L * 0.18, H * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main body contour
  const bodyGrad = ctx.createLinearGradient(0, -H * 0.55, 0, H * 0.55);
  bodyGrad.addColorStop(0, c.top);
  bodyGrad.addColorStop(0.54, c.mid);
  bodyGrad.addColorStop(1, c.belly);
  ctx.fillStyle = bodyGrad;

  ctx.beginPath();
  if (sp.id === 'pike') {
    // Sleek torpedo snout
    ctx.moveTo(L * 0.52, -H * 0.06);
    ctx.quadraticCurveTo(L * 0.3, -H * 0.48, -L * 0.05, -H * 0.5);
    ctx.quadraticCurveTo(-L * 0.32, -H * 0.44, tailX + L * 0.03, tailY - H * 0.15);
    ctx.lineTo(tailX + L * 0.03, tailY + H * 0.15);
    ctx.quadraticCurveTo(-L * 0.3, H * 0.46, -L * 0.05, H * 0.48);
    ctx.quadraticCurveTo(L * 0.28, H * 0.48, L * 0.5, H * 0.1 + mouthOpen * H * 0.18);
    ctx.lineTo(L * 0.36, H * 0.03);
    ctx.closePath();
  } else if (sp.id === 'shadow') {
    // Broad catfish head tapering to long muscular tail
    ctx.moveTo(L * 0.48, 0);
    ctx.quadraticCurveTo(L * 0.32, -H * 0.56, 0, -H * 0.52);
    ctx.quadraticCurveTo(-L * 0.28, -H * 0.42, tailX + L * 0.03, tailY - H * 0.14);
    ctx.lineTo(tailX + L * 0.03, tailY + H * 0.14);
    ctx.quadraticCurveTo(-L * 0.28, H * 0.42, 0, H * 0.52);
    ctx.quadraticCurveTo(L * 0.32, H * 0.56, L * 0.48, H * 0.12);
    ctx.closePath();
  } else {
    // Classic fish silhouette scaled by aspect
    ctx.moveTo(L * 0.48, -H * 0.04);
    ctx.quadraticCurveTo(L * 0.24, -H * 0.58, -L * 0.06, -H * 0.54);
    ctx.quadraticCurveTo(-L * 0.32, -H * 0.44, tailX + L * 0.03, tailY - H * 0.16);
    ctx.lineTo(tailX + L * 0.03, tailY + H * 0.16);
    ctx.quadraticCurveTo(-L * 0.3, H * 0.45, -L * 0.06, H * 0.54);
    ctx.quadraticCurveTo(L * 0.24, H * 0.58, L * 0.47, H * 0.09 + mouthOpen * H * 0.16);
    ctx.lineTo(L * 0.34, H * 0.03);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore(); // end drop shadow

  // Crisp body outline for strong readability at 256x144
  ctx.strokeStyle = 'rgba(8, 18, 22, 0.72)';
  ctx.lineWidth = Math.max(1.8, L * 0.011);
  ctx.stroke();

  // Clip inside body for species-specific markings
  ctx.save();
  ctx.clip();

  if (sp.id === 'perch') {
    ctx.fillStyle = 'rgba(26, 38, 14, 0.68)';
    for (let i = -3; i <= 2; i++) {
      const bx = i * L * 0.11;
      ctx.beginPath();
      ctx.moveTo(bx - L * 0.03, -H * 0.6);
      ctx.lineTo(bx + L * 0.035, -H * 0.6);
      ctx.lineTo(bx + L * 0.015, H * 0.22);
      ctx.lineTo(bx - L * 0.025, H * 0.18);
      ctx.closePath();
      ctx.fill();
    }
  } else if (sp.id === 'bluegill') {
    ctx.fillStyle = 'rgba(14, 42, 48, 0.38)';
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(i * L * 0.095, -H * 0.55, L * 0.032, H * 0.85);
    }
    // Signature dark ear flap
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.ellipse(L * 0.18, -H * 0.03, L * 0.045, H * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp.id === 'bass') {
    // Dark broken lateral band
    ctx.fillStyle = 'rgba(20, 42, 22, 0.68)';
    for (let i = -4; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * L * 0.085, -H * 0.02, L * 0.05, H * 0.11, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.id === 'pike') {
    // Cream bean spots in longitudinal rows
    ctx.fillStyle = 'rgba(242, 238, 198, 0.72)';
    for (let row = -1; row <= 1; row++) {
      for (let col = -4; col <= 3; col++) {
        const sx = col * L * 0.09 + (row % 2) * L * 0.04;
        const sy = row * H * 0.18 - H * 0.05;
        ctx.beginPath();
        ctx.ellipse(sx, sy, L * 0.026, H * 0.055, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (sp.id === 'carp') {
    // Large shimmering golden scale arcs
    ctx.strokeStyle = 'rgba(135, 68, 10, 0.45)';
    ctx.lineWidth = Math.max(1.2, L * 0.008);
    for (let r = -2; r <= 2; r++) {
      for (let col = -3; col <= 2; col++) {
        const sx = col * L * 0.095 + (r % 2) * L * 0.048;
        const sy = r * H * 0.16;
        ctx.beginPath();
        ctx.arc(sx, sy, L * 0.046, -0.7, 0.7);
        ctx.stroke();
      }
    }
  } else if (sp.id === 'shadow') {
    // Subtle deep slate sheen & mottled flanks
    ctx.fillStyle = 'rgba(130, 155, 175, 0.18)';
    for (let i = -3; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * L * 0.11, -H * 0.08, L * 0.07, H * 0.12, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Wet specular dorsal highlight
  if (highlight) {
    const sheen = ctx.createLinearGradient(0, -H * 0.5, 0, -H * 0.05);
    sheen.addColorStop(0, 'rgba(255, 250, 232, 0.42)');
    sheen.addColorStop(1, 'rgba(255, 250, 232, 0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.ellipse(L * 0.02, -H * 0.28, L * 0.34, H * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore(); // end clip

  // Pike sharp teeth
  if (sp.id === 'pike') {
    ctx.fillStyle = '#f8f5e6';
    for (let t = 0; t < 4; t++) {
      const tx = L * (0.37 + t * 0.028);
      ctx.beginPath();
      ctx.moveTo(tx, H * 0.03);
      ctx.lineTo(tx + L * 0.01, H * 0.14);
      ctx.lineTo(tx + L * 0.02, H * 0.03);
      ctx.fill();
    }
  }

  // Gill plate curve
  ctx.strokeStyle = 'rgba(10, 22, 26, 0.65)';
  ctx.lineWidth = Math.max(1.6, L * 0.01);
  ctx.beginPath();
  ctx.arc(L * 0.22, 0, H * 0.28, Math.PI * 0.65, Math.PI * 1.35);
  ctx.stroke();

  // Pectoral fin
  ctx.fillStyle = c.fin;
  ctx.globalAlpha = 0.88;
  ctx.beginPath();
  ctx.moveTo(L * 0.17, H * 0.12);
  ctx.quadraticCurveTo(L * 0.04, H * 0.32, L * 0.02, H * 0.48);
  ctx.quadraticCurveTo(L * 0.14, H * 0.36, L * 0.21, H * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Catfish & Carp barbels / whiskers
  if (sp.id === 'shadow') {
    ctx.strokeStyle = '#9aaab5';
    ctx.lineWidth = Math.max(2, L * 0.012);
    ctx.lineCap = 'round';
    const whiskers = [
      [L * 0.44, H * 0.06, L * 0.66, -H * 0.16],
      [L * 0.45, H * 0.12, L * 0.70, H * 0.28],
      [L * 0.41, H * 0.18, L * 0.58, H * 0.45],
      [L * 0.42, -H * 0.02, L * 0.60, -H * 0.34],
    ];
    for (const [x1, y1, x2, y2] of whiskers) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) * 0.5, y1 + (y2 - y1) * 0.25, x2, y2);
      ctx.stroke();
    }
  } else if (sp.id === 'carp') {
    ctx.strokeStyle = '#d98c2b';
    ctx.lineWidth = Math.max(1.5, L * 0.009);
    ctx.beginPath();
    ctx.moveTo(L * 0.43, H * 0.1);
    ctx.quadraticCurveTo(L * 0.49, H * 0.22, L * 0.46, H * 0.32);
    ctx.stroke();
  }

  // Expressive eye
  const eyeX = L * 0.34;
  const eyeY = -H * 0.12;
  const eyeR = Math.max(3.2, H * 0.115);
  ctx.fillStyle = sp.id === 'shadow' ? '#f2bf5e' : '#f7e5a8';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0c181d';
  ctx.lineWidth = Math.max(1.2, L * 0.007);
  ctx.stroke();

  ctx.fillStyle = '#091216';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.12, eyeY, eyeR * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX - eyeR * 0.2, eyeY - eyeR * 0.25, eyeR * 0.26, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
