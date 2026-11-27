import { describe, expect, it } from 'vitest';
import { nouvelEtat, VERSION_SAUVEGARDE } from '../src/core/etat';
import {
  assainir, charger, CLE, CLE_SECOURS, deserialiser, empreinte, exporter, importer, migrer, sauvegarder, serialiser,
} from '../src/core/sauvegarde';
import { jouer } from '../src/core/bot';
import { StockageMemoire } from './aides';

function partieAvancee() {
  const e = nouvelEtat(1000, 7);
  jouer(e, 4 * 3600);
  return e;
}

describe('sauvegarde', () => {
  it('aller-retour sans perte', () => {
    const e = partieAvancee();
    const lu = deserialiser(serialiser(e, 5000), 5000);
    expect(lu).toEqual({ ...e, horodatage: 5000 });
  });
  it('porte un numéro de version et une empreinte', () => {
    const env = JSON.parse(serialiser(nouvelEtat(0)));
    expect(env.v).toBe(VERSION_SAUVEGARDE);
    expect(env.somme).toBe(empreinte(JSON.stringify(env.donnees)));
  });
  it('détecte une sauvegarde modifiée ou tronquée', () => {
    const texte = serialiser(partieAvancee());
    expect(deserialiser(texte.replace('"spores":', '"spores":9'))).toBeNull();
    expect(deserialiser(texte.slice(0, texte.length / 2))).toBeNull();
    expect(deserialiser('{}')).toBeNull();
    expect(deserialiser(null)).toBeNull();
  });
  it('se replie sur la copie de secours si la principale est abîmée', () => {
    const st = new StockageMemoire();
    const e = nouvelEtat(0);
    e.nutriments = 111;
    sauvegarder(st, e);
    e.nutriments = 222;
    sauvegarder(st, e);
    expect(charger(st)?.etat.nutriments).toBe(222);
    st.setItem(CLE, 'abîmé');
    const r = charger(st);
    expect(r?.source).toBe('secours');
    expect(r?.etat.nutriments).toBe(111);
  });
  it('n’écrase pas le secours avec une principale abîmée', () => {
    const st = new StockageMemoire();
    sauvegarder(st, nouvelEtat(0));
    sauvegarder(st, nouvelEtat(0));
    const secours = st.getItem(CLE_SECOURS);
    expect(secours).not.toBeNull();
    st.setItem(CLE, 'abîmé');
    sauvegarder(st, nouvelEtat(0));
    expect(st.getItem(CLE_SECOURS)).toBe(secours);
  });
  it('renvoie null sans sauvegarde, et survit à un stockage qui plante', () => {
    expect(charger(new StockageMemoire())).toBeNull();
    const casse = { getItem: () => { throw new Error('interdit'); }, setItem: () => { throw new Error('plein'); }, removeItem: () => undefined };
    expect(charger(casse)).toBeNull();
    expect(sauvegarder(casse, nouvelEtat(0))).toBe(false);
  });
  it('assainit des données hostiles ou absurdes', () => {
    const e = assainir({
      version: 1, nutriments: 'beaucoup', spores: -50, ambre: Infinity, achetes: [3, "x", -2, Infinity],
      ameliorations: ['humus', 'humus', 'inconnue', 42], talents: ['germe', 'pirate'], defiActif: 'triche',
      niveauxAmbre: { seve: 9999, faux: 3 }, options: { notation: 'scientifique', achatMode: 7, seuilSporulation: NaN },
    });
    expect(e.nutriments).toBe(10);
    expect(e.spores).toBe(0);
    expect(Number.isFinite(e.ambre)).toBe(true);
    expect(e.achetes.slice(0, 4)).toEqual([3, 0, 0, 0]);
    expect(e.ameliorations).toEqual(['humus']);
    expect(e.talents).toEqual(['germe']);
    expect(e.defiActif).toBeNull();
    expect(e.niveauxAmbre).toEqual({ seve: 60 });
    expect(e.options.notation).toBe('scientifique');
    expect(e.options.achatMode).toBe(1);
    expect(e.options.seuilSporulation).toBe(2);
    expect(e.achetes).toHaveLength(8);
  });
  it('migre une sauvegarde sans version', () => {
    expect(migrer({ nutriments: 5 })['version']).toBe(VERSION_SAUVEGARDE);
    expect(assainir({ nutriments: 5 }).nutriments).toBe(5);
  });
  it('refuse une version future inconnue sans planter', () => {
    expect(() => migrer({ version: VERSION_SAUVEGARDE + 5 })).not.toThrow();
  });
  it('export et import par code', () => {
    const e = partieAvancee();
    const code = exporter(e, 9000);
    expect(code.startsWith('KM1:')).toBe(true);
    expect(importer(code, 9000)).toEqual({ ...e, horodatage: 9000 });
    expect(importer('KM1:pas-du-base64!!')).toBeNull();
    expect(importer('')).toBeNull();
  });
});
