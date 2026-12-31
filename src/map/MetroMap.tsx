import { CRS } from 'leaflet';
import { MapContainer, TileLayer } from 'react-leaflet';
import {
  INITIAL_CENTER,
  INITIAL_ZOOM,
  MAX_ZOOM,
  MIN_ZOOM,
  TILE_OPTIONS,
  TILES_URL,
} from '../config';
import { PlayersLayer } from '../players/PlayersLayer';
import type { Trip, TripEnds } from '../transit/trips';
import type { Line, Station } from '../transit/types';
import { blockToLatLng } from './coordinates';
import { CursorCoordinates } from './CursorCoordinates';
import { LinePicker } from './LinePicker';
import { MapView } from './MapView';
import styles from './MetroMap.module.css';
import { NetworkLayer } from './NetworkLayer';
import { Selection } from './Selection';
import { WorldBorder } from './WorldBorder';
import { ZoomButtons } from './ZoomButtons';

interface MetroMapProps {
  station: Station | null;
  line: Line | null;
  tripEnds: TripEnds | null;
  trip: Trip | null;
  areLinesShown: boolean;
  areNamesShown: boolean;
  arePlayersShown: boolean;
  /** L'itinéraire ouvert ne passe que par des stations accessibles. */
  isAccessibleOnly: boolean;
  /** Identifiant du joueur que la carte suit. */
  followed: string | null;
  onSelectStation: (station: Station) => void;
  onSelectLine: (line: Line) => void;
  /** Clic sur la carte, loin de toute ligne et de toute station. */
  onBackgroundClick: () => void;
  onStopFollowing: () => void;
}

export function MetroMap({
  station,
  line,
  tripEnds,
  trip,
  areLinesShown,
  areNamesShown,
  arePlayersShown,
  isAccessibleOnly,
  followed,
  onSelectStation,
  onSelectLine,
  onBackgroundClick,
  onStopFollowing,
}: MetroMapProps) {
  return (
    <div
      className={styles.frame}
      data-highlighting={line !== null || trip !== null}
      data-lines={areLinesShown ? 'shown' : 'hidden'}
      data-names={areNamesShown ? 'shown' : 'hidden'}
      data-accessible-only={isAccessibleOnly}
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
        <Selection
          station={station}
          line={line}
          tripEnds={tripEnds}
          trip={trip}
          onSelectStation={onSelectStation}
        />
        <LinePicker
          isEnabled={areLinesShown}
          onSelectLine={onSelectLine}
          onBackgroundClick={onBackgroundClick}
        />
        {arePlayersShown && (
          <PlayersLayer
            followed={followed}
            isPlanOpen={line !== null}
            onStopFollowing={onStopFollowing}
          />
        )}
        <CursorCoordinates />
        <ZoomButtons station={station} isPlanOpen={line !== null} />
        <MapView station={station} line={line} trip={trip} />
      </MapContainer>
    </div>
  );
}
