import { useEffect, useEffectEvent, useState } from 'react';
import { useMap, useMapEvents } from 'react-leaflet';
import { PLAYERS_REFRESH_MS } from '../config';
import { flyToFreeArea, getCenterFor } from '../map/view';
import type { BlockPosition } from '../transit/types';
import { isMotionReduced } from '../ui/motion';

/** Assez près pour voir autour du joueur. */
const FOLLOW_MIN_ZOOM = 6;

/** Temps pour revenir sur le joueur après un zoom, en secondes. */
const CATCH_UP_DURATION = 0.25;

interface PlayerFollowerProps {
  position: BlockPosition;
  isPlanOpen: boolean;
  onStop: () => void;
}

/** Garde un joueur au milieu de la zone libre, jusqu'à ce que l'on déplace la carte à la main. */
export function PlayerFollower({ position, isPlanOpen, onStop }: PlayerFollowerProps) {
  const { x, z } = position;
  const map = useMap();
  // Pendant un zoom, la carte est déjà en mouvement : on ne la déplace pas en plus.
  const [isZooming, setIsZooming] = useState(true);
  useMapEvents({
    dragstart: onStop,
    zoomstart: () => setIsZooming(true),
    moveend: () => setIsZooming(false),
  });

  const approach = useEffectEvent(() =>
    flyToFreeArea(map, position, Math.max(map.getZoom(), FOLLOW_MIN_ZOOM), isPlanOpen),
  );
  const center = useEffectEvent((duration: number) => {
    if (isZooming) return;
    map.panTo(getCenterFor(map, position, map.getZoom(), isPlanOpen), {
      animate: !isMotionReduced(),
      duration,
      easeLinearity: 1,
    });
  });

  useEffect(() => approach(), []);
  useEffect(() => center(CATCH_UP_DURATION), [isZooming, isPlanOpen]);
  // La carte avance à la même allure que le joueur, qui paraît donc immobile.
  useEffect(() => center(PLAYERS_REFRESH_MS / 1000), [x, z]);

  return null;
}
