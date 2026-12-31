import { Fragment } from 'react';
import type { CSSProperties } from 'react';
import { formatCount, formatDuration, formatNumber, roundTogether } from '../transit/format';
import type { Leg } from '../transit/rides';
import { getTransferDuration } from '../transit/trips';
import type { Trip } from '../transit/trips';
import type { Line, Station } from '../transit/types';
import { AccessibleIcon, WalkIcon } from '../ui/icons';
import { LineBadge } from '../ui/LineBadge';
import { ModeLogo } from '../ui/ModeLogo';
import styles from './TripSteps.module.css';

interface TripStepsProps {
  trip: Trip;
  /** Ligne dont le plan est ouvert en bas de l'écran. */
  activeLine: Line | null;
  onSelectStation: (station: Station) => void;
  onSelectLine: (line: Line) => void;
}

/** Étapes d'un trajet, de haut en bas : les stations, et ce que l'on prend entre elles. */
export function TripSteps({ trip, activeLine, onSelectStation, onSelectLine }: TripStepsProps) {
  const { legs } = trip;
  // Chaque étape compte deux durées : la correspondance qui la précède, puis l'étape elle-même.
  const durations = roundTogether(
    legs.flatMap((leg) => [getTransferDuration(trip, leg), leg.duration]),
  );

  return (
    <ol className={styles.steps} aria-label="Étapes">
      {legs.map((leg, index) => (
        <Fragment key={index}>
          <StationStep
            station={leg.from}
            place={index === 0 ? 'departure' : 'middle'}
            onSelect={onSelectStation}
          />
          {durations[2 * index] > 0 && (
            <li className={styles.transfer}>
              Correspondance
              <Duration value={durations[2 * index]} />
            </li>
          )}
          {leg.line ? (
            <RideStep
              leg={leg}
              line={leg.line}
              duration={durations[2 * index + 1]}
              isActive={leg.line === activeLine}
              onSelect={onSelectLine}
            />
          ) : (
            <WalkStep leg={leg} duration={durations[2 * index + 1]} />
          )}
        </Fragment>
      ))}
      <StationStep station={legs[legs.length - 1].to} place="arrival" onSelect={onSelectStation} />
    </ol>
  );
}

interface StationStepProps {
  station: Station;
  place: 'departure' | 'middle' | 'arrival';
  onSelect: (station: Station) => void;
}

function StationStep({ station, place, onSelect }: StationStepProps) {
  return (
    <li className={styles.station} data-place={place}>
      <button className={styles.name} onClick={() => onSelect(station)}>
        {station.name}
        {station.isAccessible && <AccessibleIcon width={13} />}
      </button>
    </li>
  );
}

interface RideStepProps {
  leg: Leg;
  line: Line;
  duration: number;
  isActive: boolean;
  onSelect: (line: Line) => void;
}

function RideStep({ leg, line, duration, isActive, onSelect }: RideStepProps) {
  const { mode, color, name } = line;
  const direction = leg.termini.map((terminus) => terminus.name).join(' / ');
  const colors = { '--line-color': color } as CSSProperties;

  return (
    <li
      className={styles.leg}
      style={colors}
      data-track={mode.track}
      data-size={mode.width > 1 ? 'large' : 'normal'}
    >
      <button
        className={styles.ride}
        aria-label={`Plan de la ligne ${name}`}
        aria-pressed={isActive}
        onClick={() => onSelect(line)}
      >
        <span className={styles.means}>
          {mode.logo && <ModeLogo logo={mode.logo} size={20} />}
          <LineBadge line={line} size={22} />
          <Duration value={duration} />
        </span>
        <span className={styles.detail}>
          direction {direction} · {formatCount(leg.stops.length - 1, 'arrêt')}
        </span>
      </button>
    </li>
  );
}

function WalkStep({ leg, duration }: { leg: Leg; duration: number }) {
  return (
    <li className={styles.leg} data-track="walk">
      <span className={styles.means}>
        <WalkIcon width={12} />
        <span className={styles.onFoot}>À pied</span>
        <Duration value={duration} />
      </span>
      <span className={styles.detail}>{formatNumber(leg.length)} blocs</span>
    </li>
  );
}

function Duration({ value }: { value: number }) {
  return <span className={styles.duration}>{formatDuration(value)}</span>;
}
