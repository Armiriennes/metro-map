import { Pane, useMap } from 'react-leaflet';
import { getStationPosition, getStationSpan } from '../transit/bundles';
import type { ShownNetwork } from '../transit/shownNetwork';
import type { Trip, TripEnds } from '../transit/trips';
import type { Line, Station } from '../transit/types';
import { getFreeArea } from './freeArea';
import { highlightLine, highlightTrip } from './highlight';
import type { Highlight, HighlightedStop } from './highlight';
import { getHighlightLabels } from './labels';
import { EXTRA_STATION_SIZE, getLaneSize, getLaneWidth, getStationSize } from './scale';
import { StationMarker } from './StationMarker';
import { StationTooltip } from './StationTooltip';
import { Tracks, WalkingTrack } from './Tracks';
import { useZoom } from './useZoom';

/** Les traits qui ressortent sont un peu plus épais que les autres. */
const EXTRA_TRACK_WIDTH = 3;

const LOOKS = {
  stop: 'plain',
  transfer: 'plain',
  departure: 'strong',
  arrival: 'arrival',
} as const;

interface SelectionProps {
  network: ShownNetwork;
  station: Station | null;
  line: Line | null;
  tripEnds: TripEnds | null;
  trip: Trip | null;
  onSelectStation: (station: Station) => void;
}

/** Ce qui ressort par-dessus le réseau : la ligne ouverte ou l'itinéraire, et la station choisie. */
export function Selection({
  network,
  station,
  line,
  tripEnds,
  trip,
  onSelectStation,
}: SelectionProps) {
  const map = useMap();
  const zoom = useZoom();
  const { tracks, stops } = getHighlight(network, line, tripEnds, trip, getLaneSize(zoom));
  const freeWidth = getFreeArea(map, line !== null).getSize().x;
  const labels = getHighlightLabels(network, zoom, { tracks, stops }, station, freeWidth);
  const isApart = station !== null && !stops.some((stop) => stop.station === station);

  return (
    <>
      <Pane name="highlighted-tracks" style={{ zIndex: 610 }}>
        {tracks.map(({ line, paths }, index) =>
          line ? (
            <Tracks
              key={index}
              tracks={[{ line, paths }]}
              zoom={zoom}
              extraWidth={EXTRA_TRACK_WIDTH}
            />
          ) : (
            <WalkingTrack key={index} path={paths[0]} />
          ),
        )}
      </Pane>

      <Pane name="highlighted-stations" style={{ zIndex: 620 }}>
        {stops.map((stop) => (
          <StationMarker
            key={stop.station.id}
            {...getMarker(stop, stop.station === station, zoom)}
            label={labels.get(stop.station)}
            onSelect={onSelectStation}
          >
            <StationTooltip station={stop.station} />
          </StationMarker>
        ))}
        {isApart && (
          <StationMarker
            key={station.id}
            station={station}
            position={getStationPosition(network, station, getLaneSize(zoom))}
            size={getStationSize(zoom) + EXTRA_STATION_SIZE.selected}
            stretch={getStationSpan(network, station).lanes * getLaneWidth(zoom)}
            angle={getStationSpan(network, station).angle}
            look="strong"
            label={labels.get(station)}
            onSelect={onSelectStation}
          />
        )}
      </Pane>
    </>
  );
}

/** Une ligne ouverte passe devant l'itinéraire, qui revient quand on la ferme. */
function getHighlight(
  network: ShownNetwork,
  line: Line | null,
  tripEnds: TripEnds | null,
  trip: Trip | null,
  laneSize: number,
): Highlight {
  if (line) return highlightLine(network, line, laneSize);
  if (tripEnds) return highlightTrip(network, tripEnds, trip, laneSize);
  return { tracks: [], stops: [] };
}

function getMarker(
  { station, role, position, span }: HighlightedStop,
  isSelected: boolean,
  zoom: number,
) {
  const look = LOOKS[role];
  return {
    station,
    position,
    size: getStationSize(zoom) + EXTRA_STATION_SIZE[isSelected ? 'selected' : role],
    stretch: span.lanes * getLaneWidth(zoom),
    angle: span.angle,
    look: isSelected && look === 'plain' ? 'strong' : look,
    isNameKept: role !== 'stop',
  } as const;
}
