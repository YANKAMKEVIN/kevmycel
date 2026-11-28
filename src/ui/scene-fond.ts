/**
 * Couches fixes de la scène : générées une seule fois par redimensionnement, jamais dans la boucle d’image.
 */
export interface Dimensions { l: number; hauteur: number; sol: number; cx: number; dpr: number }
export interface Segment { x1: number; y1: number; x2: number; y2: number; cx: number; cy: number; prof: number; larg: number }

/** Générateur congruentiel déterministe : le décor est identique d’une visite à l’autre. */
export function alea(graine: number): () => number {
  let s = graine;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Génère l’arborescence du mycélium (déterministe, recalculée seulement au redimensionnement). */
export function genererReseau(d: Dimensions): Segment[] {
  const { cx: centre, sol, hauteur } = d;
  const r = alea(7);
  const segs: Segment[] = [];
  const file: { x: number; y: number; a: number; prof: number; larg: number }[] = [];
  for (let i = 0; i < 5; i++) file.push({ x: centre + (i - 2) * 6, y: sol + 4, a: Math.PI / 2 + (i - 2) * 0.55, prof: 0, larg: 2.6 });
  const longueur = Math.max(hauteur - sol, 80) / 5.2;
  while (file.length && segs.length < 520) {
    const n = file.shift();
    if (!n) break;
    const len = longueur * (0.75 + r() * 0.6) * (1 - n.prof * 0.045);
    const a = n.a + (r() - 0.5) * 0.7;
    const x2 = n.x + Math.cos(a) * len * 1.35;
    const y2 = Math.min(hauteur - 4, n.y + Math.sin(a) * len * 0.8);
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
  return segs;
}

/** Pré-rend les couches fixes (ciel, lune, forêt, terre) dans `f`, une fois par redimensionnement. */
export function prerendreFond(f: HTMLCanvasElement, d: Dimensions): void {
  f.width = Math.round(d.l * d.dpr);
  f.height = Math.round(d.hauteur * d.dpr);
  const c = f.getContext('2d');
  if (!c) return;
  c.scale(d.dpr, d.dpr);
  const { l, hauteur: h, sol } = d;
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
  arbres(c, d, '#13223f', 0.62, 11);
  arbres(c, d, '#0c1730', 0.45, 23);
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

function arbres(c: CanvasRenderingContext2D, d: Dimensions, couleur: string, haut: number, graine: number): void {
  const { sol } = d;
  const r = alea(graine);
  c.fillStyle = couleur;
  let x = -20;
  while (x < d.l + 20) {
    const largeur = 26 + r() * 50;
    const hauteur = sol * haut * (0.55 + r() * 0.5);
    if (Math.abs(x - d.cx) > largeur * 0.9 || r() < 0.3) {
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
