import { attraperLuciole, pulser } from '../core/actions';
import { DEFI_PAR_ID } from '../core/donnees/defis';
import { composerEloge, type Reussite } from '../core/eloge';
import { suivreGuide } from '../core/guide';
import { SUCCES_PAR_ID } from '../core/donnees/succes';
import { formater } from '../core/nombres';
import type { Evenement } from '../core/moteur';
import type { Session } from '../session';
import type { Contexte, Panneau } from './contexte';
import { basculer, garderBoutonsIndisponibles, h, texte } from './dom';
import { CarteEloge } from './eloge';
import { Guide } from './guide';
import { ICONE_AMBRE, ICONE_GRAINE, ICONE_LUCIOLE, ICONE_NUTRIMENT, ICONE_SPORE } from './icones';
import { Modales } from './modales';
import { filOnglet } from './planche';
import { PanneauEpreuves } from './panneaux/epreuves';
import { PanneauFloraison } from './panneaux/floraison';
import { PanneauOptions } from './panneaux/options';
import { PanneauRenouveau } from './panneaux/renouveau';
import { PanneauReseau } from './panneaux/reseau';
import { PanneauSavoirs } from './panneaux/savoirs';
import { PanneauSpores } from './panneaux/spores';
import { PanneauSucces } from './panneaux/succes';
import { Scene } from './scene';
import { Son } from './son';

const MESSAGES_LUCIOLE = { production: 'Luciole dorée : production ×7 !', clic: 'Luciole dorée : pulsations ×50 !', recolte: 'Luciole dorée : récolte de' } as const;

/** L’interface complète : en-tête, scène, onglets, panneaux, notifications. */
export class Interface {
  readonly son = new Son();
  readonly modales: Modales;
  private scene: Scene;
  private panneaux: Panneau[];
  private onglets = new Map<string, HTMLButtonElement>();
  private actif = 'reseau';
  private contenu = h('div', { class: 'contenu' });
  private toasts = h('div', { class: 'toasts', 'aria-live': 'polite' });
  private val = h('span', { class: 'valeur', 'data-testid': 'nutriments' });
  private npsEl = h('span', { class: 'nps' });
  private puces = new Map<string, { el: HTMLElement; val: HTMLElement }>();
  private luciole: HTMLButtonElement;
  private champignon: HTMLButtonElement;
  private posChampignon = { x: -1, y: -1, r: -1 };
  private bandeau = h('div', { class: 'bandeau cache' });
  private bonus = h('div', { class: 'bonus cache' });
  private app: HTMLElement;
  /** En-tête et jeu : rendus inertes (ni focus, ni clic, ni lecteur d’écran) derrière le titre ou une fenêtre. */
  private fond: HTMLElement[];
  private titreAffiche = false;
  private dernierMaj = 0;
  private guide: Guide;
  private eloge: CarteEloge;
  private dernierRefus = { message: '', quand: -1e9 };

  constructor(racine: HTMLElement, private s: Session) {
    this.son.actif = s.e.options.son;
    const ctx: Contexte = {
      s, son: this.son,
      notifier: (m, g) => this.notifier(m, g),
      confirmer: (t, x, o) => this.modales.confirmer(t, x, o),
      feter: (r) => this.feter(r),
      agir: () => { s.rafraichir(); this.majComplete(); },
    };
    this.panneaux = [
      new PanneauReseau(ctx), new PanneauSavoirs(ctx), new PanneauSpores(ctx), new PanneauFloraison(ctx),
      new PanneauEpreuves(ctx), new PanneauRenouveau(ctx, () => this.montrerFin()), new PanneauSucces(ctx), new PanneauOptions(ctx),
    ];
    const canvas = h('canvas', { class: 'toile', 'aria-hidden': 'true' });
    this.champignon = h('button', { class: 'champignon', 'aria-label': 'Pulser : récolter des nutriments', 'data-testid': 'champignon', onpointerdown: (ev: Event) => { ev.preventDefault(); this.pulser(); }, onkeydown: (ev: Event) => this.toucheChampignon(ev as KeyboardEvent) });
    this.luciole = h('button', { class: 'luciole cache', 'aria-label': 'Attraper la luciole dorée', 'data-testid': 'luciole', html: ICONE_LUCIOLE, onclick: () => this.attraper() });
    const sceneEl = h('section', { class: 'scene' }, canvas, this.champignon, this.luciole, this.bonus, this.bandeau);
    const nav = h('nav', { class: 'onglets', 'aria-label': 'Sections' });
    for (const p of this.panneaux) {
      const b = h('button', { class: 'onglet', 'data-onglet': p.id, onclick: () => this.ouvrir(p.id) }, h('span', { class: 'ic', html: p.icone }), h('span', { class: 'lib' }, p.titre));
      b.prepend(filOnglet());
      this.onglets.set(p.id, b);
      nav.append(b);
    }
    const entete = h('header', { class: 'barre' },
      h('div', { class: 'ressource principale' }, h('span', { class: 'ic', html: ICONE_NUTRIMENT }), h('div', {}, this.val, this.npsEl)),
      this.puce('spores', ICONE_SPORE, 'Spores'), this.puce('ambre', ICONE_AMBRE, 'Ambre'), this.puce('graines', ICONE_GRAINE, 'Graines'));
    const jeu = h('main', { class: 'jeu' }, sceneEl, h('section', { class: 'panneau' }, nav, this.contenu));
    this.fond = [entete, jeu];
    this.app = h('div', { class: 'app' }, entete, jeu, this.toasts);
    racine.append(this.app);
    garderBoutonsIndisponibles(document, (b) => this.refuser(b));
    this.guide = new Guide(this.app);
    this.eloge = new CarteEloge(sceneEl);
    this.modales = new Modales(this.app, () => this.majInerte());
    this.scene = new Scene(canvas);
    s.ecouter((ev) => this.evenement(ev));
    this.ouvrir('reseau');
    this.majComplete();
  }

