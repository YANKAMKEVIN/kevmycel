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

## Premières secondes et lisibilité (grille « top 10 mobile »)

Le jeu suit une grille de qualité tirée des jeux mobiles les plus téléchargés, vérifiée à chaque PR par `e2e/grille.spec.ts` sur deux téléphones debout (412 × 915 et 360 × 640).

- **Accueil** : ni logo de studio ni mur de texte ; le nom, une phrase, et une seule grande étiquette à toucher (288 × 60 px) centré à 75,5 % de la hauteur, sous le pouce. « Ensemencer le sous-bois » devient « Reprendre ma culture » au retour.
- **Un toucher avant de jouer**, puis un **premier geste guidé** : une main fantôme désigne le grand champignon, puis le bouton de la première Hyphe. La cible reste éclairée, le reste s’assombrit, on touche à travers la main. Une fois la première Hyphe plantée, le guide ne revient plus (`guideFait` dans la sauvegarde, format 2 ; une partie déjà commencée ne le voit jamais). Règles dans `src/core/guide.ts`, affichage dans `src/ui/guide.ts`.
- **Aucun toucher sans réponse** : un bouton indisponible tressaille et dit ce qu’il manque (« Il manque 18 nutriments pour Hyphe. », « Éveille d’abord Germe. »).
- **Réussites fêtées** (`src/core/eloge.ts`, `src/ui/eloge.ts`) : à chaque sporulation, Floraison, Renouveau ou épreuve surmontée faite à la main, une carte se pose sur la scène sans arrêter le jeu. Huit titres qui tournent, une phrase qui nomme la performance, le gain, puis la prochaine récompense en dernier ; les lignes arrivent une à une toutes les 300 ms (d’un coup si le système demande moins de mouvement). L’écran de fin arrive de la même façon.
- **Lisibilité** : tout texte tient 4,5:1, boutons indisponibles compris (plus d’opacité qui éteint les prix). Jamais la couleur seule : pointillés pour l’indisponible, coche pour un talent éveillé ou un succès obtenu, « Interdit » écrit sur un étage fermé par une épreuve. Les cinq teintes du jeu restent distinctes en protanopie, deutéranopie et tritanopie (ΔE ≥ 10, `tests/palette.test.ts`) ; sur le papier, chacune a son encre, qui tient aussi 4,5:1.

## Technique

- **TypeScript strict**, modules séparés : `src/core` (moteur pur, sans DOM), `src/ui` (scène canvas et panneaux), `src/session.ts` (boucle à pas fixe de 0,1 s).
- **Données du jeu** dans `src/core/donnees`, constantes d’équilibrage dans `src/core/equilibrage.ts`.
- **Sauvegarde versionnée** (format 2) : enveloppe avec numéro de version et empreinte FNV-1a, migrations successives testées, assainissement champ par champ, copie de secours automatique, export/import par code `KM1:…`. Sauvegarde toutes les 15 s, à la fermeture et juste après un rattrapage d’absence ; si le stockage est plein, la copie de secours est sacrifiée pour garder la partie, et le joueur est prévenu si la sauvegarde échoue.
- **Hors ligne** : rattrapage par paliers (2 000 au plus) : sur chaque palier, la cascade d’étages est résolue exactement (solution polynomiale, nutriments intégrés par Gauss-Legendre), puis les automates achètent. Le résultat est comparé dans les tests à une simulation pas à pas de 0,1 s (écart < 2 % sur une heure avec automates, < 0,1 % sans) ; `npx tsx outils/rattrapage.ts` montre l’écart à plusieurs moments de la partie. Onglet caché = simulation en pause puis rattrapage au retour ; une horloge qui recule ne donne rien.
- **Générosité hors ligne** (choix d’équilibrage, à confirmer par Kevin) : 6 h à 50 % au départ, jusqu’à 30 h à 100 % avec les bienfaits ; automates actifs pendant l’absence. L’ancien rattrapage (pas d’Euler de 54 s) sous-estimait la cascade ; avec le calcul exact, la campagne à 2 h de jeu par jour finit en 2,6 jours calendaires au lieu de 3,6. Le taux lui-même n’a pas changé.
- **Performance mobile** : couches fixes de la scène pré-rendues hors écran, fils du réseau tracés depuis des `Path2D` construits au redimensionnement, allocations minimales par image (particules recyclées, dégradés en cache), densité de pixels plafonnée à 1,5 sur téléphone, texte rafraîchi 8 fois par seconde seulement, particules plafonnées, `prefers-reduced-motion` respecté.
- **Direction artistique : une planche de mycologie vivante** (`src/ui/planche.ts`, `src/ui/titre.ts`, `src/ui/hyphes.ts`, `src/styles/`). Deux matières : le papier de planche (encre, filets doubles, figures numérotées et nommées en latin, notes « N. B. » en marge) et l’humus du sol en coupe, où court le mycélium lumineux. Titres en Fraunces, boutons en étiquettes de spécimen à œillet, verbe « Ensemencer ». Le menu est un réseau d’hyphes : sur l’écran titre un fil part du pied du spécimen gravé et pousse jusqu’à l’étiquette touchée ; en jeu, chaque onglet a son fil, qui pousse vers l’onglet touché ou ouvert. Au repos, les fils du réseau poussent et se rétractent (immobiles si le système demande moins de mouvement). Palette : humus `#0D1A17`, bioluminescence `#4FE0B5`, papier `#E9E2CF`, violet de chapeau `#7A4B8C` ; la scène garde sa peinture (sous-bois de nuit, mycélium qui change de teinte à chaque couche : menthe, violet, ambre, or). Icônes vectorielles maison, polices Fraunces et Nunito embarquées, sons synthétisés en Web Audio.

