import { useRef, useState } from 'react';
import type { MouseEvent, SyntheticEvent } from 'react';
import type { Station } from '../transit/types';
import { CloseButton } from '../ui/CloseButton';
import { isMotionReduced, MOTION } from '../ui/motion';
import styles from './StationPhoto.module.css';
import { getStationPhoto } from './stationPhotos';

/** Photo de la station, que l'on ouvre en grand d'un clic. */
export function StationPhoto({ station }: { station: Station }) {
  const viewer = useRef<HTMLDialogElement>(null);
  const [isClosing, setIsClosing] = useState(false);

  const open = () => viewer.current?.showModal();

  /** La photo s'efface, puis le <dialog> se ferme pour de bon. */
  function close() {
    const delay = isMotionReduced() ? 0 : MOTION.duration;
    setIsClosing(true);
    setTimeout(() => {
      viewer.current?.close();
      setIsClosing(false);
    }, delay);
  }

  // La photo couvre tout le <dialog> : un clic reçu par le <dialog> lui-même vient donc du fond.
  const closeFromBackdrop = (event: MouseEvent) => {
    if (event.target === event.currentTarget) close();
  };

  // Échap fermerait le <dialog> d'un coup.
  const closeFromKeyboard = (event: SyntheticEvent) => {
    event.preventDefault();
    close();
  };

  return (
    <>
      <button className={styles.thumbnail} onClick={open} aria-label="Agrandir la photo">
        <Photo station={station} />
      </button>

      <dialog
        ref={viewer}
        className={styles.viewer}
        data-closing={isClosing}
        onClick={closeFromBackdrop}
        onCancel={closeFromKeyboard}
      >
        <Photo station={station} />
        <CloseButton label="Fermer la photo" onClick={close} />
      </dialog>
    </>
  );
}

/** Apparaît en fondu une fois prête : sinon, on la verrait se dessiner de haut en bas en chargeant. */
function Photo({ station }: { station: Station }) {
  const [isReady, setIsReady] = useState(false);
  const show = () => setIsReady(true);

  return (
    <img
      className={styles.photo}
      src={getStationPhoto(station.id)}
      alt={station.name}
      data-ready={isReady}
      onLoad={({ currentTarget }) => currentTarget.decode().then(show, show)}
      onError={show}
    />
  );
}
