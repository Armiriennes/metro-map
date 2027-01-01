# Metro Armiriennes

Carte interactive des transports d'un serveur Minecraft : les lignes et les stations sont dessinées par-dessus les tuiles de [squaremap](https://github.com/jpenilla/squaremap).

React 19, TypeScript, Vite et Leaflet (via react-leaflet).

## Lancer le projet

```bash
npm install
cp .env.example .env
npm run dev
```

| Variable              | Rôle                                                      |
| --------------------- | --------------------------------------------------------- |
| `VITE_MAP_URL`        | Adresse du serveur squaremap, sans `/` à la fin           |
| `VITE_WORLD_MAP_NAME` | Nom du monde côté squaremap                               |
| `VITE_SHOW_PLAYERS`   | `true` pour afficher les joueurs connectés, sinon `false` |

### Afficher les joueurs

Leur position vient du fichier `tiles/players.json` du serveur squaremap. Or squaremap n'autorise pas un autre site à le lire (CORS) : le site passe donc par un relais, `/players.php`.

- En développement, `vite.config.ts` joue ce rôle.
- En production, c'est `server/players.php`. `npm run build` le copie dans `dist/` avec l'adresse du serveur.

L'hébergement doit exécuter du PHP et autoriser les connexions sortantes vers le port de squaremap. Pour vérifier, ouvrir `/players.php` sur le site : la page affiche la liste des joueurs, ou la raison de l'échec.

Si le relais échoue, la carte fonctionne normalement, mais sans les joueurs.

Chaque visiteur interroge le relais une fois par seconde, sauf si son onglet est caché ou s'il a éteint les joueurs.

Les tuiles sont lues directement sur le serveur squaremap. S'il n'est pas en HTTPS, le site doit rester en HTTP : le navigateur bloquerait sinon le fond de carte.

## Raccourcis

| Geste                   | Effet                                                                  |
| ----------------------- | ---------------------------------------------------------------------- |
| Clic sur une station    | Ouvrir sa fiche, ou remplir l'itinéraire s'il attend un nom de station |
| Clic sur une ligne      | Ouvrir son plan                                                        |
| Clic sur un joueur      | Dans la liste : le suivre, jusqu'à ce que l'on déplace la carte        |
| `/`                     | Rechercher une station                                                 |
| Échap                   | Fermer le dernier panneau ouvert, ou arrêter de suivre un joueur       |
| Clic droit sur la carte | Copier les coordonnées X et Z du bloc sous la souris                   |

## Calcul d'itinéraire

Le calcul avance par tours, et chaque tour ajoute un véhicule. C'est le principe de l'algorithme RAPTOR.

1. Au premier tour, on note en combien de temps on atteint chaque station sans changer.
2. Au tour suivant, on repart de ces stations avec un véhicule de plus. Si l'on arrive quelque part plus tôt qu'avant, le nouveau temps remplace l'ancien. On laisse tomber les stations que l'on atteint plus tard que l'arrivée : elles ne peuvent plus servir.
3. On s'arrête quand un tour n'améliore plus rien.

On propose le meilleur trajet de chaque tour. Le premier de la liste est le plus rapide ou, avec « Le moins de correspondances », celui qui en a le moins, même s'il est plus long.

| Règle                                                                                                           | Où la changer                                |
| --------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Le temps à bord est la longueur du tracé divisée par la vitesse du mode de transport                            | `MODES`, dans `transit/modes.ts`             |
| Une correspondance prend 30 secondes                                                                            | `TRANSFER_DURATION`, dans `transit/trips.ts` |
| On ne marche qu'entre deux stations reliées à pied, à 4,317 blocs par seconde                                   | `WALKING_SPEED`, dans `transit/rides.ts`     |
| Le tram est si lent qu'on ne le prend que pour quitter ou rejoindre une station que rien d'autre ne dessert     | `isLocal`, dans `MODES`                      |
| Un mode de transport barré dans le panneau n'est jamais pris                                                    | `findTrips`, dans `transit/trips.ts`         |
| Avec « Stations accessibles seulement », on ne monte, ne change et ne descend que dans des stations accessibles | `isAccessible`, dans `data/nodes.json`       |

## Organisation du code