  private puce(id: string, icone: string, nom: string): HTMLElement {
    const val = h('span', { class: 'valeur' });
    const el = h('div', { class: `ressource puce ${id} cache`, title: nom }, h('span', { class: 'ic', html: icone }), val);
    this.puces.set(id, { el, val });
    return el;
  }

  /** Écran titre affiché ou non : tant qu’il l’est, le jeu derrière n’est ni atteignable au clavier ni lu. */
  titre(affiche: boolean): void {
    this.titreAffiche = affiche;
    this.majInerte();
    this.majGuide();
  }

  /** Donne le focus au grand champignon, première action du jeu. */
  focusJeu(): void {
    this.champignon.focus();
  }

  private majInerte(): void {
    const inerte = this.titreAffiche || this.modales.ouverte;
    for (const el of this.fond) if (el.inert !== inerte) el.inert = inerte;
  }

  /** Onglet affiché. */
  get onglet(): string {
    return this.actif;
  }

  ouvrir(id: string): void {
    const p = this.panneaux.find((x) => x.id === id);
    if (!p) return;
    this.actif = id;
    this.contenu.replaceChildren(p.racine);
    this.contenu.scrollTop = 0;
    for (const [k, b] of this.onglets) {
      basculer(b, 'actif', k === id);
      b.setAttribute('aria-current', k === id ? 'page' : 'false');
    }
    p.maj();
  }

  /**
   * Entrée ou Espace pulsent une fois par appui : la répétition automatique d’une touche
   * maintenue (une trentaine par seconde) ferait sinon un clic automatique au clavier.
   */
  private toucheChampignon(ev: KeyboardEvent): void {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    if (!ev.repeat) this.pulser();
  }

  private pulser(): void {
    const g = pulser(this.s.e, this.s.bilan);
    if (g <= 0) return;
    this.scene.pulser(`+${formater(g, this.s.e.options.notation)}`);
    this.son.pulsation();
  }

  private attraper(): void {
    const r = attraperLuciole(this.s.e, this.s.nps, this.s.bilan);
    if (!r) return;
    this.son.luciole();
    this.notifier(r.type === 'recolte' ? `${MESSAGES_LUCIOLE.recolte} ${formater(r.valeur, this.s.e.options.notation)} nutriments !` : MESSAGES_LUCIOLE[r.type], 'succes');
    this.s.rafraichir();
    this.majComplete();
  }

  notifier(message: string, genre: 'info' | 'succes' | 'prestige' | 'alerte' = 'info'): void {
    const t = h('div', { class: `toast ${genre}` }, message);
    this.toasts.append(t);
    while (this.toasts.children.length > 4) this.toasts.firstElementChild?.remove();
    window.setTimeout(() => t.classList.add('part'), 3200);
    window.setTimeout(() => t.remove(), 3800);
  }

  /** Réussite fêtée sur la scène : la carte n’arrête pas le jeu. */
  private feter(r: Reussite): void {
    const e = this.s.e;
    this.eloge.montrer(composerEloge(r, e, (n) => formater(n, e.options.notation)), r.genre);
    this.son.prestige();
  }

  /** Toucher sur un bouton indisponible : il tressaille et le jeu dit ce qu’il manque (jamais de toucher sans réponse). */
  private refuser(b: HTMLElement): void {
    b.classList.remove('refus');
    void b.offsetWidth;
    b.classList.add('refus');
    const message = this.panneaux.find((p) => p.id === this.actif && p.racine.contains(b))?.refus?.(b) ?? null;
    const quand = performance.now();
    // Le même refus répété ne remplit pas l’écran de messages.
    if (!message || (message === this.dernierRefus.message && quand - this.dernierRefus.quand < 2500)) return;
    this.dernierRefus.message = message;
    this.dernierRefus.quand = quand;
    this.notifier(message);
  }

