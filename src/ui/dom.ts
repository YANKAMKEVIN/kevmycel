/** Petits outils DOM typés. */
type Attrs = Record<string, string | number | boolean | undefined | ((ev: Event) => void)>;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...enfants: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (k === 'class') el.className = String(v);
    else if (k === 'html') el.innerHTML = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of enfants) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

/** Met à jour un texte seulement s’il change (évite les reflows inutiles). */
export function texte(el: Element | null | undefined, t: string): void {
  if (el && el.textContent !== t) el.textContent = t;
}

export function basculer(el: Element | null | undefined, classe: string, actif: boolean): void {
  if (el && el.classList.contains(classe) !== actif) el.classList.toggle(classe, actif);
}

/**
 * Rend un bouton indisponible sans lui retirer le focus : `aria-disabled` au lieu de `disabled`.
 * Un bouton vraiment désactivé perd le focus (il retombe sur la page) : au clavier, acheter le dernier
 * exemplaire abordable renverrait sinon au tout début de la page. Les clics sont bloqués par
 * `garderBoutonsIndisponibles`, et le lecteur d’écran annonce « indisponible ».
 */
export function desactiver(el: HTMLButtonElement | null | undefined, off: boolean): void {
  if (el) attribut(el, 'aria-disabled', String(off));
}

/**
 * Un bouton indisponible (`aria-disabled`) ne reçoit aucun clic, ni à la souris, ni au doigt, ni au clavier.
 * `surRefus` est prévenu : le toucher n’agit pas, mais il ne reste pas sans réponse (on dit pourquoi).
 */
export function garderBoutonsIndisponibles(racine: Document | HTMLElement = document, surRefus?: (b: HTMLElement) => void): void {
  racine.addEventListener('click', (ev) => {
    const b = ev.target instanceof Element ? ev.target.closest<HTMLElement>('button[aria-disabled="true"]') : null;
    if (!b) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    surRefus?.(b);
  }, true);
}

/** Met à jour un attribut seulement s’il change. */
export function attribut(el: Element | null | undefined, nom: string, valeur: string): void {
  if (el && el.getAttribute(nom) !== valeur) el.setAttribute(nom, valeur);
}
