import { dessinerLampiste, lanterne, type Pose } from '../rendu/lampiste';
import { lueur } from '../rendu/outils';

const L = 260;
const H = 280;
const HALO = lueur(96, [[0, 'rgba(255,206,130,0.62)'], [0.35, 'rgba(255,160,64,0.26)'], [1, 'rgba(230,110,30,0)']]);

/** Le Lampiste en grand, dans la malle : le même dessin que dans la rue, qui respire tant qu'on le regarde. */
export function figure(immobile: boolean): HTMLCanvasElement {
  const t = document.createElement('canvas');
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  t.width = L * dpr;
  t.height = H * dpr;
  t.style.width = `${L}px`;
  t.style.height = `${H}px`;
  t.setAttribute('aria-hidden', 'true');
  const c = t.getContext('2d')!;
  const e = 3.2;
  const peindre = (temps: number): void => {
    const p: Pose = { sens: 1, marche: 0, allure: 0, concentration: 0, repit: 0, balancier: Math.sin(temps / 900) * 1.1 };
    const l = lanterne(p);
    const vie = 1 + Math.sin(temps / 210) * 0.03 + Math.sin(temps / 77) * 0.02;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, L, H);
    c.translate(L / 2 - 8, H - 20);
    c.scale(e, e);
    c.fillStyle = 'rgba(5,8,20,0.55)';
    c.beginPath();
    c.ellipse(0, 1, 17, 3.6, 0, 0, Math.PI * 2);
    c.fill();
    const r = 38 * vie;
    c.globalCompositeOperation = 'lighter';
    c.drawImage(HALO, l.x - r, l.y - r, r * 2, r * 2);
    c.globalCompositeOperation = 'source-over';
    dessinerLampiste(c, p, '#ffc67a');
  };
  peindre(0);
  if (!immobile) {
    const suite = (temps: number): void => {
      if (!t.isConnected) return;
      peindre(temps);
      requestAnimationFrame(suite);
    };
    requestAnimationFrame(suite);
  }
  return t;
}
