interface ImportMetaEnv {
  /** Adresse du serveur squaremap, sans « / » à la fin. */
  readonly VITE_MAP_URL: string;
  /** Nom du monde côté squaremap. */
  readonly VITE_WORLD_MAP_NAME: string;
  /** « true » pour afficher les joueurs connectés. */
  readonly VITE_SHOW_PLAYERS?: string;
}
