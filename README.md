# HoloNet · Archives galactiques

![Accueil](./docs/accueil.png)

Au départ, c'était un exercice de formation : afficher les personnages, planètes et vaisseaux renvoyés par [SWAPI](https://swapi.info). Cette version reprend la même idée et la pousse plus loin : toutes les données de l'API sont chargées, reliées entre elles et présentées comme un terminal d'archives.

## Ce qu'on peut faire

- **Archives** : 82 personnages, 60 planètes, 36 vaisseaux, 39 véhicules, 37 espèces et 6 films, avec filtres, tris et recherche.
- **Fiches détaillées** : chaque statistique est située par rapport au reste des archives, et chaque lien de l'API (planète natale, pilotes, films…) devient une pastille cliquable.
- **Planètes en 3D** : rendues à partir de leur climat, de leur terrain et de leur pourcentage d'eau. La forme des continents et les nuages sont générés : c'est une illustration, pas une carte réelle de la planète.
- **Images** : les personnages, espèces, vaisseaux et véhicules sont illustrés par l'image principale de leur page [Wookieepedia](https://starwars.fandom.com), affichée depuis sa source avec un lien de crédit. La correspondance est générée par `node scripts/build-images.js`.
- **Liens et apparitions** : chaque fiche renvoie, quand elle existe, vers la fiche officielle de la Databank StarWars.com (adresse vérifiée), et liste les apparitions à l'écran (films de toute la saga et séries) d'après la section « Appearances » de Wookieepedia, sans les simples mentions. Données générées par `node scripts/build-links.js`.
- **LEGO** : les vaisseaux, véhicules et personnages affichent les sets ou minifigs LEGO correspondants, d'après [Rebrickable](https://rebrickable.com). Données générées par `node scripts/build-lego.js`, avec une clé d'API Rebrickable dans `.env` (`REBRICKABLE_KEY=…`, non versionné).
- **Données brutes** : les valeurs SWAPI (climats, classes, dates de naissance…) sont affichées telles quelles, sans traduction ni arrondi. Les vaisseaux et véhicules sont représentés par une jauge de leur longueur réelle.
- **Carte galactique** : chaque planète à sa position officielle sur la grille de la galaxie, au milieu des 5 444 systèmes répertoriés, avec le trajet de chaque film.
- **À l'échelle** : la flotte entière comparée en échelle logarithmique ou réelle, deux engins côte à côte, et la toise de tous les personnages.
- **Chronologie** : ordre de sortie contre ordre de l'histoire, et la grille de présence des personnages par épisode.
- **Recherche globale** : touche `/` ou `Ctrl/Cmd + K`.

| Carte galactique | Fiche vaisseau |
| --- | --- |
| ![Carte](./docs/galaxie.png) | ![Fiche](./docs/fiche.png) |

## Lancer le projet

```bash
npm install
npm start
```

Le site s'ouvre sur http://localhost:1234. Pour une version de production : `npm run build`.

## Technique

- JavaScript sans framework, modules ES, [Parcel 2](https://parceljs.org) et LESS.
- Les données viennent de `swapi.info` (avec `swapi.dev` en secours) et sont gardées 7 jours dans le `localStorage`.
- Les coordonnées de la carte viennent du [Star Wars Galactic Map Project](https://github.com/parzivail/SWGalacticMap), qui reprend la grille de l'atlas de référence à partir de Wookieepedia. `scripts/build-galaxy.js` régénère `src/data/galaxy.json` à partir de ce jeu de données.
- Aucun visuel officiel ni inventé : en dehors du rendu des planètes, tout ce qui est affiché vient des données.

## Avant / après

La première version, réalisée pendant la formation :

![Ancienne version](./docs/ancienne-version.png)

---

Projet de fan non officiel. Star Wars et les noms associés appartiennent à leurs ayants droit.

## Déploiement

Le site est en ligne sur https://holonet.louben.pro (VPS, nginx dans Docker derrière Caddy).

```bash
npm run build
rsync -az --delete --exclude '*.map' dist/ deploy@178.16.131.249:apps/holonet/site/
ssh deploy@178.16.131.249 'chmod -R a+rX ~/apps/holonet/site'
```
