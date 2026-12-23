const CLE = 'noctambre-carte';
/** Au bout de ce temps sans encombre, la carte graphique a fait ses preuves (ms). */
const EPREUVE = 6000;

/**
 * Si la page est tombée deux fois de suite juste après avoir confié l'image à la carte graphique, on s'en passe.
 * Une nouvelle version du jeu a droit à un nouvel essai.
 */
export function carteSure(): boolean {
  try {
    const [version, n] = (localStorage.getItem(CLE) ?? '').split(' ');
    const chutes = version === __VERSION__ ? Number(n) || 0 : 0;
    if (chutes >= 2) return false;
    const noter = (k: number): void => localStorage.setItem(CLE, `${__VERSION__} ${k}`);
    noter(chutes + 1);
    setTimeout(() => noter(0), EPREUVE);
    window.addEventListener('pagehide', () => noter(0), { once: true });
  } catch {
    // pas de mémoire ici : tant pis pour la prudence
  }
  return true;
}
