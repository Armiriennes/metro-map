/** Place les noms des stations autour de leur pastille, là où ils gênent le moins. */
import { VIEW_MARGIN } from '../layout';
import { getFullPaths, getStationSpan, getStopPosition, getTrackPaths } from '../transit/bundles';
import type { StationSpan } from '../transit/bundles';
import type { Segment } from '../transit/geometry';
import { getStops, lines, stations } from '../transit/network';
import type { BlockPosition, Line, Station } from '../transit/types';
import { estimateTextWidth } from '../ui/textWidth';
import { enlarge, getBounds, getLengthInside, isNear, isOverlapping } from './box';
import type { Box } from './box';
import { getBlockSize } from './coordinates';
import { getLaneSize, getLaneWidth, getStationSize } from './scale';

export interface Label {
  /** Coin haut gauche du nom par rapport au centre de la pastille, en pixels. */
  left: number;
  top: number;
  /** Place prise sur la carte, en pixels depuis l'origine du monde. */
  box: Box;
}

export type Labels = Map<Station, Label>;

/** Pastille d'une station : son centre et la place qu'elle prend, en pixels depuis l'origine du monde. */
interface Marker {
  x: number;
  y: number;
  box: Box;
}

/** Ce que les noms évitent de cacher. */
interface Surroundings {
  zoom: number;
  markers: Map<Station, Marker>;
  tracks: Segment[];
  /** Zone que la carte cadre : un nom qui en sort risque d'être coupé. */
  frame: Box;
}

// Les mêmes tailles que dans StationMarker.module.css.
const FONT_SIZE = 13;
const LABEL_HEIGHT = 18;
const PADDING = 3;

/** Les grandes stations ont leur nom plus tôt que les autres quand on zoome. */
const HUB_LINES = 3;
const HUB_NAMES_ZOOM = 3;
const ALL_NAMES_ZOOM = 5;

// Prix d'une place : la longueur de ligne cachée, en pixels, plus ces pénalités.
const OVERLAP_COST = 10_000;
/** Les noms ont un peu de marge : deux pixels en commun ne cachent aucun texte. */
const OVERLAP_TOLERANCE = 2;
/** Collé à une autre station, un nom a l'air d'être le sien. */
const TOO_CLOSE_COST = 40;
const TOO_CLOSE = 5;
/** Par pixel qui dépasse de la zone cadrée. */
const OUT_OF_FRAME_COST = 0.3;
/** Au-delà, une petite station se passe de nom. */
const MAX_COST = 110;

const networkLabels = new Map<number, Labels>();

/** Noms affichés en permanence à ce zoom. Gardés en mémoire : le calcul porte sur tout le réseau. */
export function getNetworkLabels(zoom: number): Labels {
  let labels = networkLabels.get(zoom);
  if (!labels) {
    labels = placeNetworkLabels(zoom);
    networkLabels.set(zoom, labels);
  }
  return labels;
}

/** Noms de ce qui ressort sur la carte : les arrêts de la ligne ouverte et la station choisie. */
export function getSelectionLabels(
  zoom: number,
  line: Line | null,
  selected: Station | null,
): Labels {
  const labels = line ? placeLineLabels(zoom, line) : getNetworkLabels(zoom);
  if (!selected || labels.has(selected)) return labels;

  // La station choisie a toujours son nom, même si la place manque.
  const around = line ? lookAroundLine(zoom, line) : lookAroundNetwork(zoom);
  return placeLabels([selected], around, Infinity, labels);
}

function placeNetworkLabels(zoom: number): Labels {
  if (zoom < HUB_NAMES_ZOOM) return new Map();

  const around = lookAroundNetwork(zoom);
  const hubs = stations.filter((station) => station.lines.length >= HUB_LINES);
  const labels = placeLabels(hubs, around, OVERLAP_COST - 1);
  return zoom < ALL_NAMES_ZOOM ? labels : placeLabels(stations, around, MAX_COST, labels);
}

function placeLineLabels(zoom: number, line: Line): Labels {
  return placeLabels(getStops(line), lookAroundLine(zoom, line), OVERLAP_COST - 1);
}

/** Ajoute des noms à ceux déjà placés. Les stations les mieux desservies choisissent en premier. */
function placeLabels(
  named: Station[],
  around: Surroundings,
  maxCost: number,
  placed: Labels = new Map(),
): Labels {
  const labels = new Map(placed);
  const waiting = named
    .filter((station) => !placed.has(station))
    .sort((a, b) => b.lines.length - a.lines.length);

  for (const station of waiting) {
    const { label, cost } = findBestPlace(station, around, labels);
    if (cost <= maxCost) labels.set(station, label);
  }
  return labels;
}

