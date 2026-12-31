import type { ReactNode } from 'react';
import styles from './Switch.module.css';

interface SwitchProps {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  /** Nom de l'interrupteur, quand son libellé n'est pas affiché. */
  label?: string;
  /** Libellé affiché. */
  children?: ReactNode;
}

export function Switch({ isOn, onChange, label, children }: SwitchProps) {
  return (
    <button
      className={styles.switch}
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      title={label}
      onClick={() => onChange(!isOn)}
    >
      {children}
      <span className={styles.slot} />
    </button>
  );
}
