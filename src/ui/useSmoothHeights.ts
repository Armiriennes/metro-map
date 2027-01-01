import { useEffect, useRef } from 'react';
import { isMotionReduced, MOTION } from './motion';

/**
 * Pour une pile de panneaux : quand l'un s'ouvre, se replie ou change de contenu, ils glissent tous
 * ensemble vers leur nouvelle place au lieu d'y sauter.
 *
 * React pose la nouvelle disposition d'un coup. Avant qu'elle ne s'affiche, on redonne à chaque
 * panneau la hauteur qu'on lui voyait, puis on l'amène à la nouvelle.
 */
export function useSmoothHeights() {
  const stack = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!stack.current) return;
    const panels = [...stack.current.children];
    /** Hauteurs à la dernière image affichée, même au milieu d'un mouvement. */
    const seen = new Map<Element, number>();
    let from: number[] = [];
    let to: number[] = [];
    let moves: Animation[] = [];

    const sizes = new ResizeObserver((entries) => {
      for (const { target, borderBoxSize } of entries) seen.set(target, borderBoxSize[0].blockSize);
    });
    for (const panel of panels) sizes.observe(panel, { box: 'border-box' });

    const changes = new MutationObserver(() => {
      const elapsed = moves[0]?.currentTime ?? 0;
      for (const move of moves) move.cancel();
      if (isMotionReduced()) return;

      const goal = panels.map((panel) => panel.getBoundingClientRect().height);
      const isGoalNew = goal.some((height, rank) => height !== to[rank]);
      if (isGoalNew) {
        from = panels.map((panel) => seen.get(panel) ?? 0);
        to = goal;
      }

      moves = glide(panels, from, to);
      // Le but n'a pas changé : le mouvement reprend où il en était.
      if (!isGoalNew) for (const move of moves) move.currentTime = elapsed;
    });
    // Un contenu ajouté, enlevé ou refermé (Crossfade), ou une place qui change pour toute la pile.
    changes.observe(stack.current, {
      childList: true,
      subtree: true,
      attributeFilter: ['data-closed', 'style'],
    });

    return () => {
      sizes.disconnect();
      changes.disconnect();
    };
  }, []);

  return stack;
}

/** Amène des panneaux d'une hauteur à une autre. */
function glide(panels: Element[], from: number[], to: number[]): Animation[] {
  if (from.every((height, rank) => Math.abs(height - to[rank]) < 1)) return [];

  // Un contenu à moitié déplié dépasse : pas de barre de défilement, sauf s'il en garde une à la fin.
  const fitting = panels
    .flatMap((panel) => [...panel.querySelectorAll('[data-scroller]')])
    .filter((scroller) => scroller.scrollHeight <= scroller.clientHeight);

  return [
    ...panels.map((panel, rank) =>
      panel.animate(
        {
          height: [`${from[rank]}px`, `${to[rank]}px`],
          // Seule la hauteur donnée compte : la pile tient dans la colonne au départ comme à l'arrivée.
          minHeight: ['0px', '0px'],
          flexShrink: [0, 0],
          overflow: ['clip', 'clip'],
        },
        MOTION,
      ),
    ),
    ...fitting.map((scroller) => scroller.animate({ overflow: ['hidden', 'hidden'] }, MOTION)),
  ];
}
