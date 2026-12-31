import styles from './PlayerHead.module.css';

interface PlayerHeadProps {
  uuid: string;
  /** Côté de l'image, en pixels. */
  size: number;
}

/** Tête du personnage. Une image deux fois plus grande que nécessaire reste nette sur un écran Retina. */
export function PlayerHead({ uuid, size }: PlayerHeadProps) {
  return (
    <img
      className={styles.head}
      src={`https://mc-heads.net/avatar/${uuid}/${size * 2}`}
      width={size}
      height={size}
      alt=""
    />
  );
}
