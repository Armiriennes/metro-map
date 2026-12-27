import { Rectangle } from 'react-leaflet';
import { WORLD_BORDER } from '../config';
import { blockToLatLng } from './coordinates';

const BOUNDS = [
  blockToLatLng({ x: -WORLD_BORDER, z: -WORLD_BORDER }),
  blockToLatLng({ x: WORLD_BORDER, z: WORLD_BORDER }),
];

export function WorldBorder() {
  return <Rectangle bounds={BOUNDS} pathOptions={{ color: 'pink', weight: 3, fill: false }} />;
}
