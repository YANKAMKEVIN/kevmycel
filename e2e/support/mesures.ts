import type { Page } from '@playwright/test';

/** Mesures faites dans la page pour la grille de qualité : contraste des textes (alpha composé) et taille des cibles. */

export interface TexteMesure {
  /** Sélecteur lisible : balise, classes et début du texte. */
  qui: string;
  /** Pire rapport de contraste WCAG du texte contre les fonds possibles derrière lui. */
  contraste: number;
  taille: number;
}

export interface CibleMesuree {
  qui: string;
  largeur: number;
  hauteur: number;
}

/**
 * Contraste de chaque texte visible sous `racine`. Les fonds sont composés du bas vers le haut
 * (couleurs avec alpha, opacité des parents, chaque arrêt d’un dégradé compté comme un fond possible) ;
 * on garde le pire cas. Les textes d’un bouton indisponible sont mesurés comme les autres.
 */
export function mesurerTextes(page: Page, racine = 'body'): Promise<TexteMesure[]> {
  return page.evaluate((sel) => {
    type C = [number, number, number, number];
    const sonde = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const lire = (css: string): C => {
      if (!sonde) return [0, 0, 0, 0];
      sonde.clearRect(0, 0, 1, 1);
      sonde.fillStyle = '#000';
      sonde.fillStyle = css;
      sonde.fillRect(0, 0, 1, 1);
      const d = sonde.getImageData(0, 0, 1, 1).data;
      return [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0, (d[3] ?? 0) / 255];
    };
    const sur = (haut: C, bas: C): C => {
      const a = haut[3];
      return [haut[0] * a + bas[0] * (1 - a), haut[1] * a + bas[1] * (1 - a), haut[2] * a + bas[2] * (1 - a), 1];
    };
    const lum = (c: C): number => {
      const f = (v: number): number => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
    };
    const rapport = (a: C, b: C): number => {
      const [x, y] = [lum(a), lum(b)];
      return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
    };
    /** Couleurs d’un fond : sa couleur unie, puis chaque arrêt de ses dégradés. */
    const couleursFond = (st: CSSStyleDeclaration): C[][] => {
      const couches: C[][] = [];
      const uni = lire(st.backgroundColor);
      if (uni[3] > 0) couches.push([uni]);
      const image = st.backgroundImage;
      if (image.includes('gradient')) {
        // Du dernier dégradé (le plus bas) au premier (le plus haut).
        const degrades = image.split(/,\s*(?=(?:linear|radial|conic)-gradient)/).reverse();
        for (const g of degrades) {
          const arrets = (g.match(/(?:rgba?|color)\([^()]*(?:\([^()]*\)[^()]*)*\)|#[0-9a-f]{3,8}\b/gi) ?? []).map(lire);
          if (arrets.length) couches.push(arrets);
        }
      }
      return couches;
    };
    const base = document.querySelector(sel) ?? document.body;
    const resultats: { qui: string; contraste: number; taille: number }[] = [];
    const marcheur = document.createTreeWalker(base, NodeFilter.SHOW_TEXT);
    const vus = new Set<Element>();
    for (let n = marcheur.nextNode(); n; n = marcheur.nextNode()) {
      const el = n.parentElement;
      if (!el || vus.has(el) || !(n.textContent ?? '').trim()) continue;
      vus.add(el);
      const st = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || st.visibility === 'hidden' || !el.checkVisibility()) continue;
      // Titre en dégradé découpé dans le texte : la couleur du texte est celle du dégradé, pas « transparent ».
      const decoupe = st.backgroundClip === 'text' || st.getPropertyValue('-webkit-background-clip') === 'text';
      // Chaîne des ancêtres, de la racine vers l’élément.
      const chaine: Element[] = [];
      for (let p: Element | null = el; p; p = p.parentElement) chaine.unshift(p);
      let fonds: C[] = [[7, 11, 22, 1]];
      let opacite = 1;
      for (const p of chaine) {
        const sp = getComputedStyle(p);
        opacite *= Number(sp.opacity);
        if (p === el && decoupe) continue;
        for (const couche of couleursFond(sp)) {
          const suivants: C[] = [];
          for (const f of fonds) for (const c of couche) suivants.push(sur([c[0], c[1], c[2], c[3] * opacite], f));
          // On borne la combinatoire : on ne garde que le plus clair et le plus sombre.
          suivants.sort((a, b) => lum(a) - lum(b));
          fonds = suivants.length > 2 ? [suivants[0] as C, suivants[suivants.length - 1] as C] : suivants;
        }
      }
      const encres = decoupe ? (couleursFond(st).pop() ?? [lire(st.color)]) : [lire(st.color)];
      let pire = Infinity;
      for (const encre of encres) for (const f of fonds) pire = Math.min(pire, rapport(sur([encre[0], encre[1], encre[2], encre[3] * opacite], f), f));
      const classes = typeof el.className === 'string' && el.className ? `.${el.className.trim().split(/\s+/).join('.')}` : '';
      resultats.push({ qui: `${el.tagName.toLowerCase()}${classes} « ${(n.textContent ?? '').trim().slice(0, 28)} »`, contraste: Math.round(pire * 100) / 100, taille: parseFloat(st.fontSize) });
    }
    return resultats;
  }, racine);
}

/** Cibles tactiles visibles (boutons, champs) plus petites que `min` px. Une case à cocher se touche par toute sa ligne. */
export function ciblesTropPetites(page: Page, min = 44): Promise<CibleMesuree[]> {
  return page.evaluate((m) => {
    const cibles = [...document.querySelectorAll<HTMLElement>('button, input, textarea, select, a[href]')]
      .filter((el) => el.checkVisibility() && !el.closest('[inert]'))
      .map((el) => (el instanceof HTMLInputElement && el.type === 'checkbox' ? el.closest('label') ?? el : el));
    return cibles.flatMap((el) => {
      const r = el.getBoundingClientRect();
      const nom = `${el.className || el.tagName} « ${(el.textContent ?? '').trim().slice(0, 20)} »`;
      return r.width < m || r.height < m ? [{ qui: nom, largeur: Math.round(r.width), hauteur: Math.round(r.height) }] : [];
    });
  }, min);
}

/** Attend la fin des transitions et des animations d’entrée (celles qui ne tournent pas en boucle) : on mesure l’écran posé. */
export function animationsFinies(page: Page): Promise<void> {
  return page.evaluate(async () => {
    const finies = document.getAnimations()
      .filter((a) => a instanceof CSSTransition || (a instanceof CSSAnimation && a.effect?.getComputedTiming().iterations !== Infinity))
      .map((a) => a.finished.catch(() => undefined));
    await Promise.all(finies);
  });
}
