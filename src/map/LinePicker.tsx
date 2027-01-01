import type { LatLng, LeafletMouseEvent, Point } from 'leaflet';
import { memo, useEffect, useState } from 'react';
import { Pane, Popup, useMap, useMapEvents } from 'react-leaflet';
import { LEFT_INSET, PANEL_MARGIN, PLAN_HEIGHT } from '../layout';
import type { ShownNetwork } from '../transit/shownNetwork';
import { getFullPaths } from '../transit/tracks';
import type { Line } from '../transit/types';
import { LineTitle } from '../ui/LineTitle';
import { latLngToPosition } from './coordinates';
import styles from './LinePicker.module.css';
import { pickLines } from './pickLines';
import { getLaneSize } from './scale';
import { Tracks } from './Tracks';
import { useZoom } from './useZoom';

interface LinePickerProps {
  network: ShownNetwork;
  onSelectLine: (line: Line) => void;
  /** Clic sur la carte, loin de toute ligne et de toute station. */
  onBackgroundClick: () => void;
}

/**
 * Rend les lignes affichées cliquables. La plus proche du curseur ressort et montre ses terminus.
 * Si plusieurs lignes ne font qu'un trait à cet endroit, un clic propose de choisir.
 */
export function LinePicker({ network, onSelectLine, onBackgroundClick }: LinePickerProps) {
  const map = useMap();
  const zoom = useZoom();
  const [hovered, setHovered] = useState<{ lines: Line[]; at: Point } | null>(null);
  /** Gardé une fois refermé : le menu s'efface en fondu, avec son contenu. */
  const [choice, setChoice] = useState<{ lines: Line[]; at: LatLng } | null>(null);
  const [isChoosing, setIsChoosing] = useState(false);
  const isHovering = hovered !== null;

  function getLinesUnder({ latlng, originalEvent }: LeafletMouseEvent): Line[] {
    if (isAboveMap(originalEvent)) return [];
    return pickLines(network, latLngToPosition(latlng), zoom);
  }

  useMapEvents({
    mousemove: (event) => {
      const isDragging = event.originalEvent.buttons !== 0;
      const lines = isDragging ? [] : getLinesUnder(event);
      setHovered((previous) => {
        if (lines.length === 0) return null;
        // Garder le même tableau évite de redessiner les lignes à chaque mouvement de souris.
        const isUnchanged = previous !== null && isSameList(previous.lines, lines);
        return { lines: isUnchanged ? previous.lines : lines, at: event.containerPoint };
      });
    },
    mouseout: () => setHovered(null),
    click: (event) => {
      const lines = getLinesUnder(event);
      if (lines.length === 1) onSelectLine(lines[0]);
      else if (lines.length > 1) {
        setChoice({ lines, at: event.latlng });
        setIsChoosing(true);
      }
      // Un clic à côté d'un choix ouvert ne fait que le refermer.
      else if (!isChoosing) onBackgroundClick();
    },
  });

  useEffect(() => {
    map.getContainer().style.cursor = isHovering ? 'pointer' : '';
  }, [map, isHovering]);

  return (
    <>
      <Pane name="hovered-lines" style={{ zIndex: 420 }}>
        {hovered && <HoveredLines network={network} lines={hovered.lines} zoom={zoom} />}
      </Pane>

      {hovered && !isChoosing && <LineHint lines={hovered.lines} at={hovered.at} />}

      {choice && (
        <Popup
          position={choice.at}
          className={styles.choice}
          closeButton={false}
          maxWidth={360}
          autoPanPaddingTopLeft={[LEFT_INSET + PANEL_MARGIN, PANEL_MARGIN]}
          autoPanPaddingBottomRight={[PANEL_MARGIN, PLAN_HEIGHT + PANEL_MARGIN]}
          eventHandlers={{ remove: () => setIsChoosing(false) }}
        >
          <strong className={styles.question}>Quelle ligne ?</strong>
          {choice.lines.map((line) => (
            <button
              key={line.id}
              className={styles.option}
              onClick={() => {
                map.closePopup();
                onSelectLine(line);
              }}
            >
              <LineTitle line={line} />
            </button>
          ))}
        </Popup>
      )}
    </>
  );
}

interface HoveredLinesProps {
  network: ShownNetwork;
  lines: Line[];
  zoom: number;
}

const HoveredLines = memo(function HoveredLines({ network, lines, zoom }: HoveredLinesProps) {
  const laneSize = getLaneSize(zoom);
  const tracks = lines.map((line) => ({ line, paths: getFullPaths(network, line, laneSize) }));
  return <Tracks tracks={tracks} zoom={zoom} extraWidth={2.5} />;
});

/** Étiquette qui suit le curseur : les lignes que l'on ouvrirait en cliquant. */
function LineHint({ lines, at }: { lines: Line[]; at: Point }) {
  const isOnRight = at.x > window.innerWidth / 2;

  return (
    <div
      className={styles.hint}
      style={{
        translate: isOnRight
          ? `calc(${at.x - 14}px - 100%) ${at.y + 14}px`
          : `${at.x + 14}px ${at.y + 14}px`,
      }}
    >
      {lines.map((line) => (
        <LineTitle key={line.id} line={line} />
      ))}
    </div>
  );
}

function isSameList(a: Line[], b: Line[]): boolean {
  return a.length === b.length && a.every((line, index) => line === b[index]);
}

/** Une station, son nom ou un bouton passent avant la ligne qui est dessous. */
function isAboveMap({ target }: MouseEvent): boolean {
  return (
    target instanceof Element &&
    target.closest('.leaflet-marker-icon, .leaflet-popup, button') !== null
  );
}
