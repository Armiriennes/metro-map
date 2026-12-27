import type { LatLngTuple, PathOptions } from 'leaflet';
import { Pane, Polyline } from 'react-leaflet';
import { lines } from '../transit/network';
import { buildTrackSections } from '../transit/trackSections';
import type { TrackSection } from '../transit/trackSections';
import type { Line } from '../transit/types';
import { blockToLatLng } from './coordinates';

const DASH_ARRAYS: Record<string, string | undefined> = {
  dashed: '10 6',
  dotted: '2 9',
};

const sections = buildTrackSections(lines);
const ownSections = sections.filter((section) => section.lines.length === 1);
const sharedSections = sections.filter((section) => section.lines.length > 1);

/** Tracé des lignes. Une voie partagée passe au-dessus des autres et alterne les couleurs. */
export function LinesLayer() {
  return (
    <>
      {lines.map((line) => (
        <Polyline
          key={line.id}
          positions={ownSections.filter(({ lines: [owner] }) => owner === line).map(toPositions)}
          pathOptions={getOwnStyle(line)}
        />
      ))}

      <Pane name="shared-tracks" style={{ zIndex: 450 }}>
        {sharedSections.flatMap((section) =>
          section.lines.map((line, rank) => (
            <Polyline
              key={`${section.id}-${line.id}`}
              positions={toPositions(section)}
              pathOptions={getSharedStyle(line, rank, section.lines.length)}
            />
          )),
        )}
      </Pane>
    </>
  );
}

function toPositions({ from, to }: TrackSection): LatLngTuple[] {
  return [blockToLatLng(from), blockToLatLng(to)];
}

function getOwnStyle({ color, thickness, style }: Line): PathOptions {
  return { color, weight: thickness, dashArray: DASH_ARRAYS[style] };
}

/** Chaque ligne dessine ses propres tirets, décalés selon son rang pour laisser voir les autres. */
function getSharedStyle({ color, thickness }: Line, rank: number, lineCount: number): PathOptions {
  return {
    color,
    weight: thickness + 1,
    dashArray: '10 17',
    dashOffset: String((rank * 20) / lineCount),
    lineCap: 'square',
  };
}
