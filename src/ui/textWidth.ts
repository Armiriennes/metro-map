/** Caractères étroits dans la police Inter. */
const NARROW = /[\s'’.\-Ifijlrt]/g;

/** Largeur approchée d'un texte en Inter semi-gras, en pixels : assez juste pour lui réserver sa place. */
export function estimateTextWidth(text: string, fontSize: number): number {
  const narrow = text.match(NARROW)?.length ?? 0;
  const wide = text.length - narrow;
  return (wide * 0.63 + narrow * 0.33) * fontSize;
}
