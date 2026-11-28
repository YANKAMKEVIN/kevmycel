/** Teintes de la scène, une par couche de progression (menthe, violet, ambre, or). */
export const TEINTES = ['#5ff2c8', '#b48cff', '#ffb347', '#fff1c1'] as const;

export function teinteDe(couche: number): string {
  return TEINTES[couche] ?? TEINTES[0];
}

/** Mélange deux couleurs #rrggbb. */
export function mix(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

const chapeaux = new Map<string, readonly [string, string]>();

/** Couleurs claire et foncée du chapeau pour une teinte (calculées une fois par teinte). */
export function couleursChapeau(teinte: string): readonly [string, string] {
  let c = chapeaux.get(teinte);
  if (!c) {
    c = [mix(teinte, '#ffffff', 0.35), mix(teinte, '#0b1030', 0.55)] as const;
    chapeaux.set(teinte, c);
  }
  return c;
}
