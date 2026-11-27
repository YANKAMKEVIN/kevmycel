import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/800.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './styles/base.css';
import './styles/panneaux.css';
import { jouer, nouvelleMemoire } from './core/bot';
import { rattraper } from './core/horsligne';
import type { Stockage } from './core/sauvegarde';
import { Session } from './session';
import { h } from './ui/dom';
import { Interface } from './ui/interface';

function stockageSur(): Stockage | null {
  try {
    const k = '__kevmycel_test__';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    return null;
  }
}

const racine = document.getElementById('app');
if (!racine) throw new Error('#app introuvable');
const session = new Session(stockageSur());
const ui = new Interface(racine, session);

// Écran titre
const nouvelle = session.sourceChargement === 'nouvelle';
const titre = h('div', { class: 'titre', role: 'dialog', 'aria-label': 'Kevmycel' },
  h('div', { class: 'logo' }, h('p', { class: 'surtitre' }, 'Kevin Creations présente'), h('h1', {}, 'Kevmycel'), h('p', { class: 'soustitre' }, 'Le réseau d’en dessous')),
  h('p', { class: 'pitch' }, 'Sous la forêt endormie, un fil blanc s’éveille. Tisse le plus grand réseau vivant du monde, fleuris, renais, jusqu’à éveiller l’Arbre-Monde.'),
  h('button', { class: 'principal entrer', 'data-testid': 'entrer', onclick: () => entrer() }, nouvelle ? 'Entrer dans le sous-bois' : 'Reprendre ma forêt'),
  session.sourceChargement === 'secours' ? h('p', { class: 'alerte-sauvegarde' }, 'La dernière sauvegarde était abîmée : la copie de secours a été chargée.') : null);
racine.append(titre);

function entrer(): void {
  titre.classList.add('part');
  window.setTimeout(() => titre.remove(), 600);
  if (session.absence && session.absence.gain > 0) ui.modales.absence(session.absence, session.e);
  session.absence = null;
}

// Boucle principale
let precedent = performance.now();
function boucle(t: number): void {
  const dt = Math.min(0.25, (t - precedent) / 1000);
  precedent = t;
  session.avancer(dt);
  ui.image(dt, t);
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

// Retour après une absence (onglet en arrière-plan, téléphone en veille)
let cache = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cache = Date.now();
    session.sauver();
    return;
  }
  const ecart = (Date.now() - cache) / 1000;
  precedent = performance.now();
  if (cache && ecart > 60) {
    const r = rattraper(session.e, ecart);
    session.rafraichir();
    if (r.gain > 0) ui.modales.absence(r, session.e);
  } else if (cache && ecart > 0) {
    for (let i = 0; i < Math.ceil(ecart / 5); i++) session.avancer(Math.min(5, ecart - i * 5));
  }
  cache = 0;
});
window.addEventListener('pagehide', () => session.sauver());

// Crochet de test : uniquement avec ?test dans l’adresse.
if (new URLSearchParams(location.search).has('test')) {
  const memoire = nouvelleMemoire();
  Object.assign(window, {
    __kevmycel: {
      session,
      ui,
      /** Fait jouer le bot pendant `heures` de jeu simulé. */
      bot(heures: number): void {
        jouer(session.e, heures * 3600, memoire);
        session.rafraichir();
        ui.majComplete();
        if (session.e.fini) ui.montrerFin();
      },
    },
  });
}
