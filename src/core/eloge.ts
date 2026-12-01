import { coutAmbre, talentDisponible } from './actions';
import { AMBRE } from './donnees/ambre';
import { DEFI_PAR_ID, DEFIS } from './donnees/defis';
import { ETERNELS } from './donnees/eternels';
import { TALENTS } from './donnees/talents';
import { formaterDuree } from './nombres';
import type { EtatJeu } from './types';

/** Les réussites que le jeu fête : les trois recommencements et une épreuve surmontée. */
export type GenreEloge = 'sporulation' | 'floraison' | 'renouveau' | 'epreuve';

/** Ce qui vient d’être accompli, relevé juste avant que le cycle ne reparte de zéro. */
export interface Reussite {
  genre: GenreEloge;
  /** Spores, ambre ou graines gagnées (0 pour une épreuve). */
  gain: number;
  /** Durée du cycle, de la floraison ou du renouveau qui s’achève, en secondes de jeu (0 si inconnue). */
  duree: number;
  /** Réserve de la même monnaie juste avant le gain. */
  reserve: number;
  /** Épreuve surmontée (genre « epreuve »). */
  defi?: string;
}

/** Les quatre lignes de la carte, dans l’ordre où elles arrivent : la prochaine récompense en dernier. */
export interface Eloge {
  titre: string;
  performance: string;
  gain: string;
  suite: string;
}

/** Titres de réussite : ils tournent, jamais deux fois le même d’affilée. */
export const TITRES = [
  'Le vent se lève',
  'Belle récolte',
  'La forêt te remercie',
  'Racines profondes',
  'Sous-bois en fête',
  'Le sol s’en souvient',
  'Réseau florissant',
  'Lueur dans la nuit',
] as const;

/** Nombre de réussites fêtées jusqu’ici : il fait tourner les titres. */
export function rangEloge(e: EtatJeu): number {
  return e.sporulations + e.floraisons + e.renouveaux + e.defisFinis.length;
}

export function titreEloge(rang: number): string {
  return TITRES[((Math.floor(rang) % TITRES.length) + TITRES.length) % TITRES.length] ?? TITRES[0];
}

const pluriel = (n: number, un: string, plusieurs: string): string => (n >= 2 ? plusieurs : un);
const ordinal = (n: number, feminin: boolean): string => (n === 1 ? (feminin ? '1re' : '1er') : `${n}e`);
type Format = (n: number) => string;

/** Une phrase qui nomme ce que le joueur vient de réussir. */
export function performance(r: Reussite, e: EtatJeu): string {
  const en = r.duree >= 1 ? ` en ${formaterDuree(r.duree)}` : '';
  if (r.genre === 'epreuve') {
    const nom = DEFI_PAR_ID.get(r.defi ?? '')?.nom ?? 'Épreuve';
    const n = e.defisFinis.length;
    return `${nom} surmontée : ${n} ${pluriel(n, 'épreuve', 'épreuves')} sur ${DEFIS.length}.`;
  }
  if (r.genre === 'sporulation') {
    if (e.sporulations === 1) return `Ta toute première sporulation${en}.`;
    if (r.reserve > 0 && r.gain >= r.reserve) return `Réserve de spores plus que doublée${en}.`;
    return `${ordinal(e.sporulations, true)} sporulation, bouclée${en || ' d’un souffle'}.`;
  }
  if (r.genre === 'floraison') {
    if (e.floraisons === 1) return `Ta toute première Floraison${en ? `, après ${formaterDuree(r.duree)} de pousse` : ''}.`;
    return `${ordinal(e.floraisons, true)} Floraison, menée${en || ' tambour battant'}.`;
  }
  if (e.renouveaux === 1) return `La forêt renaît pour la première fois${en ? `, après ${formaterDuree(r.duree)}` : ''}.`;
  return `${ordinal(e.renouveaux, false)} Renouveau, accompli${en || ' sans faiblir'}.`;
}

function ligneGain(r: Reussite, f: Format): string {
  if (r.genre === 'epreuve') return `Récompense acquise : ${DEFI_PAR_ID.get(r.defi ?? '')?.recompense ?? ''}`.trim();
  const n = f(r.gain);
  if (r.genre === 'sporulation') return `+${n} ${pluriel(r.gain, 'spore', 'spores')}`;
  if (r.genre === 'floraison') return `+${n} ambre`;
  return `+${n} ${pluriel(r.gain, 'graine', 'graines')} d’éternité`;
}

/** Ce qui attend le joueur juste après : toujours la dernière ligne de la carte. */
export function prochaineRecompense(r: Reussite, e: EtatJeu, f: Format): string {
  if (r.genre === 'epreuve') {
    const reste = DEFIS.length - e.defisFinis.length;
    return reste > 0
      ? `Encore ${reste} ${pluriel(reste, 'épreuve', 'épreuves')} avant de pouvoir éveiller l’Arbre-Monde.`
      : 'Toutes les épreuves sont surmontées : l’Arbre-Monde n’attend plus que tes graines.';
  }
  if (r.genre === 'sporulation') {
    const t = TALENTS.filter((x) => talentDisponible(e, x)).sort((a, b) => a.cout - b.cout)[0];
    if (!t) return 'Tout l’arbre des spores est éveillé : chaque spore gardée renforce le réseau.';
    return e.spores >= t.cout
      ? `À éveiller tout de suite dans l’arbre des spores : ${t.nom}.`
      : `Encore ${f(t.cout - e.spores)} ${pluriel(t.cout - e.spores, 'spore', 'spores')} pour éveiller ${t.nom}.`;
  }
  if (r.genre === 'floraison') {
    const epreuve = e.renouveaux === 0 ? DEFIS[e.floraisons - 1] : undefined;
    if (epreuve) return `Une nouvelle épreuve se dévoile : ${epreuve.nom}.`;
    const a = AMBRE.filter((x) => (e.niveauxAmbre[x.id] ?? 0) < x.max)
      .sort((x, y) => coutAmbre(x, e.niveauxAmbre[x.id] ?? 0) - coutAmbre(y, e.niveauxAmbre[y.id] ?? 0))[0];
    if (!a) return 'Tous les bienfaits de l’ambre sont acquis : cap sur le Renouveau.';
    const cout = coutAmbre(a, e.niveauxAmbre[a.id] ?? 0);
    return e.ambre >= cout ? `Bienfait à ta portée : ${a.nom}.` : `Encore ${f(cout - e.ambre)} ambre pour ${a.nom}.`;
  }
  const x = ETERNELS.filter((y) => !e.eternels.includes(y.id)).sort((a, b) => a.cout - b.cout)[0];
  if (!x) return 'Toutes les graines sont plantées : la forêt est éternelle.';
  return e.graines >= x.cout
    ? `À planter tout de suite : ${x.nom}.`
    : `Encore ${f(x.cout - e.graines)} ${pluriel(x.cout - e.graines, 'graine', 'graines')} pour ${x.nom}.`;
}

/**
 * Compose la carte de réussite. `e` est l’état juste après le recommencement (compteurs déjà montés),
 * `f` met les nombres en forme selon la notation du joueur.
 */
export function composerEloge(r: Reussite, e: EtatJeu, f: Format): Eloge {
  return {
    // Le rang compte la réussite qui vient d’avoir lieu : on repart de 0 pour la première.
    titre: titreEloge(rangEloge(e) - 1),
    performance: performance(r, e),
    gain: ligneGain(r, f),
    suite: prochaineRecompense(r, e, f),
  };
}
