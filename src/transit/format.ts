/** Nombres et durées en toutes lettres. */

const numbers = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

/** « 2 373 » */
export function formatNumber(value: number): string {
  return numbers.format(value);
}

/** « 1 arrêt », « 3 arrêts » */
export function formatCount(count: number, noun: string): string {
  return `${formatNumber(count)} ${noun}${count > 1 ? 's' : ''}`;
}

/** Arrondit des durées à la seconde, de façon que leur somme reste la durée totale affichée. */
export function roundTogether(durations: number[]): number[] {
  let elapsed = 0;
  return durations.map((duration) => {
    const before = Math.round(elapsed);
    elapsed += duration;
    return Math.round(elapsed) - before;
  });
}

/** « 4 min 57 s », « 2 min » ou « 45 s », à partir d'une durée en secondes. */
export function formatDuration(duration: number): string {
  const total = Math.round(duration);
  const [minutes, seconds] = [Math.floor(total / 60), total % 60];
  if (minutes === 0) return `${seconds} s`;
  return seconds === 0 ? `${minutes} min` : `${minutes} min ${seconds} s`;
}
