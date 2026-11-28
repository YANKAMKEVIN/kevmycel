# Kevmycel · Le réseau d’en dessous

Un jeu incrémental original, **long format** (environ 30 heures pour voir la fin), jouable dans le navigateur sur téléphone et ordinateur.

Sous une forêt endormie, un fil blanc s’éveille. Tu tisses un réseau de champignons lumineux, étage par étage, jusqu’à éveiller l’Arbre-Monde.

## Jouer

- En ligne : GitHub Pages (publié automatiquement à chaque fusion sur `main`).
- En local : `npm ci && npm run dev`.

## La progression

| Couche | Ce qu’on fait | Arrive vers (bot parfait) |
|---|---|---|
| **Réseau** | 8 étages en cascade : chaque étage produit celui du dessous (Hyphe → Rhizomorphe → … → Cœur sylvestre). Tous les 10 achats, la production d’un étage double. 38 savoirs à apprendre. | dès le début |
| **Sporulation** | Recommencer le cycle contre des spores : chaque spore donne +2 % de production, et l’arbre des spores (21 talents) débloque les premiers automates. | 15 min |
| **Floraison** | Échanger spores et talents contre de l’ambre : 9 bienfaits à niveaux, sporulation automatique, et une nouvelle épreuve dévoilée à chaque Floraison. | 3 h |
| **Épreuves** | 8 cycles sous contrainte (Sécheresse, Monoculture, Hiver long, Brouillard, Nuit sans fin…) avec des récompenses permanentes. | 5 h à 9 h |
| **Renouveau** | La forêt renaît : graines d’éternité, 8 achats permanents. | 10 h |
| **Fin** | Éveil de l’Arbre-Monde : 100 graines et les 8 épreuves. | 26 h |

En plus : lucioles dorées à attraper (bonus temporaires), 41 succès (+3 % de production chacun), progression hors ligne (6 h à 50 % au départ, jusqu’à 30 h à 100 %).

Un joueur humain, qui ne joue pas en continu et qui optimise moins que le bot, mettra plutôt **30 à 45 heures**.

## Technique

- **TypeScript strict**, modules séparés : `src/core` (moteur pur, sans DOM), `src/ui` (scène canvas et panneaux), `src/session.ts` (boucle à pas fixe de 0,1 s).
- **Données du jeu** dans `src/core/donnees`, constantes d’équilibrage dans `src/core/equilibrage.ts`.
- **Sauvegarde versionnée** : enveloppe avec numéro de version et empreinte FNV-1a, migrations successives, assainissement champ par champ, copie de secours automatique, export/import par code `KM1:…`. Sauvegarde toutes les 15 s, à la fermeture et juste après un rattrapage d’absence ; si le stockage est plein, la copie de secours est sacrifiée pour garder la partie, et le joueur est prévenu si la sauvegarde échoue.
- **Hors ligne** : rattrapage simulé en 2 000 pas maximum, automates compris ; onglet caché = simulation en pause puis rattrapage au retour ; une horloge qui recule ne donne rien.
- **Performance mobile** : couches fixes de la scène pré-rendues hors écran, aucune allocation par image (particules recyclées, dégradés en cache), densité de pixels plafonnée à 1,5 sur téléphone, texte rafraîchi 8 fois par seconde seulement, particules plafonnées, `prefers-reduced-motion` respecté.
- **Direction artistique** : sous-bois de nuit en coupe, mycélium bioluminescent qui grandit à chaque achat et change de teinte à chaque couche (menthe, violet, ambre, or), ramure dorée de l’Arbre-Monde à la fin. Icônes vectorielles maison, polices Fraunces et Nunito embarquées, sons synthétisés en Web Audio.

## Qualité

```bash
npm run typecheck   # types stricts
npm run lint        # ESLint (garde-fou : 400 lignes maximum par fichier)
npm test            # 102 tests Vitest, dont les deux campagnes du bot
npm run bot         # les campagnes seules : le bot joue jusqu’à l’éveil
npm run e2e         # 20 parcours Playwright sur mobile (Pixel 7) et ordinateur (PORT=5555 pour changer de port)
```

La **campagne** (`tests/campagne.test.ts`) fait jouer une partie entière au bot et bloque la CI si la durée de vie sort des bornes (fin entre 20 h et 40 h, première spore entre 8 et 25 min, etc.). Une seconde campagne (`tests/campagne-absences.test.ts`) joue par séances de 2 h entrecoupées d’absences de 10 h, avec sauvegarde et rechargement à chaque pause : elle prouve que rien ne bloque et mesure la durée calendaire (environ 3,6 jours).

Les parcours navigateur vont du titre à l’écran de fin (puis ouvrent les 8 écrans), testent la sauvegarde, la copie de secours, l’absence, l’export/import, l’onglet caché, un localStorage refusé, le tactile, la densité de pixels plafonnée et l’absence de débordement horizontal.

La CI GitHub Actions enchaîne types, lint, tests, build, parcours navigateur, puis publie sur GitHub Pages.

`outils/` contient les scripts d’équilibrage (`npx tsx outils/grille.ts`) et de captures (`node outils/captures.mjs`).
