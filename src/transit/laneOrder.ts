/** Ordre des lignes sur une voie partagée. */
import { getTurnAngle } from './geometry';
import { getPaths, isStation } from './network';
import type { Line, Station, TrackNode } from './types';

/**
 * Compare deux lignes sur un tronçon commun, lu de `from` vers `to` : négatif si `a` passe à gauche.
 *
 * Chaque ligne se place du côté où elle quittera l'autre, à chaque bout de leur parcours commun.
 * Si les deux bouts se contredisent, elles doivent se croiser : on le fait dans une station, sous
 * la pastille, si possible là où les deux s'arrêtent.
 */
export function compareLines(a: Line, b: Line, from: TrackNode, to: TrackNode): number {
  // Toujours le même calcul, quel que soit l'ordre dans lequel le tri présente les lignes.
  if (a.id > b.id) return -compareLines(b, a, from, to);

  const before = followTogether(a, b, to, from).reverse();
  const after = followTogether(a, b, from, to);
  const run = [...before, from, to, ...after];

  // Et toujours le même sens de lecture, pour que tous les tronçons du parcours soient d'accord.
  const isReversed = run[0].id > run[run.length - 1].id;
  if (isReversed) run.reverse();

  const atStart = -getSplitSide(a, b, run[1], run[0]);
  const atEnd = getSplitSide(a, b, run[run.length - 2], run[run.length - 1]);
  const mustCross = atStart !== 0 && atEnd !== 0 && atStart !== atEnd;
  const isBeforeCrossing =
    Math.min(run.indexOf(from), run.indexOf(to)) < getCrossingIndex(run, a, b);

  const side = mustCross && isBeforeCrossing ? atStart : atEnd || atStart || -1;
  return isReversed ? -side : side;
}

/** Nœuds que les deux lignes parcourent encore ensemble après être allées de `from` à `to`. */
function followTogether(a: Line, b: Line, from: TrackNode, to: TrackNode): TrackNode[] {
  const shared: TrackNode[] = [];
  let [previous, current] = [from, to];

  for (;;) {
    const next = getNextNode(a, previous, current);
    if (!next || next !== getNextNode(b, previous, current) || shared.includes(next)) return shared;
    shared.push(next);
    [previous, current] = [current, next];
  }
}

/** Côté où `a` part par rapport à `b` au bout du parcours commun : -1 à gauche, 1 à droite, sinon 0. */
function getSplitSide(a: Line, b: Line, from: TrackNode, to: TrackNode): number {
  const getTurn = (line: Line) => {
    const next = getNextNode(line, from, to);
    return next ? getTurnAngle(from, to, next) : 0;
  };
  return Math.sign(Math.round((getTurn(a) - getTurn(b)) * 1000));
}

/** Place, dans le parcours commun, de la station où les deux lignes se croisent : la plus centrale. */
function getCrossingIndex(run: TrackNode[], a: Line, b: Line): number {
  const middle = run.length / 2;
  const findNearest = (isAccepted: (station: Station) => boolean) =>
    run
      .flatMap((node, index) => (isStation(node) && isAccepted(node) ? index : []))
      .sort((one, other) => Math.abs(one - middle) - Math.abs(other - middle))
      .at(0);

  const isServedByBoth = ({ lines }: Station) => lines.includes(a) && lines.includes(b);
  return findNearest(isServedByBoth) ?? findNearest(() => true) ?? 0;
}

function getNextNode(line: Line, previous: TrackNode, current: TrackNode): TrackNode | undefined {
  for (const path of getPaths(line)) {
    const index = path.indexOf(current);
    if (index === -1) continue;
    if (path[index - 1] === previous) return path[index + 1];
    if (path[index + 1] === previous) return path[index - 1];
  }
}
