/** Rectangles sur la carte, en pixels. */
import type { Segment } from '../transit/geometry';

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function isOverlapping(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

/** Agrandit un rectangle de tous les côtés, ou le réduit si la marge est négative. */
export function enlarge({ left, top, right, bottom }: Box, margin: number): Box {
  return { left: left - margin, top: top - margin, right: right + margin, bottom: bottom + margin };
}

/** Plus petit rectangle qui contient tous les autres. */
export function getBounds(boxes: Box[]): Box {
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
}

/** Faux si le segment passe loin du rectangle. Tri grossier, bien plus rapide que le calcul exact. */
export function isNear({ from, to }: Segment, box: Box): boolean {
  return (
    Math.min(from.x, to.x) < box.right &&
    Math.max(from.x, to.x) > box.left &&
    Math.min(from.z, to.z) < box.bottom &&
    Math.max(from.z, to.z) > box.top
  );
}

/** Longueur d'un segment à l'intérieur d'un rectangle (découpe de Liang-Barsky). */
export function getLengthInside({ from, to }: Segment, box: Box): number {
  const [dx, dz] = [to.x - from.x, to.z - from.z];
  let [enter, exit] = [0, 1];

  const edges = [
    [-dx, from.x - box.left],
    [dx, box.right - from.x],
    [-dz, from.z - box.top],
    [dz, box.bottom - from.z],
  ];
  for (const [direction, distance] of edges) {
    if (direction === 0 && distance < 0) return 0;
    if (direction < 0) enter = Math.max(enter, distance / direction);
    if (direction > 0) exit = Math.min(exit, distance / direction);
  }

  return enter < exit ? (exit - enter) * Math.hypot(dx, dz) : 0;
}
