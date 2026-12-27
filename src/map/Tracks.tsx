import type { LatLngTuple, PathOptions } from 'leaflet';
import { Polyline } from 'react-leaflet';
import type { BlockPosition, Line } from '../transit/types';
import { blockToLatLng } from './coordinates';

export interface Track {
  line: Line;
  paths: BlockPosition[][];
}

interface TracksProps {
  tracks: Track[];
  width: number;
}

/** Traits des lignes, avec un liseré blanc qui les détache du terrain. */
export function Tracks({ tracks, width }: TracksProps) {
  const drawn = tracks.map(({ line, paths }) => ({ line, positions: paths.map(toPositions) }));

  return (
    <>
      {drawn.map(({ line, positions }) => (
        <Polyline
          key={`outline-${line.id}`}
          positions={positions}
          pathOptions={{ color: 'white', weight: width + 2.5 }}
          interactive={false}
        />
      ))}
      {drawn.map(({ line, positions }) => (
        <Polyline
          key={line.id}
          positions={positions}
          pathOptions={getStroke(line, width)}
          interactive={false}
        />
      ))}
      {drawn
        .filter(({ line }) => line.mode.track === 'hollow')
        .map(({ line, positions }) => (
          <Polyline
            key={`core-${line.id}`}
            positions={positions}
            pathOptions={{ color: 'white', weight: width * 0.4 }}
            interactive={false}
          />
        ))}
    </>
  );
}

function getStroke({ color, mode }: Line, width: number): PathOptions {
  switch (mode.track) {
    case 'dotted':
      return { color, weight: width * 1.2, dashArray: `0.1 ${width * 2.1}` };
    case 'dashed':
      return { color, weight: width, dashArray: `${width * 1.9} ${width * 1.7}` };
    default:
      return { color, weight: width, dashArray: undefined };
  }
}

function toPositions(path: BlockPosition[]): LatLngTuple[] {
  return path.map(blockToLatLng);
}
