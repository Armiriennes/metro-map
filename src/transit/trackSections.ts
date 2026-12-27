import type { Line, TrackNode } from './types';

/** Voie entre deux nœuds voisins, avec toutes les lignes qui l'empruntent. */
export interface TrackSection {
  id: string;
  from: TrackNode;
  to: TrackNode;
  lines: Line[];
}

/** Découpe les tracés en tronçons, pour repérer ceux que plusieurs lignes partagent. */
export function buildTrackSections(lines: Line[]): TrackSection[] {
  const sections = new Map<string, TrackSection>();

  for (const line of lines) {
    line.path.slice(1).forEach((to, index) => {
      const from = line.path[index];
      // Même identifiant dans les deux sens de circulation.
      const id = [from.id, to.id].sort((a, b) => a - b).join('-');
      const section = sections.get(id);

      if (section) section.lines.push(line);
      else sections.set(id, { id, from, to, lines: [line] });
    });
  }

  return [...sections.values()];
}
