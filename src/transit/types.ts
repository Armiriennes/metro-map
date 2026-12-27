import type { TransportMode } from './modes';

/** Position au sol dans le monde Minecraft, en blocs. */
export interface BlockPosition {
  x: number;
  z: number;
}

/** Point d'un tracé : une station ou un simple virage des rails. */
export interface TrackNode extends BlockPosition {
  id: number;
}

export interface Station extends TrackNode {
  name: string;
  isAccessible: boolean;
  /** Lignes qui s'arrêtent ici, rangées par mode puis par indice. */
  lines: Line[];
  /** Station voisine que l'on rejoint à pied. */
  walkingTransfer?: Station;
}

export interface Line {
  id: number;
  name: string;
  /** Texte de la pastille : « 1b » pour « M1 bis ». */
  label: string;
  mode: TransportMode;
  color: string;
  /** Couleur de texte lisible sur la couleur de la ligne. */
  ink: string;
  path: TrackNode[];
  /** Tracé de chaque embranchement : « LGV 1a » est rangée ici, dans « LGV 1 ». */
  branches: TrackNode[][];
}
