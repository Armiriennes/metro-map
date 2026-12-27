import { stations } from './network';
import type { Station } from './types';

const MAX_RESULTS = 8;

const index = stations.map((station) => ({ station, text: normalize(station.name) }));

/** Stations dont le nom contient le texte, sans tenir compte des accents ni des majuscules. */
export function searchStations(query: string): Station[] {
  const text = normalize(query);
  if (!text) return [];

  // Les noms qui commencent par le texte passent devant, puis les stations les mieux desservies.
  return index
    .filter((entry) => entry.text.includes(text))
    .sort(
      (a, b) =>
        Number(b.text.startsWith(text)) - Number(a.text.startsWith(text)) ||
        b.station.lines.length - a.station.lines.length,
    )
    .slice(0, MAX_RESULTS)
    .map((entry) => entry.station);
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase();
}
