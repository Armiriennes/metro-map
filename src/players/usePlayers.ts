/** Joueurs connectés au serveur Minecraft, lus en boucle tant qu'un composant les affiche. */
import { useSyncExternalStore } from 'react';
import { PLAYERS_REFRESH_MS, PLAYERS_URL, WORLD_NAME } from '../config';
import type { BlockPosition } from '../transit/types';

export interface Player {
  uuid: string;
  name: string;
  world: string;
  /** Absente si le joueur n'est pas dans le monde de la carte. */
  position?: BlockPosition;
  /** Direction du regard, en degrés : 0 vers le sud, 90 vers l'ouest. */
  yaw: number;
  /** De 0 à 20. Absente si squaremap ne la donne pas. */
  health?: number;
}

interface Connected {
  status: 'loading' | 'ready' | 'failed';
  players: Player[];
  /** Nombre de places sur le serveur. */
  max: number;
}

/** players.json, tel que squaremap l'écrit. Seuls les champs utiles sont décrits. */
interface PlayersFile {
  max: number;
  players: (Omit<Player, 'position' | 'yaw'> & Partial<BlockPosition> & { yaw?: number })[];
}

/** Une lecture ratée de temps en temps ne fait pas disparaître les joueurs. */
const FAILURES_BEFORE_GIVING_UP = 3;

let connected: Connected = { status: 'loading', players: [], max: 0 };
let failures = 0;
let isReading = false;
let timer: number | undefined;
const listeners = new Set<() => void>();

/** Une seule lecture sert à tous les composants, et eux seuls se redessinent quand elle change. */
export function usePlayers(): Connected {
  return useSyncExternalStore(subscribe, () => connected);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    void read();
    timer = window.setInterval(read, PLAYERS_REFRESH_MS);
  }

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.clearInterval(timer);
  };
}

async function read() {
  // Un onglet caché ou une réponse qui tarde : inutile de solliciter encore le serveur.
  if (isReading || document.hidden) return;

  isReading = true;
  try {
    const response = await fetch(PLAYERS_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { players, max }: PlayersFile = await response.json();
    failures = 0;
    publish({ status: 'ready', players: players.map(toPlayer).sort(compareNames), max });
  } catch (error) {
    failures += 1;
    if (failures === FAILURES_BEFORE_GIVING_UP) {
      console.error('Lecture des joueurs impossible :', error);
      publish({ status: 'failed', players: [], max: 0 });
    }
  } finally {
    isReading = false;
  }
}

function publish(next: Connected) {
  connected = next;
  for (const listener of listeners) listener();
}

function toPlayer({ x, z, yaw = 0, ...player }: PlayersFile['players'][number]): Player {
  const isOnMap = player.world === WORLD_NAME && x !== undefined && z !== undefined;
  return { ...player, yaw, position: isOnMap ? { x, z } : undefined };
}

function compareNames(a: Player, b: Player): number {
  return a.name.localeCompare(b.name);
}
