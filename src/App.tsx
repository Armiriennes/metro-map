import type { CSSProperties } from 'react';
import styles from './App.module.css';
import { LinesCard } from './column/LinesCard';
import { SearchBox } from './column/SearchBox';
import { StationPanel } from './column/StationPanel';
import { COLUMN_WIDTH, PLAN_HEIGHT } from './layout';
import { MetroMap } from './map/MetroMap';
import { LinePlanPanel } from './plan/LinePlanPanel';
import { usePanels } from './usePanels';

export function App() {
  const { station, line, openStation, openLine, closeStation, closeLine } = usePanels();

  const layout = {
    '--column-width': `${COLUMN_WIDTH}px`,
    '--plan-height': line ? `${PLAN_HEIGHT}px` : '0px',
  } as CSSProperties;

  return (
    <div className={styles.app} style={layout}>
      <MetroMap
        station={station}
        line={line}
        onSelectStation={openStation}
        onBackgroundClick={closeStation}
      />

      <SearchBox onSelectStation={openStation} />
      {station ? (
        <StationPanel
          key={station.id}
          station={station}
          activeLine={line}
          onSelectLine={openLine}
          onSelectStation={openStation}
          onClose={closeStation}
        />
      ) : (
        <LinesCard activeLine={line} onSelectLine={openLine} />
      )}

      {line && (
        <LinePlanPanel
          key={line.id}
          line={line}
          station={station}
          onSelectStation={openStation}
          onSelectLine={openLine}
          onClose={closeLine}
        />
      )}
    </div>
  );
}
