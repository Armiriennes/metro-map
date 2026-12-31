import type { ReactNode } from 'react';
import styles from './Switch.module.css';

interface SwitchProps {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  /** Le libellé. */
  children: ReactNode;
}

/** Interrupteur, avec son libellé. */
export function Switch({ isOn, onChange, children }: SwitchProps) {
  return (
    <button
      className={styles.switch}
      role="switch"
      aria-checked={isOn}
      onClick={() => onChange(!isOn)}
    >
      {children}
      <span className={styles.slot} />
    </button>
  );
}
