import { useState } from 'react';

/** Réglage retenu par le navigateur d'une visite à l'autre. S'il change de forme, lui donner une autre clé. */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => read(key) ?? initial);

  function change(next: T) {
    setValue(next);
    write(key, next);
  }

  return [value, change] as const;
}

// Le stockage peut être refusé, par exemple en navigation privée : le réglage vaut alors pour la visite.

function read<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function write<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Rien à faire : le réglage reste actif jusqu'à la fermeture de la page.
  }
}
