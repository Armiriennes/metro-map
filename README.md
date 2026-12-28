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

Leur position vient du fichier `tiles/players.json` du serveur squaremap. Or squaremap n'autorise pas un autre site à le lire (CORS).

- En développement, il n'y a rien à faire : `vite.config.ts` relaie `/tiles` vers le serveur.
- En production, le serveur web du site doit faire ce relais. Avec nginx :

  ```nginx
  location /tiles/ {
      proxy_pass http://your.server:port;
  }
  ```

  Compiler ensuite avec une adresse vide, par exemple grâce à un fichier `.env.production` qui contient `VITE_MAP_URL=`. Les tuiles et les joueurs passent alors par le site.

Sans ce relais, la carte fonctionne normalement, mais sans les joueurs.

## Raccourcis

| Geste                   | Effet                                                |
| ----------------------- | ---------------------------------------------------- |
| Clic sur une station    | Ouvrir sa fiche                                      |
| Clic sur une ligne      | Ouvrir son plan                                      |
| `/`                     | Rechercher une station                               |
| Échap                   | Fermer le dernier panneau ouvert                     |
| Clic droit sur la carte | Copier les coordonnées X et Z du bloc sous la souris |

## Organisation du code

```
src/
├── App.tsx        assemble la carte et les panneaux
├── usePanels.ts   panneaux ouverts : fiche d'une station, plan d'une ligne
├── layout.ts      place prise par les panneaux
├── config.ts      adresses, tuiles, zooms, bordure du monde
├── data/          lines.json et nodes.json
├── transit/       le réseau : lecture des JSON, modes, voies partagées, plan d'une ligne, recherche
├── map/           la carte et ses couches
├── column/        colonne de gauche : recherche, liste des lignes, fiche d'une station
├── plan/          plan d'une ligne, en bas de l'écran
├── ui/            pastilles de lignes, icônes, boutons
└── assets/        police et photos des stations
```

- `transit/` ne dépend ni de React ni de Leaflet. `transit/network.ts` est le seul fichier qui connaît le format des JSON.
- Chaque composant a son fichier `.module.css` à côté de lui.
- Ce qui change souvent, comme les coordonnées de la souris, garde son état dans son propre composant : le reste de la carte n'est pas redessiné.

## Faire évoluer le réseau

Tout vient des deux JSON : la carte, les fiches et les plans de lignes se mettent à jour avec eux.

**Ajouter une station** : une entrée dans `data/nodes.json` avec `"isStation": 1`, son nom et l'`id` de ses lignes. Il faut aussi l'insérer dans le tracé de chacune de ces lignes (`nodes` dans `data/lines.json`), et déposer sa photo dans `assets/img/<id>.png`. Un nœud avec `"isStation": 0` sert à faire tourner les rails.

**Ajouter une ligne** : une entrée dans `data/lines.json`, avec dans `nodes` l'`id` des nœuds traversés, dans l'ordre. Le champ `visible` n'est pas encore pris en compte.

**Faire passer une ligne sans arrêt** : une ligne ne s'arrête que dans les stations qui la citent dans leur champ `lines`. Les autres stations de son tracé sont traversées, et n'apparaissent pas sur son plan.

**Ajouter un embranchement** : une ligne du même `type`, avec le nom de la ligne principale suivi d'une minuscule. « LGV 1a » et « LGV 1b » s'affichent avec « LGV 1 ». Son tracé part du nœud où elle quitte la ligne principale, ou d'un peu avant.

**Faire passer plusieurs lignes sur la même voie** : il suffit que leurs tracés utilisent les mêmes nœuds. Elles sont alors dessinées côte à côte.

**Ajouter un tram** : `"type": "Tram"` dans `data/lines.json`. Couleurs qui se distinguent bien des lignes existantes : `0077BB`, `BB0066`, `999900`, `8877AA`.

**Changer l'allure ou la vitesse d'un mode de transport** : la table `MODES` de `transit/modes.ts`. Elle fixe pour chaque mode le trait, son épaisseur, la forme des pastilles et la vitesse qui sert au temps de parcours. Son ordre est celui des listes, des correspondances et de l'empilement des traits sur la carte.

**Ajouter un autre mode de transport** : une entrée dans cette même table. En attendant, un `type` inconnu s'affiche avec une pastille carrée et un trait plein, à la vitesse d'un wagonnet.

`npm run build` échoue si un champ a le mauvais type, ou s'il manque un champ à une ligne. Un tracé qui passe par un nœud inexistant déclenche une erreur qui nomme la ligne et le nœud.
