import styles from './Switch.module.css';

interface SwitchProps {
  label: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}

/** Interrupteur, avec son libellé. */
export function Switch({ label, isOn, onChange }: SwitchProps) {
  return (
    <button
      className={styles.switch}
      role="switch"
      aria-checked={isOn}
      onClick={() => onChange(!isOn)}
    >
      {label}
      <span className={styles.slot} />
    </button>
  );
}
