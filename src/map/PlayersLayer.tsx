import { icon } from 'leaflet';
import { useMemo } from 'react';
import { Marker, Tooltip } from 'react-leaflet';
import { blockToLatLng } from './coordinates';
import { usePlayers } from './usePlayers';
import type { Player } from './usePlayers';

/** Joueurs connectés, avec leur tête, leur pseudo et leur vie. Activé par VITE_SHOW_PLAYERS. */
export function PlayersLayer() {
  const players = usePlayers();
  return players.map((player) => <PlayerMarker key={player.uuid} player={player} />);
}

function PlayerMarker({ player }: { player: Player }) {
  const head = useMemo(
    () => icon({ iconUrl: `https://mc-heads.net/avatar/${player.uuid}`, iconSize: [16, 16] }),
    [player.uuid],
  );

  return (
    <Marker position={blockToLatLng(player)} icon={head} alt={player.name}>
      <Tooltip direction="top" offset={[0, -8]} permanent>
        <strong>{player.name}</strong>
        <div>❤️ {player.health / 2}</div>
      </Tooltip>
    </Marker>
  );
}