function findBestPlace(station: Station, around: Surroundings, placed: Labels) {
  // La station choisie peut être en dehors de la ligne ouverte.
  const marker =
    around.markers.get(station) ?? createMarker(around.zoom, station, getStationSpan(station));
  const places = getPlaces(station, marker.box);

  // Seul le voisinage compte : le trier d'abord évite de comparer chaque place à toute la carte.
  const area = enlarge(getBounds(places), TOO_CLOSE);
  const obstacles = [...around.markers.values(), ...placed.values()]
    .filter((other) => other !== marker && isOverlapping(other.box, area))
    .map((other) => other.box);
  const tracks = around.tracks.filter((track) => isNear(track, area));

  const { box, cost } = places
    .map((box, rank) => ({ box, cost: rank + getCost(box, obstacles, tracks, around.frame) }))
    .reduce((best, place) => (place.cost < best.cost ? place : best));
  return { label: { left: box.left - marker.x, top: box.top - marker.y, box }, cost };
}

function getCost(box: Box, obstacles: Box[], tracks: Segment[], frame: Box): number {
  let cost = Math.max(0, frame.left - box.left, box.right - frame.right) * OUT_OF_FRAME_COST;

  for (const obstacle of obstacles) {
    if (isOverlapping(box, enlarge(obstacle, -OVERLAP_TOLERANCE))) cost += OVERLAP_COST;
    else if (isOverlapping(box, enlarge(obstacle, TOO_CLOSE))) cost += TOO_CLOSE_COST;
  }
  for (const track of tracks) cost += getLengthInside(track, box);

  return cost;
}

/** Places possibles autour de la pastille, de la plus naturelle à la moins naturelle. */
function getPlaces({ name }: Station, marker: Box): Box[] {
  const width = estimateTextWidth(name, FONT_SIZE) + 2 * PADDING;
  const middle = (marker.top + marker.bottom - LABEL_HEIGHT) / 2;
  const center = (marker.left + marker.right - width) / 2;
  const toRight = marker.right + 3;
  const toLeft = marker.left - 3 - width;
  const above = marker.top - LABEL_HEIGHT;
  const below = marker.bottom;

  return [
    [toRight, middle],
    [toLeft, middle],
    [toRight - 4, above],
    [toLeft + 4, above],
    [toRight - 4, below],
    [toLeft + 4, below],
    [center, above],
    [center, below],
  ].map(([left, top]) => ({ left, top, right: left + width, bottom: top + LABEL_HEIGHT }));
}

/* --- Ce qu'il y a autour -------------------------------------------------------------------------- */

function lookAroundNetwork(zoom: number): Surroundings {
  const laneSize = getLaneSize(zoom);
  const markers = stations.map((station): [Station, Marker] => [
    station,
    createMarker(zoom, station, getStationSpan(station)),
  ]);
  const paths = lines.flatMap((line) => getTrackPaths(line, laneSize));
  return lookAround(zoom, markers, paths);
}

/** Quand une ligne est ouverte, le reste du réseau s'efface : ses noms peuvent passer dessus. */
function lookAroundLine(zoom: number, line: Line): Surroundings {
  const laneSize = getLaneSize(zoom);
  const markers = getStops(line).map((stop): [Station, Marker] => [
    stop,
    createMarker(zoom, getStopPosition(stop, line, laneSize), { lanes: 0, angle: 0 }),
  ]);
  return lookAround(zoom, markers, getFullPaths(line, laneSize));
}

function lookAround(
  zoom: number,
  markers: [Station, Marker][],
  paths: BlockPosition[][],
): Surroundings {
  const scale = getBlockSize(zoom);
  const tracks = paths.flatMap((path) => {
    const points = path.map(({ x, z }) => ({ x: x * scale, z: z * scale }));
    return points.slice(1).map((to, index) => ({ from: points[index], to }));
  });

  const bounds = getBounds(markers.map(([, marker]) => marker.box));
  return { zoom, markers: new Map(markers), tracks, frame: enlarge(bounds, VIEW_MARGIN) };
}

function createMarker(
  zoom: number,
  position: BlockPosition,
  { lanes, angle }: StationSpan,
): Marker {
  const radius = getStationSize(zoom) / 2 + 1;
  const stretch = (lanes * getLaneWidth(zoom)) / 2;
  const halfWidth = Math.abs(Math.cos((angle * Math.PI) / 180)) * stretch + radius;
  const halfHeight = Math.abs(Math.sin((angle * Math.PI) / 180)) * stretch + radius;

  const x = position.x * getBlockSize(zoom);
  const y = position.z * getBlockSize(zoom);
  const box = {
    left: x - halfWidth,
    top: y - halfHeight,
    right: x + halfWidth,
    bottom: y + halfHeight,
  };
  return { x, y, box };
}
