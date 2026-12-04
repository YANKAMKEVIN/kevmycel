import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type Deficiency, contrast, deltaE, hex, simulate } from './support/vision';

const base = readFileSync(new URL('../src/styles/base.css', import.meta.url), 'utf8');
const panneaux = readFileSync(new URL('../src/styles/panneaux.css', import.meta.url), 'utf8');
const jeton = (nom: string) => {
  const m = base.match(new RegExp(`--${nom}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`jeton introuvable : ${nom}`);
  return hex(m[1] as string);
};
/** Les fonds d’humus : le sol en coupe et sa variante, où vivent les teintes claires. */
const HUMUS = [jeton('fond'), jeton('fond-2')];
/** Les papiers de la planche : la feuille et le papier clair des étiquettes et des fiches. */
const PAPIERS = [jeton('papier'), jeton('papier-clair')];
/** Les teintes qui portent un sens : une par couche du jeu (menthe, violet, ambre, or), et le rose des épreuves. */
const TEINTES = ['menthe', 'violet', 'ambre', 'or', 'rose'] as const;
const DALTONISMES: Deficiency[] = ['protanopie', 'deutéranopie', 'tritanopie'];

describe('palette : lisibilité', () => {
  it('la palette de la planche est celle de la direction : humus, bioluminescence, papier, violet de chapeau', () => {
    expect(jeton('fond')).toEqual(hex('#0D1A17'));
    expect(jeton('menthe')).toEqual(hex('#4FE0B5'));
    expect(jeton('papier')).toEqual(hex('#E9E2CF'));
    expect(jeton('encre-violet')).toEqual(hex('#7A4B8C'));
  });
  it('sur l’humus, textes et teintes claires tiennent 4,5:1', () => {
    for (const fond of HUMUS) {
      for (const nom of ['texte', 'doux', ...TEINTES]) {
        expect(contrast(jeton(nom), fond), `${nom} sur ${fond.join(',')}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it('sur le papier, l’encre, l’encre douce et l’encre de chaque teinte tiennent 4,5:1', () => {
    for (const papier of PAPIERS) {
      for (const nom of ['encre', 'encre-douce', ...TEINTES.map((t) => `encre-${t}`)]) {
        expect(contrast(jeton(nom), papier), `${nom} sur ${papier.join(',')}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });
  it('les étiquettes pleines restent lisibles : papier sur l’encre de chaque teinte', () => {
    for (const nom of ['encre', 'encre-violet', 'encre-ambre', 'encre-or']) expect(contrast(jeton('papier'), jeton(nom)), nom).toBeGreaterThanOrEqual(4.5);
  });
  it('ni blanc pur en fond, ni noir pur en texte', () => {
    expect(base).not.toMatch(/--fond(-2)?:\s*#fff(fff)?\b/i);
    expect(base).not.toMatch(/--texte:\s*#(000|000000|fff|ffffff)\b/i);
  });
  it('un bouton indisponible reste lisible : plus d’opacité qui éteint le texte', () => {
    for (const css of [base, panneaux]) {
      for (const regle of css.match(/[^{}]*(?:disabled|\.max|\.interdit|\.badge)[^{}]*\{[^}]*\}/g) ?? []) {
        // Seules les icônes décoratives peuvent être estompées.
        if (/\.icone|::before/.test(regle.split('{')[0] ?? '')) continue;
        expect(regle, regle).not.toMatch(/opacity:\s*0?\.\d/);
      }
    }
  });
});

describe('palette : daltonisme', () => {
  it('les teintes des couches restent distinctes dans chaque simulation (ΔE ≥ 10)', () => {
    for (const d of DALTONISMES) {
      for (let i = 0; i < TEINTES.length; i++) {
        for (let j = i + 1; j < TEINTES.length; j++) {
          const [a, b] = [TEINTES[i] as string, TEINTES[j] as string];
          expect(deltaE(simulate(jeton(a), d), simulate(jeton(b), d)), `${a} / ${b} en ${d}`).toBeGreaterThanOrEqual(10);
        }
      }
    }
  });
  it('jamais la couleur seule : pointillés pour l’indisponible, coche pour l’acquis', () => {
    expect(base).toMatch(/button:is\(:disabled, \[aria-disabled="true"\]\) \{[^}]*border-style: dashed/);
    expect(panneaux).toMatch(/\.noeud\.acquis::after \{ content: '✓'/);
    expect(panneaux).toMatch(/\.badge\.obtenu h3::before \{ content: '✓ '/);
    expect(panneaux).toMatch(/\.etage\.interdit \{ border-style: dashed/);
  });
});