  /** Premier geste guidé : la main désigne le champignon, puis la première Hyphe, et ne revient plus. */
  private majGuide(): void {
    const e = this.s.e;
    if (e.guideFait && !this.guide.actif) return;
    const etape = suivreGuide(e, this.s.bilan);
    const montre = this.titreAffiche || this.modales.ouverte ? null : etape;
    this.guide.maj(montre, montre === 'champignon' ? this.champignon : montre === 'hyphe' ? this.contenu.querySelector<HTMLElement>('[data-testid=acheter-0]') : null);
  }

  private evenement(ev: Evenement): void {
    if (ev.type === 'succes') {
      this.notifier(`Succès : ${SUCCES_PAR_ID.get(ev.id)?.nom ?? ''}`, 'succes');
      this.son.succes();
    } else if (ev.type === 'defi') {
      this.feter({ genre: 'epreuve', gain: 0, duree: 0, reserve: 0, defi: ev.id });
    } else if (ev.type === 'luciole') {
      this.placerLuciole();
    }
  }

  private placerLuciole(): void {
    const x = 12 + Math.random() * 70;
    const y = 10 + Math.random() * 40;
    this.luciole.style.left = `${x}%`;
    this.luciole.style.top = `${y}%`;
  }

  montrerFin(): void {
    this.modales.fin(this.s.e, () => this.ouvrir('reseau'));
  }

  /** Appelé à chaque image. Le texte n’est rafraîchi que 8 fois par seconde. */
  image(dt: number, maintenant: number): void {
    const e = this.s.e;
    const couche = e.renouveaux > 0 ? 3 : e.floraisons > 0 ? 2 : e.sporulations > 0 ? 1 : 0;
    // Mise à jour sur place : aucune allocation par image.
    const et = this.scene.etat;
    let achetes = 0;
    let etages = 0;
    for (const n of e.achetes) {
      achetes += n;
      if (n > 0) etages++;
    }
    et.achetes = achetes;
    et.etages = etages;
    et.couche = couche;
    et.effets = e.options.effets;
    et.luciole = e.luciole.visibleJusqua > e.stats.tempsJeu;
    et.fini = e.fini;
    this.scene.dessiner(dt);
    // Le bouton ne bouge qu’au redimensionnement : on n’écrit le style que s’il a changé.
    const ch = this.scene.champignon;
    if (ch.x !== this.posChampignon.x || ch.y !== this.posChampignon.y || ch.r !== this.posChampignon.r) {
      Object.assign(this.posChampignon, ch);
      this.champignon.style.cssText = `left:${ch.x - ch.r}px;top:${ch.y - ch.r * 0.9}px;width:${ch.r * 2}px;height:${ch.r * 2}px`;
    }
    if (maintenant - this.dernierMaj > 125) {
      this.dernierMaj = maintenant;
      this.majLegere();
    }
  }

  private majLegere(): void {
    const e = this.s.e;
    const f = (n: number) => formater(n, e.options.notation);
    texte(this.val, f(e.nutriments));
    texte(this.npsEl, `${f(this.s.nps)} /s`);
    const vals: Record<string, [number, boolean]> = {
      spores: [e.spores, e.sporulations > 0 || e.spores > 0 || e.floraisons > 0 || e.renouveaux > 0],
      ambre: [e.ambre, e.floraisons > 0 || e.renouveaux > 0],
      graines: [e.graines, e.renouveaux > 0 || e.graines > 0],
    };
    for (const [k, [v, vis]] of Object.entries(vals)) {
      const p = this.puces.get(k);
      if (!p) continue;
      basculer(p.el, 'cache', !vis);
      texte(p.val, f(v));
    }
    basculer(this.app, 'couche-1', e.sporulations > 0 && e.floraisons === 0 && e.renouveaux === 0);
    basculer(this.app, 'couche-2', e.floraisons > 0 && e.renouveaux === 0);
    basculer(this.app, 'couche-3', e.renouveaux > 0);
    const visible = e.luciole.visibleJusqua > e.stats.tempsJeu;
    basculer(this.luciole, 'cache', !visible);
    const bonus = e.luciole.bonus;
    const actif = bonus && bonus.jusqua > e.stats.tempsJeu;
    basculer(this.bonus, 'cache', !actif);
    if (actif) texte(this.bonus, `${bonus.type === 'production' ? 'Production' : 'Pulsations'} ×${bonus.x} · ${Math.ceil(bonus.jusqua - e.stats.tempsJeu)} s`);
    const defi = e.defiActif ? DEFI_PAR_ID.get(e.defiActif) : undefined;
    basculer(this.bandeau, 'cache', !defi);
    if (defi) texte(this.bandeau, `Épreuve : ${defi.nom} · ${f(e.totalRun)} / ${f(defi.objectif)}`);
    for (const p of this.panneaux) {
      const b = this.onglets.get(p.id);
      basculer(b, 'cache', !p.visible());
      basculer(b, 'alerte', p.id !== this.actif && p.alerte());
    }
    this.panneaux.find((p) => p.id === this.actif)?.maj();
    this.majGuide();
  }

  majComplete(): void {
    // Après un import ou un effacement, l’état peut changer de réglage de son.
    this.son.actif = this.s.e.options.son;
    this.majLegere();
  }
}
