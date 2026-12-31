/** Déplacements de la carte, dans la zone que les panneaux laissent libre. */
import type { LatLng, Map as LeafletMap } from 'leaflet';
import type { BlockPosition } from '../transit/types';
import { blockToLatLng } from './coordinates';
import { getFreeArea } from './freeArea';

/** Centre à donner à la carte pour qu'un point tombe au milieu de la zone libre. */
export function getCenterFor(
  map: LeafletMap,
  position: BlockPosition,
  zoom: number,
  isPlanOpen: boolean,
): LatLng {
  const shift = getFreeArea(map, isPlanOpen).getCenter().subtract(map.getSize().divideBy(2));
  return map.unproject(map.project(blockToLatLng(position), zoom).subtract(shift), zoom);
}

/** Amène un point au milieu de la zone libre. */
export function flyToFreeArea(
  map: LeafletMap,
  position: BlockPosition,
  zoom: number,
  isPlanOpen: boolean,
) {
  map.flyTo(getCenterFor(map, position, zoom, isPlanOpen), zoom, getMotion());
}

export function getMotion() {
  return isMotionReduced() ? { animate: false } : { duration: 0.6 };
}

/** Réglage du système « réduire les animations ». */
export function isMotionReduced(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
