import { jouer, nouvelleMemoire } from '../src/core/bot';
import { calculerBilan } from '../src/core/bilan';
import { nps, multGlobal } from '../src/core/economie';
import { nouvelEtat } from '../src/core/etat';
import { EQ } from '../src/core/equilibrage';
import { formater, formaterDuree } from '../src/core/nombres';
Object.assign(EQ, JSON.parse(process.env['CFG'] ?? '{}'));
const e = nouvelEtat(0, 12345);
const m = nouvelleMemoire();
const A = Number(process.env['A'] ?? 4) * 3600, B = Number(process.env['B'] ?? 6) * 3600, P = Number(process.env['P'] ?? 300);
jouer(e, A, m);
while (e.stats.tempsJeu < B && !e.fini) {
  jouer(e, P, m);
  const b = calculerBilan(e);
  console.log(`${formaterDuree(e.stats.tempsJeu)} run=${formater(e.totalRun)} flo=${formater(e.totalFloraison)} sp=${formater(e.spores)} am=${formater(e.ambre)}/${e.floraisons} niv=${JSON.stringify(e.niveauxAmbre)} d=${e.defisFinis.length}${e.defiActif ?? ''} exp=${b.exposant.toFixed(2)} glob=${formater(multGlobal(e, b))} tous=${formater(b.multTous)} tal=${e.talents.length}`);
}
