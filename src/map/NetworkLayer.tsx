import { memo } from 'react';
import { Pane } from 'react-leaflet';
import { getStationSpan, getTrackPaths } from '../transit/bundles';
import { lines, stations } from '../transit/network';
import type { Station } from '../transit/types';
import { getNetworkLabels } from './labels';
import styles from './NetworkLayer.module.css';
import { getLaneSize, getLaneWidth, getStationSize, getTrackWidth } from './scale';
import { StationMarker } from './StationMarker';
import { StationTooltip } from './StationTooltip';
import { Tracks } from './Tracks';
import { useZoom } from './useZoom';

interface NetworkLayerProps {
  onSelectStation: (station: Station) => void;
}

/**
 * Tout le réseau : les lignes, côte à côte sur les voies partagées, et les stations.
 * Grâce à memo, il n'est recalculé qu'au changement de zoom, jamais à l'ouverture d'un panneau.
 */
export const NetworkLayer = memo(function NetworkLayer({ onSelectStation }: NetworkLayerProps) {
  const zoom = useZoom();
  const labels = getNetworkLabels(zoom);
  const tracks = lines.map((line) => ({ line, paths: getTrackPaths(line, getLaneSize(zoom)) }));

  return (
    <>
      <Pane name="tracks" className={styles.tracks} style={{ zIndex: 410 }}>
        <Tracks tracks={tracks} width={getTrackWidth(zoom)} />
      </Pane>

      <Pane name="stations" className={styles.stations} style={{ zIndex: 600 }}>
        {stations.map((station) => (
          <StationMarker
            key={station.id}
            station={station}
            size={getStationSize(zoom)}
            stretch={getStationSpan(station).lanes * getLaneWidth(zoom)}
            angle={getStationSpan(station).angle}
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
