import { latLngBounds } from 'leaflet';
import type { Map as LeafletMap } from 'leaflet';
import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { LEFT_INSET, PLAN_HEIGHT, VIEW_MARGIN } from '../layout';
import { getPaths } from '../transit/network';
import type { Trip } from '../transit/trips';
import type { BlockPosition, Line, Station } from '../transit/types';
import { blockToLatLng } from './coordinates';
import { getFreeArea } from './freeArea';

const FRAME_MAX_ZOOM = 6;
const STATION_MIN_ZOOM = 5;

interface MapViewProps {
  station: Station | null;
  line: Line | null;
  trip: Trip | null;
}

/** Cadre la carte sur ce que l'on vient de choisir, dans la zone que les panneaux laissent libre. */
export function MapView({ station, line, trip }: MapViewProps) {
  const map = useMap();
  const shown = useRef<MapViewProps>({ station: null, line: null, trip: null });

  useEffect(() => {
    const previous = shown.current;
    shown.current = { station, line, trip };

    // Fermer le plan d'une ligne ramène au trajet qu'elle cachait.
    const isTripNew = trip !== previous.trip || previous.line !== null;

    if (line && line !== previous.line) frame(map, getPaths(line).flat(), PLAN_HEIGHT);
    else if (trip && !line && isTripNew)
      frame(
        map,
        trip.legs.flatMap(({ path }) => path),
      );
    else if (station && station !== previous.station) revealStation(map, station, line !== null);
  }, [map, station, line, trip]);

  return null;
}

function frame(map: LeafletMap, positions: BlockPosition[], bottomInset = 0) {
  map.flyToBounds(latLngBounds(positions.map(blockToLatLng)), {
    paddingTopLeft: [LEFT_INSET + VIEW_MARGIN, VIEW_MARGIN],
    paddingBottomRight: [VIEW_MARGIN, bottomInset + VIEW_MARGIN],
    maxZoom: FRAME_MAX_ZOOM,
    ...getMotion(),
  });
}

/** Ne bouge la carte que si la station est cachée par un panneau, hors de l'écran ou trop près du bord. */
function revealStation(map: LeafletMap, station: Station, isPlanOpen: boolean) {
  const position = blockToLatLng(station);
  const freeArea = getFreeArea(map, isPlanOpen, VIEW_MARGIN);
  if (freeArea.contains(map.latLngToContainerPoint(position))) return;

  const zoom = Math.max(map.getZoom(), STATION_MIN_ZOOM);
  const shift = freeArea.getCenter().subtract(map.getSize().divideBy(2));
  map.flyTo(map.unproject(map.project(position, zoom).subtract(shift), zoom), zoom, getMotion());
}

/** Respecte le réglage du système « réduire les animations ». */
function getMotion() {
  const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return isReduced ? { animate: false } : { duration: 0.6 };
}