## Qualité

```bash
npm run typecheck   # types stricts
npm run lint        # ESLint (garde-fou : 400 lignes maximum par fichier)
npm test            # 167 tests Vitest, dont les deux campagnes du bot et le rattrapage contre la simulation pas à pas
npm run bot         # les campagnes seules : le bot joue jusqu’à l’éveil
npm run e2e         # 76 parcours Playwright sur mobile (Pixel 7) et ordinateur (PORT=5555 pour changer de port)
```

La **campagne** (`tests/campagne.test.ts`) fait jouer une partie entière au bot et bloque la CI si la durée de vie sort des bornes (fin entre 20 h et 40 h, première spore entre 8 et 25 min, etc.). Une seconde campagne (`tests/campagne-absences.test.ts`) joue par séances de 2 h entrecoupées d’absences de 10 h, avec sauvegarde et rechargement à chaque pause : elle prouve que rien ne bloque et mesure la durée calendaire (environ 2,6 jours).

Les parcours navigateur vont du titre à l’écran de fin (puis ouvrent les 8 écrans), testent la sauvegarde, la copie de secours, une partie venue d’une version plus récente (jamais écrasée), l’absence, l’export/import, l’onglet caché, un localStorage refusé, le tactile, la densité de pixels plafonnée et l’absence de débordement horizontal.

**Clavier et doigt** (`e2e/clavier-tactile.spec.ts`) : Entrée sur l’écran titre, une pulsation par appui (une touche maintenue ne clique pas toute seule), Échap ferme les fenêtres et Tab reste piégé dedans, le focus revient au bouton d’origine, boutons d’achat annoncés au lecteur d’écran, toute cible fait au moins 44 px sur téléphone, le jeu derrière l’écran titre ou une fenêtre est inerte, et le focus reste sur un bouton d’achat devenu trop cher (indisponible, `aria-disabled`, au lieu de retomber au début de la page). Les parcours vérifient aussi qu’à 320 et 360 px de large et sur un téléphone couché, rien ne sort du cadre. Avant tout parcours, `e2e/serveur.ts` vérifie que le serveur lancé sert bien Kevmycel.

**Captures de référence** (`e2e/captures.spec.ts`) : 10 écrans par profil, horloge du navigateur figée, scène animée masquée (rendue invisible sur l’écran titre, que le masque cacherait), comparés à `e2e/captures.spec.ts-snapshots` (tolérance 1 %). Après un changement visuel voulu : `npx playwright test e2e/captures.spec.ts --update-snapshots`.

