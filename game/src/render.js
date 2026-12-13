// Procedural 2D canvas renderer: atmospheric sky, spot scenery, deep teal water, dock, angler, rod, thick cream line, fish, and splashes.

import { PALETTE, SKY_PALETTES, SHAKE_THRESHOLD, getTimeBand } from './config.js';
import { getSpot } from './spots.js';
import { drawFish } from './species.js';

function drawSky(ctx, w, h, horizonY, sky) {
  const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
  grad.addColorStop(0, sky.skyTop);
  grad.addColorStop(0.56, sky.skyMid);
  grad.addColorStop(1, sky.skyHorizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, horizonY + 2);

  // Soft sun / last-light glow
  const sx = w * sky.sunX;
  const sy = horizonY * (sky.sunY / 0.42);
  const glowR = Math.max(w, h) * 0.24;
  const sunGlow = ctx.createRadialGradient(sx, sy, 4, sx, sy, glowR);
  sunGlow.addColorStop(0, sky.sunColor);
  sunGlow.addColorStop(0.18, sky.sunGlow);
  sunGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, horizonY + 40);

  // Crisp sun disc
  ctx.fillStyle = sky.sunColor;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(sx, sy, Math.min(w, h) * 0.032, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Wispy horizontal clouds
  ctx.fillStyle = 'rgba(255, 246, 228, 0.10)';
  const clouds = [
    [0.18, 0.34, 0.24, 14],
    [0.52, 0.24, 0.28, 16],
    [0.82, 0.38, 0.20, 12],
  ];
  for (const [cx, cy, cw, ch] of clouds) {
    ctx.beginPath();
    ctx.ellipse(w * cx, horizonY * cy, w * cw * 0.5, ch, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDistantShore(ctx, w, horizonY, spot, sky) {
  // Far hills
  ctx.fillStyle = sky.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 2);
  if (spot.id === 'slatewater') {
    // Jagged dramatic slate cliffs
    ctx.lineTo(0, horizonY - 46);
    ctx.lineTo(w * 0.14, horizonY - 78);
    ctx.lineTo(w * 0.28, horizonY - 52);
    ctx.lineTo(w * 0.44, horizonY - 96);
    ctx.lineTo(w * 0.62, horizonY - 64);
    ctx.lineTo(w * 0.78, horizonY - 108);
    ctx.lineTo(w * 0.92, horizonY - 70);
    ctx.lineTo(w, horizonY - 82);
  } else {
    ctx.quadraticCurveTo(w * 0.18, horizonY - 62, w * 0.36, horizonY - 34);
    ctx.quadraticCurveTo(w * 0.58, horizonY - 72, w * 0.76, horizonY - 38);
    ctx.quadraticCurveTo(w * 0.90, horizonY - 56, w, horizonY - 26);
  }
  ctx.lineTo(w, horizonY + 2);
  ctx.closePath();
  ctx.fill();

  // Near treeline / rock ridge
  ctx.fillStyle = sky.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 2);
  const steps = 22;
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * w;
    const peak = spot.id === 'slatewater'
      ? 14 + ((i * 29) % 34)
      : 16 + Math.sin(i * 1.1) * 12 + ((i * 17) % 16);
    ctx.lineTo(x, horizonY - peak);
  }
  ctx.lineTo(w, horizonY + 2);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, w, h, horizonY, spot, sky, timeSec) {
  const waterH = h - horizonY;
  const grad = ctx.createLinearGradient(0, horizonY, 0, h);
  grad.addColorStop(0, spot.palette.waterTop);
  grad.addColorStop(0.45, spot.palette.waterMid);
  grad.addColorStop(1, spot.palette.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, horizonY, w, waterH);

  // Sky reflection wash near horizon
  const wash = ctx.createLinearGradient(0, horizonY, 0, horizonY + waterH * 0.45);
  wash.addColorStop(0, sky.waterTint);
  wash.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, horizonY, w, waterH * 0.45);

  // Shimmering sun reflection path across the water
  const sx = w * sky.sunX;
  ctx.fillStyle = spot.palette.shimmer;
  for (let i = 0; i < 16; i++) {
    const t = i / 16;
    const y = horizonY + 8 + t * t * waterH * 0.85;
    const drift = Math.sin(timeSec * 1.6 + i * 1.3) * (8 + t * 18);
    const rw = (36 + t * 130) * (0.75 + 0.25 * Math.sin(i * 2.1 + timeSec));
    const rh = 2 + t * 4.5;
    ctx.beginPath();
    ctx.roundRect(sx - rw * 0.5 + drift, y, rw, rh, 2);
    ctx.fill();
  }

  // Subtle horizontal wave striations across entire lake
  ctx.strokeStyle = 'rgba(220, 240, 242, 0.08)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 18; row++) {
    const t = (row + 0.5) / 18;
    const y = horizonY + t * waterH;
    const segLen = 36 + t * 88;
    const offset = ((row * 173) % w) + Math.sin(timeSec * 1.1 + row) * 14;
    ctx.beginPath();
    ctx.moveTo(offset % w, y);
    ctx.lineTo((offset % w) + segLen, y);
    ctx.stroke();
  }
}

