/**
 * Format des données du réseau : nodes.json, et un fichier par ligne dans lines/.
 * On les écrit à la main : vite.config.ts y cherche les erreurs avant que le site ne s'en serve.
 */

/** Point d'un tracé : une station ou un virage. 1 veut dire oui. */
export interface NodeRecord {
  id: number;
  x: number;
  z: number;
  isStation: number;
  name?: string;
  /** Les lignes qui s'arrêtent ici, par leur id. */
  lines?: number[];
  isAccessible?: number;
  isPedestrianLinked?: number;
  PedestrianLinksToNode?: number;
}

export interface LineRecord {
  id: number;
  name: string;
  type: string;
  /** Couleur, sans « # ». */
  hex: string;
  /** Les nœuds traversés, par leur id et dans l'ordre. */
  nodes: number[];
}

/** Une ligne et le nom de son fichier, pour dire où est l'erreur. */
export interface LineFile extends LineRecord {
  fileName: string;
}

/** Les erreurs des données, une phrase pour chacune. */
export function findMistakes(lines: LineFile[], nodes: NodeRecord[]): string[] {
  // Une erreur en entraîne d'autres : on donne d'abord celles qu'il faut corriger en premier.
  for (const find of [findWrongFields, findSharedIds, findBrokenLinks]) {
    const mistakes = find(lines, nodes);
    if (mistakes.length > 0) return mistakes;
  }
  return [];
}

function findWrongFields(lines: LineFile[]): string[] {
  return lines.flatMap(({ fileName, id, name, type, hex, nodes }) => {
    const rules: [isRight: boolean, rule: string][] = [
      [
        Number.isInteger(id),
        `« id » doit être un nombre. Le prochain libre est ${getNextId(lines)}.`,
      ],
      [Boolean(name), '« name » manque.'],
      [Boolean(type), '« type » manque.'],
      [/^[\da-f]{6}$/i.test(hex), '« hex » doit être une couleur sans #, comme FFD000.'],
      [Array.isArray(nodes), '« nodes » doit être une liste.'],
    ];
    return rules.filter(([isRight]) => !isRight).map(([, rule]) => `${fileName} : ${rule}`);
  });
}

function findSharedIds(lines: LineFile[], nodes: NodeRecord[]): string[] {
  const nextLineId = getNextId(lines);
  const nextNodeId = getNextId(nodes);

  return [
    ...getSharedIds(lines).map((id) => {
      const fileNames = lines.filter((line) => line.id === id).map(({ fileName }) => fileName);
      return `${fileNames.join(' et ')} ont le même id, ${id}. Le prochain libre est ${nextLineId}.`;
    }),
    ...getSharedIds(nodes).map(
      (id) => `nodes.json : deux nœuds ont l'id ${id}. Le prochain libre est ${nextNodeId}.`,
    ),
  ];
}

/** Les lignes citent leurs nœuds, et les stations citent leurs lignes : les deux doivent se répondre. */
function findBrokenLinks(lines: LineFile[], nodes: NodeRecord[]): string[] {
  const nodeIds = new Set(nodes.map(({ id }) => id));
  const linesById = new Map(lines.map((line) => [line.id, line]));
  const mistakes: string[] = [];

  for (const line of lines) {
    for (const id of line.nodes.filter((id) => !nodeIds.has(id))) {
      mistakes.push(`${line.fileName} passe par le nœud ${id}, absent de nodes.json.`);
    }
  }

  for (const station of nodes.filter(({ isStation }) => isStation === 1)) {
    const place = `nodes.json : ${station.name} (nœud ${station.id})`;
    for (const id of station.lines ?? []) {
      const line = linesById.get(id);
      if (!line) mistakes.push(`${place} cite la ligne ${id}, qui n'existe pas.`);
      else if (!line.nodes.includes(station.id)) {
        mistakes.push(`${place} cite la ligne ${id}, mais ${line.fileName} n'y passe pas.`);
      }
    }
  }
  return mistakes;
}

function getSharedIds(records: { id: number }[]): number[] {
  const ids = records.map(({ id }) => id);
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
}

function getNextId(records: { id: number }[]): number {
  return Math.max(...records.map(({ id }) => id || 0)) + 1;
}
