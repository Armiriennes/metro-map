import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { PLAN_HEIGHT } from '../layout';
import { getLinePlan, getTransfers } from '../transit/linePlan';
import type { LinePlan } from '../transit/linePlan';
import { getStops } from '../transit/network';
import type { Line, Station } from '../transit/types';
import { CloseButton } from '../ui/CloseButton';
import { LineBadge } from '../ui/LineBadge';
import { ModeLogo } from '../ui/ModeLogo';
import styles from './LinePlanPanel.module.css';
import { layOutFork, layOutStraight, splitIntoRows } from './planLayout';
import { PlanStop } from './PlanStop';
import type { PlanActions } from './PlanStop';

interface LinePlanPanelProps extends PlanActions {
  line: Line;
  /** Station dont la fiche est ouverte, à surligner sur le plan. */
  station: Station | null;
  onClose: () => void;
}

/** Plan de toute une ligne, en bas de l'écran. */
export function LinePlanPanel({ line, station, onClose, ...actions }: LinePlanPanelProps) {
  const plan = getLinePlan(line);
  const stopCount = getStops(line).length;
  const scroller = useScrollToSelection(station);
  const Plan = plan.branches.length > 0 ? ForkedPlan : StraightPlan;

  const colors = {
    '--line-color': line.color,
    '--line-ink': line.ink,
  } as CSSProperties;

  return (
    <section className={styles.panel} style={colors} aria-label={`Plan de la ligne ${line.name}`}>
      <header className={styles.header}>
        <div className={styles.badges}>
          {line.mode.logo && <ModeLogo logo={line.mode.logo} size={50} />}
          <LineBadge line={line} size={50} />
        </div>
        <span className={styles.count}>
          {stopCount} station{stopCount > 1 ? 's' : ''}
        </span>
      </header>

      <div ref={scroller} className={styles.scroller}>
        <Plan plan={plan} line={line} station={station} {...actions} />
      </div>

      <CloseButton label="Fermer le plan de la ligne" onClick={onClose} />
    </section>
  );
}

interface PlanProps extends PlanActions {
  plan: LinePlan;
  line: Line;
  station: Station | null;
}

function StraightPlan({ plan: { stops }, line, station, ...actions }: PlanProps) {
  const rows = stops.map((stop) => splitIntoRows(getTransfers(stop, line)));
  const { positions, width } = layOutStraight(rows);

  return (
    <ol className={styles.straight} style={{ minWidth: width }} data-track={line.mode.track}>
      {stops.map((stop, index) => (
        <PlanStop
          key={stop.id}
          station={stop}
          isTerminus={index === 0 || index === stops.length - 1}
          isSelected={stop === station}
          nameSide="tilted"
          transfers={rows[index]}
          style={{ left: `${positions[index] * 100}%` }}
          {...actions}
        />
      ))}
    </ol>
  );
}

function ForkedPlan({ plan, line, station, ...actions }: PlanProps) {
  const getLineTransfers = (stop: Station) => getTransfers(stop, line);
  const { stops, rails, width } = layOutFork(plan, getLineTransfers, PLAN_HEIGHT);

  return (
    <div className={styles.forked} style={{ width }}>
      <svg className={styles.rails} aria-hidden="true">
        {rails.map((rail) => (
          <path key={rail} d={rail} stroke={line.color} strokeWidth={10} />
        ))}
        {line.mode.track === 'hollow' &&
          rails.map((rail) => (
            <path key={`core-${rail}`} d={rail} stroke="white" strokeWidth={4} />
          ))}
      </svg>
      <ol>
        {stops.map(({ station: stop, x, y, isTerminus, nameSide }) => (
          <PlanStop
            key={stop.id}
            station={stop}
            isTerminus={isTerminus}
            isSelected={stop === station}
            nameSide={nameSide}
            transfers={getLineTransfers(stop)}
            style={{ left: x, top: y }}
            {...actions}
          />
        ))}
      </ol>
    </div>
  );
}

/** Sur un petit écran, le plan défile : on y ramène la station choisie. */
function useScrollToSelection(station: Station | null) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = scroller.current;
    const selected = box?.querySelector('[data-selected="true"]');
    if (!box || !selected) return;

    const offset = selected.getBoundingClientRect().left - box.getBoundingClientRect().left;
    box.scrollTo({ left: box.scrollLeft + offset - box.clientWidth / 2 });
  }, [station]);

  return scroller;
}
