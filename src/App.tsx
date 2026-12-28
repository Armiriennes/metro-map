import type { CSSProperties } from 'react';
import styles from './App.module.css';
import { LinesCard } from './column/LinesCard';
import { SearchBox } from './column/SearchBox';
import { StationPanel } from './column/StationPanel';
import { COLUMN_WIDTH, PANEL_MARGIN, PLAN_HEIGHT } from './layout';
import { MetroMap } from './map/MetroMap';
import { LinePlanPanel } from './plan/LinePlanPanel';
import { useStoredFlag } from './ui/useStoredFlag';
import { usePanels } from './usePanels';

export function App() {
  const { station, line, openStation, openLine, closeStation, closeLine } = usePanels();
  const [areNamesShown, setAreNamesShown] = useStoredFlag('noms-des-stations', true);

  const layout = {
    '--column-width': `${COLUMN_WIDTH}px`,
    '--panel-margin': `${PANEL_MARGIN}px`,
    '--plan-height': line ? `${PLAN_HEIGHT}px` : '0px',
  } as CSSProperties;

  return (
    <div className={styles.app} style={layout}>
      <MetroMap
        station={station}
        line={line}
        areNamesShown={areNamesShown}
        onSelectStation={openStation}
        onSelectLine={openLine}
        onBackgroundClick={closeStation}
      />

      <div className={styles.column}>
        <SearchBox onSelectStation={openStation} />
        <LinesCard
          activeLine={line}
          isAboveStation={station !== null}
          areNamesShown={areNamesShown}
          onSelectLine={openLine}
          onToggleNames={setAreNamesShown}
        />
        {station && (
          <StationPanel
            key={station.id}
            station={station}
            activeLine={line}
            onSelectLine={openLine}
            onSelectStation={openStation}
            onClose={closeStation}
          />
        )}
      </div>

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
