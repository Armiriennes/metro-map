import { modes } from './transit/network';
import { useStored } from './ui/useStored';

/**
 * Modes de transport affichés sur la carte, par leur nom.
 * L'interrupteur « Lignes » les masque tous d'un coup, puis les rend comme ils étaient.
 */
export function useShownModes() {
  const [areLinesShown, setAreLinesShown] = useStored('lignes', true);
  const [hiddenModes, setHiddenModes] = useStored<string[]>('modes-masques', []);
  const shownModes = areLinesShown ? modes.filter((mode) => !hiddenModes.includes(mode)) : [];

  function toggleMode(mode: string, isShown: boolean) {
    const hidden = modes.filter((other) =>
      other === mode ? !isShown : !shownModes.includes(other),
    );
    // Masquer le dernier mode éteint « Lignes », qui les rallumera tous.
    const isNothingShown = hidden.length === modes.length;
    setAreLinesShown(!isNothingShown);
    setHiddenModes(isNothingShown ? [] : hidden);
  }

  return { shownModes, toggleMode, toggleLines: setAreLinesShown };
}
