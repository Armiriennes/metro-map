/**
 * Le réseau, construit une seule fois à partir des JSON.
 * Tout ce qui est propre au format des fichiers (0/1, noms de champs) s'arrête ici.
 */
import nodeRecords from '../data/nodes.json';
import type { LineRecord, NodeRecord } from '../data/records';
import { getReadableInk } from './colors';
import { getMode, groupByMode, sortLines } from './modes';
import type { Line, Station, TrackNode } from './types';

// Une annotation plutôt que « as » : la compilation échoue si un nœud est mal formé.
const nodeData: NodeRecord[] = nodeRecords;

// Tous les fichiers du dossier. Rangées par id, les nouvelles lignes passent après les autres.
const lineData = Object.values(
  import.meta.glob<LineRecord>('../data/lines/*.json', { eager: true, import: 'default' }),
).sort((a, b) => a.id - b.id);

const nodesById = new Map(nodeData.map((record) => [record.id, toNode(record)]));
const linesByRecordId = new Map<number, Line>();

export const stations = [...nodesById.values()].filter(isStation);
export const lines = lineData.filter((record) => !findMainLine(record)).map(toLine);
/** Modes de transport du réseau, par leur nom, dans l'ordre d'affichage. */
export const modes = groupByMode(lines).map(({ label }) => label);

for (const record of nodeData) {
  const station = nodesById.get(record.id);
  if (!station || !isStation(station)) continue;

  const served = (record.lines ?? []).flatMap((id) => linesByRecordId.get(id) ?? []);
  station.lines = sortLines([...new Set(served)]);

  if (record.isPedestrianLinked === 1 && record.PedestrianLinksToNode !== undefined) {
    const neighbour = nodesById.get(record.PedestrianLinksToNode);
    if (neighbour && isStation(neighbour)) station.walkingTransfer = neighbour;
  }
}

export function isStation(node: TrackNode): node is Station {
  return 'lines' in node;
}

/** Tous les tracés d'une ligne : le principal, puis ses embranchements. */
export function getPaths(line: Line): TrackNode[][] {
  return [line.path, ...line.branches];
}

/** Tous les arrêts d'une ligne, embranchements compris. */
export function getStops(line: Line): Station[] {
  return [...new Set(getPaths(line).flatMap((path) => getStopsOn(path, line)))];
}

/**
 * Stations d'un tracé où la ligne s'arrête vraiment.
 * Une ligne peut traverser une station sans la desservir : la station ne la cite alors pas dans nodes.json.
 */
export function getStopsOn(path: TrackNode[], line: Line): Station[] {
  return path.filter(isStation).filter((station) => station.lines.includes(line));
}

function toNode({ id, x, z, isStation, name = '', isAccessible }: NodeRecord): TrackNode | Station {
  if (isStation !== 1) return { id, x, z };
  return { id, x, z, name, isAccessible: isAccessible === 1, lines: [] };
}

function toLine(record: LineRecord): Line {
  const branches = lineData.filter((other) => findMainLine(other) === record);
  const mode = getMode(record.type);
  const color = `#${record.hex}`;

  const line: Line = {
    id: record.id,
    name: record.name,
    label: mode.shorten?.(record.name) ?? record.name,
    mode,
    color,
    ink: getReadableInk(color),
    path: toPath(record),
    branches: branches.map(toPath),
  };

  for (const { id } of [record, ...branches]) linesByRecordId.set(id, line);
  return line;
}

/** « LGV 1a » est un embranchement de « LGV 1 », « RER Ca » de « RER C ». */
function findMainLine({ name, type }: LineRecord): LineRecord | undefined {
  const mainName = /^(.*[\dA-Z])[a-z]$/.exec(name)?.[1];
  return lineData.find((other) => other.type === type && other.name === mainName);
}

function toPath({ nodes }: LineRecord): TrackNode[] {
  return nodes.flatMap((id) => nodesById.get(id) ?? []);
}
