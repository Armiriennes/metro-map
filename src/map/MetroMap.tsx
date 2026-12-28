import { CRS } from 'leaflet';
import { MapContainer, TileLayer } from 'react-leaflet';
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
import { LinePicker } from './LinePicker';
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
  areNamesShown: boolean;
  onSelectStation: (station: Station) => void;
  onSelectLine: (line: Line) => void;
  /** Clic sur la carte, loin de toute ligne et de toute station. */
  onBackgroundClick: () => void;
}

export function MetroMap({
  station,
  line,
  areNamesShown,
  onSelectStation,
  onSelectLine,
  onBackgroundClick,
}: MetroMapProps) {
  return (
    <div
      className={styles.frame}
      data-line-open={line !== null}
      data-names={areNamesShown ? 'shown' : 'hidden'}
    >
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
        <LinePicker onSelectLine={onSelectLine} onBackgroundClick={onBackgroundClick} />
        {SHOW_PLAYERS && <PlayersLayer />}
        <CursorCoordinates />
        <ZoomButtons station={station} isPlanOpen={line !== null} />
        <MapView station={station} line={line} />
      </MapContainer>
    </div>
  );
}
