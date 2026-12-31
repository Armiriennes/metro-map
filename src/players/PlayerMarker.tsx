import { divIcon } from 'leaflet';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Marker } from 'react-leaflet';
import { blockToLatLng } from '../map/coordinates';
import type { BlockPosition } from '../transit/types';
import { Hearts } from './Hearts';
import { PlayerHead } from './PlayerHead';
import styles from './PlayerMarker.module.css';
import { useGlide } from './useGlide';

interface PlayerMarkerProps {
  uuid: string;
  name: string;
  position: BlockPosition;
  yaw: number;
  health?: number;
  isFollowed: boolean;
}

/** Joueur sur la carte : sa tête, une pointe vers là où il regarde, son pseudo et sa vie. */
export function PlayerMarker({ uuid, name, position, yaw, health, isFollowed }: PlayerMarkerProps) {
  // Leaflet place cet élément, et React en dessine le contenu.
  const [element] = useState(() => document.createElement('div'));
  const icon = useMemo(
    () => divIcon({ html: element, className: '', iconSize: [0, 0] }),
    [element],
  );
  useGlide(element, position);

  return (
    // Non interactif : un joueur arrêté sur une station n'empêche pas de cliquer dessus.
    <Marker
      position={blockToLatLng(position)}
      icon={icon}
      zIndexOffset={isFollowed ? 10_000 : 0}
      interactive={false}
      keyboard={false}
    >
      {createPortal(
        <div className={styles.player} data-followed={isFollowed}>
          {/* La pointe est dessinée vers le nord. Dans Minecraft, 0° est le sud. */}
          <svg
            className={styles.pointer}
            viewBox="-20 -20 40 40"
            style={{ rotate: `${yaw + 180}deg` }}
          >
            <path d="M0-19 8-10.5A13.2 13.2 0 1 1-8-10.5Z" />
          </svg>
          <div className={styles.head}>
            <PlayerHead uuid={uuid} size={16} />
          </div>
          <div className={styles.name}>
            <strong>{name}</strong>
            {health !== undefined && <Hearts health={health} />}
          </div>
        </div>,
        element,
      )}
    </Marker>
  );
}
