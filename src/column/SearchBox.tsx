import { useEffect, useRef } from 'react';
import type { Station } from '../transit/types';
import { SearchIcon, TripIcon } from '../ui/icons';
import { StationPicker } from '../ui/StationPicker';
import styles from './SearchBox.module.css';

interface SearchBoxProps {
  onSelectStation: (station: Station) => void;
  onPlanTrip: () => void;
}

/** Recherche d'une station, et accès à l'itinéraire. La touche « / » place le curseur dans le champ. */
export function SearchBox({ onSelectStation, onPlanTrip }: SearchBoxProps) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function focusOnSlash(event: KeyboardEvent) {
      if (event.key !== '/' || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      input.current?.focus();
    }

    window.addEventListener('keydown', focusOnSlash);
    return () => window.removeEventListener('keydown', focusOnSlash);
  }, []);

  return (
    <search className={styles.search}>
      <StationPicker
        className={styles.field}
        label="Rechercher une station"
        icon={<SearchIcon />}
        inputRef={input}
        onPick={onSelectStation}
      >
        <kbd className={styles.shortcut}>/</kbd>
      </StationPicker>

      <button
        className={styles.trip}
        aria-label="Itinéraire"
        title="Itinéraire"
        onClick={onPlanTrip}
      >
        <TripIcon />
      </button>
    </search>
  );
}
