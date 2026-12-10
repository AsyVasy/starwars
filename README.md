# HoloNet · Archives galactiques

**En ligne : [holonet.louben.pro](https://holonet.louben.pro)**

![Accueil](./docs/accueil.png)

Au départ, c'était un exercice de formation : afficher les personnages, planètes et vaisseaux renvoyés par l'API [SWAPI](https://swapi.info). HoloNet reprend la même idée et la pousse beaucoup plus loin : toutes les données de l'API sont chargées, reliées entre elles et complétées par des sources réelles (Wookieepedia, la Databank StarWars.com, Rebrickable).

Règle du projet : rien d'inventé. Les valeurs de l'API sont affichées telles quelles, et chaque information ajoutée renvoie à sa source. Seul le rendu 3D des planètes est une illustration.

## Avant / après

| Version de formation | HoloNet |
| --- | --- |
| ![Ancienne version](./docs/ancienne-version.png) | ![HoloNet](./docs/fiche.png) |

## Ce qu'on peut faire

- **Archives** : 82 personnages, 60 planètes, 36 vaisseaux, 39 véhicules, 37 espèces et 6 films, avec filtres et tris.
- **Recherche globale** : depuis le champ de l'accueil, la touche `/` ou `Ctrl/Cmd + K`.
- **Fiches détaillées** : chaque statistique est située par rapport au reste des archives, et chaque lien de l'API (planète natale, pilotes, films…) devient une pastille cliquable.
- **Images** : personnages, espèces, vaisseaux et véhicules illustrés par l'image principale de leur page [Wookieepedia](https://starwars.fandom.com), affichée depuis sa source avec un lien de crédit.
- **Sources officielles** : lien vers la fiche de la Databank StarWars.com quand elle existe (adresse vérifiée).
- **À l'écran** : apparitions dans les films de toute la saga et dans les séries, d'après la section « Appearances » de Wookieepedia (les simples mentions ne sont pas comptées).
- **En LEGO** : sets des vaisseaux et véhicules, minifigs des personnages, d'après [Rebrickable](https://rebrickable.com).
- **Carte galactique** : chaque planète à sa position officielle sur la grille de la galaxie, au milieu des 5 444 systèmes répertoriés, avec le trajet de chaque film.
- **À l'échelle** : la flotte entière comparée en échelle logarithmique ou réelle, deux engins côte à côte, et la toise des personnages.
- **Chronologie** : ordre de sortie contre ordre de l'histoire, et la présence des personnages par épisode.
- **Planètes en 3D** : rendues à partir de leur climat, de leur terrain et de leur pourcentage d'eau. La forme des continents et les nuages sont générés.

| Carte galactique | Personnage |
| --- | --- |
| ![Carte](./docs/galaxie.png) | ![Boba Fett](./docs/personnage.png) |

| À l'échelle | En LEGO |
| --- | --- |
| ![Échelle](./docs/echelle.png) | ![LEGO](./docs/lego.png) |

## Technique

- JavaScript sans framework (modules ES), [Parcel 2](https://parceljs.org) et LESS, routeur par hash.
- Planètes et carte galactique dessinées en Canvas 2D (sans bibliothèque 3D), comparateurs en SVG.
- Données SWAPI chargées en direct depuis `swapi.info` (avec `swapi.dev` en secours) et gardées 7 jours dans le `localStorage`.
- Les données externes sont préparées par des scripts, puis livrées en JSON avec le site :

| Script | Source | Fichier produit |
| --- | --- | --- |
| `scripts/build-galaxy.js` | [Star Wars Galactic Map Project](https://github.com/parzivail/SWGalacticMap) | `src/data/galaxy.json` |
| `scripts/build-images.js` | API Wookieepedia | `src/data/images.json` |
| `scripts/build-links.js` | Wookieepedia et StarWars.com | `src/data/links.json` |
| `scripts/build-lego.js` | API Rebrickable (clé dans `.env` : `REBRICKABLE_KEY=…`, non versionné) | `src/data/lego.json` |

- Lighthouse (accueil en production) : 100 en accessibilité, bonnes pratiques et SEO ; performance 99 sur ordinateur et 91 sur mobile.

## Lancer le projet

```bash
npm install
npm start
```

Le site s'ouvre sur http://localhost:1234. Pour une version de production : `npm run build` (dossier `dist/`).

## Déploiement

Le site est servi par nginx dans Docker, derrière Caddy, sur un VPS. Après `npm run build`, le contenu de `dist/` est copié dans le dossier servi :

```bash
rsync -az --delete dist/ <utilisateur>@<serveur>:apps/holonet/site/
```

---

Projet de fan non officiel. Star Wars, ses images et les noms associés appartiennent à Lucasfilm. Un projet [Louben Labs](https://louben.pro/projets/holonet/).
