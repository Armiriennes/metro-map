import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { searchStations } from '../transit/search';
import type { Station } from '../transit/types';
import { SearchIcon } from '../ui/icons';
import { LineBadge } from '../ui/LineBadge';
import styles from './SearchBox.module.css';

/** Recherche d'une station par son nom. La touche « / » place le curseur dans le champ. */
export function SearchBox({ onSelectStation }: { onSelectStation: (station: Station) => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = searchStations(query);
  const isOpen = isFocused && query.trim() !== '';

  useEffect(() => {
    function focusOnSlash(event: globalThis.KeyboardEvent) {
      if (event.key !== '/' || event.target instanceof HTMLInputElement) return;
      event.preventDefault();
      input.current?.focus();
    }

    window.addEventListener('keydown', focusOnSlash);
    return () => window.removeEventListener('keydown', focusOnSlash);
  }, []);

  function search(text: string) {
    setQuery(text);
    setActive(0);
  }

  function select(station: Station) {
    onSelectStation(station);
    search('');
    input.current?.blur();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!isOpen) return;

    if (event.key === 'Escape') {
      // Échap vide la recherche sans fermer aussi un panneau.
      event.stopPropagation();
      search('');
    } else if (event.key === 'Enter' && results[active]) {
      select(results[active]);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((active + step + results.length) % (results.length || 1));
    }
  }

  return (
    <search className={styles.search}>
      <label className={styles.field}>
        <SearchIcon />
        <input
          ref={input}
          className={styles.input}
          value={query}
          onChange={(event) => search(event.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="Rechercher une station"
          aria-label="Rechercher une station"
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={results[active] && `${listId}-${results[active].id}`}
        />
        <kbd className={styles.shortcut}>/</kbd>
      </label>

      {isOpen && (
        <ul
          id={listId}
          className={styles.results}
          role="listbox"
          aria-label="Stations trouvées"
          // Le champ garde le focus : sinon la liste se fermerait avant que le clic soit pris en compte.
          onMouseDown={(event) => event.preventDefault()}
        >
          {results.map((station, index) => (
            <li
              key={station.id}
              id={`${listId}-${station.id}`}
              className={styles.result}
              role="option"
              aria-selected={index === active}
              onMouseEnter={() => setActive(index)}
              onClick={() => select(station)}
            >
              <span>{station.name}</span>
              <span className={styles.badges}>
                {station.lines.map((line) => (
                  <LineBadge key={line.id} line={line} size={22} />
                ))}
              </span>
            </li>
          ))}
          {results.length === 0 && <li className={styles.empty}>Aucune station trouvée</li>}
        </ul>
      )}
    </search>
  );
}
