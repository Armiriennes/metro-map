import { memo } from 'react';
import { Pane } from 'react-leaflet';
import { getStationPosition, getStationSpan } from '../transit/bundles';
import { groupByMode } from '../transit/modes';
import { lines } from '../transit/network';
import type { ShownNetwork } from '../transit/shownNetwork';
import { getTrackPaths } from '../transit/tracks';
import type { Line, Station } from '../transit/types';
import { getNetworkLabels } from './labels';
import styles from './NetworkLayer.module.css';
import { getLaneSize, getLaneWidth, getStationSize } from './scale';
import { StationMarker } from './StationMarker';
import { StationTooltip } from './StationTooltip';
import { Tracks } from './Tracks';
import { useZoom } from './useZoom';

/** Dans l'ordre inverse de l'affichage : la première ligne, un TGV, est dessinée en dernier, au-dessus. */
const modes = groupByMode(lines)
  .reverse()
  .map((mode) => ({ ...mode, lines: mode.lines.reverse() }));

interface NetworkLayerProps {
  network: ShownNetwork;
  onSelectStation: (station: Station) => void;
}

/**
 * Le réseau affiché : les lignes, côte à côte sur les voies partagées, et les stations.
 * Grâce à memo, il n'est redessiné que s'il change ou au changement de zoom, pas à chaque panneau.
 */
export const NetworkLayer = memo(function NetworkLayer({
  network,
  onSelectStation,
}: NetworkLayerProps) {
  const zoom = useZoom();
  const laneSize = getLaneSize(zoom);
  const labels = getNetworkLabels(network, zoom);

  // Une ligne masquée reste dans la page, sans tracé : elle retrouve ainsi sa place dans l'empilement.
  const toTrack = (line: Line) => ({
    line,
    paths: network.lines.includes(line) ? getTrackPaths(network, line, laneSize) : [],
  });

  return (
    <>
      <Pane name="tracks" className={styles.tracks} style={{ zIndex: 410 }}>
        {modes.map((mode) => (
          <Tracks key={mode.label} tracks={mode.lines.map(toTrack)} zoom={zoom} />
        ))}
      </Pane>

      <Pane name="stations" className={styles.stations} style={{ zIndex: 600 }}>
        {network.stations.map((station) => (
          <StationMarker
            key={station.id}
            station={station}
            position={getStationPosition(network, station, laneSize)}
            size={getStationSize(zoom)}
            stretch={getStationSpan(network, station).lanes * getLaneWidth(zoom)}
            angle={getStationSpan(network, station).angle}
            label={labels.get(station)}
            onSelect={onSelectStation}
          >
            <StationTooltip station={station} />
          </StationMarker>
        ))}
      </Pane>
    </>
  );
});
