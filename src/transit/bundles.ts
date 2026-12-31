/**
 * Voies partagées : les lignes qui passent par les mêmes nœuds roulent côte à côte.
 *
 * Chaque tronçon range ses lignes de gauche à droite et donne une file à chacune : -0,5 et 0,5
 * pour deux métros, -1, 0 et 1 pour trois. Un RER ou un TGV, plus épais, prend plus d'une file.
 * Une file mesure plus ou moins de blocs selon le zoom : c'est le paramètre `laneSize`.
 * Tout le reste est calculé une seule fois par réseau affiché.
 */
import { getRightSide, move } from './geometry';
import { compareLines } from './laneOrder';
import { getPaths, isStation } from './network';
import { remember } from './shownNetwork';
import type { ShownNetwork } from './shownNetwork';
import type { BlockPosition, Line, Station, TrackNode } from './types';

/** Voie entre deux nœuds qui se suivent, dans un sens fixé une fois pour toutes. */
export interface Section {
  from: TrackNode;
  to: TrackNode;
  /** Lignes qui l'empruntent, de gauche à droite. */
  lines: Line[];
}

/** Passage d'une ligne sur un tronçon, dans le sens où on la suit. */
export interface Passage {
  from: TrackNode;
  to: TrackNode;
  section: Section;
  /** Décalage de la ligne, pour une file large d'un bloc. */
  shift: BlockPosition;
}

/** Place d'une station sur sa voie : sa pastille couvre les lignes qui s'y arrêtent, et elles seules. */
export interface StationSpan {
  /** Files à couvrir en plus de la première. */
  lanes: number;
  /** Angle de la pastille, en degrés. */
  angle: number;
  /** Décalage de son centre, pour une file large d'un bloc. */
  shift: BlockPosition;
}

const ORIGIN: BlockPosition = { x: 0, z: 0 };

/** Une station servie par une seule ligne : un cercle, posé sur son nœud. */
export const ONE_LANE: StationSpan = { lanes: 0, angle: 0, shift: ORIGIN };

const getAllSections = remember(collectSections);
const getSpans = remember(collectSpans);

/** Suit une ligne d'un nœud à l'autre. */
export function getPassages(network: ShownNetwork, line: Line, nodes: TrackNode[]): Passage[] {
  const sections = getAllSections(network);
  return toPairs(nodes).flatMap(([from, to]) => {
    const section = sections.get(getKey(from, to));
    return section ? { from, to, section, shift: getShift(line, section) } : [];
  });
}

/** Tronçons où passe une ligne, ou une autre qui ne fait qu'un trait avec elle. */
export function getSections(network: ShownNetwork, line: Line): Section[] {
  return [...getAllSections(network).values()].filter((section) => findTwin(line, section));
}

export function getStationSpan(network: ShownNetwork, station: Station): StationSpan {
  return getSpans(network).get(station) ?? ONE_LANE;
}

/** Centre de la pastille d'une station : à côté de son nœud si une ligne passe sans s'arrêter. */
export function getStationPosition(
  network: ShownNetwork,
  station: Station,
  laneSize: number,
): BlockPosition {
  return move(station, getStationSpan(network, station).shift, laneSize);
}

/** Position d'un arrêt sur le trait décalé de sa ligne. */
export function getStopPosition(
  network: ShownNetwork,
  station: Station,
  line: Line,
  laneSize: number,
): BlockPosition {
  const around = getPaths(line)
    .flatMap((path) => getPassages(network, line, path))
    .filter(({ from, to }) => from === station || to === station);

  const average = (axis: 'x' | 'z') =>
    around.reduce((sum, { shift }) => sum + shift[axis], 0) / (around.length || 1);
  return move(station, { x: average('x'), z: average('z') }, laneSize);
}

/** Vrai si la ligne s'arrête à ce nœud, elle ou une autre qui ne fait qu'un trait avec elle. */
export function isStoppingAt(line: Line, node: TrackNode): boolean {
  return isStation(node) && node.lines.some((other) => isSameTrack(line, other));
}

/** Vrai si deux lignes ne font qu'un trait là où elles se suivent : même mode et même couleur. */
export function isSameTrack(a: Line, b: Line): boolean {
  return a.color === b.color && a.mode === b.mode;
}

/** Ligne qui dessine le trait sur ce tronçon : la ligne elle-même, ou une autre qui a le même. */
export function findTwin(line: Line, section: Section): Line | undefined {
  return section.lines.find((other) => isSameTrack(line, other));
}

/** Décalage perpendiculaire à la voie, vers la file de la ligne. */
export function getShift(line: Line, section: Section): BlockPosition {
  return toShift(section, getLane(line, section));
}

export function getTotalWidth(lines: Line[]): number {
  return lines.reduce((total, { mode }) => total + mode.width, 0);
}

/* --- Calculs faits une seule fois par réseau ----------------------------------------------------- */

function collectSections({ placed }: ShownNetwork): Map<string, Section> {
  const found = new Map<string, Section>();

  for (const line of placed) {
    for (const [a, b] of getPaths(line).flatMap(toPairs)) {
      const [from, to] = a.id < b.id ? [a, b] : [b, a];
      const section = found.get(getKey(a, b)) ?? { from, to, lines: [] };
      found.set(getKey(a, b), section);
      // Deux lignes du même mode et de la même couleur ne font qu'un trait.
      if (!findTwin(line, section)) section.lines.push(line);
    }
  }

  for (const { from, to, lines } of found.values()) {
    lines.sort((a, b) => compareLines(a, b, from, to));
  }
  return found;
}

/** Une station se règle sur le plus large des tronçons où passe une de ses lignes. */
function collectSpans(network: ShownNetwork): Map<TrackNode, StationSpan> {
  const found = new Map<TrackNode, StationSpan>();
  const widest = new Map<TrackNode, number>();

  for (const section of getAllSections(network).values()) {
    const { from, to, lines } = section;
    const width = getLane(lines[lines.length - 1], section) - getLane(lines[0], section);
    const trackAngle = (Math.atan2(to.z - from.z, to.x - from.x) * 180) / Math.PI;

    for (const node of [from, to]) {
      const stopping = lines.filter((line) => isStoppingAt(line, node));
      if (stopping.length === 0 || width <= (widest.get(node) ?? 0)) continue;

      const first = getLane(stopping[0], section);
      const last = getLane(stopping[stopping.length - 1], section);
      const shift = toShift(section, (first + last) / 2);
      widest.set(node, width);
      found.set(node, { lanes: last - first, angle: (trackAngle + 90) % 180, shift });
    }
  }
  return found;
}

/** Milieu de la file d'une ligne : 0 au centre de la voie, négatif à gauche. */
function getLane(line: Line, { lines }: Section): number {
  const rank = lines.findIndex((other) => isSameTrack(line, other));
  return getTotalWidth(lines.slice(0, rank)) + (line.mode.width - getTotalWidth(lines)) / 2;
}

function toShift(section: Section, lane: number): BlockPosition {
  return move(ORIGIN, getRightSide(section), lane);
}

function getKey(a: TrackNode, b: TrackNode): string {
  return a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
}

function toPairs(path: TrackNode[]): [TrackNode, TrackNode][] {
  return path.slice(1).map((node, index) => [path[index], node]);
}
