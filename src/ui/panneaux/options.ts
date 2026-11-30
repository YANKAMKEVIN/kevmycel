import { nouvelEtat } from '../../core/etat';
import { formater, formaterDuree } from '../../core/nombres';
import { exporter, importer } from '../../core/sauvegarde';
import type { Automate } from '../../core/types';
import { type Contexte, type Panneau } from '../contexte';
import { basculer, h, texte } from '../dom';
import { ICONE_OPTIONS } from '../icones';

const NOMS_AUTOS: Record<Automate, string> = {
  producteurs: 'Jardinier : acheter les étages',
  ameliorations: 'Gardien : apprendre les savoirs',
  talents: 'Mémoire : éveiller les talents',
  sporulation: 'Vent porteur : sporuler',
  floraison: 'Saisons : fleurir',
};

export class PanneauOptions implements Panneau {
  id = 'options';
  titre = 'Options';
  icone = ICONE_OPTIONS;
  racine: HTMLElement;
  private stats = h('dl', { class: 'stats' });
  private autos = h('div', { class: 'autos' });
  private champsAutos = new Map<Automate, { ligne: HTMLElement; box: HTMLInputElement }>();
  private seuil: HTMLInputElement;
  private zone = h('textarea', { class: 'code', rows: 3, 'aria-label': 'Code de sauvegarde', spellcheck: 'false' });
  private retour = h('p', { class: 'retour' });
  /** Cases d’affichage et de son, resynchronisées avec l’état (import, effacement). */
  private reglages: { box: HTMLInputElement; lire: () => boolean }[] = [];

  constructor(private c: Contexte) {
    const o = () => c.s.e.options;
    const caseOpt = (label: string, lire: () => boolean, ecrire: (v: boolean) => void) => {
      const box = h('input', { type: 'checkbox' });
      box.checked = lire();
      box.addEventListener('change', () => { ecrire(box.checked); c.agir(); });
      this.reglages.push({ box, lire });
      return h('label', { class: 'option' }, box, h('span', {}, label));
    };
    for (const k of Object.keys(NOMS_AUTOS) as Automate[]) {
      const box = h('input', { type: 'checkbox', 'data-auto': k });
      box.addEventListener('change', () => { o().autos[k] = box.checked; c.agir(); });
      const ligne = h('label', { class: 'option' }, box, h('span', {}, NOMS_AUTOS[k]));
      this.champsAutos.set(k, { ligne, box });
      this.autos.append(ligne);
    }
    this.seuil = h('input', { type: 'number', min: '0', max: '1000', step: '0.5', 'aria-label': 'Seuil de sporulation automatique', value: String(o().seuilSporulation), class: 'seuil' });
    this.seuil.addEventListener('change', () => {
      // Mêmes bornes que la sauvegarde : un seuil infini ou négatif n’a pas de sens.
      const v = Number(this.seuil.value);
      o().seuilSporulation = Number.isFinite(v) ? Math.min(1000, Math.max(0, v)) : 2;
      this.seuil.value = String(o().seuilSporulation);
    });
    this.autos.append(h('label', { class: 'option seuil-ligne' }, h('span', {}, 'Sporuler quand le gain atteint '), this.seuil, h('span', {}, '× les spores en réserve')));
    this.racine = h('div', { class: 'panneau-options' },
      h('h2', {}, 'Options'),
      h('section', {}, h('h3', {}, 'Affichage et son'),
        caseOpt('Notation scientifique', () => o().notation === 'scientifique', (v) => { o().notation = v ? 'scientifique' : 'suffixes'; }),
        caseOpt('Sons', () => o().son, (v) => { o().son = v; c.son.actif = v; }),
        caseOpt('Particules et lueurs', () => o().effets, (v) => { o().effets = v; })),
      h('section', { class: 'section-autos' }, h('h3', {}, 'Automates'), this.autos),
      h('section', {}, h('h3', {}, 'Sauvegarde'),
        h('p', { class: 'astuce' }, 'Le jeu se sauvegarde tout seul toutes les 15 secondes et quand tu quittes. Une copie de secours est gardée.'),
        h('div', { class: 'boutons' },
          h('button', { class: 'secondaire', onclick: () => { texte(this.retour, c.s.sauver() ? 'Sauvegardé.' : c.s.versionFuture ? 'Une version plus récente du jeu a sauvegardé ici : recharge la page.' : 'Sauvegarde impossible sur ce navigateur.'); } }, 'Sauvegarder'),
          h('button', { class: 'secondaire', onclick: () => { this.zone.value = exporter(c.s.e); this.zone.select(); texte(this.retour, 'Code copié dans la zone ci-dessous.'); void navigator.clipboard?.writeText(this.zone.value).catch(() => undefined); } }, 'Exporter'),
          h('button', { class: 'secondaire', onclick: () => this.importer() }, 'Importer'),
          h('button', { class: 'danger', onclick: () => void this.effacer() }, 'Tout effacer')),
        this.zone, this.retour),
      h('section', {}, h('h3', {}, 'Statistiques'), this.stats),
      h('p', { class: 'credits' }, 'Kevmycel, un jeu original de Kevin Creations. Code, sons et illustrations générés pour ce jeu.'));
  }

  private importer(): void {
    const e = importer(this.zone.value);
    if (!e) {
      texte(this.retour, 'Ce code n’est pas valide.');
      return;
    }
    this.c.s.remplacer(e);
    texte(this.retour, 'Partie importée.');
    this.c.agir();
  }

  private async effacer(): Promise<void> {
    if (!(await this.c.confirmer('Tout effacer', 'Toute ta progression sera perdue pour de bon. Pense à exporter ta partie avant.', 'Effacer'))) return;
    this.c.s.remplacer(nouvelEtat());
    this.c.agir();
  }

  visible(): boolean {
    return true;
  }

  alerte(): boolean {
    return false;
  }

  maj(): void {
    const e = this.c.s.e;
    const b = this.c.s.bilan;
    for (const [k, { ligne, box }] of this.champsAutos) {
      basculer(ligne, 'cache', !b.autos.has(k));
      if (box.checked !== e.options.autos[k]) box.checked = e.options.autos[k];
    }
    for (const { box, lire } of this.reglages) if (box.checked !== lire()) box.checked = lire();
    if (document.activeElement !== this.seuil && Number(this.seuil.value) !== e.options.seuilSporulation) this.seuil.value = String(e.options.seuilSporulation);
    basculer(this.autos.querySelector('.seuil-ligne'), 'cache', !b.autos.has('sporulation'));
    basculer(this.racine.querySelector('.section-autos'), 'cache', b.autos.size === 0);
    const f = (n: number) => formater(n, e.options.notation);
    const lignes: [string, string][] = [
      ['Temps de jeu', formaterDuree(e.stats.tempsJeu)],
      ['Cycle en cours', formaterDuree(e.stats.tempsRun)],
      ['Nutriments récoltés', f(e.totalTout)],
      ['Meilleure production', `${f(e.stats.meilleurNps)}/s`],
      ['Pulsations', f(e.stats.clics)],
      ['Lucioles attrapées', f(e.stats.lucioles)],
      ['Sporulations', f(e.sporulations)],
      ['Floraisons', f(e.floraisons)],
      ['Renouveaux', f(e.renouveaux)],
      ['Absence maximale', `${b.horsLigneHeures} h à ${Math.round(b.horsLigneEff * 100)} %`],
    ];
    const sig = lignes.map((l) => l[1]).join('|');
    if (this.stats.dataset['sig'] !== sig) {
      this.stats.dataset['sig'] = sig;
      this.stats.replaceChildren(...lignes.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
    }
  }
}
