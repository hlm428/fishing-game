// Entry point: bootstraps state, audio, input, UI, staged shots, and animation loop.

import { createInitialState } from './state.js';
import { createAudio } from './audio.js';
import { updateFishing } from './fishing.js';
import { renderScene } from './render.js';
import { createInput } from './input.js';
import { createUI } from './ui.js';
import { parseShotParams, applyShotState } from './shots.js';

function boot() {
  const canvas = document.getElementById('lake-canvas');
  const ctx = canvas.getContext('2d');
  const { shot, seed } = parseShotParams();

  const state = createInitialState(seed ?? 101);
  const audio = createAudio(state);

  let ui = null;
  const inputController = createInput(state, canvas, audio, {
    toggleOverlay(kind) {
      ui?.toggleOverlay(kind);
    },
    toggleMute() {
      ui?.toggleMute();
    },
  });
  ui = createUI(state, audio, inputController);

  if (shot) {
    applyShotState(state, shot, seed ?? 101);
  }

  // Expose a read-only diagnostic hook without adding any debug visuals
  window.__LOWTIDE__ = {
    getState: () => state,
  };

  let lastTs = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    if (!state.frozen) {
      updateFishing(state, inputController.input, dt, audio);
    }

    renderScene(ctx, canvas, state);
    ui.sync();

    if (!state.frozen) {
      requestAnimationFrame(frame);
    }
  }

  // Render immediately on boot and re-render on viewport resize
  renderScene(ctx, canvas, state);
  ui.sync();

  window.addEventListener('resize', () => {
    renderScene(ctx, canvas, state);
    ui.sync();
  });

  if (!state.frozen) {
    requestAnimationFrame(frame);
  }
}

boot();
