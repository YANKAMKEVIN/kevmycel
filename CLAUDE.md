# Kevmycel

Jeu incrémental long format (environ 30 h) dans le navigateur, téléphone et ordinateur : **TypeScript strict + Vite + Canvas 2D**, sans framework. Interface en DOM, sons synthétisés en Web Audio, polices embarquées. Kevin décide du game design : ne pas changer l’équilibrage (`src/core/equilibrage.ts`, `src/core/donnees/`), le taux hors ligne ni les règles sans son accord (sauf bug avéré, décrit dans le commit).

## Règles

1. Une tâche n’est finie que si `npm run ci` est vert (types, lint, tests, build, parcours navigateur). Avant une fusion, la CI GitHub doit être verte.
2. **Aucun fichier de plus de 400 lignes** (ESLint `max-lines`, bloquant) : découper par responsabilité.
3. **`src/core/` est pur** : ni DOM ni rendu ; l’heure arrive en paramètre (`maintenant`, `Date.now()` seulement en valeur par défaut) et le hasard passe par `aleatoire(e)` (graine dans l’état). La simulation avance par pas fixes de 0,1 s (`src/session.ts`).
4. Sauvegarde (`src/core/sauvegarde.ts`) : tout changement de format incrémente `VERSION_SAUVEGARDE` (`core/etat.ts`) et ajoute une migration dans `MIGRATIONS`, avec un test. `assainir` reconstruit un état sûr champ par champ ; une sauvegarde abîmée n’écrase jamais la copie de secours ; une partie d’une version plus récente n’est jamais écrasée (`Session.versionFuture`).
5. Pas d’allocation par image dans `Interface.image` et la scène (`src/ui/scene*.ts`) : objets réutilisés, `texte`/`basculer`/`attribut` n’écrivent dans le DOM que ce qui change.
6. Accessibilité : tout se joue au clavier (Entrée/Espace, Échap ferme les fenêtres, Tab reste piégé dedans) et au doigt (cibles ≥ 44 px sur téléphone, `e2e/clavier-tactile.spec.ts`). Une touche maintenue ne doit jamais devenir un clic automatique.
7. Une évolution visible met à jour les captures de référence et on relit les images modifiées avant de les committer.
8. Commits petits, en français. Ne jamais désactiver ni sauter un test pour obtenir du vert.

## Commandes

```bash
npm ci
npm run dev                  # jeu en local
npm run ci                   # tout : types + lint + tests + build + parcours navigateur
npm test                     # Vitest (dont les deux campagnes du bot)
npm run bot                  # les campagnes seules
npx vite build && PORT=5555 npm run e2e                                      # parcours Playwright (port au choix, machine partagée)
npx vite build && PORT=5555 npx playwright test e2e/captures.spec.ts --update-snapshots   # changement visuel VOULU
npx tsx outils/rattrapage.ts # écart du rattrapage hors ligne contre la simulation pas à pas
```

Option d’adresse : `?test` expose `window.__kevmycel` (`session`, `ui`, `bot(heures)`) aux parcours.

## Arborescence

```
src/core/        moteur pur : économie, prestige, hors ligne, sauvegarde, bot
src/core/donnees étages, savoirs, talents, ambre, épreuves, éternels, succès (données)
src/session.ts   boucle à pas fixe, sauvegarde automatique, absences
src/ui/          interface DOM, panneaux, fenêtres, scène canvas, sons
tests/           Vitest (campagnes, rattrapage, sauvegarde, session…)
e2e/             Playwright : parcours, clavier et tactile, captures, performance
outils/          équilibrage, rattrapage, captures
```
