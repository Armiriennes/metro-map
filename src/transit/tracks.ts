/** Tracé des lignes sur la carte : chacune dans sa file, et autour des stations où elle ne s'arrête pas. */
import { findTwin, getPassages, getSections, getStationPosition, isStoppingAt } from './bundles';
import type { Passage, Section } from './bundles';
import { avoidStations } from './detours';
import type { Course } from './detours';
import {
  cross,
  cutPath,
  getDirection,
  getDistances,
  getLength,
  getNearestPoint,
  isCoveredBy,
  move,
} from './geometry';
import type { Segment } from './geometry';
import { getPaths, lines } from './network';
import type { BlockPosition, Line, Station, TrackNode } from './types';

interface Step extends Passage {
  /** Faux là où un embranchement suit encore la ligne principale. */
  isNew: boolean;
  /** Faux là où, en plus, une autre ligne de même couleur dessine déjà ce trait. */
  isDrawn: boolean;
}

const steps = new Map(lines.map((line) => [line, toSteps(line)]));

/** Parcours déjà dessinés, gardés en mémoire : il n'y a qu'une taille de file par zoom. */
const courses = new Map<string, Course[]>();

/** Tracés d'une ligne parmi toutes les autres : ce que l'une dessine déjà n'est pas redessiné. */
export function getTrackPaths(line: Line, laneSize: number): BlockPosition[][] {
  return drawParts(line, laneSize, (step) => step.isDrawn);
}

/** Tracés d'une ligne d'un bout à l'autre, pour la montrer seule. */
export function getFullPaths(line: Line, laneSize: number): BlockPosition[][] {
  return drawParts(line, laneSize, (step) => step.isNew);
}

/** Tracé d'une partie de ligne, à travers des nœuds qui se suivent, dans un sens ou dans l'autre. */
export function getPartialPath(line: Line, nodes: TrackNode[], laneSize: number): BlockPosition[] {
  return draw(line, getPassages(line, nodes), laneSize).path;
}

/** Endroits où des lignes passent à côté d'une station sans s'y arrêter. */
export function getDetourPositions(station: Station, laneSize: number): BlockPosition[] {
  const center = getStationPosition(station, laneSize);
  return lines
    .filter((line) => getPaths(line).some((path) => path.includes(station)))
    .filter((line) => !isStoppingAt(line, station))
    .map((line) => getNearestPoint(getFullPaths(line, laneSize), center));
}

function toSteps(line: Line): Step[][] {
  const lookalikes = getSections(line);
  const traveled: Section[] = [];

  return getPaths(line).map((nodes) => {
    const path = getPassages(line, nodes).map((passage): Step => {
      const { section } = passage;
      const isCovered = (others: Section[]) => others.some((other) => isCoveredBy(section, other));
      const isNew = !traveled.includes(section) && !isCovered(traveled);
      const isDrawn = isNew && findTwin(line, section) === line && !isCovered(lookalikes);
      return { ...passage, isNew, isDrawn };
    });

    traveled.push(...path.map(({ section }) => section));
    return path;
  });
}

/** Dessine chaque parcours en entier, puis n'en garde que les parties voulues. */
function drawParts(
  line: Line,
  laneSize: number,
  isKept: (step: Step) => boolean,
): BlockPosition[][] {
  const lineSteps = steps.get(line) ?? [];
  const key = `${line.id}, ${laneSize}`;
  const drawn = courses.get(key) ?? lineSteps.map((path) => draw(line, path, laneSize));
  courses.set(key, drawn);

  return lineSteps.flatMap((path, rank) =>
    findRuns(path.map(isKept)).map(([first, last]) =>
      cutPath(drawn[rank].path, drawn[rank].places[first], drawn[rank].places[last]),
    ),
  );
}

/** Suites de tronçons à garder : le rang de leur premier nœud, et celui du dernier. */
function findRuns(areKept: boolean[]): [number, number][] {
  const runs: [number, number][] = [];
  areKept.forEach((isKept, index) => {
    if (!isKept) return;
    const run = runs.at(-1);
    if (run && run[1] === index) run[1] = index + 1;
    else runs.push([index, index + 1]);
  });
  return runs;
}

function draw(line: Line, passages: Passage[], laneSize: number): Course {
  return avoidStations(line, passages, followLanes(passages, laneSize), laneSize);
}

/** Relie les tronçons décalés d'une ligne en un seul tracé, sans cassure de l'un à l'autre. */
function followLanes(passages: Passage[], laneSize: number): Course {
  const segments = passages.map(({ from, to, shift }) => ({
    from: move(from, shift, laneSize),
    to: move(to, shift, laneSize),
  }));
  const joints = segments.map(({ from }, index) =>
    index === 0 ? [from] : join(segments[index - 1], segments[index]),
  );
  joints.push(segments.slice(-1).map(({ to }) => to));

  const path = joints.flat();
  const distances = getDistances(path);
  let drawn = 0;
  const places = joints.map(({ length }) => {
    drawn += length;
    return (distances[drawn - length] + distances[drawn - 1]) / 2;
  });
  return { path, places };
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
