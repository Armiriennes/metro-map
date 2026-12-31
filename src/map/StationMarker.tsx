import { divIcon } from 'leaflet';
import type { DivIcon, LeafletEvent, LeafletEventHandlerFnMap } from 'leaflet';
import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { Marker } from 'react-leaflet';
import type { BlockPosition, Station } from '../transit/types';
import { blockToLatLng } from './coordinates';
import type { Label } from './labels';
import styles from './StationMarker.module.css';

interface StationMarkerProps {
  station: Station;
  /** Position de la pastille, si elle n'est pas exactement sur la station. */
  position?: BlockPosition;
  /** Diamètre de la pastille, en pixels. */
  size: number;
  /** Longueur ajoutée pour couvrir plusieurs lignes côte à côte, en pixels. */
  stretch?: number;
  /** Orientation de la pastille allongée, en degrés. */
  angle?: number;
  /** Place du nom, s'il est affiché. */
  label?: Label;
  /** « strong » : cercle épais et nom foncé. « arrival » : la même chose, mais en disque plein. */
  look?: 'plain' | 'strong' | 'arrival';
  /** Garde le nom même quand les noms des stations sont masqués. */
  isNameKept?: boolean;
  onSelect: (station: Station) => void;
  children?: ReactNode;
}

/** Pastille d'une station, avec son nom s'il y a la place. Les deux sont cliquables. */
export function StationMarker({
  station,
  position = station,
  size,
  stretch = 0,
  angle = 0,
  label,
  look = 'plain',
  isNameKept = false,
  onSelect,
  children,
}: StationMarkerProps) {
  const icon = useMemo(() => {
    const dot = createDot(size, stretch, angle);
    const classNames = [
      styles.marker,
      look !== 'plain' && styles[look],
      station.isAccessible && styles.accessible,
      isNameKept && styles.nameKept,
    ];
    return createIcon(
      label ? [dot, createName(station.name, label)] : [dot],
      classNames.filter(Boolean).join(' '),
    );
  }, [station, size, stretch, angle, label, look, isNameKept]);

  const eventHandlers = useMemo(
    (): LeafletEventHandlerFnMap => ({
      add: ({ target }: LeafletEvent) =>
        target.getElement()?.setAttribute('aria-label', station.name),
      click: () => onSelect(station),
      keydown: ({ originalEvent }) => {
        if (originalEvent.key === 'Enter') onSelect(station);
      },
    }),
    [station, onSelect],
  );

  return (
    <Marker
      position={blockToLatLng(position)}
      icon={icon}
      zIndexOffset={look === 'plain' ? 0 : 10_000}
      eventHandlers={eventHandlers}
    >
      {children}
    </Marker>
  );
}

function createIcon(parts: HTMLElement[], className: string): DivIcon {
  const content = document.createElement('div');
  content.append(...parts);
  return divIcon({ className, iconSize: [0, 0], html: content });
}

function createDot(size: number, stretch: number, angle: number): HTMLElement {
  const dot = document.createElement('span');
  dot.className = styles.dot;
  dot.style.width = `${size + stretch}px`;
  dot.style.height = `${size}px`;
  dot.style.rotate = `${angle}deg`;
  return dot;
}

function createName(text: string, { left, top }: Label): HTMLElement {
  const name = document.createElement('span');
  name.className = styles.name;
  name.textContent = text;
  name.style.translate = `${left}px ${top}px`;
  return name;
}
