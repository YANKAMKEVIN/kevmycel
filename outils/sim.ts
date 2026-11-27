import { jouer, nouvelleMemoire } from '../src/core/bot';
import { nouvelEtat } from '../src/core/etat';
import { formater, formaterDuree } from '../src/core/nombres';
import { calculerBilan } from '../src/core/bilan';
import { nps } from '../src/core/economie';

const e = nouvelEtat(0, 12345);
const m = nouvelleMemoire();
const H = Number(process.env['H'] ?? 60);
const Q = Number(process.env['Q'] ?? 4);
const t0 = Date.now();
for (let h = 0; h < H * 4 && !e.fini; h++) {
  jouer(e, 900, m);
  if (h % Q === Q - 1 || e.fini) {
    const b = calculerBilan(e);
    console.log(`${formaterDuree(e.stats.tempsJeu)} nps=${formater(nps(e, b))} run=${formater(e.totalRun)} sp=${formater(e.spores)}/${e.sporulations} am=${formater(e.ambre)}/${e.floraisons} gr=${e.graines}/${e.renouveaux} defis=${e.defisFinis.length} tal=${e.talents.length} ach=${e.achetes.join(',')} defi=${e.defiActif}`);
  }
}
console.log(JSON.stringify(Object.fromEntries(Object.entries(e.stats.jalons).map(([k, v]) => [k, formaterDuree(v)]))));
console.log('réel', Date.now() - t0, 'ms');
