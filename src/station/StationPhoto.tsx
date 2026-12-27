import { useRef } from 'react';
import type { MouseEvent } from 'react';
import type { Station } from '../transit/types';
import styles from './StationPhoto.module.css';
import { getStationPhoto } from './stationPhotos';

/** Photo de la station, que l'on ouvre en grand d'un clic. */
export function StationPhoto({ station }: { station: Station }) {
  const viewer = useRef<HTMLDialogElement>(null);
  const photo = getStationPhoto(station.id);

  const open = () => viewer.current?.showModal();
  const close = () => viewer.current?.close();

  // La photo couvre tout le <dialog> : un clic reçu par le <dialog> lui-même vient donc du fond.
  const closeFromBackdrop = (event: MouseEvent) => {
    if (event.target === event.currentTarget) close();
  };

  return (
    <>
      <button className={styles.thumbnail} onClick={open} title="Cliquer pour agrandir">
        <img src={photo} alt={station.name} />
      </button>

      <dialog ref={viewer} className={styles.viewer} onClick={closeFromBackdrop}>
        <img src={photo} alt={station.name} />
        <button className={styles.close} onClick={close} aria-label="Fermer la photo">
          ✕
        </button>
      </dialog>
    </>
  );
}
