/**
 * La scène : un sous-bois de nuit en coupe. Au-dessus, la forêt et la lune ;
 * en dessous, le réseau de mycélium qui grandit à chaque achat.
 * Les couches fixes sont pré-rendues hors écran ; la boucle ne dessine que ce qui bouge.
 */
export interface EtatScene {
  /** Nombre total d’exemplaires achetés, tous étages confondus. */
  achetes: number;
  /** Étages possédés (au moins un exemplaire). */
  etages: number;
  /** 0 : nutriments, 1 : spores, 2 : ambre, 3 : graines (teinte dominante). */
  couche: number;
  effets: boolean;
  luciole: boolean;
  /** L’Arbre-Monde est éveillé : sa ramure de lumière apparaît au-dessus du sol. */
  fini: boolean;
}

interface Segment { x1: number; y1: number; x2: number; y2: number; cx: number; cy: number; prof: number; larg: number }
interface Particule { x: number; y: number; vx: number; vy: number; vie: number; max: number; taille: number; teinte: string }
interface Flotteur { x: number; y: number; t: number; texte: string }

const TEINTES = ['#5ff2c8', '#b48cff', '#ffb347', '#fff1c1'] as const;

function alea(graine: number): () => number {
  let s = graine;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export class Scene {
  private ctx: CanvasRenderingContext2D;
  private fond: HTMLCanvasElement = document.createElement('canvas');
  private l = 0;
  private hauteur = 0;
  private dpr = 1;
  private sol = 0;
  private cx = 0;
  private segments: Segment[] = [];
  private particules: Particule[] = [];
  private flotteurs: Flotteur[] = [];
  private ecrasement = 0;
  private t = 0;
  etat: EtatScene = { achetes: 0, etages: 0, couche: 0, effets: true, luciole: false, fini: false };

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D indisponible');
    this.ctx = ctx;
    new ResizeObserver(() => this.redimensionner()).observe(canvas);
    this.redimensionner();
  }

  /** Position du chapeau du grand champignon, en pixels CSS (pour placer le bouton). */
  get champignon(): { x: number; y: number; r: number } {
    const r = Math.min(this.l * 0.2, this.hauteur * 0.22, 120);
    return { x: this.cx, y: this.sol - r * 1.15, r };
  }

  redimensionner(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const mobile = Math.min(rect.width, rect.height) < 520;
    this.dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    this.l = rect.width;
    this.hauteur = rect.height;
    this.canvas.width = Math.round(this.l * this.dpr);
    this.canvas.height = Math.round(this.hauteur * this.dpr);
    this.sol = Math.round(this.hauteur * 0.5);
    this.cx = this.l / 2;
    this.genererReseau();
    this.prerendre();
  }

  private genererReseau(): void {
    const r = alea(7);
    const segs: Segment[] = [];
    const file: { x: number; y: number; a: number; prof: number; larg: number }[] = [];
    for (let i = 0; i < 5; i++) file.push({ x: this.cx + (i - 2) * 6, y: this.sol + 4, a: Math.PI / 2 + (i - 2) * 0.55, prof: 0, larg: 2.6 });
    const longueur = Math.max(this.hauteur - this.sol, 80) / 5.2;
    while (file.length && segs.length < 520) {
      const n = file.shift();
      if (!n) break;
      const len = longueur * (0.75 + r() * 0.6) * (1 - n.prof * 0.045);
      const a = n.a + (r() - 0.5) * 0.7;
      const x2 = n.x + Math.cos(a) * len * 1.35;
      const y2 = Math.min(this.hauteur - 4, n.y + Math.sin(a) * len * 0.8);
      const cx = (n.x + x2) / 2 + (r() - 0.5) * len * 0.5;
      const cy = (n.y + y2) / 2 + (r() - 0.5) * len * 0.3;
      segs.push({ x1: n.x, y1: n.y, x2, y2, cx, cy, prof: n.prof, larg: n.larg });
      if (n.prof < 9) {
        const enfants = r() < 0.55 ? 2 : 1 + (r() < 0.25 ? 2 : 0);
        for (let k = 0; k < enfants; k++) {
          let na = a + (k - (enfants - 1) / 2) * (0.5 + r() * 0.5);
          if (Math.sin(na) < -0.1) na = Math.PI - na;
          file.push({ x: x2, y: y2, a: na, prof: n.prof + 1, larg: Math.max(0.7, n.larg * 0.8) });
        }
      }
    }
    this.segments = segs;
  }

  private prerendre(): void {
    const f = this.fond;
    f.width = this.canvas.width;
    f.height = this.canvas.height;
    const c = f.getContext('2d');
    if (!c) return;
    c.scale(this.dpr, this.dpr);
    const { l, hauteur: h, sol } = this;
    const ciel = c.createLinearGradient(0, 0, 0, sol);
    ciel.addColorStop(0, '#060a1f');
    ciel.addColorStop(0.6, '#101b3d');
    ciel.addColorStop(1, '#1b2a4a');
    c.fillStyle = ciel;
    c.fillRect(0, 0, l, sol);
    const r = alea(3);
    for (let i = 0; i < 140; i++) {
      c.globalAlpha = 0.25 + r() * 0.6;
      c.fillStyle = r() < 0.15 ? '#ffe9b8' : '#cfe2ff';
      c.beginPath();
      c.arc(r() * l, r() * sol * 0.75, r() * 1.2 + 0.2, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    // Lune et halo
    const lx = l * 0.8, ly = sol * 0.25, lr = Math.min(l, h) * 0.05 + 8;
    const halo = c.createRadialGradient(lx, ly, lr * 0.5, lx, ly, lr * 5);
    halo.addColorStop(0, 'rgba(255,240,210,0.35)');
    halo.addColorStop(1, 'rgba(255,240,210,0)');
    c.fillStyle = halo;
    c.fillRect(lx - lr * 5, ly - lr * 5, lr * 10, lr * 10);
    // Croissant de lune découpé (sans disque sombre visible)
    const lune = document.createElement('canvas');
    lune.width = lune.height = Math.ceil(lr * 2 + 4);
    const lc = lune.getContext('2d');
    if (lc) {
      lc.fillStyle = '#fff3d6';
      lc.beginPath();
      lc.arc(lr + 2, lr + 2, lr, 0, Math.PI * 2);
      lc.fill();
      lc.globalCompositeOperation = 'destination-out';
      lc.beginPath();
      lc.arc(lr + 2 + lr * 0.45, lr + 2 - lr * 0.15, lr * 0.92, 0, Math.PI * 2);
      lc.fill();
      c.drawImage(lune, lx - lr - 2, ly - lr - 2);
    }
    this.arbres(c, sol, '#13223f', 0.62, 11);
    this.arbres(c, sol, '#0c1730', 0.45, 23);
    // Brume au ras du sol
    const brume = c.createLinearGradient(0, sol - 40, 0, sol + 6);
    brume.addColorStop(0, 'rgba(95,242,200,0)');
    brume.addColorStop(1, 'rgba(95,242,200,0.10)');
    c.fillStyle = brume;
    c.fillRect(0, sol - 40, l, 46);
    // Terre
    const terre = c.createLinearGradient(0, sol, 0, h);
    terre.addColorStop(0, '#1a120e');
    terre.addColorStop(0.15, '#120c0a');
    terre.addColorStop(1, '#050304');
    c.fillStyle = terre;
    c.fillRect(0, sol, l, h - sol);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = `rgba(${120 + r() * 60},${90 + r() * 40},${70 + r() * 30},${0.05 + r() * 0.1})`;
      c.beginPath();
      c.ellipse(r() * l, sol + r() * (h - sol), 1 + r() * 4, 0.6 + r() * 2, r() * 3, 0, Math.PI * 2);
      c.fill();
    }
    // Mousse et herbes sur la ligne du sol
    c.strokeStyle = '#1e3b35';
    c.lineWidth = 1.4;
    for (let x = 0; x < l; x += 3) {
      const hh = 3 + r() * 9;
      c.beginPath();
      c.moveTo(x, sol + 1);
      c.quadraticCurveTo(x + (r() - 0.5) * 4, sol - hh / 2, x + (r() - 0.5) * 6, sol - hh);
      c.stroke();
    }
    c.fillStyle = '#16302b';
    c.fillRect(0, sol - 1, l, 3);
  }

  private arbres(c: CanvasRenderingContext2D, sol: number, couleur: string, haut: number, graine: number): void {
    const r = alea(graine);
    c.fillStyle = couleur;
    let x = -20;
    while (x < this.l + 20) {
      const largeur = 26 + r() * 50;
      const hauteur = sol * haut * (0.55 + r() * 0.5);
      if (Math.abs(x - this.cx) > largeur * 0.9 || r() < 0.3) {
        // Sapin stylisé : étages de branches
        const etages = 4 + Math.floor(r() * 3);
        for (let k = 0; k < etages; k++) {
          const y = sol - (hauteur * k) / etages;
          const w = largeur * (1 - k / (etages + 0.5));
          c.beginPath();
          c.moveTo(x - w / 2, y);
          c.lineTo(x, y - hauteur / etages - 14);
          c.lineTo(x + w / 2, y);
          c.closePath();
          c.fill();
        }
      }
      x += largeur * (0.55 + r() * 0.5);
    }
  }

  pulser(texte: string): void {
    this.ecrasement = 1;
    const ch = this.champignon;
    if (this.flotteurs.length < 24) this.flotteurs.push({ x: ch.x + (Math.random() - 0.5) * ch.r, y: ch.y - ch.r * 0.6, t: 0, texte });
    if (this.etat.effets) for (let i = 0; i < 6; i++) this.emettre(ch.x + (Math.random() - 0.5) * ch.r * 1.4, ch.y, TEINTES[this.etat.couche] ?? '#5ff2c8', 1.2);
  }

  private emettre(x: number, y: number, teinte: string, force = 0.4): void {
    if (this.particules.length > 140) return;
    this.particules.push({ x, y, vx: (Math.random() - 0.5) * 30 * force, vy: -10 - Math.random() * 30 * force, vie: 0, max: 2 + Math.random() * 3, taille: 1 + Math.random() * 2, teinte });
  }

  dessiner(dt: number): void {
    this.t += dt;
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.drawImage(this.fond, 0, 0, this.l, this.hauteur);
    if (this.etat.fini) this.dessinerArbreMonde(c);
    this.dessinerReseau(c);
    this.dessinerChampignon(c, dt);
    this.dessinerParticules(c, dt);
  }

  private dessinerReseau(c: CanvasRenderingContext2D): void {
    const n = Math.min(this.segments.length, Math.floor(6 + 24 * Math.log2(1 + this.etat.achetes)));
    const teinte = TEINTES[this.etat.couche] ?? '#5ff2c8';
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = teinte;
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const s = this.segments[i];
      if (!s) break;
      const souffle = 0.55 + 0.35 * Math.sin(this.t * 1.3 + i * 0.37);
      c.globalAlpha = 0.18 * souffle + 0.12;
      c.lineWidth = s.larg * 2.6;
      this.trait(c, s);
      c.globalAlpha = 0.5 + 0.4 * souffle;
      c.lineWidth = s.larg * 0.8;
      this.trait(c, s);
    }
    // Influx lumineux qui parcourent les fils
    if (this.etat.effets) {
      c.fillStyle = '#ffffff';
      const nb = Math.min(40, Math.floor(n / 6));
      for (let k = 0; k < nb; k++) {
        const s = this.segments[(k * 37) % Math.max(1, n)];
        if (!s) continue;
        const u = (this.t * 0.6 + k * 0.173) % 1;
        const x = (1 - u) * (1 - u) * s.x1 + 2 * (1 - u) * u * s.cx + u * u * s.x2;
        const y = (1 - u) * (1 - u) * s.y1 + 2 * (1 - u) * u * s.cy + u * u * s.y2;
        c.globalAlpha = 0.8 * Math.sin(u * Math.PI);
        c.beginPath();
        c.arc(x, y, 1.6, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }

  /** Le reflet du réseau au-dessus du sol : la ramure dorée de l’Arbre-Monde. */
  private dessinerArbreMonde(c: CanvasRenderingContext2D): void {
    const k = (this.sol * 0.92) / Math.max(1, this.hauteur - this.sol);
    const y = (v: number) => this.sol - (v - this.sol) * k;
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = '#ffe3a1';
    c.lineCap = 'round';
    this.segments.forEach((s, i) => {
      c.globalAlpha = 0.12 + 0.1 * Math.sin(this.t * 0.8 + i * 0.21);
      c.lineWidth = s.larg * 2.4 + 1;
      c.beginPath();
      c.moveTo(s.x1, y(s.y1));
      c.quadraticCurveTo(s.cx, y(s.cy), s.x2, y(s.y2));
      c.stroke();
    });
    c.restore();
  }

  private trait(c: CanvasRenderingContext2D, s: Segment): void {
    c.beginPath();
    c.moveTo(s.x1, s.y1);
    c.quadraticCurveTo(s.cx, s.cy, s.x2, s.y2);
    c.stroke();
  }

  private dessinerChampignon(c: CanvasRenderingContext2D, dt: number): void {
    const { x, y, r } = this.champignon;
    this.ecrasement = Math.max(0, this.ecrasement - dt * 5);
    const ec = Math.sin(this.ecrasement * Math.PI) * 0.12;
    const respir = 1 + Math.sin(this.t * 1.6) * 0.015;
    const teinte = TEINTES[this.etat.couche] ?? '#5ff2c8';
    // Halo
    const halo = c.createRadialGradient(x, y, r * 0.2, x, y, r * 2.6);
    halo.addColorStop(0, hexA(teinte, 0.28 + ec));
    halo.addColorStop(1, hexA(teinte, 0));
    c.fillStyle = halo;
    c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    // Petits champignons du cercle des fées
    const petits = Math.min(9, this.etat.etages + Math.floor(Math.log2(1 + this.etat.achetes) / 2));
    for (let i = 0; i < petits; i++) {
      const cote = i % 2 === 0 ? -1 : 1;
      const d = r * (1.5 + Math.floor(i / 2) * 0.55);
      this.petit(c, x + cote * d, this.sol, r * (0.28 - i * 0.012), teinte, i);
    }
    // Pied
    const pw = r * 0.32;
    const pied = c.createLinearGradient(x - pw, 0, x + pw, 0);
    pied.addColorStop(0, '#b9ae98');
    pied.addColorStop(0.45, '#f3ecdc');
    pied.addColorStop(1, '#9c907c');
    c.fillStyle = pied;
    c.beginPath();
    c.moveTo(x - pw, this.sol + 2);
    c.bezierCurveTo(x - pw * 0.7, y + r * 0.6, x - pw * 0.6, y + r * 0.2, x - pw * 0.55, y);
    c.lineTo(x + pw * 0.55, y);
    c.bezierCurveTo(x + pw * 0.6, y + r * 0.2, x + pw * 0.7, y + r * 0.6, x + pw, this.sol + 2);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(40,30,50,0.25)';
    c.fillRect(x - pw * 0.6, y + r * 0.05, pw * 1.2, r * 0.12);
    // Chapeau
    const cw = r * (1 + ec) * respir;
    const chh = r * 0.78 * (1 - ec) * respir;
    const g = c.createLinearGradient(x, y - chh, x, y + r * 0.1);
    g.addColorStop(0, mix(teinte, '#ffffff', 0.35));
    g.addColorStop(0.55, teinte);
    g.addColorStop(1, mix(teinte, '#0b1030', 0.55));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - cw, y + r * 0.08);
    c.bezierCurveTo(x - cw, y - chh * 1.25, x + cw, y - chh * 1.25, x + cw, y + r * 0.08);
    c.quadraticCurveTo(x, y - r * 0.12, x - cw, y + r * 0.08);
    c.fill();
    // Points lumineux
    c.save();
    c.globalCompositeOperation = 'lighter';
    const pts = [[-0.5, -0.45, 0.11], [0.1, -0.7, 0.14], [0.55, -0.4, 0.09], [-0.15, -0.3, 0.07], [0.32, -0.12, 0.06], [-0.62, -0.1, 0.06]] as const;
    for (const [px, py, pr] of pts) {
      const b = 0.6 + 0.4 * Math.sin(this.t * 2 + px * 9);
      c.fillStyle = `rgba(255,255,255,${0.5 * b})`;
      c.beginPath();
      c.ellipse(x + px * cw, y + py * chh, pr * r, pr * r * 0.8, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  private petit(c: CanvasRenderingContext2D, x: number, sol: number, r: number, teinte: string, i: number): void {
    const b = 0.7 + 0.3 * Math.sin(this.t * 1.8 + i);
    c.fillStyle = '#d9d0bd';
    c.fillRect(x - r * 0.18, sol - r * 1.1, r * 0.36, r * 1.1);
    c.fillStyle = hexA(teinte, 0.75 * b + 0.2);
    c.beginPath();
    c.ellipse(x, sol - r * 1.1, r * 0.7, r * 0.5, 0, Math.PI, 0);
    c.fill();
  }

  private dessinerParticules(c: CanvasRenderingContext2D, dt: number): void {
    if (this.etat.effets && Math.random() < dt * 6) {
      const sous = Math.random() < 0.5;
      this.emettre(Math.random() * this.l, sous ? this.sol + Math.random() * (this.hauteur - this.sol) : this.sol - Math.random() * 30, sous ? TEINTES[this.etat.couche] ?? '#5ff2c8' : '#b48cff');
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    this.particules = this.particules.filter((p) => (p.vie += dt) < p.max);
    for (const p of this.particules) {
      p.x += (p.vx + Math.sin(this.t + p.y * 0.05) * 6) * dt;
      p.y += p.vy * dt;
      c.globalAlpha = Math.sin((p.vie / p.max) * Math.PI) * 0.8;
      c.fillStyle = p.teinte;
      c.beginPath();
      c.arc(p.x, p.y, p.taille, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    c.save();
    c.font = '700 15px Nunito, sans-serif';
    c.textAlign = 'center';
    this.flotteurs = this.flotteurs.filter((f) => (f.t += dt) < 1.2);
    for (const f of this.flotteurs) {
      c.globalAlpha = 1 - f.t / 1.2;
      c.fillStyle = '#f4fff9';
      c.shadowColor = TEINTES[this.etat.couche] ?? '#5ff2c8';
      c.shadowBlur = 8;
      c.fillText(f.texte, f.x, f.y - f.t * 50);
    }
    c.restore();
  }
}

function hexA(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
}

function mix(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
