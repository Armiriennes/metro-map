import styles from './CloseButton.module.css';
import { CloseIcon } from './icons';

interface CloseButtonProps {
  label: string;
  onClick: () => void;
}

/** Croix de fermeture d'un panneau, placée dans son coin haut droit. */
export function CloseButton({ label, onClick }: CloseButtonProps) {
  return (
    <button className={styles.close} onClick={onClick} aria-label={label}>
      <CloseIcon />
    </button>
  );
}
