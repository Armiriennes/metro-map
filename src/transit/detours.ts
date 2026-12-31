/**
 * Détours : une ligne contourne la pastille des stations où elle ne s'arrête pas.
 *
 * On la tend comme un fil autour de la pastille, entre un point où elle quitte sa file et un point
 * où elle y revient. On essaie tous les points des environs, et on garde le tracé qui tourne le
 * moins sans rester longtemps hors de sa file.
 */
import {
  getShift,
  getStationPosition,
  getStationSpan,
  getTotalWidth,
  isStoppingAt,
} from './bundles';
import type { Passage } from './bundles';
import {
  cutPath,
  dot,
  getDistances,
  getLength,
  getNearestPoint,
  getPathLength,
  getRightSide,
  getTotalTurn,
  getTurnAngle,
  move,
  stretchAround,
} from './geometry';
import { isStation } from './network';
import type { ShownNetwork } from './shownNetwork';
import type { BlockPosition, Line, Station } from './types';

/** Tracé d'un parcours, et la longueur parcourue en arrivant à chacun de ses nœuds. */
export interface Course {
  path: BlockPosition[];
  places: number[];
}

/** Station que la ligne contourne. */
interface Bypass {
  /** Son rang dans le parcours. */
  index: number;
  /** Côté par lequel la ligne passe : 1 à droite, -1 à gauche. */
  side: number;
  /** Ce que la ligne ne doit pas toucher : un octogone à chaque bout de la pastille. */
  obstacles: Obstacle[];
}

interface Obstacle {
  center: BlockPosition;
  radius: number;
  corners: BlockPosition[];
}

/** Ce qui remplace une partie d'un tracé, entre deux longueurs parcourues. */
interface Detour {
  start: number;
  end: number;
  path: BlockPosition[];
}

/** Entre une pastille et la ligne qui la contourne, en files : un peu plus que le rayon d'une pastille. */
const CLEARANCE = 1.6;
/** Un détour peut commencer jusqu'à cette distance de la station, en files, et finir de même. */
const REACH = 6;
/** Écart entre deux points essayés, en files. */
const STEP = 0.5;

// Prix d'un détour : ses virages, en radians, plus ces pénalités par file.
/** Longueur passée hors de sa file. Plus ce prix est bas, plus les pentes sont douces. */
const LENGTH_COST = 0.25;
/** Passer trop près d'une pastille ne se fait que si la place manque. */
const OVERLAP_COST = 5;

export function avoidStations(
  network: ShownNetwork,
  line: Line,
  passages: Passage[],
  course: Course,
  laneSize: number,
): Course {
  const nodes = [...passages.slice(0, 1).map(({ from }) => from), ...passages.map(({ to }) => to)];
  const stops = nodes.flatMap((node, index) => (isStoppingAt(line, node) ? index : []));
  const bypasses = findBypasses(network, line, passages, laneSize);

  return bypasses.reduce((current, bypass) => {
    // Le détour tient entre l'arrêt d'avant et celui d'après, où la ligne est dans sa file.
    const first = Math.max(0, ...stops.filter((stop) => stop < bypass.index));
    const last = Math.min(nodes.length - 1, ...stops.filter((stop) => stop > bypass.index));
    const between = bypasses.filter(({ index }) => index > first && index < last);
    return takeDetour(current, findDetour(current, bypass, between, first, last, laneSize));
  }, course);
}

/** Meilleur détour autour d'une station, sans dépasser les nœuds `first` et `last` du parcours. */
function findDetour(
  { path, places }: Course,
  { index, side }: Bypass,
  /** Toutes les stations contournées entre ces deux nœuds. */
  between: Bypass[],
  first: number,
  last: number,
  laneSize: number,
): Detour {
  const [lower, place, upper] = [places[first], places[index], places[last]];
  const obstacles = between.flatMap((bypass) => bypass.obstacles);

  const tryDetour = (before: BlockPosition[], after: BlockPosition[]) => {
    const start = lower + getPathLength(before);
    const end = upper - getPathLength(after);
    // S'il dépasse plusieurs stations du même côté, le détour les contourne ensemble.
    const corners = between
      .filter((other) => other.side === side)
      .filter((other) => places[other.index] > start && places[other.index] < end)
      .flatMap((other) => other.obstacles.flatMap((obstacle) => obstacle.corners));
    const detour = stretchAround(before[before.length - 1], after[0], corners, side);

    const whole = [...before, ...detour.slice(1, -1), ...after];
    const overlap = obstacles.reduce((sum, obstacle) => sum + getOverlap(whole, obstacle), 0);
    const penalties = ((end - start) * LENGTH_COST + overlap * OVERLAP_COST) / laneSize;
    return { start, end, path: detour, cost: getTotalTurn(whole) + penalties };
  };

  const reaches = Array.from({ length: REACH / STEP }, (_, step) => (step + 1) * STEP * laneSize);
  const starts = reaches.map((reach) => cutPath(path, lower, Math.max(lower, place - reach)));
  const ends = reaches.map((reach) => cutPath(path, Math.min(upper, place + reach), upper));
  return starts
    .flatMap((before) => ends.map((after) => tryDetour(before, after)))
    .reduce((best, other) => (other.cost < best.cost ? other : best));
}

