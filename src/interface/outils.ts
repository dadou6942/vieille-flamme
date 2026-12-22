export const duree = (s: number): string => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Espaces insécables devant la ponctuation haute : « 6 % » ne se coupe pas en fin de ligne. */
export const insecable = (t: string): string => t.replace(/ ([:;!?%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

export function el(html: string): HTMLElement {
  const t = document.createElement('template');
  t.innerHTML = insecable(html.trim());
  return t.content.firstElementChild as HTMLElement;
}

export const pluriel = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? 's' : ''}`;
export const minuscule = (t: string): string => t.charAt(0).toLowerCase() + t.slice(1);
