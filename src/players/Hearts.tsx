interface HeartsProps {
  /** De 0 à 20. */
  health: number;
}

/** Vie d'un joueur, comptée en cœurs comme dans le jeu. */
export function Hearts({ health }: HeartsProps) {
  return <span>❤️ {(health / 2).toLocaleString('fr-FR')}</span>;
}
