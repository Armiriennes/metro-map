import type { LatLng, LatLngTuple } from 'leaflet';
import type { BlockPosition } from '../transit/types';

/** Échelle de la carte : une unité Leaflet représente 32 blocs. */
const BLOCKS_PER_UNIT = 32;

// En jeu, z augmente vers le sud ; dans Leaflet, la latitude augmente vers le nord.

export function blockToLatLng({ x, z }: BlockPosition): LatLngTuple {
  return [-z / BLOCKS_PER_UNIT, x / BLOCKS_PER_UNIT];
}

/** Position exacte, avec ses décimales. */
export function latLngToPosition({ lat, lng }: LatLng): BlockPosition {
  return { x: lng * BLOCKS_PER_UNIT, z: -lat * BLOCKS_PER_UNIT };
}

/** Bloc dans lequel tombe un point de la carte. */
export function latLngToBlock(latlng: LatLng): BlockPosition {
  const { x, z } = latLngToPosition(latlng);
  return { x: Math.floor(x), z: Math.floor(z) };
}

/** Taille d'un bloc à l'écran, en pixels. */
export function getBlockSize(zoom: number): number {
  return 2 ** zoom / BLOCKS_PER_UNIT;
}
