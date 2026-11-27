/** Sons synthétisés (Web Audio) : aucune ressource à télécharger. */
const GAMME = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];

export class Son {
  private ctx: AudioContext | null = null;
  actif = true;

  private contexte(): AudioContext | null {
    if (!this.actif) return null;
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private note(freq: number, duree: number, type: OscillatorType, volume: number, retard = 0): void {
    const c = this.contexte();
    if (!c) return;
    const t = c.currentTime + retard;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + duree + 0.05);
  }

  pulsation(): void {
    const f = GAMME[Math.floor(Math.random() * 5)] ?? 330;
    this.note(f, 0.25, 'sine', 0.08);
    this.note(f * 2, 0.12, 'triangle', 0.02);
  }

  achat(): void {
    this.note(523.3, 0.12, 'triangle', 0.05);
    this.note(784, 0.18, 'sine', 0.04, 0.05);
  }

  luciole(): void {
    [659.3, 784, 987.8, 1318.5].forEach((f, i) => this.note(f, 0.3, 'sine', 0.05, i * 0.06));
  }

  prestige(): void {
    [130.8, 196, 261.6, 392, 523.3].forEach((f, i) => this.note(f, 1.4, 'sine', 0.06, i * 0.12));
  }

  succes(): void {
    this.note(784, 0.2, 'triangle', 0.04);
    this.note(1046.5, 0.35, 'sine', 0.04, 0.09);
  }
}
