export class AudioSystem {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.context = null;
    this.engine = null;
    this.engineGain = null;
    this.musicOsc = null;
    this.musicGain = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.braking = false;
  }

  async start() {
    if (!this.enabled) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!this.context) {
      this.context = new AudioContext();
      this.engine = this.context.createOscillator();
      this.engineGain = this.context.createGain();
      this.engine.type = 'sawtooth';
      this.engine.frequency.value = 65;
      this.engineGain.gain.value = 0.018;
      this.engine.connect(this.engineGain);
      this.engineGain.connect(this.context.destination);
      this.engine.start();
      this.musicOsc = this.context.createOscillator();
      this.musicGain = this.context.createGain();
      this.musicOsc.type = 'triangle';
      this.musicOsc.frequency.value = 110;
      this.musicGain.gain.value = 0.012;
      this.musicOsc.connect(this.musicGain);
      this.musicGain.connect(this.context.destination);
      this.musicOsc.start();
      const notes = [110, 164.81, 220, 164.81, 130.81, 196, 261.63, 196];
      this.musicTimer = window.setInterval(() => {
        if (!this.enabled || !this.context) return;
        const now = this.context.currentTime;
        this.musicOsc.frequency.setTargetAtTime(notes[this.musicStep++ % notes.length], now, 0.035);
        this.musicGain.gain.setTargetAtTime(0.018, now, 0.02);
        this.musicGain.gain.setTargetAtTime(0.007, now + 0.12, 0.06);
      }, 250);
    }
    if (this.context.state === 'suspended') await this.context.resume();
    this.engineGain.gain.setTargetAtTime(0.018, this.context.currentTime, 0.08);
    this.musicGain.gain.setTargetAtTime(0.012, this.context.currentTime, 0.08);
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!this.context) return;
    const now = this.context.currentTime;
    this.engineGain.gain.setTargetAtTime(enabled ? 0.018 : 0, now, 0.04);
    this.musicGain.gain.setTargetAtTime(enabled ? 0.012 : 0, now, 0.04);
  }

  updateEngine(speed, braking) {
    if (!this.context || !this.enabled) return;
    this.engine.frequency.setTargetAtTime(55 + speed * 95 + (braking ? 16 : 0), this.context.currentTime, 0.07);
    if (braking && !this.braking) this.effect(320, 0.18, 'sawtooth');
    this.braking = braking;
  }

  effect(frequency, duration = 0.14, type = 'sine') {
    if (!this.context || !this.enabled) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  crash() {
    if (!this.context || !this.enabled) return;
    this.effect(90, 0.45, 'sawtooth');
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(520, now);
    oscillator.frequency.exponentialRampToValueAtTime(85, now + 0.38);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.43);
  }
}
