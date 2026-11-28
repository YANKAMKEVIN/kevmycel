import { calculerBilan } from '../src/core/bilan';
import { automatiser, avancer, verifier } from '../src/core/moteur';
import { nouvelEtat } from '../src/core/etat';
import type { EtatJeu } from '../src/core/types';

export function etat(modif: Partial<EtatJeu> = {}): EtatJeu {
  return { ...nouvelEtat(0, 42), ...modif };
}

export class StockageMemoire {
  data = new Map<string, string>();
  getItem(k: string): string | null { return this.data.get(k) ?? null; }
  setItem(k: string, v: string): void { this.data.set(k, v); }
  removeItem(k: string): void { this.data.delete(k); }
}

/** Stockage limité en caractères, comme localStorage quand il est plein (QuotaExceededError). */
export class StockageQuota extends StockageMemoire {
  constructor(private limite: number) { super(); }
  override setItem(k: string, v: string): void {
    let total = v.length;
    for (const [cle, val] of this.data) if (cle !== k) total += val.length;
    if (total > this.limite) throw new DOMException('plein', 'QuotaExceededError');
    super.setItem(k, v);
  }
}

/**
 * Référence du rattrapage : l’absence rejouée par petits pas (0,1 s comme le jeu ouvert),
 * automates compris, à l’efficacité hors ligne et sous le même plafond.
 */
export function pasAPas(e: EtatJeu, secondes: number, pasS = 0.1): void {
  const b0 = calculerBilan(e);
  const comptees = Math.min(secondes, b0.horsLigneHeures * 3600);
  const n = Math.round(comptees / pasS);
  for (let i = 0; i < n; i++) {
    const b = calculerBilan(e);
    avancer(e, pasS * b.horsLigneEff, b);
    automatiser(e, b);
    if (i % 10 === 0) verifier(e);
  }
  verifier(e);
}
