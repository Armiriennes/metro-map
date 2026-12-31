import { LayerCard } from '../column/LayerCard';
import { TargetIcon } from '../ui/icons';
import { Hearts } from './Hearts';
import { PlayerHead } from './PlayerHead';
import styles from './PlayersCard.module.css';
import { usePlayers } from './usePlayers';
import type { Player } from './usePlayers';

/** Mondes que la carte ne montre pas, avec leur nom dans squaremap. */
const OTHER_WORLDS: Record<string, string | undefined> = {
  minecraft_the_nether: 'Nether',
  minecraft_the_end: 'End',
};

interface PlayersCardProps {
  isSharingColumn: boolean;
  arePlayersShown: boolean;
  /** Identifiant du joueur que la carte suit. */
  followed: string | null;
  onTogglePlayers: (areShown: boolean) => void;
  onFollow: (uuid: string | null) => void;
}

/** Joueurs connectés. Éteinte, la carte ne demande plus rien au serveur. */
export function PlayersCard({
  isSharingColumn,
  arePlayersShown,
  followed,
  onTogglePlayers,
  onFollow,
}: PlayersCardProps) {
  return (
    <LayerCard
      title="Joueurs"
      detail={arePlayersShown && <PlayerCount />}
      isShown={arePlayersShown}
      onToggle={onTogglePlayers}
      isSharingColumn={isSharingColumn}
    >
      {arePlayersShown && <PlayerList followed={followed} onFollow={onFollow} />}
    </LayerCard>
  );
}

function PlayerCount() {
  const { status, players, max } = usePlayers();
  return (
    status === 'ready' && (
      <span className={styles.count}>
        {players.length} / {max}
      </span>
    )
  );
}

interface PlayerListProps {
  followed: string | null;
  onFollow: (uuid: string | null) => void;
}

function PlayerList({ followed, onFollow }: PlayerListProps) {
  const { status, players } = usePlayers();

  if (status === 'failed') return <p className={styles.message}>Serveur injoignable</p>;
  if (status === 'ready' && players.length === 0) {
    return <p className={styles.message}>Personne n'est connecté</p>;
  }

  return (
    <ul className={styles.players}>
      {players.map((player) => (
        <li key={player.uuid}>
          <PlayerRow player={player} isFollowed={player.uuid === followed} onFollow={onFollow} />
        </li>
      ))}
    </ul>
  );
}

interface PlayerRowProps {
  player: Player;
  isFollowed: boolean;
  onFollow: (uuid: string | null) => void;
}

/** Un clic amène la carte sur le joueur et le suit, un autre arrête. */
function PlayerRow({ player, isFollowed, onFollow }: PlayerRowProps) {
  const { uuid, name, world, position, health } = player;

  return (
    <button
      className={styles.player}
      aria-pressed={isFollowed}
      disabled={!position}
      title={position && (isFollowed ? 'Ne plus suivre' : 'Suivre sur la carte')}
      onClick={() => onFollow(isFollowed ? null : uuid)}
    >
      <PlayerHead uuid={uuid} size={20} />
      <span className={styles.name}>{name}</span>
      {position && health !== undefined && <Hearts health={health} />}
      {position ? <TargetIcon /> : <span>{OTHER_WORLDS[world] ?? 'Hors de la carte'}</span>}
    </button>
  );
}
