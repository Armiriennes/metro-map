import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Crossfade } from '../ui/Crossfade';
import { ChevronIcon } from '../ui/icons';
import { Switch } from '../ui/Switch';
import styles from './LayerCard.module.css';

interface LayerCardProps {
  title: string;
  /** À côté du titre, par exemple un nombre. */
  detail?: ReactNode;
  isShown: boolean;
  onToggle: (isShown: boolean) => void;
  /** Une fiche ou un itinéraire est ouvert dans la colonne : la carte se replie pour lui laisser la place. */
  isSharingColumn: boolean;
  /** Ce que l'on déplie. Sans contenu, il ne reste que l'interrupteur. */
  children?: ReactNode;
}

/** Une couche de la carte dans la colonne : un interrupteur pour l'afficher, et son contenu à déplier. */
export function LayerCard({
  title,
  detail,
  isShown,
  onToggle,
  isSharingColumn,
  children,
}: LayerCardProps) {
  const titleId = useId();
  // Deux réglages, un par situation : déplier la carte à côté d'une fiche ne change rien au repos.
  const [isExpandedAlone, setIsExpandedAlone] = useState(true);
  const [isExpandedShared, setIsExpandedShared] = useState(false);
  const isExpanded = isSharingColumn ? isExpandedShared : isExpandedAlone;
  const setIsExpanded = isSharingColumn ? setIsExpandedShared : setIsExpandedAlone;
  const isOpen = isExpanded && Boolean(children);

  return (
    <section className={styles.card} aria-labelledby={titleId}>
      <header className={styles.header}>
        <h2 id={titleId}>
          <button
            className={styles.title}
            aria-expanded={isOpen}
            disabled={!children}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {title}
            {detail}
            {children && <ChevronIcon />}
          </button>
        </h2>
        <Switch isOn={isShown} onChange={onToggle} label={`Afficher les ${title.toLowerCase()}`} />
      </header>

      <Crossfade className={styles.slot} id={isOpen ? 'content' : null}>
        <div className={styles.content} data-scroller>
          {children}
        </div>
      </Crossfade>
    </section>
  );
}
