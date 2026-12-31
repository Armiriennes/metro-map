/** Le même foncé que --ink, dans index.css. */
export const DARK = '#1b1e23';
const LIGHT = '#ffffff';

/** Texte foncé ou blanc, selon ce qui se lit le mieux sur la couleur donnée. */
export function getReadableInk(background: string): string {
  return contrast(background, DARK) >= contrast(background, LIGHT) ? DARK : LIGHT;
}

/** Contraste WCAG entre deux couleurs, de 1 à 21. */
function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
