import { useId, useState } from 'react';
import type { KeyboardEvent, ReactNode, RefObject } from 'react';
import { searchStations } from '../transit/search';
import type { Station } from '../transit/types';
import { Crossfade } from './Crossfade';
import { LineBadge } from './LineBadge';
import styles from './StationPicker.module.css';

interface StationPickerProps {
  className: string;
  label: string;
  icon: ReactNode;
  inputRef: RefObject<HTMLInputElement | null>;
  /** Station déjà choisie : son nom s'affiche tant que l'on ne tape rien. */
  station?: Station | null;
  /** Station que l'on ne propose pas. */
  excluded?: Station | null;
  isAccessibleOnly?: boolean;
  onPick: (station: Station) => void;
  /** Ce qui suit le champ, sur la même ligne. */
  children?: ReactNode;
}

/**
 * Champ qui trouve une station par son nom.
 * Ses suggestions s'affichent sous le bloc qui le contient, repéré par sa position relative.
 */
export function StationPicker({
  className,
  label,
  icon,
  inputRef,
  station,
  excluded,
  isAccessibleOnly = false,
  onPick,
  children,
}: StationPickerProps) {
  /** Vaut null tant que l'on n'a rien tapé. */
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const [isFocused, setIsFocused] = useState(false);
  const listId = useId();

  const isTyping = isFocused && query !== null;
  const isOpen = isTyping && query.trim() !== '';
  const results = isOpen ? searchStations(query, isProposed) : [];

  function isProposed(candidate: Station): boolean {
    return candidate !== excluded && (candidate.isAccessible || !isAccessibleOnly);
  }

  function pick(picked: Station) {
    onPick(picked);
    setQuery(null);
    inputRef.current?.blur();
  }

  function handleFocus() {
    setIsFocused(true);
    if (!station) return;
    // Taper remplace la station déjà choisie.
    setQuery(null);
    inputRef.current?.select();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!isOpen) return;

    if (event.key === 'Escape') {
      // Échap efface ce que l'on tape sans fermer aussi un panneau.
      event.stopPropagation();
      setQuery(null);
    } else if (event.key === 'Enter' && results[active]) {
      pick(results[active]);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((active + step + results.length) % (results.length || 1));
    }
  }

  return (
    <>
      <label className={className}>
        {icon}
        <input
          ref={inputRef}
          className={styles.input}
          value={station && !isTyping ? station.name : (query ?? '')}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={() => setIsFocused(false)}
          placeholder={label}
          aria-label={label}
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={results[active] && `${listId}-${results[active].id}`}
        />
        {children}
      </label>

      <div className={styles.menu}>
        <Crossfade id={isOpen ? 'results' : null}>
          <ul
            id={listId}
            className={styles.results}
            role="listbox"
            aria-label="Stations trouvées"
            // Le champ garde le focus : sinon la liste se fermerait avant que le clic soit pris en compte.
            onMouseDown={(event) => event.preventDefault()}
          >
            {results.map((result, index) => (
              <li
                key={result.id}
                id={`${listId}-${result.id}`}
                className={styles.result}
                role="option"
                aria-selected={index === active}
                onMouseEnter={() => setActive(index)}
                onClick={() => pick(result)}
              >
                <span>{result.name}</span>
                <span className={styles.badges}>
                  {result.lines.map((line) => (
                    <LineBadge key={line.id} line={line} size={19} />
                  ))}
                </span>
              </li>
            ))}
            {results.length === 0 && (
              <li className={styles.empty}>
                {isAccessibleOnly ? 'Aucune station accessible trouvée' : 'Aucune station trouvée'}
              </li>
            )}
          </ul>
        </Crossfade>
      </div>
    </>
  );
}
