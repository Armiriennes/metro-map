import { useState } from 'react';
import { useMap, useMapEvent } from 'react-leaflet';

/** Zoom de la carte, mis à jour une fois le mouvement terminé. */
export function useZoom(): number {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvent('zoomend', () => setZoom(map.getZoom()));
  return zoom;
}
