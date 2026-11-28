/**
 * La scène : un sous-bois de nuit en coupe. Au-dessus, la forêt et la lune ;
 * en dessous, le réseau de mycélium qui grandit à chaque achat.
 * Les couches fixes sont pré-rendues hors écran (scene-fond.ts) ; la boucle ne dessine que ce qui bouge,
 * sans allouer d’objet par image : particules recyclées, dégradés mis en cache, tableaux compactés sur place.
 */
import { couleursChapeau, teinteDe } from './scene-couleurs';
import { type Dimensions, genererReseau, prerendreFond, type Segment } from './scene-fond';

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

interface Particule { x: number; y: number; vx: number; vy: number; vie: number; max: number; taille: number; teinte: string }
interface Flotteur { x: number; y: number; t: number; texte: string }
interface Degrades { teinte: string; halo: CanvasGradient; pied: CanvasGradient }

export const MAX_PARTICULES = 140;
const MAX_FLOTTEURS = 24;
const POINTS = [[-0.5, -0.45, 0.11], [0.1, -0.7, 0.14], [0.55, -0.4, 0.09], [-0.15, -0.3, 0.07], [0.32, -0.12, 0.06], [-0.62, -0.1, 0.06]] as const;

export class Scene {
  private ctx: CanvasRenderingContext2D;
  private fond: HTMLCanvasElement = document.createElement('canvas');
  private d: Dimensions = { l: 0, hauteur: 0, sol: 0, cx: 0, dpr: 1 };
  private segments: Segment[] = [];
  /** Tracés des fils et de leur reflet (Arbre-Monde), construits au redimensionnement seulement. */
  private chemins: Path2D[] = [];
  private cheminsArbre: Path2D[] = [];
  /** Réserve de particules : les mortes sont recyclées au lieu d’être ré-allouées. */
  private particules: Particule[] = [];
  private nbParticules = 0;
  private flotteurs: Flotteur[] = [];
  private cache: Degrades | null = null;
  private chapeaux = new Map<number, CanvasGradient>();
  private ecrasement = 0;
  private t = 0;
  /** Position du chapeau du grand champignon (pixels CSS), recalculée au redimensionnement. */
  readonly champignon = { x: 0, y: 0, r: 0 };
  etat: EtatScene = { achetes: 0, etages: 0, couche: 0, effets: true, luciole: false, fini: false };

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D indisponible');
    this.ctx = ctx;
    new ResizeObserver(() => this.redimensionner()).observe(canvas);
    this.redimensionner();
  }

  /** Particules vivantes (pour les tests et le débogage). */
  get particulesVivantes(): number {
    return this.nbParticules;
  }

  redimensionner(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    const mobile = Math.min(rect.width, rect.height) < 520;
    const d = this.d;
    // Densité de pixels plafonnée : 1,5 sur téléphone, 2 ailleurs (un écran 3× coûterait 4× plus cher à remplir).
    d.dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
    d.l = rect.width;
    d.hauteur = rect.height;
    d.sol = Math.round(d.hauteur * 0.5);
    d.cx = d.l / 2;
    this.canvas.width = Math.round(d.l * d.dpr);
    this.canvas.height = Math.round(d.hauteur * d.dpr);
    const r = Math.min(d.l * 0.2, d.hauteur * 0.22, 120);
    this.champignon.x = d.cx;
    this.champignon.y = d.sol - r * 1.15;
    this.champignon.r = r;
    this.cache = null;
    this.chapeaux.clear();
    this.segments = genererReseau(d);
    this.construireChemins();
    prerendreFond(this.fond, d);
  }

  pulser(texte: string): void {
    this.ecrasement = 1;
    const ch = this.champignon;
    if (this.flotteurs.length < MAX_FLOTTEURS) this.flotteurs.push({ x: ch.x + (Math.random() - 0.5) * ch.r, y: ch.y - ch.r * 0.6, t: 0, texte });
    if (this.etat.effets) for (let i = 0; i < 6; i++) this.emettre(ch.x + (Math.random() - 0.5) * ch.r * 1.4, ch.y, teinteDe(this.etat.couche), 1.2);
  }

  private emettre(x: number, y: number, teinte: string, force = 0.4): void {
    if (this.nbParticules >= MAX_PARTICULES) return;
    let p = this.particules[this.nbParticules];
    if (!p) {
      p = { x: 0, y: 0, vx: 0, vy: 0, vie: 0, max: 0, taille: 0, teinte };
      this.particules.push(p);
    }
    this.nbParticules++;
    p.x = x;
    p.y = y;
    p.vx = (Math.random() - 0.5) * 30 * force;
    p.vy = -10 - Math.random() * 30 * force;
    p.vie = 0;
    p.max = 2 + Math.random() * 3;
    p.taille = 1 + Math.random() * 2;
    p.teinte = teinte;
  }

  dessiner(dt: number): void {
    this.t += dt;
    const c = this.ctx;
    const { l, hauteur, dpr } = this.d;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.drawImage(this.fond, 0, 0, l, hauteur);
    if (this.etat.fini) this.dessinerArbreMonde(c);
    this.dessinerReseau(c);
    this.dessinerChampignon(c, dt);
    this.dessinerParticules(c, dt);
    this.dessinerFlotteurs(c, dt);
  }

  private dessinerReseau(c: CanvasRenderingContext2D): void {
    const n = Math.min(this.segments.length, Math.floor(6 + 24 * Math.log2(1 + this.etat.achetes)));
    const teinte = teinteDe(this.etat.couche);
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = teinte;
    c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const s = this.segments[i];
      if (!s) break;
      const souffle = 0.55 + 0.35 * Math.sin(this.t * 1.3 + i * 0.37);
      c.globalAlpha = 0.18 * souffle + 0.12;
      const chemin = this.chemins[i] as Path2D;
      c.lineWidth = s.larg * 2.6;
      c.stroke(chemin);
      c.globalAlpha = 0.5 + 0.4 * souffle;
      c.lineWidth = s.larg * 0.8;
      c.stroke(chemin);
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
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = '#ffe3a1';
    c.lineCap = 'round';
    for (let i = 0; i < this.segments.length; i++) {
      const s = this.segments[i] as Segment;
      c.globalAlpha = 0.12 + 0.1 * Math.sin(this.t * 0.8 + i * 0.21);
      c.lineWidth = s.larg * 2.4 + 1;
      c.stroke(this.cheminsArbre[i] as Path2D);
    }
    c.restore();
  }

  /** Un Path2D par fil : la boucle d’image ne repasse plus les coordonnées au canvas. */
  private construireChemins(): void {
    const sol = this.d.sol;
    const k = (sol * 0.92) / Math.max(1, this.d.hauteur - sol);
    this.chemins = this.segments.map((s) => {
      const p = new Path2D();
      p.moveTo(s.x1, s.y1);
      p.quadraticCurveTo(s.cx, s.cy, s.x2, s.y2);
      return p;
    });
    this.cheminsArbre = this.segments.map((s) => {
      const p = new Path2D();
      p.moveTo(s.x1, sol - (s.y1 - sol) * k);
      p.quadraticCurveTo(s.cx, sol - (s.cy - sol) * k, s.x2, sol - (s.y2 - sol) * k);
      return p;
    });
  }

  /** Dégradés du halo et du pied : ne dépendent que de la taille et de la teinte, donc mis en cache. */
  private degrades(teinte: string): Degrades {
    if (this.cache && this.cache.teinte === teinte) return this.cache;
    const { x, y, r } = this.champignon;
    const c = this.ctx;
    const halo = c.createRadialGradient(x, y, r * 0.2, x, y, r * 2.6);
    halo.addColorStop(0, teinte);
    halo.addColorStop(1, teinte + '00');
    const pw = r * 0.32;
    const pied = c.createLinearGradient(x - pw, 0, x + pw, 0);
    pied.addColorStop(0, '#b9ae98');
    pied.addColorStop(0.45, '#f3ecdc');
    pied.addColorStop(1, '#9c907c');
    this.chapeaux.clear();
    this.cache = { teinte, halo, pied };
    return this.cache;
  }

  /** Le chapeau respire : sa hauteur varie de quelques pixels, on garde un dégradé par demi-pixel. */
  private degradeChapeau(teinte: string, chh: number): CanvasGradient {
    const cle = Math.round(chh * 2);
    let g = this.chapeaux.get(cle);
    if (!g) {
      const { x, y, r } = this.champignon;
      const h = cle / 2;
      const [clair, fonce] = couleursChapeau(teinte);
      g = this.ctx.createLinearGradient(x, y - h, x, y + r * 0.1);
      g.addColorStop(0, clair);
      g.addColorStop(0.55, teinte);
      g.addColorStop(1, fonce);
      if (this.chapeaux.size > 64) this.chapeaux.clear();
      this.chapeaux.set(cle, g);
    }
    return g;
  }

  private dessinerChampignon(c: CanvasRenderingContext2D, dt: number): void {
    const { x, y, r } = this.champignon;
    this.ecrasement = Math.max(0, this.ecrasement - dt * 5);
    const ec = Math.sin(this.ecrasement * Math.PI) * 0.12;
    const respir = 1 + Math.sin(this.t * 1.6) * 0.015;
    const teinte = teinteDe(this.etat.couche);
    const g = this.degrades(teinte);
    // Halo : dégradé opaque mis en cache, l’intensité passe par globalAlpha.
    c.globalAlpha = Math.min(1, 0.28 + ec);
    c.fillStyle = g.halo;
    c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    c.globalAlpha = 1;
    // Petits champignons du cercle des fées
    const petits = Math.min(9, this.etat.etages + Math.floor(Math.log2(1 + this.etat.achetes) / 2));
    for (let i = 0; i < petits; i++) {
      const cote = i % 2 === 0 ? -1 : 1;
      const d = r * (1.5 + Math.floor(i / 2) * 0.55);
      this.petit(c, x + cote * d, this.d.sol, r * (0.28 - i * 0.012), teinte, i);
    }
    // Pied
    const pw = r * 0.32;
    c.fillStyle = g.pied;
    c.beginPath();
    c.moveTo(x - pw, this.d.sol + 2);
    c.bezierCurveTo(x - pw * 0.7, y + r * 0.6, x - pw * 0.6, y + r * 0.2, x - pw * 0.55, y);
    c.lineTo(x + pw * 0.55, y);
    c.bezierCurveTo(x + pw * 0.6, y + r * 0.2, x + pw * 0.7, y + r * 0.6, x + pw, this.d.sol + 2);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(40,30,50,0.25)';
    c.fillRect(x - pw * 0.6, y + r * 0.05, pw * 1.2, r * 0.12);
    // Chapeau
    const cw = r * (1 + ec) * respir;
    const chh = r * 0.78 * (1 - ec) * respir;
    c.fillStyle = this.degradeChapeau(teinte, chh);
    c.beginPath();
    c.moveTo(x - cw, y + r * 0.08);
    c.bezierCurveTo(x - cw, y - chh * 1.25, x + cw, y - chh * 1.25, x + cw, y + r * 0.08);
    c.quadraticCurveTo(x, y - r * 0.12, x - cw, y + r * 0.08);
    c.fill();
    // Points lumineux
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = '#ffffff';
    for (const [px, py, pr] of POINTS) {
      c.globalAlpha = 0.5 * (0.6 + 0.4 * Math.sin(this.t * 2 + px * 9));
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
    c.fillStyle = teinte;
    c.globalAlpha = Math.min(1, 0.75 * b + 0.2);
    c.beginPath();
    c.ellipse(x, sol - r * 1.1, r * 0.7, r * 0.5, 0, Math.PI, 0);
    c.fill();
    c.globalAlpha = 1;
  }

  private dessinerParticules(c: CanvasRenderingContext2D, dt: number): void {
    const { l, hauteur, sol } = this.d;
    if (this.etat.effets && Math.random() < dt * 6) {
      const sous = Math.random() < 0.5;
      this.emettre(Math.random() * l, sous ? sol + Math.random() * (hauteur - sol) : sol - Math.random() * 30, sous ? teinteDe(this.etat.couche) : '#b48cff');
    }
    c.save();
    c.globalCompositeOperation = 'lighter';
    const ps = this.particules;
    let i = 0;
    while (i < this.nbParticules) {
      const p = ps[i] as Particule;
      p.vie += dt;
      if (p.vie >= p.max) {
        // Échange avec la dernière vivante : la morte reste dans la réserve pour être recyclée.
        const der = this.nbParticules - 1;
        ps[i] = ps[der] as Particule;
        ps[der] = p;
        this.nbParticules = der;
        continue;
      }
      p.x += (p.vx + Math.sin(this.t + p.y * 0.05) * 6) * dt;
      p.y += p.vy * dt;
      c.globalAlpha = Math.sin((p.vie / p.max) * Math.PI) * 0.8;
      c.fillStyle = p.teinte;
      c.beginPath();
      c.arc(p.x, p.y, p.taille, 0, Math.PI * 2);
      c.fill();
      i++;
    }
    c.restore();
  }

  private dessinerFlotteurs(c: CanvasRenderingContext2D, dt: number): void {
    const fl = this.flotteurs;
    let n = 0;
    for (let i = 0; i < fl.length; i++) {
      const f = fl[i] as Flotteur;
      f.t += dt;
      if (f.t < 1.2) fl[n++] = f;
    }
    fl.length = n;
    if (n === 0) return;
    c.save();
    c.font = '700 15px Nunito, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#f4fff9';
    c.shadowColor = teinteDe(this.etat.couche);
    c.shadowBlur = 8;
    for (let i = 0; i < n; i++) {
      const f = fl[i] as Flotteur;
      c.globalAlpha = 1 - f.t / 1.2;
      c.fillText(f.texte, f.x, f.y - f.t * 50);
    }
    c.restore();
  }
}
