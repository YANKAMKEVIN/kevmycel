import {
  acheterAmbre, acheterEternel, acheterProducteur, acheterTousTalents, acheterToutesAmeliorations, attraperLuciole, coutAmbre, pulser,
} from './actions';
import { calculerBilan } from './bilan';
import { AMBRE } from './donnees/ambre';
import { DEFIS } from './donnees/defis';
import { ETERNELS } from './donnees/eternels';
import { NB_TIERS } from './donnees/producteurs';
import { nps } from './economie';
import { pas } from './moteur';
import { entrerDefi, epreuvesDebloquees, epreuveVisible, fleurir, gainAmbre, gainGraines, gainSpores, quitterDefi, renaitre, sporuler } from './prestige';
import type { Contrainte, EtatJeu } from './types';

/**
 * Le bot joue comme une personne attentive : il clique un peu, attrape les lucioles,
 * achète ce qui est abordable et choisit ses prestiges au bon moment.
 * Il sert à régler l’équilibrage et à prouver qu’on peut finir le jeu.
 */
export interface MemoireBot {
  meilleurTauxSpores: number;
  meilleurTauxAmbre: number;
  meilleurTauxGraines: number;
  essaiDefi: { id: Contrainte; debut: number } | null;
  /** Meilleur total d’un cycle normal depuis la dernière Floraison. */
  record: number;
  /** Floraison à partir de laquelle on peut retenter chaque épreuve. */
  attenteDefi: Partial<Record<Contrainte, number>>;
}

export function nouvelleMemoire(): MemoireBot {
  return { meilleurTauxSpores: 0, meilleurTauxAmbre: 0, meilleurTauxGraines: 0, essaiDefi: null, attenteDefi: {}, record: 0 };
}

const PRIORITE_AMBRE = ['autoSpore', 'garde', 'seve', 'autoTalents', 'pollen', 'eclat', 'aube', 'veille', 'essaim'];

function acheterAmbreMalin(e: EtatJeu): void {
  let encore = true;
  while (encore) {
    encore = false;
    for (const id of PRIORITE_AMBRE) {
      const a = AMBRE.find((x) => x.id === id);
      if (!a) continue;
      const niv = e.niveauxAmbre[id] ?? 0;
      if (niv < a.max && e.ambre >= coutAmbre(a, niv) && acheterAmbre(e, id)) {
        encore = true;
        break;
      }
    }
  }
}

function gererDefis(e: EtatJeu, m: MemoireBot): void {
  if (!epreuvesDebloquees(e)) return;
  if (e.defiActif) {
    const essai = m.essaiDefi;
    if (essai && e.stats.tempsJeu - essai.debut > 1800) {
      m.attenteDefi[essai.id] = e.floraisons + e.renouveaux * 1000 + 1;
      m.essaiDefi = null;
      quitterDefi(e);
    }
    return;
  }
  m.essaiDefi = null;
  const cle = e.floraisons + e.renouveaux * 1000;
  const cible = [...DEFIS]
    .filter((d) => epreuveVisible(e, d.id) && !e.defisFinis.includes(d.id) && (m.attenteDefi[d.id] ?? 0) <= cle && m.record >= d.objectif * 1e8)
    .sort((a, b) => a.objectif - b.objectif)[0];
  // On ne tente une épreuve que juste après une sporulation, quand le cycle vient de commencer.
  if (cible && e.stats.tempsRun < 5 && e.spores > 0 && entrerDefi(e, cible.id)) {
    m.essaiDefi = { id: cible.id, debut: e.stats.tempsJeu };
  }
}

function prestiges(e: EtatJeu, m: MemoireBot): void {
  const b = calculerBilan(e);
  const gg = gainGraines(e, b);
  if (gg >= 1) {
    const taux = gg / Math.max(60, e.stats.tempsRenouveau);
    m.meilleurTauxGraines = Math.max(m.meilleurTauxGraines, taux);
    if (gg >= Math.max(1, e.graines * 1.5) || taux < m.meilleurTauxGraines * 0.7) {
      renaitre(e);
      m.record = 0;
      m.meilleurTauxGraines = 0;
      m.meilleurTauxAmbre = 0;
      m.meilleurTauxSpores = 0;
      return;
    }
  }
  if (e.defiActif) return;
  const ga = gainAmbre(e, b);
  if (ga >= 1) {
    const taux = ga / Math.max(60, e.stats.tempsFloraison);
    m.meilleurTauxAmbre = Math.max(m.meilleurTauxAmbre, taux);
    if (ga >= Math.max(1, e.ambre * 2) || taux < m.meilleurTauxAmbre * 0.7) {
      fleurir(e);
      m.record = 0;
      m.meilleurTauxAmbre = 0;
      m.meilleurTauxSpores = 0;
      return;
    }
  }
  m.record = Math.max(m.record, e.totalRun);
  const gs = gainSpores(e, b);
  if (gs >= 1) {
    const taux = gs / Math.max(30, e.stats.tempsRun);
    m.meilleurTauxSpores = Math.max(m.meilleurTauxSpores, taux);
    if (gs >= Math.max(1, e.spores * 2) || taux < m.meilleurTauxSpores * 0.6) {
      sporuler(e);
      m.meilleurTauxSpores = 0;
    }
  }
}

/** Une « décision » du bot : à appeler toutes les quelques secondes de jeu. */
export function decider(e: EtatJeu, m: MemoireBot, clics: number): void {
  const b = calculerBilan(e);
  for (let i = 0; i < clics; i++) pulser(e, b);
  if (e.luciole.visibleJusqua > e.stats.tempsJeu) attraperLuciole(e, nps(e, b), b);
  acheterToutesAmeliorations(e);
  const bb = calculerBilan(e);
  for (let t = NB_TIERS - 1; t >= 0; t--) acheterProducteur(e, t, Infinity, bb);
  acheterTousTalents(e);
  acheterAmbreMalin(e);
  for (const x of ETERNELS) acheterEternel(e, x.id);
  if (e.fini) return;
  gererDefis(e, m);
  prestiges(e, m);
}

/** Joue `secondes` de jeu, avec une décision toutes les `cadence` secondes. */
export function jouer(e: EtatJeu, secondes: number, m: MemoireBot = nouvelleMemoire(), cadence = 2): MemoireBot {
  const fin = e.stats.tempsJeu + secondes;
  let prochaine = e.stats.tempsJeu;
  while (e.stats.tempsJeu < fin && !e.fini) {
    pas(e, 1);
    if (e.stats.tempsJeu >= prochaine) {
      decider(e, m, cadence * 2);
      prochaine = e.stats.tempsJeu + cadence;
    }
  }
  return m;
}
