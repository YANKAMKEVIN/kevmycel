import { acheterProducteur, acheterToutesAmeliorations } from '../src/core/actions';
import { calculerBilan } from '../src/core/bilan';
import { NB_TIERS } from '../src/core/donnees/producteurs';
import { nouvelEtat } from '../src/core/etat';
import { pas } from '../src/core/moteur';
// Mesure : jusqu’où monte un cycle de T minutes selon le multiplicateur global (sève ×4 par niveau).
const T = Number(process.env['T'] ?? 20);
for (const L of [0, 5, 10, 20, 40, 60, 80]) {
  const e = nouvelEtat(0, 1);
  e.niveauxAmbre['seve'] = L;
  const row: string[] = [];
  for (let s = 0; s < T * 60; s++) {
    pas(e, 1);
    if (s % 2 === 0) { acheterToutesAmeliorations(e); const b = calculerBilan(e); for (let t = NB_TIERS - 1; t >= 0; t--) acheterProducteur(e, t, Infinity, b); }
    if ((s + 1) % (T * 12) === 0) row.push(Math.log10(Math.max(1, e.totalRun)).toFixed(1));
  }
  console.log(`logMult=${(L * 0.602).toFixed(1)} -> ${row.join(' ')}  ach=${e.achetes.join(',')}`);
}
