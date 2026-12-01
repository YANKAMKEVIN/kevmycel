/** Types partagés du moteur. Aucune dépendance au DOM. */

export type Effet =
  | { type: 'multTier'; tier: number; x: number }
  | { type: 'multTous'; x: number }
  | { type: 'clic'; part: number }
  | { type: 'clicMult'; x: number }
  | { type: 'palier'; plus: number }
  | { type: 'synergie'; tier: number; source: number; parUnite: number }
  | { type: 'croissance'; tier: number; x: number }
  | { type: 'luciole'; frequence: number; puissance: number }
  | { type: 'spores'; x: number }
  | { type: 'sporeBonus'; plus: number }
  | { type: 'ambre'; x: number }
  | { type: 'horsLigne'; heures: number; efficacite: number }
  | { type: 'depart'; nutriments: number }
  | { type: 'auto'; quoi: Automate }
  | { type: 'temps'; parHeureMax: number }
  | { type: 'graines'; x: number }
  | { type: 'garderAmeliorations' }
  | { type: 'garderTalents' }
  | { type: 'exposant'; plus: number }
  | { type: 'eveil' };

export type Automate = 'producteurs' | 'ameliorations' | 'sporulation' | 'talents' | 'floraison';

export interface Producteur {
  id: string;
  nom: string;
  lore: string;
  cout: number;
  croissance: number;
  taux: number;
}

export interface Amelioration {
  id: string;
  nom: string;
  texte: string;
  cout: number;
  effets: Effet[];
  /** Condition d'apparition : nombre possédé d'un palier. */
  requiert?: { tier: number; nombre: number };
}

export interface Talent {
  id: string;
  nom: string;
  texte: string;
  cout: number;
  effets: Effet[];
  parents: string[];
  col: number;
  ligne: number;
}

export interface AmeliorationAmbre {
  id: string;
  nom: string;
  texte: string;
  cout: number;
  /** Raison du coût par niveau. 0 = achat unique. */
  raison: number;
  max: number;
  effetsParNiveau: Effet[];
}

export interface Eternel {
  id: string;
  nom: string;
  texte: string;
  cout: number;
  effets: Effet[];
  requiertDefis?: number;
}

export type Contrainte =
  | 'secheresse'
  | 'monoculture'
  | 'hiver'
  | 'parasite'
  | 'racinesNues'
  | 'brouillard'
  | 'nuit'
  | 'grandeSecheresse';

export interface Defi {
  id: Contrainte;
  nom: string;
  texte: string;
  objectif: number;
  recompense: string;
  effets: Effet[];
}

export interface Succes {
  id: string;
  nom: string;
  texte: string;
  test: (e: EtatJeu) => boolean;
}

export interface Luciole {
  /** Temps de jeu (s) où la prochaine luciole apparaît. */
  prochaine: number;
  /** Temps de jeu (s) où la luciole visible disparaît ; 0 si aucune. */
  visibleJusqua: number;
  /** Bonus actif. */
  bonus: { type: 'production' | 'clic'; x: number; jusqua: number } | null;
}

export interface Stats {
  tempsJeu: number;
  tempsRun: number;
  tempsFloraison: number;
  tempsRenouveau: number;
  clics: number;
  lucioles: number;
  meilleurNps: number;
  /** Instants (temps de jeu) des grandes étapes, pour l'écran de fin. */
  jalons: Record<string, number>;
}

export interface Options {
  notation: 'suffixes' | 'scientifique';
  son: boolean;
  effets: boolean;
  achatMode: 1 | 10 | 'max';
  autos: Record<Automate, boolean>;
  seuilSporulation: number;
}

export interface EtatJeu {
  version: number;
  graine: number;
  nutriments: number;
  totalRun: number;
  totalFloraison: number;
  totalRenouveau: number;
  totalTout: number;
  achetes: number[];
  quantites: number[];
  ameliorations: string[];
  spores: number;
  sporesRun: number;
  sporulations: number;
  talents: string[];
  ambre: number;
  floraisons: number;
  niveauxAmbre: Record<string, number>;
  graines: number;
  renouveaux: number;
  eternels: string[];
  defiActif: Contrainte | null;
  defisFinis: Contrainte[];
  succes: string[];
  luciole: Luciole;
  stats: Stats;
  options: Options;
  horodatage: number;
  fini: boolean;
  /** Premier geste guidé (main fantôme) terminé : il ne revient plus. */
  guideFait: boolean;
}