function drawSpotForeground(ctx, w, h, horizonY, spot, timeSec, isPhone) {
  if (spot.id === 'reedwater') {
    // Lily pads on shallow teal water
    const pads = isPhone
      ? [[0.18, 0.54, 18], [0.84, 0.48, 22], [0.78, 0.66, 26]]
      : [[0.25, 0.56, 22], [0.31, 0.59, 17], [0.82, 0.53, 25], [0.88, 0.61, 20], [0.75, 0.82, 26]];
    for (const [px, py, r] of pads) {
      const x = w * px;
      const y = h * py;
      ctx.fillStyle = 'rgba(10, 32, 30, 0.35)';
      ctx.beginPath();
      ctx.ellipse(x + 3, y + 4, r, r * 0.44, 0, 0.25, Math.PI * 1.9);
      ctx.fill();
      ctx.fillStyle = '#2d6348';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.42, 0, 0.25, Math.PI * 1.9);
      ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#509166';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Swaying right-bank reeds and cattails
    const reedBaseX = w * 0.94;
    for (let i = 0; i < 16; i++) {
      const rx = reedBaseX - i * (isPhone ? 5 : 10) + ((i * 7) % 14);
      const baseY = horizonY + 20 + (i % 5) * 14;
      const rh = 75 + ((i * 23) % 75);
      const sway = Math.sin(timeSec * 1.4 + i * 0.7) * 8;
      ctx.strokeStyle = i % 2 === 0 ? spot.palette.flora : spot.palette.floraLit;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(rx, baseY);
      ctx.quadraticCurveTo(rx + sway * 0.5, baseY - rh * 0.55, rx + sway, baseY - rh);
      ctx.stroke();

      if (i % 3 === 0) {
        ctx.fillStyle = '#4a3525';
        ctx.beginPath();
        ctx.ellipse(rx + sway * 0.85, baseY - rh * 0.82, 4.5, 13, 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (spot.id === 'slatewater') {
    // Dark jagged foreground slate boulders on right shoreline
    ctx.fillStyle = '#14222c';
    ctx.beginPath();
    ctx.moveTo(w * 0.82, horizonY + 34);
    ctx.lineTo(w * 0.88, horizonY - 12);
    ctx.lineTo(w * 0.95, horizonY - 26);
    ctx.lineTo(w, horizonY - 14);
    ctx.lineTo(w, horizonY + 46);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#253947';
    ctx.beginPath();
    ctx.moveTo(w * 0.86, horizonY + 22);
    ctx.lineTo(w * 0.92, horizonY - 8);
    ctx.lineTo(w * 0.98, horizonY + 12);
    ctx.lineTo(w * 0.95, horizonY + 36);
    ctx.closePath();
    ctx.fill();
  } else if (spot.id === 'willow') {
    // Submerged weathered timber log in water
    ctx.save();
    ctx.translate(w * 0.78, h * 0.74);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#261e1a';
    ctx.beginPath();
    ctx.roundRect(-56, -8, 112, 16, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 186, 102, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-48, -5);
    ctx.lineTo(42, -5);
    ctx.stroke();
    ctx.restore();

    // Overarching weeping willow boughs & drooping amber-lit foliage curtains from right top
    ctx.strokeStyle = '#1b261f';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w + 10, horizonY - 110);
    ctx.quadraticCurveTo(w * 0.86, horizonY - 92, w * 0.68, horizonY - 54);
    ctx.stroke();

    for (let i = 0; i < 18; i++) {
      const vx = w * (0.69 + i * 0.018);
      const topY = horizonY - 58 - (i % 4) * 14;
      const len = 72 + ((i * 19) % 88);
      const sway = Math.sin(timeSec * 1.1 + i * 0.5) * 6;
      const vineColor = i % 3 === 0 ? 'rgba(150, 122, 54, 0.72)' : 'rgba(30, 52, 38, 0.82)';
      ctx.strokeStyle = vineColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(vx, topY);
      ctx.quadraticCurveTo(vx + sway * 0.4, topY + len * 0.55, vx + sway, topY + len);
      ctx.stroke();

      // Willow leaf sprigs along each vine
      ctx.fillStyle = i % 3 === 0 ? 'rgba(176, 134, 58, 0.78)' : 'rgba(38, 68, 46, 0.82)';
      for (let k = 1; k <= 4; k++) {
        const t = k / 5;
        const lx = vx + sway * t * 0.8;
        const ly = topY + len * t;
        ctx.beginPath();
        ctx.ellipse(lx + (k % 2 === 0 ? 4 : -4), ly, 5.5, 2.2, k % 2 === 0 ? 0.5 : -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawDockAndAngler(ctx, w, h, horizonY, tension, isFighting, isPhone) {
  const dockY = h * 0.64;
  const dockEndX = isPhone ? w * 0.22 : w * 0.21;

  // Dock reflections in water
  ctx.fillStyle = 'rgba(7, 16, 20, 0.45)';
  ctx.fillRect(0, dockY + 14, dockEndX - 10, 62);

  // Wooden pilings
  ctx.fillStyle = '#2d231c';
  const pilings = [dockEndX * 0.25, dockEndX * 0.62, dockEndX * 0.92];
  for (const px of pilings) {
    ctx.fillRect(px - 7, dockY + 8, 14, h * 0.14);
    // Water ring around piling
    ctx.strokeStyle = 'rgba(230, 240, 232, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(px, dockY + h * 0.11, 16, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dock deck planks
  ctx.fillStyle = '#4f3d2f';
  ctx.beginPath();
  ctx.moveTo(0, dockY - 8);
  ctx.lineTo(dockEndX, dockY);
  ctx.lineTo(dockEndX - 10, dockY + 18);
  ctx.lineTo(0, dockY + 26);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#755c47';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, dockY - 8);
  ctx.lineTo(dockEndX, dockY);
  ctx.stroke();

  // Plank seams
  ctx.strokeStyle = 'rgba(20, 14, 10, 0.55)';
  ctx.lineWidth = 1.5;
  for (let x = 22; x < dockEndX - 8; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, dockY - 6);
    ctx.lineTo(x - 6, dockY + 20);
    ctx.stroke();
  }

  // Warm club dock lantern post + tackle box on the left edge of the pier
  const postX = dockEndX * 0.24;
  const postTopY = dockY - 56;
  ctx.fillStyle = '#33261d';
  ctx.fillRect(postX - 4, postTopY, 8, 54);
  ctx.fillStyle = '#241b15';
  ctx.fillRect(postX - 9, postTopY - 4, 18, 5);
  const lanternGlow = ctx.createRadialGradient(postX, postTopY + 10, 2, postX, postTopY + 10, 34);
  lanternGlow.addColorStop(0, 'rgba(255, 224, 138, 0.95)');
  lanternGlow.addColorStop(0.35, 'rgba(242, 178, 76, 0.42)');
  lanternGlow.addColorStop(1, 'rgba(242, 178, 76, 0)');
  ctx.fillStyle = lanternGlow;
  ctx.beginPath();
  ctx.arc(postX, postTopY + 10, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff0bc';
  ctx.beginPath();
  ctx.roundRect(postX - 5, postTopY + 2, 10, 13, 3);
  ctx.fill();

  // Red-brown tackle box sitting on the dock behind the angler
  ctx.fillStyle = '#7c3424';
  ctx.beginPath();
  ctx.roundRect(dockEndX * 0.36, dockY - 19, 28, 17, 3);
  ctx.fill();
  ctx.strokeStyle = '#d4a96a';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(dockEndX * 0.36 + 1, dockY - 18, 26, 7);

  // Stylized Angler standing near dock edge
  const ax = dockEndX * 0.72;
  const ay = dockY - 2;
  const scale = Math.min(w, h) / 800;

  ctx.save();
  ctx.translate(ax, ay);
  ctx.scale(scale, scale);

  // Boots & legs
  ctx.fillStyle = '#1b262c';
  ctx.fillRect(-16, -42, 13, 42);
  ctx.fillRect(2, -40, 13, 40);

  // Fishing vest & torso (leaning back slightly under tension)
  const lean = isFighting ? -0.14 - (tension / 100) * 0.12 : -0.03;
  ctx.rotate(lean);

  ctx.fillStyle = '#334b46';
  ctx.beginPath();
  ctx.roundRect(-22, -104, 42, 66, 10);
  ctx.fill();
  ctx.strokeStyle = '#162421';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Warm flannel sleeve reaching forward to grip rod
  ctx.strokeStyle = '#9c5434';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, -86);
  ctx.lineTo(36, -68);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#d9b48f';
  ctx.beginPath();
  ctx.arc(2, -118, 13, 0, Math.PI * 2);
  ctx.fill();

  // Wide-brim club fishing hat
  ctx.fillStyle = '#6b533b';
  ctx.beginPath();
  ctx.ellipse(3, -126, 26, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(2, -128, 13, Math.PI, 0);
  ctx.fill();
  // Cream hat band
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-10, -127);
  ctx.lineTo(14, -127);
  ctx.stroke();

  ctx.restore();

  // Return rod butt & control coordinates in screen space
  const buttX = ax + 34 * scale;
  const buttY = ay - 68 * scale;
  return drawFishingRod(ctx, buttX, buttY, w, h, tension, isFighting, false);
}

function drawFishingRod(ctx, buttX, buttY, w, h, tension, isFighting, zoomedMode) {
  const flex = isFighting ? 0.24 + (tension / 100) * 0.76 : 0.08;
  let tipX;
  let tipY;
  let ctrlX;
  let ctrlY;

  if (zoomedMode) {
    // Dramatic upper-left rod sweeping into frame (for fight & phone shots)
    tipX = w * 0.27;
    tipY = h * (0.27 + flex * 0.08);
    ctrlX = w * 0.14;
    ctrlY = h * 0.16;
  } else {
    const rodLen = Math.min(w * 0.21, 270);
    tipX = buttX + rodLen * (0.94 + flex * 0.14);
    tipY = buttY - rodLen * (0.68 - flex * 0.34);
    ctrlX = buttX + rodLen * 0.56;
    ctrlY = buttY - rodLen * (0.62 - flex * 0.06);
  }

  // Cork handle
  ctx.strokeStyle = '#a87d52';
  ctx.lineWidth = zoomedMode ? 12 : 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(buttX - 14, buttY + 10);
  ctx.lineTo(buttX + 18, buttY - 12);
  ctx.stroke();

  // Carbon rod shaft with dark outline + warm highlight
  ctx.strokeStyle = '#10181d';
  ctx.lineWidth = zoomedMode ? 10 : 7.5;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();

  ctx.strokeStyle = '#d4c39a';
  ctx.lineWidth = zoomedMode ? 4.5 : 3.2;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();

  // Glowing rod tip guide ring
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(tipX, tipY, zoomedMode ? 5 : 3.5, 0, Math.PI * 2);
  ctx.fill();

  return { tipX, tipY };
}

function drawSplash(ctx, x, y, intensity, timeSec, scale = 1) {
  if (intensity <= 0.02) return;
  ctx.save();
  ctx.translate(x, y);

  // Expanding foam rings
  const ringCount = 3;
  for (let i = 0; i < ringCount; i++) {
    const phase = ((timeSec * 1.4 + i * 0.33) % 1);
    const rx = (26 + phase * 82 * intensity) * scale;
    const ry = rx * 0.27;
    ctx.strokeStyle = `rgba(246, 250, 248, ${(1 - phase) * 0.65 * intensity})`;
    ctx.lineWidth = (2.8 - phase * 1.5) * scale;
    ctx.beginPath();
    ctx.ellipse(0, 6 * scale, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Whitewater splash crown plumes
  const plumes = Math.floor(8 + intensity * 10);
  for (let i = 0; i < plumes; i++) {
    const a = -Math.PI * 0.92 + (i / (plumes - 1)) * Math.PI * 0.84;
    const mag = (24 + ((i * 19) % 34)) * intensity * scale;
    const px = Math.cos(a) * mag * 1.25;
    const py = Math.sin(a) * mag * 0.95;

    ctx.strokeStyle = `rgba(248, 252, 250, ${0.78 * intensity})`;
    ctx.lineWidth = (3.4 + (i % 3) * 1.4) * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px * 0.2, 4 * scale);
    ctx.quadraticCurveTo(px * 0.6, py * 0.9, px, py * 0.72);
    ctx.stroke();

    // Flying water droplets
    ctx.fillStyle = `rgba(255, 255, 255, ${0.88 * intensity})`;
    ctx.beginPath();
    ctx.arc(px * 1.18, py * 0.88 - 8 * scale, (2.6 + (i % 3) * 1.2) * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bright foam base cushion
  ctx.fillStyle = `rgba(240, 248, 246, ${0.62 * intensity})`;
  ctx.beginPath();
  ctx.ellipse(0, 8 * scale, 48 * intensity * scale, 13 * intensity * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawFishingLine(ctx, x1, y1, x2, y2, tension, timeSec, slack = 0) {
  const flashing = tension >= SHAKE_THRESHOLD && Math.floor(timeSec * 14) % 2 === 0;
  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5 + slack;

  // High-contrast dark casing so the line pops unmistakably at 256x144
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = PALETTE.lineShadow;
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();

  // Thick cream line (>=4.5px native)
  ctx.strokeStyle = flashing ? PALETTE.red : PALETTE.lineCream;
  ctx.lineWidth = flashing ? 5.8 : 4.8;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawBobberAndSweetSpot(ctx, w, h, horizonY, state, tip) {
  const waterTop = horizonY + 26;
  const waterBot = h * 0.84;

  // Sweet-spot shimmering target ring in idle / charging / casting
  if (state.phase === 'idle' || state.phase === 'charging' || state.phase === 'casting') {
    const sx = w * (0.28 + state.sweetSpotNorm * 0.58);
    const sy = waterTop + (waterBot - waterTop) * (0.28 + state.sweetSpotNorm * 0.44);
    const pulse = 1 + Math.sin(state.timeSec * 3.2) * 0.1;

    ctx.save();
    ctx.strokeStyle = 'rgba(242, 191, 94, 0.65)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(sx, sy, 48 * pulse, 15 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(242, 191, 94, 0.14)';
    ctx.beginPath();
    ctx.ellipse(sx, sy, 34 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Cast charging power meter floating cleanly above angler
  if (state.phase === 'charging') {
    const barW = 170;
    const barH = 18;
    const bx = Math.max(24, tip.tipX - barW * 0.5);
    const by = Math.max(92, tip.tipY - 46);
    ctx.save();
    ctx.fillStyle = 'rgba(9, 22, 29, 0.88)';
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, barW, barH, 9);
    ctx.fill();
    ctx.stroke();

    const fillW = Math.max(8, (barW - 6) * (state.chargePower / 100));
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.roundRect(bx + 3, by + 3, fillW, barH - 6, 6);
    ctx.fill();

    ctx.fillStyle = PALETTE.cream;
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`CAST POWER ${Math.round(state.chargePower)}%`, bx + barW * 0.5, by - 7);
    ctx.restore();
  }

  // Bobber in flight / waiting / bite
  if (state.phase === 'casting' || state.phase === 'waiting' || state.phase === 'bite') {
    const bx = w * (0.28 + state.bobberNorm * 0.58);
    let by = waterTop + (waterBot - waterTop) * (0.28 + state.bobberNorm * 0.44);

    if (state.phase === 'casting') {
      const arc = Math.sin(state.castProgress * Math.PI) * 145;
      by -= arc;
    } else if (state.phase === 'waiting') {
      by += Math.sin(state.timeSec * 3.8) * 3.5;
    } else if (state.phase === 'bite') {
      by += 11 + Math.sin(state.timeSec * 28) * 4;
    }

    // Circling shadow fish underneath while waiting
    if (state.phase === 'waiting') {
      const ox = Math.cos(state.shadowPhase) * 44;
      const oy = Math.sin(state.shadowPhase) * 15;
      ctx.save();
      ctx.translate(bx + ox, by + 16 + oy);
      ctx.rotate(Math.atan2(Math.cos(state.shadowPhase) * 15, -Math.sin(state.shadowPhase) * 44));
      ctx.fillStyle = 'rgba(4, 15, 20, 0.52)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(-36, -8);
      ctx.lineTo(-36, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Line to bobber
    const slack = state.phase === 'waiting' ? 28 : state.phase === 'casting' ? -12 : 4;
    drawFishingLine(ctx, tip.tipX, tip.tipY, bx, by - 8, 20, state.timeSec, slack);

    // Ripples around bobber
    if (state.phase !== 'casting') {
      const rPhase = (state.timeSec * 0.9) % 1;
      ctx.strokeStyle = `rgba(246, 238, 219, ${(1 - rPhase) * 0.55})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(bx, by + 4, 14 + rPhase * 42, 4 + rPhase * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Classic red-and-cream float bobber
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = '#e5483a';
    ctx.beginPath();
    ctx.arc(0, -4, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath();
    ctx.arc(0, -4, 9, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#112026';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -4, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Bite telegraph "!" + splash
    if (state.phase === 'bite') {
      drawSplash(ctx, bx, by + 4, 0.85, state.timeSec, 0.85);
      ctx.save();
      ctx.fillStyle = PALETTE.gold;
      ctx.strokeStyle = '#09181f';
      ctx.lineWidth = 6;
      ctx.font = '900 46px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('!', bx, by - 28);
      ctx.fillText('!', bx, by - 28);
      ctx.restore();
    }
  }
}

function drawActiveFight(ctx, w, h, horizonY, state, tip, isPhone) {
  const fish = state.fish;
  if (!fish) return;

  const waterTop = horizonY + 34;
  const waterH = h - waterTop;
  const distNorm = Math.max(0.08, Math.min(1.0, state.distance / 100));

  let fx;
  let fy;
  let fishLen;
  let fishAngle;
  let flipX = false;

  if (state.shotMode === 'cover') {
    // Iconic cover framing: HUGE leaping Northern Pike right-of-center (>=250px native!)
    fx = w * 0.60;
    fy = h * 0.54;
    fishLen = Math.max(255, w * 0.225);
    fishAngle = -0.36;
    flipX = true; // Facing toward the angler/line on the left while leaping
  } else if (state.shotMode === 'fight') {
    // Dramatic Slatewater action shot: huge Pike surging in right third, head pulled slightly upward by line
    fx = w * 0.69;
    fy = h * 0.59;
    fishLen = Math.max(260, w * 0.23);
    fishAngle = -0.14;
    flipX = false; // Surging AWAY to the right!
  } else if (state.shotMode === 'phone') {
    // Portrait phone shot: huge gleaming Golden Carp centered in sunset water
    fx = w * 0.55;
    fy = h * 0.52;
    fishLen = Math.max(205, w * 0.55);
    fishAngle = -0.24;
    flipX = true;
  } else {
    // Dynamic live fight positioning
    const xMin = isPhone ? w * 0.28 : w * 0.34;
    const xMax = isPhone ? w * 0.78 : w * 0.80;
    const sway = Math.sin(state.timeSec * 3.1) * (state.fishState === 'diving' ? 28 : 16);
    fx = xMin + (xMax - xMin) * distNorm + sway;
    const baseWaterY = waterTop + waterH * (isPhone ? 0.36 : 0.42);
    const leapOffset = state.fishJump * (isPhone ? 58 : 76);
    fy = baseWaterY - leapOffset + (state.fishState === 'diving' ? 22 : 0);
    fishLen = isPhone
      ? Math.max(168, Math.min(220, 155 + fish.kg * 12))
      : Math.max(185, Math.min(275, 175 + fish.kg * 18));
    flipX = state.fishState !== 'running';
    fishAngle = state.fishState === 'running'
      ? -0.14
      : state.fishState === 'diving'
        ? 0.38 * (flipX ? -1 : 1)
        : -0.24 - state.fishJump * 0.2;
  }

  // Exact mouth-corner hook attachment point in world space (accounting for flipX + rotation)
  const localMouthX = (flipX ? -1 : 1) * fishLen * 0.45;
  const localMouthY = fishLen * 0.02;
  const cosA = Math.cos(fishAngle);
  const sinA = Math.sin(fishAngle);
  const mouthX = fx + localMouthX * cosA - localMouthY * sinA;
  const mouthY = fy + localMouthX * sinA + localMouthY * cosA;

  // Water surface Y directly under fish
  const surfaceY = state.shotMode === 'cover'
    ? fy + 56
    : state.shotMode === 'fight'
      ? fy + 16
      : state.shotMode === 'phone'
        ? fy + 38
        : fy + Math.max(14, state.fishJump * 52);

  // Churning wake & big splash burst behind fish
  const splashScale = state.shotMode === 'fight'
    ? 1.55
    : state.shotMode === 'cover'
      ? 1.42
      : isPhone
        ? 1.18
        : 1.2;
  drawSplash(ctx, fx - (flipX ? -18 : 42), surfaceY, Math.max(0.65, state.splashIntensity), state.timeSec, splashScale);

  // If fish faces left (toward angler), draw line behind fish then draw fish; if running right, draw fish first so line sweeps cleanly to jaw corner
  const lineSlack = state.tension < 18 ? (18 - state.tension) * 1.4 : 0;
  if (flipX) {
    drawFishingLine(ctx, tip.tipX, tip.tipY, mouthX, mouthY, state.tension, state.timeSec, lineSlack);
  }

  // Draw the HUGE recognizable fish
  ctx.save();
  ctx.translate(fx, fy);
  const tailBend = Math.sin(state.timeSec * 14) * (state.fishState === 'running' ? 0.45 : 0.22);
  drawFish(ctx, fish.speciesId, fishLen, {
    angle: fishAngle,
    flipX,
    bend: state.frozen ? 0.25 : tailBend,
    mouthOpen: 0.48,
    highlight: true,
  });
  ctx.restore();

  if (!flipX) {
    // Line pulls cleanly across the upper edge straight to the running pike's jaw corner
    drawFishingLine(ctx, tip.tipX, tip.tipY, mouthX, mouthY, state.tension, state.timeSec, -18);
  }

  // Gleaming brass hook glint right at mouth attachment
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(mouthX, mouthY, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Foreground splash plumes & spray droplets overlapping fish lower flank for kinetic impact
  drawSplash(ctx, fx + (flipX ? 34 : -48), surfaceY + 8, Math.max(0.6, state.splashIntensity * 0.92), state.timeSec + 0.4, splashScale * 0.85);

  // Telegraph ring before fish switches state in live play
  if (!state.frozen && state.telegraphTimer > 0) {
    ctx.save();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fx, fy, fishLen * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function renderScene(ctx, canvas, state) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(320, Math.floor(canvas.clientWidth));
  const h = Math.max(320, Math.floor(canvas.clientHeight));

  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  // Screen shake when tension > 90%
  if (!state.frozen && state.shakeIntensity > 0) {
    const sx = (Math.sin(state.timeSec * 73) * 7) * state.shakeIntensity;
    const sy = (Math.cos(state.timeSec * 61) * 5) * state.shakeIntensity;
    ctx.translate(sx, sy);
  }

  const isPhone = w < 640 && h > w;
  const spot = getSpot(state.spotId);
  const band = getTimeBand(state.clockMin);
  const sky = SKY_PALETTES[band.id] ?? SKY_PALETTES.morning;
  const zoomedFight = state.shotMode === 'fight' || isPhone;

  // Water occupies >=52% of desktop frame (horizon at ~42%), ~64% on portrait phone (horizon at ~34%)
  const horizonY = zoomedFight && state.shotMode === 'fight'
    ? Math.floor(h * 0.30)
    : isPhone
      ? Math.floor(h * 0.33)
      : Math.floor(h * 0.41);

  drawSky(ctx, w, h, horizonY, sky);
  drawDistantShore(ctx, w, horizonY, spot, sky);
  drawWater(ctx, w, h, horizonY, spot, sky, state.timeSec);
  drawSpotForeground(ctx, w, h, horizonY, spot, state.timeSec, isPhone);

  const isFighting = state.phase === 'fighting';
  let tip;
  if (zoomedFight) {
    // Upper-left sweeping rod for fight & portrait phone composition
    tip = drawFishingRod(ctx, -18, h * 0.14, w, h, state.tension, isFighting, true);
  } else {
    tip = drawDockAndAngler(ctx, w, h, horizonY, state.tension, isFighting, isPhone);
  }

  if (state.phase === 'fighting' || (state.phase === 'caught' && state.fish)) {
    drawActiveFight(ctx, w, h, horizonY, state, tip, isPhone);
  } else {
    drawBobberAndSweetSpot(ctx, w, h, horizonY, state, tip);
  }

  // Subtle vignette at extreme corners only (keeps water luminous)
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.36, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4, 12, 16, 0.32)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}
