export const TEXTES = {
  titre: 'Le Dernier Lampiste',
  accroche: ['Le soleil est mort un mardi.', 'Il restait quelqu’un pour allumer les lampes.'],
  jouer: 'Entrer dans la Nuit',
  son: { actif: 'Couper le son', coupe: 'Remettre le son' },
  pause: 'La Nuit attend',
  reprendre: 'Reprendre',
  abandonner: 'Souffler la mèche',
  niveau: 'La cire a pris',
  niveauSous: 'Choisis ce que tu donnes, et ce que tu gardes.',
  puissance: 'Gain',
  lumiere: 'Prix',
  defaite: {
    titre: 'La mèche fume encore',
    phrases: [
      'Puis la Nuit referme ses mains.',
      'Quelque part, un volet se ferme doucement.',
      'Personne n’a crié. On a seulement cessé de voir.',
      'Il fait le noir d’avant les noms.',
    ],
    bouton: 'Rallumer la mèche',
  },
  victoire: {
    titre: 'Trois lampes tiennent',
    phrases: ['Ce n’est pas l’aube.', 'C’est la preuve qu’elle est possible.'],
    bouton: 'Repartir dans la Nuit',
  },
  retour: 'Revenir au seuil',
  bilan: { temps: 'Durée', ombres: 'Ombres dissipées', basse: 'Flamme au plus bas', lampes: 'Réverbères' },
} as const;

export type IdIndice = 'marcher' | 'lacher' | 'yeux' | 'coup' | 'cire' | 'reverbere' | 'faible' | 'refuge' | 'moucheur' | 'mime' | 'lueur';

/** Indices courts, montrés une seule fois chacun, au moment où ils servent. */
export const INDICES: Record<IdIndice, string> = {
  marcher: 'Glisse le pouce pour marcher.',
  lacher: 'Lâche : la lumière se resserre, la flamme reprend, ce qui est proche brûle.',
  lueur: 'Une lueur froide au bord du noir : un réverbère éteint. Va le trouver.',
  yeux: 'Hors du halo, on ne voit d’elles que leurs yeux.',
  coup: 'Chaque coup referme le halo.',
  cire: 'La cire des ombres nourrit ta flamme.',
  reverbere: 'Reste dans le cercle. Donne-lui de ta flamme.',
  faible: 'Ta flamme est trop faible pour être partagée.',
  refuge: 'Un refuge. Il te rend un peu de ce que tu lui as donné.',
  moucheur: 'Un Moucheur inspire. Écarte-toi de son souffle.',
  mime: 'Un Mime. Les vraies lueurs ne clignent pas des yeux.',
};
