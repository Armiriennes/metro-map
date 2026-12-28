import { icon } from 'leaflet';
import { useMemo } from 'react';
import { Marker, Pane, Tooltip } from 'react-leaflet';
import { blockToLatLng } from './coordinates';
import styles from './PlayersLayer.module.css';
import { usePlayers } from './usePlayers';
import type { Player } from './usePlayers';

/** Joueurs connectés, avec leur tête, leur pseudo et leur vie. Activé par VITE_SHOW_PLAYERS. */
export function PlayersLayer() {
  const players = usePlayers();

  return (
    <Pane name="players" style={{ zIndex: 640 }}>
      {players.map((player) => (
        <PlayerMarker key={player.uuid} player={player} />
      ))}
    </Pane>
  );
}

function PlayerMarker({ player }: { player: Player }) {
  const head = useMemo(
    () =>
      icon({
        iconUrl: `https://mc-heads.net/avatar/${player.uuid}`,
        iconSize: [16, 16],
        className: styles.head,
      }),
    [player.uuid],
  );

  return (
    // Non interactif : un joueur arrêté sur une station n'empêche pas de cliquer dessus.
    <Marker
      position={blockToLatLng(player)}
      icon={head}
      alt={player.name}
      interactive={false}
      keyboard={false}
    >
      <Tooltip direction="top" offset={[0, -8]} permanent>
        <strong>{player.name}</strong>
        {player.health !== undefined && <div>❤️ {player.health / 2}</div>}
      </Tooltip>
    </Marker>
  );
}
