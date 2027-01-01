import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import styles from './Crossfade.module.css';
import { isMotionReduced, MOTION } from './motion';

interface CrossfadeProps {
  className?: string;
  /** Identifie le contenu : en changer remplace l'ancien par le nouveau. Null pour le fermer. */
  id: string | number | null;
  children: ReactNode;
}

/** Emplacement dont le contenu apparaît, se remplace et disparaît en fondu. */
export function Crossfade({ className, id, children }: CrossfadeProps) {
  const [current, setCurrent] = useState({ id, children });
  /** Ce que l'on vient de quitter : il reste dans la page le temps de s'effacer. */
  const [leaving, setLeaving] = useState<typeof current | null>(null);

  if (current.id !== id) setLeaving(current.id === null || isMotionReduced() ? null : current);
  if (current.id !== id || current.children !== children) setCurrent({ id, children });

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(null), MOTION.duration);
    return () => clearTimeout(timer);
  }, [leaving]);

  return (
    <div className={`${styles.slot} ${className ?? ''}`} data-closed={id === null}>
      {leaving && (
        <div key={leaving.id} className={styles.leaving} inert>
          {leaving.children}
        </div>
      )}
      {id !== null && (
        <div key={id} className={styles.entering}>
          {children}
        </div>
      )}
    </div>
  );
}
