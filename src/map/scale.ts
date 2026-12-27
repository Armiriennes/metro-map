/** Taille de ce qui est dessiné sur la carte, selon le zoom. */
import { getBlockSize } from './coordinates';

/** Épaisseur des traits, en pixels : plus fins quand la carte est dézoomée. */
export function getTrackWidth(zoom: number): number {
  if (zoom >= 5) return 5;
  return zoom === 4 ? 4 : 3;
}

/** Diamètre d'une station, en pixels. */
export function getStationSize(zoom: number): number {
  return getTrackWidth(zoom) + 10;
}

/** Largeur d'une file sur une voie partagée, en pixels : un trait et un mince espace. */
export function getLaneWidth(zoom: number): number {
  return getTrackWidth(zoom) + 1.4;
}

/** La même largeur, en blocs. */
export function getLaneSize(zoom: number): number {
  return getLaneWidth(zoom) / getBlockSize(zoom);
}
