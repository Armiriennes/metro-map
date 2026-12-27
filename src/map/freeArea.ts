import { bounds } from 'leaflet';
import type { Bounds, Map as LeafletMap } from 'leaflet';
import { COLUMN_WIDTH, PLAN_HEIGHT } from '../layout';

/** Partie de la carte que les panneaux ne recouvrent pas, en pixels, réduite d'une marge. */
export function getFreeArea(map: LeafletMap, isPlanOpen: boolean, margin = 0): Bounds {
  const { x: width, y: height } = map.getSize();
  const bottom = isPlanOpen ? height - PLAN_HEIGHT : height;
  return bounds([COLUMN_WIDTH + margin, margin], [width - margin, bottom - margin]);
}
