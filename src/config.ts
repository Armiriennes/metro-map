/** Réglages de la carte. Ce qui dépend du serveur vient du fichier .env. */

const MAP_URL = import.meta.env.VITE_MAP_URL;

export const TILES_URL = `${MAP_URL}/tiles/${import.meta.env.VITE_WORLD_MAP_NAME}/{z}/{x}_{y}.png`;

/**
 * squaremap fournit des images de 512 px, du niveau 0 au niveau 3.
 * On les affiche sur 256 px (net même sur écran Retina), donc avec un niveau de moins que le zoom.
 */
export const TILE_OPTIONS = {
  tileSize: 256,
  zoomOffset: -1,
  minNativeZoom: 1,
  maxNativeZoom: 4,
};

/** Vue d'ouverture, en blocs : le cœur du réseau, à droite de la liste des lignes. */
export const INITIAL_CENTER = { x: -80, z: -100 };
export const INITIAL_ZOOM = 4;
export const MIN_ZOOM = 0;
export const MAX_ZOOM = 10;

/** La zone jouable va de -8000 à 8000 blocs sur les deux axes. */
export const WORLD_BORDER = 8000;

export const SHOW_PLAYERS = import.meta.env.VITE_SHOW_PLAYERS === 'true';
export const PLAYERS_URL = `http://game01.ni-games.fr:20114/tiles/players.json`;
export const PLAYERS_REFRESH_MS = 1000;
