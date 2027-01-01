import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { PLAYERS_REFRESH_MS } from '../config';
import { getBlockSize } from '../map/coordinates';
import type { BlockPosition } from '../transit/types';
import { isMotionReduced } from '../ui/motion';

/**
 * Fait glisser un marqueur d'une position à la suivante, au lieu de le faire sauter à chaque lecture.
 * Leaflet le pose tout de suite à sa nouvelle place : on l'affiche en retard, puis le retard s'efface.
 */
export function useGlide(element: HTMLElement, { x, z }: BlockPosition) {
  const map = useMap();
  const previous = useRef({ x, z });

  useEffect(() => {
    const { x: fromX, z: fromZ } = previous.current;
    previous.current = { x, z };
    if ((fromX === x && fromZ === z) || isMotionReduced()) return;

    // S'il glissait encore, il repart de là où on le voit.
    const [left, top] = getTranslation(element);
    const scale = getBlockSize(map.getZoom());
    const delay = [left + (fromX - x) * scale, top + (fromZ - z) * scale];

    // Une téléportation n'est pas un déplacement.
    if (Math.hypot(...delay) > map.getSize().x) return;
    element.animate([{ translate: `${delay[0]}px ${delay[1]}px` }, { translate: '0px 0px' }], {
      duration: PLAYERS_REFRESH_MS,
    });
  }, [map, element, x, z]);
}

function getTranslation(element: HTMLElement): number[] {
  const [left = 0, top = 0] = getComputedStyle(element)
    .translate.split(' ')
    .map((length) => parseFloat(length) || 0);
  return [left, top];
}
