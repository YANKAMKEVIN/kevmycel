/**
 * Compare le rattrapage hors ligne à une simulation pas à pas (pas de 0,1 s, comme le jeu ouvert),
 * à plusieurs moments d’une partie jouée par le bot.  npx tsx outils/rattrapage.ts
 */
import { calculerBilan } from '../src/core/bilan';
import { jouer, nouvelleMemoire } from '../src/core/bot';
import { nouvelEtat } from '../src/core/etat';
import { rattraper } from '../src/core/horsligne';
import { automatiser, avancer, verifier } from '../src/core/moteur';
import { pasAPas } from '../tests/aides';
import type { EtatJeu } from '../src/core/types';

/** Ancienne méthode (Euler, jusqu’à 2 000 pas), gardée ici pour la comparaison. */
function euler(e: EtatJeu, secondes: number): void {
  const b0 = calculerBilan(e);
  const comptees = Math.min(secondes, b0.horsLigneHeures * 3600);
  const pasN = Math.min(2000, Math.ceil(comptees));
  const dt = comptees / pasN;
  for (let i = 0; i < pasN; i++) {
    const b = calculerBilan(e);
    avancer(e, dt * b.horsLigneEff, b);
    automatiser(e, b);
    if (i % 20 === 0) verifier(e);
  }
  verifier(e);
}

const H = 3600;
const copie = (e: EtatJeu): EtatJeu => structuredClone(e);
const e = nouvelEtat(0, 2024);
const m = nouvelleMemoire();
let joue = 0;
for (const [moment, absence] of [[0.1, 1], [0.5, 2], [4, 6], [5, 10], [12, 10], [20, 10]] as const) {
  jouer(e, (moment - joue) * H, m);
  joue = moment;
  const ref = copie(e); pasAPas(ref, absence * H);
  const ancien = copie(e); euler(ancien, absence * H);
  const nouveau = copie(e); rattraper(nouveau, absence * H);
  const g = (x: EtatJeu) => Math.log10(Math.max(1, x.totalTout - e.totalTout));
  console.log(`${moment} h de jeu, absence ${absence} h : log10 du gain  pas à pas ${g(ref).toFixed(3)} · Euler ${g(ancien).toFixed(3)} · paliers ${g(nouveau).toFixed(3)}`);
}