```
src/
├── App.tsx           assemble la carte et les panneaux
├── usePanels.ts      ce qui est ouvert : itinéraire, fiche d'une station, plan d'une ligne, joueur suivi
├── useShownModes.ts  modes de transport affichés sur la carte
├── layout.ts         place prise par les panneaux
├── config.ts         adresses, tuiles, zooms, bordure du monde
├── data/             les stations et les virages dans nodes.json, un fichier par ligne dans lines/
├── transit/          le réseau : lecture des JSON, modes, ce qui est affiché, voies partagées, tracés, plan d'une ligne, recherche, itinéraires
├── map/              la carte et ses couches
├── column/           colonne de gauche : recherche, liste des lignes, fiche d'une station
├── trip/             itinéraire, dans la même colonne : départ et arrivée, réglages, trajets proposés, étapes
├── plan/             plan d'une ligne, en bas de l'écran
├── players/          joueurs connectés : lecture, liste, repères sur la carte, suivi
├── ui/               pastilles de lignes, icônes, boutons, champ qui trouve une station, animations
└── assets/           police et photos des stations
```

- `transit/` ne dépend ni de React ni de Leaflet. Le format des JSON est décrit dans `data/records.ts`, et seul `transit/network.ts` s'en sert.
- Le dessin du réseau dépend des modes de transport affichés (`transit/shownNetwork.ts`). En masquer un resserre les lignes qui restent, et fait disparaître les stations qu'il est seul à desservir.
- Chaque composant a son fichier `.module.css` à côté de lui.
- Tout ce qui s'ouvre, se replie ou se ferme suit la durée réglée dans `ui/motion.ts`. `ui/Crossfade.tsx` fait apparaître et disparaître un contenu en fondu, `ui/useSmoothHeights.ts` fait glisser les panneaux de la colonne vers leur nouvelle place. Si le système demande de réduire les animations, tout change d'un coup.
- Ce qui change souvent, comme les coordonnées de la souris, garde son état dans son propre composant : le reste de la carte n'est pas redessiné.

## Faire évoluer le réseau

Tout vient du dossier `data/` : la carte, les fiches, les plans de lignes et les itinéraires se mettent à jour avec lui. Les stations et les virages sont dans `nodes.json`, et chaque ligne a son fichier dans `lines/`.

**Ajouter une station** : une entrée dans `data/nodes.json` avec `"isStation": 1`, son nom et l'`id` de ses lignes. Il faut aussi l'insérer dans le tracé de chacune de ces lignes (`nodes`, dans leur fichier), et déposer sa photo dans `assets/img/<id>.png`. Un nœud avec `"isStation": 0` sert à faire tourner les rails.

**Rendre une station accessible** : `"isAccessible": 1` dans `data/nodes.json`.

**Relier deux stations à pied** : dans chacune des deux, `"isPedestrianLinked": 1` et `"PedestrianLinksToNode"` avec l'`id` de l'autre.

**Ajouter une ligne** : copier dans `data/lines/` le fichier d'une ligne du même mode, puis changer `name`, `hex` et `nodes`, l'`id` des nœuds traversés, dans l'ordre. Pas besoin de chercher un `id` libre : si celui de la ligne est déjà pris, un message donne le prochain. Le nom du fichier est libre. `thickness`, `style` et `visible` ne sont pas pris en compte : l'allure d'une ligne vient de son `type`.

**Faire passer une ligne sans arrêt** : une ligne ne s'arrête que dans les stations qui la citent dans leur champ `lines`. Sur la carte, elle contourne le rond des autres stations de son tracé. Elles n'apparaissent pas sur son plan.

**Ajouter un embranchement** : une ligne du même `type`, avec le nom de la ligne principale suivi d'une minuscule. « LGV 1a » et « LGV 1b » s'affichent avec « LGV 1 ». Son tracé part du nœud où elle quitte la ligne principale, ou d'un peu avant.

**Faire passer plusieurs lignes sur la même voie** : il suffit que leurs tracés utilisent les mêmes nœuds. Elles sont alors dessinées côte à côte.

**Ajouter un tram** : `"type": "Tram"` dans le fichier de la ligne. Couleurs qui se distinguent bien des lignes existantes : `0077BB`, `BB0066`, `999900`, `8877AA`.

**Changer l'allure ou la vitesse d'un mode de transport** : la table `MODES` de `transit/modes.ts`. Elle fixe pour chaque mode le trait, son épaisseur, la forme des pastilles et la vitesse qui sert aux temps de parcours et aux itinéraires. Son ordre est celui des listes, des correspondances et de l'empilement des traits sur la carte.

**Ajouter un autre mode de transport** : une entrée dans cette même table. En attendant, un `type` inconnu s'affiche avec une pastille carrée et un trait plein, à la vitesse d'un wagonnet.

### Erreurs dans les données

`npm run dev` et `npm run build` refusent des données incohérentes, et disent quoi corriger : un `id` pris deux fois, un champ absent ou mal écrit, un nœud ou une ligne qui n'existe pas, une station qui cite une ligne dont le tracé ne passe pas par elle. Les règles sont dans `data/records.ts`.
