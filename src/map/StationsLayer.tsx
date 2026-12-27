import { divIcon } from 'leaflet';
import { Marker, useMapEvent } from 'react-leaflet';
import { stations } from '../transit/network';
import type { Station } from '../transit/types';
import { blockToLatLng } from './coordinates';
import styles from './StationsLayer.module.css';

const STATION_ICON = divIcon({ className: styles.station, iconSize: [15, 15] });

interface StationsLayerProps {
  /** Reçoit la station cliquée, ou null après un clic ailleurs sur la carte. */
  onSelect: (station: Station | null) => void;
}

export function StationsLayer({ onSelect }: StationsLayerProps) {
  // Leaflet ne transmet pas à la carte les clics faits sur un marqueur.
  useMapEvent('click', () => onSelect(null));

  return stations.map((station) => (
    <Marker
      key={station.id}
      position={blockToLatLng(station)}
      icon={STATION_ICON}
      eventHandlers={{ click: () => onSelect(station) }}
    />
  ));
}
