/**
 * Durée et allure de tout ce qui s'ouvre, se replie ou se ferme.
 * Le CSS s'en sert aussi, par la variable --smooth.
 */
export const MOTION = { duration: 220, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };

/** Réglage du système « réduire les animations ». */
export function isMotionReduced(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
