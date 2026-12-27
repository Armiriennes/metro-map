import { CRS } from 'leaflet';
import { MapContainer, TileLayer, useMapEvent } from 'react-leaflet';
import {
  INITIAL_CENTER,
  INITIAL_ZOOM,
  MAX_ZOOM,
  MIN_ZOOM,
  SHOW_PLAYERS,
  TILE_OPTIONS,
  TILES_URL,
} from '../config';
import type { Line, Station } from '../transit/types';
import { blockToLatLng } from './coordinates';
import { CursorCoordinates } from './CursorCoordinates';
import { MapView } from './MapView';
import styles from './MetroMap.module.css';
import { NetworkLayer } from './NetworkLayer';
import { PlayersLayer } from './PlayersLayer';
import { Selection } from './Selection';
import { WorldBorder } from './WorldBorder';
import { ZoomButtons } from './ZoomButtons';

interface MetroMapProps {
  station: Station | null;
  line: Line | null;
  onSelectStation: (station: Station) => void;
  /** Clic sur la carte, à côté des stations. */
  onBackgroundClick: () => void;
}

export function MetroMap({ station, line, onSelectStation, onBackgroundClick }: MetroMapProps) {
  return (
    <div className={styles.frame} data-line-open={line !== null}>
      <MapContainer
        className={styles.map}
        crs={CRS.Simple}
        center={blockToLatLng(INITIAL_CENTER)}
        zoom={INITIAL_ZOOM}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        zoomControl={false}
      >
        <TileLayer url={TILES_URL} {...TILE_OPTIONS} />
        <WorldBorder />
        <NetworkLayer onSelectStation={onSelectStation} />
        <Selection station={station} line={line} onSelectStation={onSelectStation} />
        {SHOW_PLAYERS && <PlayersLayer />}
        <CursorCoordinates />
        <ZoomButtons station={station} isPlanOpen={line !== null} />
        <MapView station={station} line={line} />
        <BackgroundClick onClick={onBackgroundClick} />
      </MapContainer>
    </div>
  );
}

/** Leaflet ne transmet pas à la carte les clics faits sur un marqueur. */
function BackgroundClick({ onClick }: { onClick: () => void }) {
  useMapEvent('click', onClick);
  return null;
}
