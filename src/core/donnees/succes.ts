import type { EtatJeu, Succes } from '../types';

/** Bonus de production par succès débloqué (multiplicatif cumulé). */
export const BONUS_SUCCES = 0.03;

const posseder = (tier: number, n: number) => (e: EtatJeu) => (e.achetes[tier] ?? 0) >= n;
const total = (n: number) => (e: EtatJeu) => e.totalTout >= n;

const NOMS_TIERS = ['Hyphe', 'Rhizomorphe', 'Sclérote', 'Carpophore', 'Cercle des fées', 'Bosquet symbiote', 'Racine-mère', 'Cœur sylvestre'];

export const SUCCES: readonly Succes[] = [
  { id: 'premierFil', nom: 'Premier fil', texte: 'Posséder une Hyphe.', test: posseder(0, 1) },
  ...NOMS_TIERS.slice(1).map((nom, i) => ({ id: `etage${i + 1}`, nom: `Plus profond : ${nom}`, texte: `Posséder un(e) ${nom}.`, test: posseder(i + 1, 1) })),
  ...NOMS_TIERS.map((nom, i) => ({ id: `cent${i}`, nom: `Cent ${nom.toLowerCase()}s`, texte: `Posséder 100 ${nom.toLowerCase()}s.`, test: posseder(i, 100) })),
  { id: 'mille', nom: 'Une poignée de terre', texte: 'Récolter 1 000 nutriments au total.', test: total(1e3) },
  { id: 'million', nom: 'Un sol vivant', texte: 'Récolter 1 million de nutriments.', test: total(1e6) },
  { id: 'billion', nom: 'Sous toute la colline', texte: 'Récolter 1e12 nutriments.', test: total(1e12) },
  { id: 'e30', nom: 'Sous toute la forêt', texte: 'Récolter 1e30 nutriments.', test: total(1e30) },
  { id: 'e60', nom: 'Sous tout le continent', texte: 'Récolter 1e60 nutriments.', test: total(1e60) },
  { id: 'e100', nom: 'Un gogol de vie', texte: 'Récolter 1e100 nutriments.', test: total(1e100) },
  { id: 'e200', nom: 'Au-delà des étoiles', texte: 'Récolter 1e200 nutriments.', test: total(1e200) },
  { id: 'clic100', nom: 'Main tendre', texte: 'Faire 100 pulsations.', test: (e) => e.stats.clics >= 100 },
  { id: 'clic2000', nom: 'Main de mousse', texte: 'Faire 2 000 pulsations.', test: (e) => e.stats.clics >= 2000 },
  { id: 'luciole1', nom: 'Petite lumière', texte: 'Attraper une luciole dorée.', test: (e) => e.stats.lucioles >= 1 },
  { id: 'luciole50', nom: 'Chasseur de lueurs', texte: 'Attraper 50 lucioles dorées.', test: (e) => e.stats.lucioles >= 50 },
  { id: 'spore1', nom: 'Le grand lâcher', texte: 'Sporuler pour la première fois.', test: (e) => e.sporulations >= 1 },
  { id: 'spore25', nom: 'Vents d’automne', texte: 'Sporuler 25 fois.', test: (e) => e.sporulations >= 25 },
  { id: 'talents10', nom: 'Arbre en fleur', texte: 'Posséder 10 talents.', test: (e) => e.talents.length >= 10 },
  { id: 'talentsTous', nom: 'Arbre complet', texte: 'Posséder tous les talents.', test: (e) => e.talents.length >= 21 },
  { id: 'floraison1', nom: 'Première Floraison', texte: 'Fleurir une fois.', test: (e) => e.floraisons >= 1 },
  { id: 'floraison10', nom: 'Dix printemps', texte: 'Fleurir 10 fois.', test: (e) => e.floraisons >= 10 },
  { id: 'defi1', nom: 'Endurci', texte: 'Surmonter une épreuve.', test: (e) => e.defisFinis.length >= 1 },
  { id: 'defi4', nom: 'Tenace', texte: 'Surmonter 4 épreuves.', test: (e) => e.defisFinis.length >= 4 },
  { id: 'defi8', nom: 'Indomptable', texte: 'Surmonter les 8 épreuves.', test: (e) => e.defisFinis.length >= 8 },
  { id: 'renouveau1', nom: 'Renouveau', texte: 'Renaître une fois.', test: (e) => e.renouveaux >= 1 },
  { id: 'renouveau5', nom: 'Cycle des âges', texte: 'Renaître 5 fois.', test: (e) => e.renouveaux >= 5 },
  { id: 'heure', nom: 'Une heure sous terre', texte: 'Jouer une heure.', test: (e) => e.stats.tempsJeu >= 3600 },
  { id: 'jour', nom: 'Une journée de racines', texte: 'Jouer 24 heures.', test: (e) => e.stats.tempsJeu >= 86400 },
  { id: 'eveil', nom: 'L’Arbre-Monde', texte: 'Éveiller l’Arbre-Monde.', test: (e) => e.fini },
];

export const SUCCES_PAR_ID: ReadonlyMap<string, Succes> = new Map(SUCCES.map((s) => [s.id, s]));
