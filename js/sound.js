/**
 * 輕量 Web Audio API 音效模組（零外部音檔依賴，支援靜音開關）
 */
const SoundFX = (() => {
  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem('pyth_sound_muted') === '1';
  } catch (e) {}

  function getCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
    const c = getCtx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      try { localStorage.setItem('pyth_sound_muted', muted ? '1' : '0'); } catch (e) {}
      return muted;
    },
    click: () => tone(520, 0.05, 'triangle', 0.05),
    hypOk: () => {
      tone(587.33, 0.1, 'sine', 0.08, 0);
      tone(880, 0.14, 'sine', 0.08, 0.08);
    },
    hypWrong: () => tone(210, 0.16, 'sawtooth', 0.05),
    correct: () => {
      tone(523.25, 0.12, 'triangle', 0.09, 0);
      tone(659.25, 0.12, 'triangle', 0.09, 0.09);
      tone(783.99, 0.2, 'triangle', 0.09, 0.18);
    },
    remedial: () => {
      tone(330, 0.15, 'sine', 0.07, 0);
      tone(277.18, 0.22, 'sine', 0.07, 0.13);
    },
    stageClear: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.22, 'triangle', 0.09, i * 0.1);
      });
    },
    laser: () => {
      const c = getCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.28);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    }
  };
})();
