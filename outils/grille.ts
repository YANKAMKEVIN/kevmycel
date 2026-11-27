import { jouer, nouvelleMemoire } from '../src/core/bot';
import { nouvelEtat } from '../src/core/etat';
import { EQ } from '../src/core/equilibrage';
import { formaterDuree } from '../src/core/nombres';
// Usage : CFG='{"racineSpore":8}' npx tsx outils/grille.ts
const cfg = JSON.parse(process.env['CFG'] ?? '{}') as Record<string, number>;
Object.assign(EQ, cfg);
const e = nouvelEtat(0, 12345);
const m = nouvelleMemoire();
const H = Number(process.env['H'] ?? 60);
const traces: string[] = [];
for (let q = 0; q < H * 4 && !e.fini; q++) {
  jouer(e, 900, m);
  if (q % 8 === 7) traces.push(`${Math.round(e.stats.tempsJeu / 3600)}h:s${e.sporulations}/f${e.floraisons}/r${e.renouveaux}/d${e.defisFinis.length}/g${e.graines}`);
}
const j = e.stats.jalons;
const f = (k: string) => (j[k] !== undefined ? formaterDuree(j[k]) : '—');
console.log(JSON.stringify(cfg), '| spore', f('sporulation'), '| flo', f('floraison'), '| ren', f('renouveau'), '| fin', f('eveil'), '| fin réel', formaterDuree(e.stats.tempsJeu));
console.log('  défis :', Object.entries(j).filter(([k]) => k.startsWith('defi:')).map(([k, v]) => `${k.slice(5)} ${formaterDuree(v)}`).join(', '));
console.log('  ', traces.join(' '));
