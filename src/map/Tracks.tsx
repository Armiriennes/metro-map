import type { LatLngTuple, PathOptions } from 'leaflet';
import { Polyline } from 'react-leaflet';
import { DARK } from '../transit/colors';
import type { BlockPosition, Line } from '../transit/types';
import { blockToLatLng } from './coordinates';
import { getTrackWidth } from './scale';

export interface Track {
  line: Line;
  paths: BlockPosition[][];
}

interface TracksProps {
  tracks: Track[];
  zoom: number;
  /** Épaisseur ajoutée pour faire ressortir ces lignes, en pixels. */
  extraWidth?: number;
}

/** Traits des lignes, avec un liseré blanc qui les détache du terrain. */
export function Tracks({ tracks, zoom, extraWidth = 0 }: TracksProps) {
  const drawn = tracks.map(({ line, paths }) => ({
    line,
    width: getTrackWidth(line, zoom) + extraWidth,
    positions: paths.map(toPositions),
  }));

  // En trois passes, pour qu'un liseré ne coupe pas une ligne voisine.
  return (
    <>
      {drawn.map(({ line, width, positions }) => (
        <Stroke
          key={`outline-${line.id}`}
          positions={positions}
          options={{ color: 'white', weight: width + 2.5 }}
        />
      ))}
      {drawn.map(({ line, width, positions }) => (
        <Stroke key={line.id} positions={positions} options={getStroke(line, width)} />
      ))}
      {drawn.map(({ line, width, positions }) => {
        const options = getCore(line, width);
        return (
          options && <Stroke key={`core-${line.id}`} positions={positions} options={options} />
        );
      })}
    </>
  );
}

/** Chemin à pied : des pointillés, avec le même liseré que les lignes. */
export function WalkingTrack({ path }: { path: BlockPosition[] }) {
  const positions = [toPositions(path)];
  return (
    <>
      <Stroke positions={positions} options={{ color: 'white', weight: 11 }} />
      <Stroke positions={positions} options={{ color: DARK, weight: 6, dashArray: '0.1 9.5' }} />
    </>
  );
}

interface StrokeProps {
  positions: LatLngTuple[][];
  options: PathOptions;
}

/** Les clics sont gérés par LinePicker : un trait fin serait trop difficile à viser. */
function Stroke({ positions, options }: StrokeProps) {
  return <Polyline positions={positions} pathOptions={options} interactive={false} />;
}

function getStroke({ color, mode }: Line, width: number): PathOptions {
  const isDashed = mode.track === 'dashed';
  return {
    color,
    weight: width,
    dashArray: isDashed ? `${width * 1.9} ${width * 1.7}` : undefined,
  };
}

/** Dessin blanc au milieu du trait : plein pour un tram, en tirets pour une voie ferrée. */
function getCore({ mode }: Line, width: number): PathOptions | undefined {
  if (mode.track === 'hollow') return { color: 'white', weight: width * 0.4 };
  if (mode.track !== 'rail') return undefined;
  return {
    color: 'white',
    weight: width * 0.36,
    dashArray: `${width * 1.2} ${width * 1.2}`,
    lineCap: 'butt',
  };
}

function toPositions(path: BlockPosition[]): LatLngTuple[] {
  return path.map(blockToLatLng);
}