function findBypasses(
  network: ShownNetwork,
  line: Line,
  passages: Passage[],
  laneSize: number,
): Bypass[] {
  return passages.slice(1).flatMap((after, index) => {
    const station = after.from;
    // Rien à contourner si la station a disparu avec les modes masqués.
    if (!isStation(station) || !network.stations.includes(station)) return [];
    if (isStoppingAt(line, station)) return [];

    const { side, clearance } = getBypass(network, line, station, passages[index], after);
    const obstacles = getObstacles(network, station, clearance, laneSize);
    return { index: index + 1, side, obstacles };
  });
}

/** De quel côté une ligne contourne une station, et à quelle distance de sa pastille, en files. */
function getBypass(
  network: ShownNetwork,
  line: Line,
  station: Station,
  before: Passage,
  after: Passage,
) {
  const { shift } = getStationSpan(network, station);
  const both = [before, after];

  // Elle passe du côté où elle est déjà. En plein milieu, elle coupe le virage.
  const offset = both.reduce((sum, passage) => {
    const right = getRightSide(passage);
    return sum + dot(passage.shift, right) - dot(shift, right);
  }, 0);
  const turn = getTurnAngle(before.from, station, after.to);
  const side =
    [offset, turn].map((value) => Math.sign(Math.round(value * 1000))).find(Boolean) ?? 1;

  // Plusieurs lignes qui contournent du même côté restent côte à côte.
  const inside = both.flatMap((passage) => {
    const right = getRightSide(passage);
    const getDistance = (from: BlockPosition) => side * dot(from, right);
    return passage.section.lines.filter((other) => {
      const distance = getDistance(getShift(other, passage.section));
      const isBetween = distance > getDistance(shift) && distance < getDistance(passage.shift);
      return isBetween && !isStoppingAt(other, station);
    });
  });
  const clearance = CLEARANCE + getTotalWidth([...new Set(inside)]) + line.mode.width / 2;
  return { side, clearance };
}

function getObstacles(
  network: ShownNetwork,
  station: Station,
  clearance: number,
  laneSize: number,
): Obstacle[] {
  const { lanes, angle } = getStationSpan(network, station);
  const middle = getStationPosition(network, station, laneSize);
  const radius = clearance * laneSize;

  return [-lanes / 2, lanes / 2].map((lane) => {
    const center = move(middle, toDirection(angle), lane * laneSize);
    // Un côté de l'octogone est parallèle à la voie : la ligne passe tout droit à côté de la station.
    const corners = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((turn) =>
      move(center, toDirection(angle + turn), radius / Math.cos(Math.PI / 8)),
    );
    return { center, radius, corners };
  });
}

function toDirection(degrees: number): BlockPosition {
  const radians = (degrees * Math.PI) / 180;
  return { x: Math.cos(radians), z: Math.sin(radians) };
}

/** Longueur dont un tracé s'enfonce dans un obstacle. */
function getOverlap(path: BlockPosition[], { center, radius }: Obstacle): number {
  return Math.max(0, radius - getLength({ from: center, to: getNearestPoint([path], center) }));
}

/** Remplace une partie du tracé. */
function takeDetour({ path, places }: Course, { start, end, path: detour }: Detour): Course {
  const distances = getDistances(path);
  const stretch = getPathLength(detour) / (end - start);

  return {
    path: [
      ...path.filter((_, index) => distances[index] < start),
      ...detour,
      ...path.filter((_, index) => distances[index] > end),
    ],
    places: places.map((place) => {
      const replaced = Math.min(Math.max(place, start), end) - start;
      return place + replaced * (stretch - 1);
    }),
  };
}
