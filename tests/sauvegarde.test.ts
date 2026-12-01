import { describe, expect, it } from 'vitest';
import { nouvelEtat, VERSION_SAUVEGARDE } from '../src/core/etat';
import {
  assainir, charger, CLE, CLE_SECOURS, deserialiser, empreinte, exporter, importer, migrer, sauvegarder, serialiser, versionStockee,
} from '../src/core/sauvegarde';
import { jouer } from '../src/core/bot';
import { StockageMemoire, StockageQuota } from './aides';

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
  it('stockage plein : sacrifie la copie de secours pour garder la partie à jour', () => {
    const e = partieAvancee();
    const taille = serialiser(e, 0).length;
    const st = new StockageQuota(Math.floor(taille * 1.6));
    expect(sauvegarder(st, e, 0)).toBe(true);
    e.nutriments = 4242;
    expect(sauvegarder(st, e, 1000)).toBe(true);
    expect(charger(st)?.etat.nutriments).toBe(4242);
    expect(st.getItem(CLE_SECOURS)).toBeNull();
  });
  it('stockage plein après écriture du secours : la principale passe en retirant le secours', () => {
    const petit = nouvelEtat(0);
    const grand = partieAvancee();
    const tp = serialiser(petit, 0).length;
    const tg = serialiser(grand, 0).length;
    const st = new StockageQuota(tg + Math.floor(tp / 2));
    expect(sauvegarder(st, petit, 0)).toBe(true);
    expect(sauvegarder(st, grand, 0)).toBe(true);
    expect(charger(st)?.etat.stats.tempsJeu).toBe(grand.stats.tempsJeu);
    expect(st.getItem(CLE_SECOURS)).toBeNull();
  });
  it('stockage trop petit même pour une sauvegarde : échoue proprement sans rien perdre', () => {
    const st = new StockageQuota(10);
    expect(sauvegarder(st, nouvelEtat(0))).toBe(false);
    expect(charger(st)).toBeNull();
  });
  it('lecture refusée mais écriture possible : la sauvegarde passe quand même', () => {
    const st = new StockageMemoire();
    const lectureInterdite = { getItem: () => { throw new Error('SecurityError'); }, setItem: st.setItem.bind(st), removeItem: st.removeItem.bind(st) };
    expect(sauvegarder(lectureInterdite, nouvelEtat(0))).toBe(true);
    expect(st.getItem(CLE)).not.toBeNull();
  });
  it('JSON valide mais d’un autre type (tableau, nombre, chaîne) : ignoré', () => {
    for (const t of ['[]', '42', '"texte"', 'null', 'true', '{"donnees":null,"somme":"x"}']) expect(deserialiser(t), t).toBeNull();
  });
  it('enveloppe valide mais données absurdes : repli sur un état sain', () => {
    const donnees = { nutriments: -1, quantites: 'non', stats: 5, luciole: [], options: null };
    const texte = JSON.stringify({ v: 1, t: 0, somme: empreinte(JSON.stringify(donnees)), donnees });
    const e = deserialiser(texte, 0);
    expect(e).not.toBeNull();
    expect(e?.nutriments).toBe(0);
    expect(e?.quantites.every((q) => q === 0)).toBe(true);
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
  it('migration 1 → 2 : une partie déjà commencée ne revoit pas le premier geste guidé', () => {
    const ancienne = { ...partieAvancee(), version: 1 } as Record<string, unknown>;
    delete ancienne['guideFait'];
    expect(migrer(ancienne)).toMatchObject({ version: 2, guideFait: true });
    const lu = assainir(ancienne);
    expect(lu.guideFait).toBe(true);
    expect(lu.version).toBe(VERSION_SAUVEGARDE);
    expect(lu.spores).toBe(ancienne['spores']);
    // Un seul clic, ou la moindre récolte, suffit à prouver que le joueur sait jouer.
    expect(migrer({ version: 1, stats: { clics: 1 } })['guideFait']).toBe(true);
    expect(migrer({ version: 1, totalTout: 3 })['guideFait']).toBe(true);
    expect(migrer({ version: 1, achetes: [0, 2] })['guideFait']).toBe(true);
  });
  it('migration 1 → 2 : une partie jamais jouée garde son guide, et le drapeau survit à la sauvegarde', () => {
    const neuve = { ...nouvelEtat(0, 3), version: 1 } as Record<string, unknown>;
    delete neuve['guideFait'];
    expect(migrer(neuve)['guideFait']).toBe(false);
    expect(assainir(neuve).guideFait).toBe(false);
    expect(migrer({})['guideFait']).toBe(false);
    const e = nouvelEtat(0, 3);
    expect(e.guideFait).toBe(false);
    e.guideFait = true;
    expect(deserialiser(serialiser(e))?.guideFait).toBe(true);
    // Valeur abîmée : on retombe sur « pas encore fait », jamais sur un plantage.
    expect(assainir({ version: 2, guideFait: 'oui' }).guideFait).toBe(false);
  });
  it('refuse une version future inconnue sans planter', () => {
    expect(() => migrer({ version: VERSION_SAUVEGARDE + 5 })).not.toThrow();
  });
  it('lit la version de la sauvegarde stockée, 0 si absente ou illisible', () => {
    const st = new StockageMemoire();
    expect(versionStockee(st)).toBe(0);
    sauvegarder(st, nouvelEtat(0), 0);
    expect(versionStockee(st)).toBe(VERSION_SAUVEGARDE);
    for (const brut of ['{abîmé', '[]', '42', '"texte"', '{"v":"2"}', '{"v":null}']) {
      st.setItem(CLE, brut);
      expect(versionStockee(st), brut).toBe(0);
    }
    const casse = { getItem: () => { throw new Error('SecurityError'); }, setItem: () => undefined, removeItem: () => undefined };
    expect(versionStockee(casse)).toBe(0);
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
