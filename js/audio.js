// Tactile Wooden & Brass Spinning-Top Arena Web Audio Engine:
// Silk Rip-Cord Tension, Bamboo Whip Launch, Heavy Brass Bell Clash, Walnut Bowl Rim Thock, Shrine Bell Chime & Taiko Ring-Out!

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export class KomaAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.muted = false;
    this.lastTick = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.90;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 14;
      comp.ratio.value = 3.5;

      comp.connect(this.master);
      this.master.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 1.2);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch {}
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.90, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  // 1. Subtle Silk Pull-Cord Tension Tick while Aiming
  playPullTick(ratio = 0.5) {
    this.ensureContext();
    const t = this.ctx.currentTime;
    if (t - this.lastTick < 0.065) return;
    this.lastTick = t;

    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(380 + ratio * 420, t);
    o.frequency.exponentialRampToValueAtTime(190, t + 0.025);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.035);
  }

  // 2. Crisp Silk Whip + Harmonic Spin-Up Launch!
  playRipLaunch(power = 0.9) {
    this.ensureContext();
    this.vibrate([16, 16, 22]);
    const ctx = this.ctx;
    const t = ctx.currentTime;

    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, t);
      bp.frequency.exponentialRampToValueAtTime(4200, t + 0.14);
      bp.Q.value = 1.8;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.28 * power, t + 0.015);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.master);
      src.start(t);
      src.stop(t + 0.20);
    }

    // Resonant hardwood-top spin hum startup
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(210, t);
    o.frequency.exponentialRampToValueAtTime(520 + power * 180, t + 0.22);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.36);
  }

  // 3. Agile Curved Dash Whoosh
  playDashWhoosh() {
    this.ensureContext();
    this.vibrate(10);
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.11);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.16);
  }

  // 4. Heavy Brass Flywheel + Hardwood Lacquer Clash!
  playBrassClash(intensity = 0.85, isSuper = false) {
    this.ensureContext();
    this.vibrate(isSuper ? [22, 16, 26] : intensity > 0.65 ? [14, 12] : 9);
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Lacquered hardwood knock
    const wood = ctx.createOscillator();
    const wg = ctx.createGain();
    wood.type = 'triangle';
    wood.frequency.setValueAtTime(420 + Math.random() * 110, t);
    wood.frequency.exponentialRampToValueAtTime(95, t + 0.055);
    wg.gain.setValueAtTime(0.001, t);
    wg.gain.linearRampToValueAtTime(0.36 * intensity, t + 0.003);
    wg.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    wood.connect(wg);
    wg.connect(this.master);
    wood.start(t);
    wood.stop(t + 0.09);

    // Metallic brass flywheel overtones (rich gong-like shimmer!)
    const partials = isSuper ? [1180, 1780, 2640, 3520] : [1320, 2140, 3190];
    partials.forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f * (0.97 + Math.random() * 0.06), t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime((0.14 / (idx + 1)) * intensity * (isSuper ? 1.45 : 1), t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0007, t + (isSuper ? 0.42 : 0.24));
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + (isSuper ? 0.45 : 0.26));
    });
  }

  // 5. Warm Hollow Turned-Walnut Bowl Rim Thock
  playRimThock(intensity = 0.6) {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(215 + Math.random() * 45, t);
    o.frequency.exponentialRampToValueAtTime(76, t + 0.07);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.24 * intensity, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + 0.10);
  }

  // 6. Golden Shrine Bell ("Suzu") Powerup Chime!
  playBellPickup() {
    this.ensureContext();
    this.vibrate([10, 14, 14]);
    const ctx = this.ctx;
    const t = ctx.currentTime;
    [79, 86, 91, 96].forEach((m, i) => {
      const st = t + i * 0.032;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(midiToFreq(m), st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.11, st + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0007, st + 0.48);
      o.connect(g);
      g.connect(this.master);
      o.start(st);
      o.stop(st + 0.50);
    });
  }

  // 7. Dramatic Taiko Boom + Brass Fanfare on RING OUT / VICTORY!
  playRingOut(isWin = true) {
    this.ensureContext();
    this.vibrate(isWin ? [24, 20, 32] : [30, 30]);
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Deep Taiko drum hit
    const drum = ctx.createOscillator();
    const dg = ctx.createGain();
    drum.type = 'sine';
    drum.frequency.setValueAtTime(140, t);
    drum.frequency.exponentialRampToValueAtTime(42, t + 0.34);
    dg.gain.setValueAtTime(0.001, t);
    dg.gain.linearRampToValueAtTime(0.46, t + 0.008);
    dg.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    drum.connect(dg);
    dg.connect(this.master);
    drum.start(t);
    drum.stop(t + 0.40);

    const chord = isWin ? [62, 69, 74, 78, 81] : [62, 65, 69, 60];
    chord.forEach((m, i) => {
      const st = t + 0.04 + i * 0.055;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(midiToFreq(m), st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.13, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, st + 0.72);
      o.connect(g);
      g.connect(this.master);
      o.start(st);
      o.stop(st + 0.76);
    });
  }

  // 8. Decelerating Wooden Clatter on Spin-Out
  playSpinOut() {
    this.ensureContext();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const st = t + i * (0.045 + i * 0.018);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(280 - i * 32, st);
      o.frequency.exponentialRampToValueAtTime(110, st + 0.035);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.16 * (1 - i * 0.18), st + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.045);
      o.connect(g);
      g.connect(this.master);
      o.start(st);
      o.stop(st + 0.05);
    }
  }
}
