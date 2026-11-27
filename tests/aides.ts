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
