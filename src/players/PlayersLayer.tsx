import { useEffect } from 'react';
import { Pane } from 'react-leaflet';
import { PlayerFollower } from './PlayerFollower';
import { PlayerMarker } from './PlayerMarker';
import { usePlayers } from './usePlayers';

interface PlayersLayerProps {
  /** Identifiant du joueur que la carte suit. */
  followed: string | null;
  isPlanOpen: boolean;
  onStopFollowing: () => void;
}

/** Joueurs présents dans le monde de la carte. */
export function PlayersLayer({ followed, isPlanOpen, onStopFollowing }: PlayersLayerProps) {
  const { status, players } = usePlayers();
  const target = players.find(({ uuid }) => uuid === followed)?.position;

  // Le joueur suivi s'est déconnecté, ou il est passé dans un autre monde.
  const isLost = followed !== null && status !== 'loading' && !target;
  useEffect(() => {
    if (isLost) onStopFollowing();
  }, [isLost, onStopFollowing]);

  return (
    <>
      <Pane name="players" style={{ zIndex: 640 }}>
        {players.map(({ uuid, name, position, yaw, health }) =>
          position ? (
            <PlayerMarker
              key={uuid}
              uuid={uuid}
              name={name}
              position={position}
              yaw={yaw}
              health={health}
              isFollowed={uuid === followed}
            />
          ) : null,
        )}
      </Pane>

      {target && (
        <PlayerFollower
          key={followed}
          position={target}
          isPlanOpen={isPlanOpen}
          onStop={onStopFollowing}
        />
      )}
    </>
  );
}
