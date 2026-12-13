// Lightweight procedural WebAudio sound effects with graceful fallback if AudioContext is blocked.

export function createAudio(state) {
  let ctx = null;
  let reelAccum = 0;

  function ensureContext() {
    if (state.muted) return null;
    try {
      if (!ctx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return null;
        ctx = new AudioCtor();
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, duration, type = 'sine', gainPeak = 0.08, endFreq = freq) {
    const ac = ensureContext();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore blocked audio contexts cleanly
    }
  }

  function noiseBurst(duration, gainPeak = 0.09, cutoff = 900) {
    const ac = ensureContext();
    if (!ac) return;
    try {
      const len = Math.max(1, Math.floor(ac.sampleRate * duration));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = cutoff;
      const gain = ac.createGain();
      const now = ac.currentTime;
      gain.gain.setValueAtTime(gainPeak, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      src.start(now);
    } catch {
      // Ignore blocked audio contexts cleanly
    }
  }

  return {
    playClick() {
      tone(520, 0.05, 'triangle', 0.05, 640);
    },
    playCast() {
      tone(320, 0.22, 'sine', 0.06, 860);
      noiseBurst(0.18, 0.04, 1400);
    },
    playSplash(intensity = 0.6) {
      noiseBurst(0.24 + intensity * 0.14, 0.06 + intensity * 0.06, 700 + intensity * 400);
      tone(190, 0.18, 'sine', 0.05 * intensity, 95);
    },
    playBite() {
      tone(680, 0.09, 'triangle', 0.09, 980);
      noiseBurst(0.14, 0.07, 1100);
    },
    playHook() {
      tone(420, 0.14, 'sawtooth', 0.07, 740);
      noiseBurst(0.2, 0.08, 900);
    },
    tickReel(dt) {
      reelAccum += dt;
      if (reelAccum >= 0.085) {
        reelAccum = 0;
        tone(760, 0.028, 'square', 0.025, 620);
      }
    },
    playLand() {
      tone(440, 0.14, 'triangle', 0.08, 554);
      setTimeout(() => tone(659, 0.22, 'triangle', 0.09, 880), 90);
      noiseBurst(0.26, 0.08, 950);
    },
    playSnap() {
      noiseBurst(0.16, 0.12, 2200);
      tone(340, 0.28, 'sawtooth', 0.09, 90);
    },
    playMiss() {
      tone(300, 0.2, 'sine', 0.06, 160);
    },
    playBuy() {
      tone(587, 0.09, 'triangle', 0.07, 784);
      setTimeout(() => tone(880, 0.16, 'triangle', 0.07, 1046), 75);
    },
  };
}
