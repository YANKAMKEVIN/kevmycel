import { jouer, nouvelleMemoire } from '../src/core/bot';
import { nouvelEtat } from '../src/core/etat';
import { formater, formaterDuree } from '../src/core/nombres';
import { calculerBilan } from '../src/core/bilan';
import { nps } from '../src/core/economie';
const e = nouvelEtat(0, 12345);
const m = nouvelleMemoire();
const P = Number(process.env['P'] ?? 30), N = Number(process.env['N'] ?? 40);
for (let i = 0; i < N && !e.fini; i++) {
  jouer(e, P, m);
  const b = calculerBilan(e);
  console.log(`${formaterDuree(e.stats.tempsJeu)} nps=${formater(nps(e, b))} n=${formater(e.nutriments)} sp=${formater(e.spores)}/${e.sporulations} am=${e.ambre}/${e.floraisons} ach=${e.achetes.join(',')} amel=${e.ameliorations.length} tal=${e.talents.length} d=${e.defiActif}`);
}
