import { useState } from 'react';

/** Réglage oui ou non, retenu par le navigateur d'une visite à l'autre. */
export function useStoredFlag(key: string, initial: boolean) {
  const [flag, setFlag] = useState(() => read(key) ?? initial);

  function change(next: boolean) {
    setFlag(next);
    write(key, next);
  }

  return [flag, change] as const;
}

// Le stockage peut être refusé, par exemple en navigation privée : le réglage vaut alors pour la visite.

function read(key: string): boolean | undefined {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? undefined : stored === 'true';
  } catch {
    return undefined;
  }
}

function write(key: string, flag: boolean) {
  try {
    localStorage.setItem(key, String(flag));
  } catch {
    // Rien à faire : le réglage reste actif jusqu'à la fermeture de la page.
  }
}
