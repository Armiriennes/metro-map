import { useState } from 'react';
import { useMapEvents } from 'react-leaflet';
import type { BlockPosition } from '../transit/types';
import { useCopy } from '../ui/useCopy';
import { latLngToBlock } from './coordinates';
import styles from './CursorCoordinates.module.css';

/**
 * Bloc sous la souris ; un clic droit copie ses coordonnées.
 * La position reste dans ce composant : un mouvement de souris ne redessine que cet encart.
 */
export function CursorCoordinates() {
  const [block, setBlock] = useState<BlockPosition | null>(null);
  const { isCopied, copy } = useCopy();

  useMapEvents({
    mousemove: ({ latlng }) => setBlock(latLngToBlock(latlng)),
    contextmenu: ({ latlng }) => {
      const { x, z } = latLngToBlock(latlng);
      copy(`${x} ${z}`);
    },
  });

  return (
    <div className={styles.coordinates}>
      {isCopied ? (
        <span role="status">Copié</span>
      ) : (
        <>
          <Axis name="X" value={block?.x} />
          <Axis name="Z" value={block?.z} />
        </>
      )}
    </div>
  );
}

function Axis({ name, value }: { name: string; value?: number }) {
  return (
    <span className={styles.axis}>
      <span className={styles.name}>{name}</span> {value ?? '–'}
    </span>
  );
}
