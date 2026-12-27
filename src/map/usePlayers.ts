import { useEffect, useState } from 'react';
import { PLAYERS_REFRESH_MS, PLAYERS_URL } from '../config';

const OVERWORLD = 'minecraft_overworld';

/** Joueur tel que renvoyé par squaremap (seuls les champs utiles sont décrits). */
export interface Player {
  uuid: string;
  name: string;
  world: string;
  x: number;
  z: number;
  health: number;
}

/** Joueurs présents dans l'overworld, mis à jour en continu. */
export function usePlayers(): Player[] {
  const [players, setPlayers] = useState<Player[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function refresh() {
      try {
        const response = await fetch(PLAYERS_URL, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: { players: Player[] } = await response.json();
        setPlayers(data.players.filter((player) => player.world === OVERWORLD));
      } catch (error) {
        if (!controller.signal.aborted) console.error('Lecture des joueurs impossible :', error);
      }
    }

    void refresh();
    const timer = setInterval(refresh, PLAYERS_REFRESH_MS);

    return () => {
      clearInterval(timer);
      controller.abort();
    };
  }, []);

  return players;
}
