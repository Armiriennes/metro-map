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
import { getShownNetwork } from '../transit/shownNetwork';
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
  /** Modes de transport affichés, par leur nom. */
  shownModes: string[];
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
  shownModes,
  areNamesShown,
  arePlayersShown,
  isAccessibleOnly,
  followed,
  onSelectStation,
  onSelectLine,
  onBackgroundClick,
  onStopFollowing,
}: MetroMapProps) {
  // Ce que l'on ouvre ressort sur la carte, même si son mode de transport est masqué.
  const opened = line ? [line] : (trip?.legs ?? []).flatMap((leg) => leg.line ?? []);
  const network = getShownNetwork(shownModes, opened);

  return (
    <div
      className={styles.frame}
      data-highlighting={line !== null || trip !== null}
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
        <NetworkLayer network={network} onSelectStation={onSelectStation} />
        <Selection
          network={network}
          station={station}
          line={line}
          tripEnds={tripEnds}
          trip={trip}
          onSelectStation={onSelectStation}
        />
        <LinePicker
          network={network}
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
