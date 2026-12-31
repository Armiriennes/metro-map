import { getLength } from './geometry';
import { stations } from './network';
import type { Station } from './types';

const MAX_RESULTS = 8;

const index = stations.map((station) => ({ station, text: normalize(station.name) }));

type StationFilter = (station: Station) => boolean;

/** Stations dont le nom contient le texte, sans tenir compte des accents ni des majuscules. */
export function searchStations(query: string, isAccepted: StationFilter): Station[] {
  const text = normalize(query);
  if (!text) return [];

  // Les noms qui commencent par le texte passent devant, puis les stations les mieux desservies.
  return index
    .filter((entry) => entry.text.includes(text) && isAccepted(entry.station))
    .sort(
      (a, b) =>
        Number(b.text.startsWith(text)) - Number(a.text.startsWith(text)) ||
        b.station.lines.length - a.station.lines.length,
    )
    .slice(0, MAX_RESULTS)
    .map((entry) => entry.station);
}

/** Station la plus proche à vol d'oiseau, parmi celles acceptées, et sa distance en blocs. */
export function findNearest(from: Station, isAccepted: StationFilter) {
  return stations
    .filter((station) => station !== from && isAccepted(station))
    .map((station) => ({ station, distance: getLength({ from, to: station }) }))
    .sort((a, b) => a.distance - b.distance)
    .at(0);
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
