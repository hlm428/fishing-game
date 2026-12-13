// Unified keyboard, mouse, and touch input controller.

import { startCharge, releaseCharge } from './fishing.js';
import { switchSpot, resetDay } from './state.js';

export function createInput(state, canvas, audio, uiActions) {
  const input = {
    holdReel: false,
    steerLeft: false,
    steerRight: false,
  };

  function pressAction() {
    if (state.frozen || state.overlay !== null || state.phase === 'day_end') return;
    input.holdReel = true;
    startCharge(state, audio);
  }

  function releaseAction() {
    input.holdReel = false;
    if (state.phase === 'charging') {
      releaseCharge(state, audio);
    }
  }

  window.addEventListener('keydown', (e) => {
    if (state.frozen) return;
    if (e.repeat && (e.code === 'Space' || e.key === '1' || e.key === '2' || e.key === '3' || e.key.toLowerCase() === 's' || e.key.toLowerCase() === 'l')) {
      return;
    }

    const k = e.key.toLowerCase();
    if (e.code === 'Space') {
      e.preventDefault();
      pressAction();
    } else if (k === 'a' || e.code === 'ArrowLeft') {
      input.steerLeft = true;
    } else if (k === 'd' || e.code === 'ArrowRight') {
      input.steerRight = true;
    } else if (k === '1') {
      if (switchSpot(state, 'reedwater')) audio.playClick();
    } else if (k === '2') {
      if (switchSpot(state, 'slatewater')) audio.playClick();
    } else if (k === '3') {
      if (switchSpot(state, 'willow')) audio.playClick();
    } else if (k === 's') {
      uiActions.toggleOverlay('shop');
    } else if (k === 'l') {
      uiActions.toggleOverlay('ledger');
    } else if (k === 'm') {
      uiActions.toggleMute();
    } else if (e.code === 'Escape') {
      if (state.overlay !== null) {
        state.overlay = null;
        audio.playClick();
      }
    } else if (k === 'r' && state.phase === 'day_end') {
      resetDay(state);
      audio.playClick();
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (e.code === 'Space') {
      releaseAction();
    } else if (k === 'a' || e.code === 'ArrowLeft') {
      input.steerLeft = false;
    } else if (k === 'd' || e.code === 'ArrowRight') {
      input.steerRight = false;
    }
  });

  window.addEventListener('blur', () => {
    input.holdReel = false;
    input.steerLeft = false;
    input.steerRight = false;
  });

  // Pointer press/hold directly on canvas for desktop & touch
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (state.overlay !== null || state.phase === 'day_end' || state.frozen) return;
    e.preventDefault();
    pressAction();
  });

  window.addEventListener('pointerup', () => {
    if (input.holdReel) releaseAction();
  });

  window.addEventListener('pointercancel', () => {
    input.holdReel = false;
    input.steerLeft = false;
    input.steerRight = false;
  });

  return {
    input,
    pressAction,
    releaseAction,
    setSteerLeft(down) {
      input.steerLeft = down;
    },
    setSteerRight(down) {
      input.steerRight = down;
    },
  };
}
