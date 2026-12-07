import { h } from './dom';
import { piedSpecimen, reseauTitre } from './hyphes';
import { dessinSpecimen } from './planche';

export interface OptionsTitre {
  /** Première visite : on ensemence ; sinon on reprend sa culture. */
  nouvelle: boolean;
  /** La copie de secours a été chargée à la place d’une sauvegarde abîmée. */
  secours: boolean;
  /** La partie vient d’une version plus récente du jeu. */
  versionFuture: boolean;
  /** `clavier` : vrai si le bouton a été activé au clavier. */
  entrer(clavier: boolean): void;
}

/** Verbe du jeu, à la place de « Jouer ». */
export const VERBE = { nouvelle: 'Ensemencer le sous-bois', retour: 'Reprendre ma culture' } as const;

const SVG = 'http://www.w3.org/2000/svg';

/**
 * Écran titre : une planche de mycologie. En haut, la feuille de papier (nom, phrase, spécimen gravé et
 * ses renvois numérotés) ; en bas, la coupe du sol, où le mycélium lumineux repart du pied du spécimen.
 * Un fil pousse jusqu’à l’étiquette « Ensemencer » dès qu’on la touche, la survole ou qu’elle a le focus.
 */
export function creerTitre(o: OptionsTitre): HTMLElement {
  const specimen = h('div', { class: 'specimen' });
  specimen.append(dessinSpecimen());
  const hyphes = document.createElementNS(SVG, 'svg');
  hyphes.setAttribute('class', 'hyphes');
  hyphes.setAttribute('aria-hidden', 'true');
  const bouton = h('button', { class: 'principal entrer', 'data-testid': 'entrer', onclick: (ev: Event) => o.entrer((ev as MouseEvent).detail === 0) }, o.nouvelle ? VERBE.nouvelle : VERBE.retour);
  const sol = h('div', { class: 'sol' }, h('div', { class: 'appel' }, bouton),
    h('div', { class: 'pied' },
      o.secours ? h('p', { class: 'alerte-sauvegarde' }, 'La dernière sauvegarde était abîmée : la copie de secours a été chargée.') : null,
      o.versionFuture ? h('p', { class: 'alerte-sauvegarde', 'data-testid': 'version-future' }, 'Ta partie vient d’une version plus récente du jeu. Recharge la page pour la retrouver : rien ne sera écrasé d’ici là.') : null));
  sol.prepend(hyphes);
  // Ni logo de studio ni mur de texte : le nom, une phrase, et une seule étiquette à toucher, sous le pouce.
  const titre = h('div', { class: 'titre', role: 'dialog', 'aria-label': 'Kevmycel' },
    h('div', { class: 'feuille' },
      h('div', { class: 'tete' },
        h('div', { class: 'logo' }, h('h1', {}, 'Kevmycel'), h('p', { class: 'soustitre' }, 'Le réseau d’en dessous')),
        h('p', { class: 'pitch' }, 'Tisse le plus grand réseau vivant du monde, jusqu’à éveiller l’Arbre-Monde.')),
      specimen),
    sol);

  /** Retisse le réseau du sol : seulement quand la mise en page change, jamais à chaque image. */
  let signature = '';
  const tisser = (): void => {
    if (!titre.isConnected) {
      observateur.disconnect();
      return;
    }
    const s = sol.getBoundingClientRect();
    const b = bouton.getBoundingClientRect();
    const d = specimen.getBoundingClientRect();
    if (s.width === 0 || s.height === 0) return;
    const pied = piedSpecimen(d);
    const origine = { x: pied.x - s.left, y: 0 };
    // L’œillet de l’étiquette, sur son bord gauche.
    const cible = { x: b.left - s.left + 16, y: b.top - s.top + b.height / 2 };
    const sig = [s.width, s.height, origine.x, cible.x, cible.y].map(Math.round).join(' ');
    if (sig === signature) return;
    signature = sig;
    hyphes.setAttribute('viewBox', `0 0 ${Math.round(s.width)} ${Math.round(s.height)}`);
    const chemins: SVGElement[] = [];
    reseauTitre(s.width, s.height, origine, cible).forEach((fil, i) => {
      const p = document.createElementNS(SVG, 'path');
      p.setAttribute('class', `hyphe ${fil.role}`);
      p.setAttribute('pathLength', '1');
      p.setAttribute('d', fil.d);
      p.style.setProperty('--i', String(i));
      chemins.push(p);
      if (fil.role === 'vers') return;
      const spore = document.createElementNS(SVG, 'circle');
      spore.setAttribute('class', 'spore');
      spore.setAttribute('cx', String(Math.round(fil.bout.x)));
      spore.setAttribute('cy', String(Math.round(fil.bout.y)));
      spore.setAttribute('r', fil.role === 'libre' ? '2.6' : '1.8');
      spore.style.setProperty('--i', String(i));
      chemins.push(spore);
    });
    hyphes.replaceChildren(...chemins);
  };
  const observateur = new ResizeObserver(tisser);
  observateur.observe(sol);
  observateur.observe(specimen);
  return titre;
}
