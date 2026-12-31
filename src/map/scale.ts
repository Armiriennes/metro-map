/** Taille de ce qui est dessiné sur la carte, selon le zoom. */
import type { Line } from '../transit/types';
import { getBlockSize } from './coordinates';
import type { HighlightedStop } from './highlight';

/** Espace entre deux traits côte à côte, en pixels. */
const LANE_GAP = 1.4;

/** Épaisseur d'une ligne de métro, en pixels : plus fine quand la carte est dézoomée. */
function getMetroWidth(zoom: number): number {
  if (zoom >= 5) return 5;
  return zoom === 4 ? 4 : 3;
}

/** Largeur d'une file sur une voie partagée, en pixels : une ligne de métro et un mince espace. */
export function getLaneWidth(zoom: number): number {
  return getMetroWidth(zoom) + LANE_GAP;
}

/** La même largeur, en blocs. */
export function getLaneSize(zoom: number): number {
  return getLaneWidth(zoom) / getBlockSize(zoom);
}

/** Épaisseur du trait d'une ligne, en pixels : il remplit sa file, à l'espace près. */
export function getTrackWidth(line: Line, zoom: number): number {
  return line.mode.width * getLaneWidth(zoom) - LANE_GAP;
}

/** Ce que l'on ajoute au diamètre d'une station qui ressort, selon son rôle, en pixels. */
export const EXTRA_STATION_SIZE: Record<HighlightedStop['role'] | 'selected', number> = {
  stop: 0,
  transfer: 2,
  departure: 9,
  arrival: 9,
  selected: 9,
};

/** Diamètre d'une station, en pixels. */
export function getStationSize(zoom: number): number {
  return getMetroWidth(zoom) + 10;
}
