export const TEXTES = {
  titre: 'Le Dernier Lampiste',
  accroche: ['Le soleil est mort un mardi.', 'Il restait quelqu’un pour allumer les lampes.'],
  jouer: 'Entrer dans la Nuit',
  son: { actif: 'Couper le son', coupe: 'Remettre le son' },
  pause: 'La Nuit attend',
  reprendre: 'Reprendre',
  abandonner: 'Souffler la mèche',
  niveau: 'Niveau',
  niveauSous: 'La cire a pris. Choisis ce qu’elle devient.',
  familles: { puissance: 'Puissance', lumiere: 'Lumière', vie: 'Vie' },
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
  bilan: { temps: 'Durée', ombres: 'Ombres dissipées', niveau: 'Niveau atteint', lampes: 'Réverbères' },
} as const;

export type IdIndice = 'marcher' | 'lueur' | 'cire' | 'fiole' | 'coup' | 'reverbere' | 'revenir' | 'refuge' | 'moucheur' | 'mime' | 'afflux';

/** Indices courts, montrés une seule fois chacun, au moment où ils servent. */
export const INDICES: Record<IdIndice, string> = {
  marcher: 'Glisse le pouce pour marcher. Tu tires tout seul sur ce qui entre dans ton cercle.',
  lueur: 'Les lueurs bleues au bord de l’écran mènent aux réverbères éteints.',
  cire: 'Ramasse la cire : barre pleine, une amélioration à choisir.',
  fiole: 'Une fiole d’huile. Marche dessus : tout s’embrase autour.',
  coup: 'Le cœur, c’est ta vie. Chaque réverbère rallumé t’en rend.',
  reverbere: 'Reste dans le cercle, même sans bouger : sa lumière te protège.',
  revenir: 'Tu peux sortir du cercle et revenir : rien n’est perdu.',
  refuge: 'Un refuge. Il te soigne un moment, puis il faiblit.',
  moucheur: 'Un Moucheur inspire. Sors de la bande claire.',
  afflux: 'Les ombres affluent vers qui s’attarde loin des lampes.',
  mime: 'Un Mime. Les vraies lueurs ne clignent pas des yeux.',
};
