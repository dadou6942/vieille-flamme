export const TEXTES = {
  titre: 'Le Dernier Lampiste',
  accroche: ['Le soleil est mort un mardi.', 'Il restait quelqu’un pour allumer les lampes.'],
  jouer: 'Entrer dans la Nuit',
  son: { actif: 'Couper le son', coupe: 'Remettre le son' },
  pause: 'La Nuit attend',
  reprendre: 'Reprendre',
  abandonner: 'Souffler la mèche',
  niveau: 'La cire a pris',
  niveauSous: 'Frapper, embraser ou tenir ?',
  familles: { puissance: 'Puissance', lumiere: 'Lumière', vie: 'Vie' },
  lache: 'Lâche !',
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
  bilan: { temps: 'Durée', ombres: 'Ombres dissipées', embrasements: 'Embrasements', lampes: 'Réverbères' },
} as const;

export type IdIndice = 'marcher' | 'lueur' | 'cire' | 'pleine' | 'garder' | 'coup' | 'reverbere' | 'avance' | 'refuge' | 'moucheur' | 'mime' | 'mains';

/** Indices courts, montrés une seule fois chacun, au moment où ils servent. */
export const INDICES: Record<IdIndice, string> = {
  marcher: 'Glisse le pouce pour marcher. Ta lanterne tire toute seule.',
  lueur: 'Les lueurs bleues au bord de l’écran mènent aux réverbères éteints.',
  cire: 'La cire des ombres remplit ta flamme.',
  pleine: 'Ta flamme est pleine : lâche le pouce pour tout embraser.',
  garder: 'Garde-la pleine, et ta lanterne tire plus vite. À toi de choisir.',
  coup: 'Le cœur, c’est ta vie. Les réverbères t’en rendent un peu.',
  reverbere: 'Reste dans le cercle pour le rallumer.',
  avance: 'Embraser près d’un réverbère le rallume bien plus vite.',
  refuge: 'Un refuge. Il te soigne un moment, puis il faiblit.',
  moucheur: 'Un Moucheur inspire. Écarte-toi de son souffle.',
  mime: 'Un Mime. Les vraies lueurs ne clignent pas des yeux.',
  mains: 'Ne reste pas immobile : la Nuit pousse sous tes pieds.',
};
