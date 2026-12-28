/**
 * Place prise par les panneaux, en pixels.
 * Le CSS s'en sert pour les dessiner, et la carte pour cadrer dans la zone restée libre.
 */
export const COLUMN_WIDTH = 312;
export const PLAN_HEIGHT = 206;

/** Marge entre les panneaux et le bord de l'écran. */
export const PANEL_MARGIN = 12;

/** Largeur cachée à gauche de la carte : la colonne et sa marge. */
export const LEFT_INSET = PANEL_MARGIN + COLUMN_WIDTH;

/** Marge gardée entre ce que l'on cadre et le bord de la zone libre, en pixels. */
export const VIEW_MARGIN = 60;
