import type { CSSProperties } from 'react';
import styles from './App.module.css';
import { LinesCard } from './column/LinesCard';
import { SearchBox } from './column/SearchBox';
import { StationPanel } from './column/StationPanel';
import { COLUMN_WIDTH, PANEL_MARGIN, PLAN_HEIGHT } from './layout';
import { SHOW_PLAYERS } from './config';
import { MetroMap } from './map/MetroMap';
import { LinePlanPanel } from './plan/LinePlanPanel';
import { PlayersCard } from './players/PlayersCard';
import { DEFAULT_TRIP_OPTIONS } from './transit/trips';
import { FoldedTrip } from './trip/FoldedTrip';
import { TripPanel } from './trip/TripPanel';
import { useTrips } from './trip/useTrips';
import { Crossfade } from './ui/Crossfade';
import { MOTION } from './ui/motion';
import { useSmoothHeights } from './ui/useSmoothHeights';
import { useStored } from './ui/useStored';
import { usePanels } from './usePanels';
import { useShownModes } from './useShownModes';

export function App() {
  const { station, line, tripEnds, followed, ...panels } = usePanels();
  const { shownModes, toggleMode, toggleLines } = useShownModes();
  const [areNamesShown, setAreNamesShown] = useStored('noms-des-stations', true);
  const [arePlayersShown, setArePlayersShown] = useStored('joueurs', true);
  const [tripOptions, setTripOptions] = useStored('options-itineraire', DEFAULT_TRIP_OPTIONS);
  const { trips, trip, selectTrip } = useTrips(tripEnds, tripOptions);
  const column = useSmoothHeights();

  const isSharingColumn = station !== null || tripEnds !== null;
  const planHeight = line ? PLAN_HEIGHT : 0;
  const layout = {
    '--column-width': `${COLUMN_WIDTH}px`,
    '--panel-margin': `${PANEL_MARGIN}px`,
    '--plan-height': `${planHeight}px`,
    '--smooth': `${MOTION.duration}ms ${MOTION.easing}`,
  } as CSSProperties;

  // En haut de la colonne. À côté d'une fiche, l'itinéraire se replie.
  const top = !tripEnds ? 'search' : station ? 'foldedTrip' : 'trip';

  return (
    <div className={styles.app} style={layout}>
      <MetroMap
        station={station}
        line={line}
        tripEnds={tripEnds}
        trip={trip}
        shownModes={shownModes}
        areNamesShown={areNamesShown}
        arePlayersShown={SHOW_PLAYERS && arePlayersShown}
        isAccessibleOnly={tripEnds !== null && tripOptions.isAccessibleOnly}
        followed={followed}
        onSelectStation={panels.selectStation}
        onSelectLine={panels.openLine}
        onBackgroundClick={panels.closeStation}
        onStopFollowing={panels.stopFollowing}
      />

      <div ref={column} className={styles.column} style={{ bottom: planHeight + PANEL_MARGIN }}>
        <Crossfade className={top === 'trip' ? styles.trip : undefined} id={top}>
          {!tripEnds && (
            <SearchBox
              onSelectStation={panels.openStation}
              onPlanTrip={() => panels.planTrip({})}
            />
          )}
          {tripEnds && !station && (
            <TripPanel
              ends={tripEnds}
              options={tripOptions}
              trips={trips}
              trip={trip}
              activeLine={line}
              onChangeEnds={panels.planTrip}
              onChangeOptions={setTripOptions}
              onSelectTrip={selectTrip}
              onSelectStation={panels.openStation}
              onSelectLine={panels.openLine}
              onClose={panels.closeTrip}
            />
          )}
          {tripEnds && station && (
            <FoldedTrip ends={tripEnds} trip={trip} onUnfold={panels.closeStation} />
          )}
        </Crossfade>

        <LinesCard
          activeLine={line}
          isSharingColumn={isSharingColumn}
          shownModes={shownModes}
          areNamesShown={areNamesShown}
          onSelectLine={panels.openLine}
          onToggleLines={toggleLines}
          onToggleMode={toggleMode}
          onToggleNames={setAreNamesShown}
        />

        {SHOW_PLAYERS && (
          <PlayersCard
            isSharingColumn={isSharingColumn}
            arePlayersShown={arePlayersShown}
            followed={followed}
            onTogglePlayers={(areShown) => {
              setArePlayersShown(areShown);
              panels.stopFollowing();
            }}
            onFollow={panels.follow}
          />
        )}

        <Crossfade className={styles.station} id={station?.id ?? null}>
          {station && (
            <StationPanel
              station={station}
              activeLine={line}
              onSelectLine={panels.openLine}
              onSelectStation={panels.openStation}
              onPlanTrip={panels.planTrip}
              onClose={panels.closeStation}
            />
          )}
        </Crossfade>
      </div>

      <LinePlanPanel
        line={line}
        station={station}
        onSelectStation={panels.selectStation}
        onSelectLine={panels.openLine}
        onClose={panels.closeLine}
      />
    </div>
  );
}
