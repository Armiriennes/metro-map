import { DomEvent } from 'leaflet';
import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { MAX_ZOOM, MIN_ZOOM } from '../config';
import type { Station } from '../transit/types';
import { blockToLatLng } from './coordinates';
import { getFreeArea } from './freeArea';
import { useZoom } from './useZoom';
import styles from './ZoomButtons.module.css';

interface ZoomButtonsProps {
  station: Station | null;
  isPlanOpen: boolean;
}

/**
 * Boutons + et −. Ceux de Leaflet zooment au centre de l'écran, en partie caché par les panneaux.
 * Ceux-ci gardent en place la station choisie, sinon le milieu de la zone libre.
 */
export function ZoomButtons({ station, isPlanOpen }: ZoomButtonsProps) {
  const map = useMap();
  const zoom = useZoom();
  const container = useRef<HTMLDivElement>(null);

  // Sans cela, un clic sur un bouton compterait aussi comme un clic sur la carte.
  useEffect(() => {
    if (container.current) DomEvent.disableClickPropagation(container.current);
  }, []);

  function zoomBy(step: number) {
    const freeArea = getFreeArea(map, isPlanOpen);
    const target = station && map.latLngToContainerPoint(blockToLatLng(station));
    const anchor = target && freeArea.contains(target) ? target : freeArea.getCenter();
    map.setZoomAround(anchor, map.getZoom() + step);
  }

  return (
    <div ref={container} className={styles.buttons}>
      <button onClick={() => zoomBy(1)} disabled={zoom >= MAX_ZOOM} aria-label="Zoomer">
        +
      </button>
      <button onClick={() => zoomBy(-1)} disabled={zoom <= MIN_ZOOM} aria-label="Dézoomer">
        −
      </button>
    </div>
  );
}
