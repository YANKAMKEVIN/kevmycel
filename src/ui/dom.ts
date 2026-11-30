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

export function desactiver(el: HTMLButtonElement | null | undefined, off: boolean): void {
  if (el && el.disabled !== off) el.disabled = off;
}

/** Met à jour un attribut seulement s’il change. */
export function attribut(el: Element | null | undefined, nom: string, valeur: string): void {
  if (el && el.getAttribute(nom) !== valeur) el.setAttribute(nom, valeur);
}
