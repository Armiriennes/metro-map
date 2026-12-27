import { Pane } from 'react-leaflet';
import { getFullPaths, getStationSpan, getStopPosition } from '../transit/bundles';
import { getStops } from '../transit/network';
import type { Line, Station } from '../transit/types';
import { getSelectionLabels } from './labels';
import { getLaneSize, getLaneWidth, getStationSize, getTrackWidth } from './scale';
import { StationMarker } from './StationMarker';
import { StationTooltip } from './StationTooltip';
import { Tracks } from './Tracks';
import { useZoom } from './useZoom';

/** La station choisie et les traits de la ligne ouverte sont un peu plus gros que le reste. */
const EXTRA_STATION_SIZE = 9;
const EXTRA_TRACK_WIDTH = 3;

interface SelectionProps {
  station: Station | null;
  line: Line | null;
  onSelectStation: (station: Station) => void;
}

/** Ce qui ressort par-dessus le réseau : la ligne ouverte et la station choisie. */
export function Selection({ station, line, onSelectStation }: SelectionProps) {
  const zoom = useZoom();
  const laneSize = getLaneSize(zoom);
  const size = getStationSize(zoom);
  const stops = line ? getStops(line) : [];
  const labels = getSelectionLabels(zoom, line, station);

  return (
    <>
      <Pane name="selected-line" style={{ zIndex: 610 }}>
        {line && (
          <Tracks
            tracks={[{ line, paths: getFullPaths(line, laneSize) }]}
            width={getTrackWidth(zoom) + EXTRA_TRACK_WIDTH}
          />
        )}
      </Pane>

      <Pane name="selected-stations" style={{ zIndex: 620 }}>
        {line &&
          stops.map((stop) => (
            <StationMarker
              key={stop.id}
              station={stop}
              position={getStopPosition(stop, line, laneSize)}
              size={stop === station ? size + EXTRA_STATION_SIZE : size}
              label={labels.get(stop)}
              isSelected={stop === station}
              onSelect={onSelectStation}
            >
              <StationTooltip station={stop} />
            </StationMarker>
          ))}
        {station && !stops.includes(station) && (
          <StationMarker
            key={station.id}
            station={station}
            size={size + EXTRA_STATION_SIZE}
            stretch={getStationSpan(station).lanes * getLaneWidth(zoom)}
            angle={getStationSpan(station).angle}
            label={labels.get(station)}
            isSelected
            onSelect={onSelectStation}
          />
        )}
      </Pane>
    </>
  );
}
