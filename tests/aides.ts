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
