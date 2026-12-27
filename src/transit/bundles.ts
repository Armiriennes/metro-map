/**
 * Voies partagées : les lignes qui passent par les mêmes nœuds sont dessinées côte à côte.
 *
 * Chaque tronçon range ses lignes de gauche à droite, ce qui donne une file à chacune :
 * -0,5 et 0,5 pour deux lignes, -1, 0 et 1 pour trois. Une file mesure plus ou moins de blocs
 * selon le zoom : c'est le paramètre `laneSize`. Tout le reste est calculé une seule fois.
 */
import { cross, getDirection, getLength, isCoveredBy, move } from './geometry';
import type { Segment } from './geometry';
import { compareLines } from './laneOrder';
import { getPaths, lines } from './network';
import type { BlockPosition, Line, Station, TrackNode } from './types';

/** Voie entre deux nœuds qui se suivent, dans un sens fixé une fois pour toutes. */
interface Section {
  from: TrackNode;
  to: TrackNode;
  /** Lignes qui l'empruntent, de gauche à droite. */
  lines: Line[];
}

/** Passage d'une ligne sur un tronçon, dans le sens de la ligne. */
interface Step {
  from: TrackNode;
  to: TrackNode;
  section: Section;
  /** Décalage de la ligne, pour une file large d'un bloc. */
  shift: BlockPosition;
  /** Faux là où un embranchement suit encore la ligne principale. */
  isNew: boolean;
  /** Faux là où, en plus, une autre ligne de même couleur dessine déjà ce trait. */
  isDrawn: boolean;
}

/** Place d'une station sur sa voie : nombre de files à couvrir et angle de la pastille, en degrés. */
export interface StationSpan {
  lanes: number;
  angle: number;
}

const sections = collectSections();
const spans = collectSpans();
const steps = new Map(lines.map((line) => [line, toSteps(line)]));

/** Tracés d'une ligne parmi toutes les autres : ce que l'une dessine déjà n'est pas redessiné. */
export function getTrackPaths(line: Line, laneSize: number): BlockPosition[][] {
  return getSteps(line)
    .flatMap((path) => splitIntoRuns(path, (step) => step.isDrawn))
    .map((run) => shiftRun(run, laneSize));
}

/** Tracés d'une ligne d'un bout à l'autre, pour la montrer seule. */
export function getFullPaths(line: Line, laneSize: number): BlockPosition[][] {
  return getSteps(line)
    .flatMap((path) => splitIntoRuns(path, (step) => step.isNew))
    .map((run) => shiftRun(run, laneSize));
}

export function getStationSpan(station: Station): StationSpan {
  return spans.get(station) ?? { lanes: 0, angle: 0 };
}

/** Position d'un arrêt sur le trait décalé de sa ligne. */
export function getStopPosition(station: Station, line: Line, laneSize: number): BlockPosition {
  const around = getSteps(line)
    .flat()
    .filter(({ from, to }) => from === station || to === station);

  const average = (axis: 'x' | 'z') =>
    around.reduce((sum, { shift }) => sum + shift[axis], 0) / (around.length || 1);
  return move(station, { x: average('x'), z: average('z') }, laneSize);
}

function getSteps(line: Line): Step[][] {
  return steps.get(line) ?? [];
}

/** Découpe un tracé en suites de tronçons à garder. */
function splitIntoRuns(path: Step[], isKept: (step: Step) => boolean): Step[][] {
  const runs: Step[][] = [];
  path.forEach((step, index) => {
    if (!isKept(step)) return;
    const isContinuing = index > 0 && isKept(path[index - 1]);
    if (isContinuing) runs.at(-1)?.push(step);
    else runs.push([step]);
  });
  return runs;
}

/* --- Calculs faits une seule fois --------------------------------------------------------------- */

function collectSections(): Map<string, Section> {
  const found = new Map<string, Section>();

  for (const line of lines) {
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

/** Une station se règle sur le plus large des tronçons qui y arrivent. */
function collectSpans(): Map<TrackNode, StationSpan> {
  const found = new Map<TrackNode, StationSpan>();

  for (const { from, to, lines } of sections.values()) {
    const lanes = lines.length - 1;
    const trackAngle = (Math.atan2(to.z - from.z, to.x - from.x) * 180) / Math.PI;
    const span = { lanes, angle: (trackAngle + 90) % 180 };

    for (const node of [from, to]) {
      if (lanes > (found.get(node)?.lanes ?? 0)) found.set(node, span);
    }
  }
  return found;
}

function toSteps(line: Line): Step[][] {
  const lookalikes = [...sections.values()].filter((section) => findTwin(line, section));
  const traveled: Section[] = [];

  return getPaths(line).map((nodes) => {
    const path = toPairs(nodes).flatMap(([from, to]): Step | [] => {
      const section = sections.get(getKey(from, to));
      if (!section) return [];

      const isCovered = (others: Section[]) => others.some((other) => isCoveredBy(section, other));
      const isNew = !traveled.includes(section) && !isCovered(traveled);
      const isDrawn = isNew && findTwin(line, section) === line && !isCovered(lookalikes);
      return { from, to, section, shift: getShift(line, section), isNew, isDrawn };
    });

    traveled.push(...path.map((step) => step.section));
    return path;
  });
}

/** Décalage perpendiculaire à la voie, vers la file de la ligne. */
function getShift(line: Line, section: Section): BlockPosition {
  const rank = section.lines.indexOf(findTwin(line, section) ?? line);
  const lane = rank - (section.lines.length - 1) / 2;
  const { x, z } = getDirection(section);
  return { x: -z * lane, z: x * lane };
}

/** Ligne du tronçon qui a le même trait : la ligne elle-même, ou une autre de même mode et couleur. */
function findTwin(line: Line, section: Section): Line | undefined {
  return section.lines.find((other) => other.color === line.color && other.mode === line.mode);
}

function getKey(a: TrackNode, b: TrackNode): string {
  return a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
}

function toPairs(path: TrackNode[]): [TrackNode, TrackNode][] {
  return path.slice(1).map((node, index) => [path[index], node]);
}

/* --- Tracés décalés ------------------------------------------------------------------------------- */

/** Relie les tronçons décalés d'une ligne en un seul tracé, sans cassure d'un tronçon à l'autre. */
function shiftRun(run: Step[], laneSize: number): BlockPosition[] {
  const shifted = run.map(({ from, to, shift }) => ({
    from: move(from, shift, laneSize),
    to: move(to, shift, laneSize),
  }));

  return shifted.flatMap((segment, index) => {
    const start = index === 0 ? [segment.from] : [];
    const next = shifted.at(index + 1);
    return [...start, ...(next ? join(segment, next) : [segment.to])];
  });
}

function join(current: Segment, next: Segment): BlockPosition[] {
  const gap = { x: next.from.x - current.to.x, z: next.from.z - current.to.z };
  const heading = getDirection(current);
  const nextHeading = getDirection(next);
  const bend = cross(heading, nextHeading);

  // Virage : les deux voies décalées se rejoignent à leur intersection.
  if (Math.abs(bend) > 0.2) return [move(current.to, heading, cross(gap, nextHeading) / bend)];

  // Tout droit : la ligne glisse en biais vers sa nouvelle file, de part et d'autre du nœud.
  const slide = Math.hypot(gap.x, gap.z);
  if (slide < 0.01) return [current.to];
  const before = Math.min(slide, getLength(current) / 2);
  const after = Math.min(slide, getLength(next) / 2);
  return [move(current.to, heading, -before), move(next.from, nextHeading, after)];
}
