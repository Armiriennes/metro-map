/** Place les noms des stations autour de leur pastille, là où ils gênent le moins. */
import { VIEW_MARGIN } from '../layout';
import { getStationPosition, getStationSpan } from '../transit/bundles';
import type { StationSpan } from '../transit/bundles';
import { toSegments } from '../transit/geometry';
import type { Segment } from '../transit/geometry';
import { remember } from '../transit/shownNetwork';
import type { ShownNetwork } from '../transit/shownNetwork';
import { getDetourPositions, getTrackPaths } from '../transit/tracks';
import type { BlockPosition, Station } from '../transit/types';
import { estimateTextWidth } from '../ui/textWidth';
import { enlarge, getBounds, getLengthInside, isNear, isOverlapping } from './box';
import type { Box } from './box';
import { getBlockSize } from './coordinates';
import type { Highlight } from './highlight';
import { EXTRA_STATION_SIZE, getLaneSize, getLaneWidth, getStationSize } from './scale';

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
  /** La pastille et les lignes qui la contournent : le nom se place autour, pour ne pas les cacher. */
  outline: Box;
}

/** Ce que les noms évitent de cacher. */
interface Surroundings {
  network: ShownNetwork;
  zoom: number;
  markers: Map<Station, Marker>;
  tracks: Segment[];
  /** Bords de la partie visible : un nom qui en sort est coupé. Absents quand on ne cadre rien. */
  frame?: Pick<Box, 'left' | 'right'>;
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
/** Par pixel coupé au bord de l'écran. */
const OUT_OF_FRAME_COST = 3;
/** Au-delà, une petite station se passe de nom. */
const MAX_COST = 110;

/** Noms affichés en permanence à un zoom donné. */
export const getNetworkLabels = remember(placeNetworkLabels);

/**
 * Noms de ce qui ressort sur la carte, et celui de la station choisie.
 * La largeur que les panneaux laissent libre, en pixels, évite d'en couper au bord de l'écran.
 */
export function getHighlightLabels(
  network: ShownNetwork,
  zoom: number,
  { stops, tracks }: Highlight,
  selected: Station | null,
  freeWidth: number,
): Labels {
  // Les stations clés d'un trajet et la station choisie ont toujours leur nom, même sans la place.
  const keyStations = stops.filter(({ role }) => role !== 'stop').map(({ station }) => station);
  const chosen = selected ? [selected] : [];

  if (tracks.length === 0) {
    const labels = getNetworkLabels(network, zoom);
    const missing = [...keyStations, ...chosen].filter((station) => !labels.has(station));
    if (missing.length === 0) return labels;
    return placeLabels(missing, lookAroundNetwork(network, zoom), Infinity, labels);
  }

  // Le reste du réseau s'efface : les noms peuvent passer dessus.
  const around = lookAroundHighlight(network, zoom, { stops, tracks }, freeWidth);
  const others = stops.map(({ station }) => station);
  const withKeys = placeLabels(keyStations, around, Infinity);
  return placeLabels(
    chosen,
    around,
    Infinity,
    placeLabels(others, around, OVERLAP_COST - 1, withKeys),
  );
}

function placeNetworkLabels(network: ShownNetwork, zoom: number): Labels {
  if (zoom < HUB_NAMES_ZOOM) return new Map();

  const { stations } = network;
  const around = lookAroundNetwork(network, zoom);
  const hubs = stations.filter((station) => station.lines.length >= HUB_LINES);
  const labels = placeLabels(hubs, around, OVERLAP_COST - 1);
  return zoom < ALL_NAMES_ZOOM ? labels : placeLabels(stations, around, MAX_COST, labels);
}

/** Ajoute des noms à ceux déjà placés. Les stations les mieux desservies choisissent en premier. */
function placeLabels(
  named: Station[],
  around: Surroundings,
  maxCost: number,
  placed: Labels = new Map(),
): Labels {
  let labels = new Map(placed);
  const waiting = named
    .filter((station) => !placed.has(station))
    .sort((a, b) => b.lines.length - a.lines.length);

  for (const station of waiting) {
    const { label, cost } = findBestPlace(station, around, labels);
    if (cost <= maxCost) labels.set(station, label);
  }
  // Un nom qui n'a pas trouvé de place en demande une à ses voisins.
  for (const station of waiting.filter((station) => !labels.has(station))) {
    labels = makeRoom(station, around, maxCost, labels) ?? labels;
  }
  return labels;
}

/** Ajoute un nom en déplaçant un voisin, si l'échange ne gêne pas plus que ce que l'on accepte d'un nom. */
function makeRoom(station: Station, around: Surroundings, maxCost: number, placed: Labels) {
  const area = getBounds(getPlaces(station, getMarker(station, around)));
  const neighbours = [...placed].filter(([, { box }]) => isOverlapping(box, area));

  for (const [neighbour] of neighbours) {
    const labels = new Map(placed);
    labels.delete(neighbour);
    const before = findBestPlace(neighbour, around, labels);

    const added = findBestPlace(station, around, labels);
    labels.set(station, added.label);
    const moved = findBestPlace(neighbour, around, labels);
    labels.set(neighbour, moved.label);

    if (added.cost + moved.cost - before.cost <= maxCost) return labels;
  }
}

function findBestPlace(station: Station, around: Surroundings, placed: Labels) {
  const marker = getMarker(station, around);
  const places = getPlaces(station, marker);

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

/** La station choisie peut être en dehors de ce qui ressort : on lui crée alors sa pastille. */
function getMarker(station: Station, { network, markers, zoom }: Surroundings): Marker {
  return markers.get(station) ?? createStationMarker(network, zoom, station);
}

function getCost(
  box: Box,
  obstacles: Box[],
  tracks: Segment[],
  frame: Surroundings['frame'],
): number {
  let cost = 0;
  if (frame) {
    cost += Math.max(0, frame.left - box.left, box.right - frame.right) * OUT_OF_FRAME_COST;
  }
  for (const obstacle of obstacles) {
    if (isOverlapping(box, enlarge(obstacle, -OVERLAP_TOLERANCE))) cost += OVERLAP_COST;
    else if (isOverlapping(box, enlarge(obstacle, TOO_CLOSE))) cost += TOO_CLOSE_COST;
  }
  for (const track of tracks) cost += getLengthInside(track, box);

  return cost;
}

/** Places possibles autour de la pastille, de la plus naturelle à la moins naturelle. */
function getPlaces({ name }: Station, { x, y, outline }: Marker): Box[] {
  const width = estimateTextWidth(name, FONT_SIZE) + 2 * PADDING;
  const middle = y - LABEL_HEIGHT / 2;
  const center = x - width / 2;
  const toRight = outline.right + 3;
  const toLeft = outline.left - 3 - width;
  const above = outline.top - LABEL_HEIGHT;
  const below = outline.bottom;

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

function lookAroundNetwork(network: ShownNetwork, zoom: number): Surroundings {
  const laneSize = getLaneSize(zoom);
  const markers = network.stations.map((station): [Station, Marker] => [
    station,
    createStationMarker(network, zoom, station),
  ]);
  const paths = network.lines.flatMap((line) => getTrackPaths(network, line, laneSize));
  return lookAround(network, zoom, markers, paths);
}

function lookAroundHighlight(
  network: ShownNetwork,
  zoom: number,
  { stops, tracks }: Highlight,
  freeWidth: number,
): Surroundings {
  const markers = stops.map(({ station, role, position, span }): [Station, Marker] => [
    station,
    createMarker(zoom, position, span, EXTRA_STATION_SIZE[role]),
  ]);
  const around = lookAround(
    network,
    zoom,
    markers,
    tracks.flatMap(({ paths }) => paths),
  );
  return { ...around, frame: getFrame(around.tracks, freeWidth) };
}

/** MapView met les tracés au milieu de la zone libre, avec une marge minimale de chaque côté. */
function getFrame(tracks: Segment[], freeWidth: number) {
  const xs = tracks.flatMap(({ from, to }) => [from.x, to.x]);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const margin = Math.max(VIEW_MARGIN, (freeWidth - (right - left)) / 2);
  return { left: left - margin, right: right + margin };
}

function lookAround(
  network: ShownNetwork,
  zoom: number,
  markers: [Station, Marker][],
  paths: BlockPosition[][],
): Surroundings {
  const scale = getBlockSize(zoom);
  const tracks = paths.flatMap((path) =>
    toSegments(path.map(({ x, z }) => ({ x: x * scale, z: z * scale }))),
  );
  return { network, zoom, markers: new Map(markers), tracks };
}

function createStationMarker(network: ShownNetwork, zoom: number, station: Station): Marker {
  const laneSize = getLaneSize(zoom);
  const position = getStationPosition(network, station, laneSize);
  const marker = createMarker(zoom, position, getStationSpan(network, station));
  const detours = getDetourPositions(network, station, laneSize).map(({ x, z }): Box =>
    enlarge(toPoint(x, z, zoom), getLaneWidth(zoom) / 2),
  );
  return { ...marker, outline: getBounds([marker.box, ...detours]) };
}

/** Un point de la carte, en pixels, comme une boîte sans épaisseur. */
function toPoint(x: number, z: number, zoom: number): Box {
  const [left, top] = [x * getBlockSize(zoom), z * getBlockSize(zoom)];
  return { left, top, right: left, bottom: top };
}

function createMarker(
  zoom: number,
  position: BlockPosition,
  { lanes, angle }: StationSpan,
  extraSize = 0,
): Marker {
  const radius = (getStationSize(zoom) + extraSize) / 2 + 1;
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
  return { x, y, box, outline: box };
}