**Mesure de performance** (`e2e/perf.spec.ts`) : en fin de partie, sur 4 s, processeur ralenti 4 fois sur le profil mobile ; elle note images par seconde, temps de calcul par image, occupation, allocations et croissance de la mémoire (ligne `[perf]` du journal, `perf.json` joint au rapport) et bloque si le calcul par image, les allocations ou la mémoire dérapent. Sans carte graphique, Chromium dessine au processeur : ce n’est pas une mesure sur un vrai téléphone.

La CI GitHub Actions enchaîne types, lint, tests, build, parcours navigateur, puis publie sur GitHub Pages ; elle se relance entièrement à la main (« Run workflow ») si une publication échoue.

`outils/` contient les scripts d’équilibrage (`npx tsx outils/grille.ts`) et de captures (`node outils/captures.mjs`).

## Appli Android

Kevmycel existe aussi en appli Android (Capacitor) : plein écran, icône et écran de démarrage tirés de la scène du jeu (le champignon et son réseau doré), polices embarquées (aucune connexion nécessaire).

- **Télécharger** : [kevmycel.apk](https://github.com/yankamkevin/kevmycel/releases/latest/download/kevmycel.apk) (dernière version publiée).
- **Bouton retour** (`src/native/retour.ts`) : il ferme la fenêtre ouverte comme Échap (confirmation, retour d'absence, fin) ; sur un autre onglet, il ramène au réseau ; depuis le réseau ou le titre, il quitte l'appli.
- **Arrière-plan** : la forêt est enregistrée tout de suite ; au retour, le temps passé est rattrapé comme dans le navigateur.
- **CI** (`.github/workflows/android.yml`) : construction de l'APK, puis parcours au doigt sur un émulateur Android (`e2e/android.mjs`, champignon pulsé au doigt) ; à chaque fusion sur `main`, l'APK est publié dans les Releases (`android-v<version>`).

```bash
npm run mobile:sync     # build + contrôle de dist/ + copie dans android/
npm run mobile:icones   # icônes et écran de démarrage depuis mobile/icone-scene.png
npm run mobile:apk      # APK signé (clé fournie par KEV_KEYSTORE)
npm run mobile:test     # parcours au doigt sur un Android branché (adb)
```

Signature : `bash mobile/creer-cle.sh kevmycel` crée la clé et l'enregistre dans les secrets GitHub (jamais dans le dépôt).

## Appli iOS

Le même jeu existe en appli iPhone et iPad (Capacitor), construite et lancée sur un simulateur iPhone à chaque PR (`.github/workflows/ios.yml`, `e2e/ios.mjs`).

- **Usages d'iOS** : plein écran sans barre d'état, indicateur d'accueil discret (un premier glisser du bas ne quitte pas la partie par mégarde), interface hors de l'encoche et de la barre d'accueil (`env(safe-area-inset-*)`), pas de rebond de la page. Le **glisser depuis le bord gauche** fait ce que fait le bouton retour d'Android ; l'appli ne se ferme jamais d'elle-même (règle de l'App Store). En arrière-plan, la partie se met en pause.
- **Icône et démarrage** : `npm run mobile:icones-ios` (même source que l'icône Android).
- **Version** : `npm run mobile:ios` reprend la version de `package.json` (et le numéro de build, comme le versionCode d'Android).

```bash
npm run mobile:ios      # jeu construit -> ios/ (Mac avec Xcode pour la suite)
open ios/App/App.xcodeproj
```

**Ce qu'il reste à faire de ton côté (Kevin)** : sans compte Apple Developer (99 $ par an), l'appli n'est pas signée ; elle tourne sur le simulateur mais ne s'installe ni sur un vrai iPhone, ni sur TestFlight, ni sur l'App Store. Avec le compte, il faudra créer l'identifiant `dev.kevin.kevmycel` dans App Store Connect et ajouter aux secrets du dépôt le certificat de distribution et une clé d'API App Store Connect ; la CI pourra alors publier sur TestFlight.

## À décider par Kevin

- **Générosité hors ligne** : 6 h à 50 % au départ, jusqu’à 30 h à 100 %, automates actifs pendant l’absence ; depuis le rattrapage exact, la campagne à 2 h par jour finit en 2,6 jours au lieu de 3,6.
- **Abandon d’une épreuve dont l’objectif est déjà atteint** : l’abandon reste « sans récompense » ; à trancher (récompense accordée ou bouton remplacé).
