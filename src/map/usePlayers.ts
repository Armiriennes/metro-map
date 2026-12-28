import { useEffect, useState } from 'react';
import { PLAYERS_REFRESH_MS, PLAYERS_URL, WORLD_NAME } from '../config';
import type { BlockPosition } from '../transit/types';

/** Joueur tel qu'écrit par squaremap dans players.json (seuls les champs utiles sont décrits). */
interface PlayerRecord extends Partial<BlockPosition> {
  uuid: string;
  name: string;
  world: string;
  /** Absent si l'affichage de la vie est désactivé dans squaremap. */
  health?: number;
}

export type Player = PlayerRecord & BlockPosition;

/** Joueurs présents dans le monde affiché, mis à jour en continu. */
export function usePlayers(): Player[] {
  const [players, setPlayers] = useState<Player[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function refresh() {
      try {
        const response = await fetch(PLAYERS_URL, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data: { players: PlayerRecord[] } = await response.json();
        setPlayers(data.players.filter(isOnMap));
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

/** squaremap n'indique pas de position si le suivi des joueurs est désactivé dans leur monde. */
function isOnMap(player: PlayerRecord): player is Player {
  return player.world === WORLD_NAME && player.x !== undefined && player.z !== undefined;
}
