/**
 * Ce que la carte montre du réseau : les lignes des modes de transport que l'on n'a pas masqués.
 *
 * Masquer un mode fait disparaître les stations qu'il est seul à desservir, et les lignes qui
 * restent se resserrent sur leurs voies. Tout le dessin dépend donc de ce qui est affiché.
 */
import { lines, stations } from './network';
import type { Line, Station } from './types';

export interface ShownNetwork {
  /** Lignes des modes affichés. */
  lines: Line[];
  /** Stations où s'arrête au moins une de ces lignes, et celles que rien ne dessert encore. */
  stations: Station[];
  /** Lignes qui ont leur file sur les voies : les mêmes, et celles ouvertes malgré leur mode masqué. */
  placed: Line[];
}

const networks = new Map<string, ShownNetwork>();

/** Toujours le même objet pour les mêmes lignes : rien n'est recalculé ni redessiné sans raison. */
export function getShownNetwork(modes: string[], opened: Line[]): ShownNetwork {
  const isShown = (line: Line) => modes.includes(line.mode.label);
  const isStationShown = (station: Station) =>
    station.lines.length > 0 ? station.lines.some(isShown) : modes.length > 0;
  const placed = lines.filter((line) => isShown(line) || opened.includes(line));

  const key = [...modes, ...placed.map(({ id }) => id)].join();
  const network = networks.get(key) ?? {
    lines: lines.filter(isShown),
    stations: stations.filter(isStationShown),
    placed,
  };
  networks.set(key, network);
  return network;
}

/** Ne fait un calcul qu'une fois par réseau affiché et, s'il en dépend, par zoom ou par taille de file. */
export function remember<T>(compute: (network: ShownNetwork, size: number) => T) {
  const results = new Map<ShownNetwork, Map<number, T>>();

  return (network: ShownNetwork, size = 0): T => {
    const resultsBySize = results.get(network) ?? new Map<number, T>();
    results.set(network, resultsBySize);

    const result = resultsBySize.get(size) ?? compute(network, size);
    resultsBySize.set(size, result);
    return result;
  };
}
