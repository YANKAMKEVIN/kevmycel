import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/800.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import './styles/base.css';
import './styles/panneaux.css';
import './styles/grille.css';
import { jouer, nouvelleMemoire } from './core/bot';
import type { Stockage } from './core/sauvegarde';
import { Session } from './session';
import { h } from './ui/dom';
import { Interface } from './ui/interface';
import { initNatif } from './native/natif';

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
const stockage = stockageSur();
const session = new Session(stockage);
const ui = new Interface(racine, session);

// Écran titre
const nouvelle = session.sourceChargement === 'nouvelle';
const titre = h('div', { class: 'titre', role: 'dialog', 'aria-label': 'Kevmycel' },
  // Ni logo de studio ni mur de texte : le nom, une phrase, et un seul gros bouton sous le pouce.
  h('div', { class: 'tete' },
    h('div', { class: 'logo' }, h('h1', {}, 'Kevmycel'), h('p', { class: 'soustitre' }, 'Le réseau d’en dessous')),
    h('p', { class: 'pitch' }, 'Tisse le plus grand réseau vivant du monde, jusqu’à éveiller l’Arbre-Monde.')),
  h('div', { class: 'appel' },
    h('button', { class: 'principal entrer', 'data-testid': 'entrer', onclick: (ev: Event) => entrer((ev as MouseEvent).detail === 0) }, nouvelle ? 'Entrer dans le sous-bois' : 'Reprendre ma forêt')),
  h('div', { class: 'pied' },
    session.sourceChargement === 'secours' ? h('p', { class: 'alerte-sauvegarde' }, 'La dernière sauvegarde était abîmée : la copie de secours a été chargée.') : null,
    session.versionFuture ? h('p', { class: 'alerte-sauvegarde', 'data-testid': 'version-future' }, 'Ta partie vient d’une version plus récente du jeu. Recharge la page pour la retrouver : rien ne sera écrasé d’ici là.') : null));
racine.append(titre);
ui.titre(true);
// Au clavier, Entrée ou Espace entrent directement, sans aller chercher le bouton avec Tab.
function toucheTitre(ev: KeyboardEvent): void {
  if ((ev.key !== 'Enter' && ev.key !== ' ') || ev.target instanceof HTMLButtonElement) return;
  ev.preventDefault();
  entrer(true);
}
document.addEventListener('keydown', toucheTitre);

/** `clavier` : entré au clavier, le focus passe au champignon (sinon il resterait sur le titre qui disparaît). */
function entrer(clavier = false): void {
  if (titre.classList.contains('part')) return;
  document.removeEventListener('keydown', toucheTitre);
  titre.classList.add('part');
  ui.titre(false);
  if (clavier) ui.focusJeu();
  window.setTimeout(() => titre.remove(), 600);
  if (session.absence && session.absence.gain > 0) ui.modales.absence(session.absence, session.e);
  session.absence = null;
  if (!stockage) ui.notifier('Ce navigateur refuse la sauvegarde : ta forêt ne sera pas conservée après fermeture.', 'alerte');
}
session.surEchecSauvegarde = () => ui.notifier('Sauvegarde impossible (stockage plein ou refusé). Exporte ta partie depuis les options.', 'alerte');

// Boucle principale
let precedent = performance.now();
function boucle(t: number): void {
  const dt = Math.min(0.25, (t - precedent) / 1000);
  precedent = t;
  // Onglet caché : aucune simulation ni dessin ; le temps manquant est rattrapé par reprendre().
  if (!document.hidden) {
    session.avancer(dt);
    ui.image(dt, t);
  }
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

// Retour après une absence (onglet en arrière-plan, téléphone en veille).
// La boucle s’arrête d’elle-même (requestAnimationFrame ne tourne pas onglet caché).
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    session.cacher();
    return;
  }
  precedent = performance.now();
  const r = session.reprendre();
  if (r && r.gain > 0) ui.modales.absence(r, session.e);
});
window.addEventListener('pagehide', () => session.sauver());

// Appli Android et iOS : bouton retour (comme Échap) et passage en arrière-plan.
const titreAffiche = (): boolean => titre.isConnected && !titre.classList.contains('part');
initNatif({
  etatRetour: () => ({ titre: titreAffiche(), fenetre: ui.modales.ouverte, onglet: ui.onglet }),
  retour: (a) => {
    if (a === 'fermer') ui.modales.echap();
    else ui.ouvrir('reseau');
  },
  // L'appli passe derrière : la forêt est enregistrée tout de suite (le système peut la fermer).
  veille: (cachee) => { if (cachee) session.sauver(); },
});
// Sonde en lecture seule pour le parcours de l'appli Android (aucune action possible).
Object.assign(window, {
  __kevmycelEtat: () => ({ titre: titreAffiche(), fenetre: ui.modales.ouverte, onglet: ui.onglet, nutriments: session.e.nutriments, sauvee: !!stockage?.getItem('kevmycel.sauvegarde') }),
});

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
