import type { TypeEnnemi } from './ennemis';

/** Une page par ombre rencontrée. Le nom des grands est dans `GRANDS`. */
export interface Page {
  type: TypeEnnemi;
  nom: string;
  /** Ce qu'elle était. */
  mots: string;
  /** Comment s'en défaire. */
  faible: string;
}

export const CARNET: readonly Page[] = [
  { type: 'rampant', nom: 'Le Rampant', mots: 'Ce qui reste d’un pas quand on a marché trop longtemps dans le noir.', faible: 'Seul, il n’est rien. Garde-les tous du même côté.' },
  { type: 'moucheur', nom: 'Le Moucheur', mots: 'Il soufflait les bougies des enfants. On lui disait merci.', faible: 'Il inspire avant de foncer. Un pas de côté, et il passe.' },
  { type: 'mime', nom: 'Le Mime', mots: 'Il a attendu qu’on l’allume. Personne n’est venu, alors il s’est mis à marcher.', faible: 'Sa lueur cligne des yeux. Celle des vraies lampes, jamais.' },
  { type: 'veuve', nom: 'La Veuve de suie', mots: 'Elle a oublié qui elle pleure. Elle n’a pas oublié de pleurer.', faible: 'Ses larmes sont lentes, et la lumière d’une lampe les sèche.' },
  { type: 'ancien', nom: 'L’Ancien', mots: 'Il était là avant la ville. Il a vu pire. Il a vu mieux, aussi.', faible: 'La cloche résonne dans son corps creux. Il est lourd de cire.' },
  { type: 'sonneur', nom: 'Le Sonneur', mots: 'Il annonçait les incendies. Il annonce encore, il ne sait plus quoi.', faible: 'Tant qu’il sonne, les autres courent. Va le chercher d’abord.' },
  { type: 'jumelle', nom: 'Les Jumelles', mots: 'Elles se tenaient par la main. On n’a jamais su laquelle avait lâché.', faible: 'En vaincre une rompt le fil. Ne reste pas entre les deux.' },
  { type: 'porteur', nom: 'Le Porteur', mots: 'Il n’a pas pu choisir qui porter. Il a pris tout le monde.', faible: 'Il est lent. Fais-le céder loin de toi, ou garde une fiole pour la suite.' },
  { type: 'mere', nom: 'La Mère des Veuves', mots: 'Elle a pleuré la ville nom par nom. Elle n’en a oublié aucun.', faible: 'La lumière d’une lampe allumée la brûle. Sors des marques, et attire-la.' },
  { type: 'veilleur', nom: 'Le Veilleur Creux', mots: 'Il rentrait tard, et doucement, pour ne réveiller personne.', faible: 'Sous une lampe allumée, il perd moitié plus de vie.' },
  { type: 'passeur', nom: 'Le Passeur', mots: 'Il prenait deux sous. À la fin, il ne prenait plus rien.', faible: 'Quand il s’enfonce, cours : il ressort là où tu étais.' },
  { type: 'chef', nom: 'Le Chef de gare', mots: 'Il a donné le départ du dernier train. Il en attend des nouvelles.', faible: 'Ses trains suivent des rails tracés au sol. Tiens-toi entre deux voies.' },
  { type: 'bourdon', nom: 'Le Bourdon', mots: 'Il a sonné l’alarme jusqu’à ce que la tour cède.', faible: 'Entre deux de ses cercles, il y a la place de se tenir.' },
  { type: 'tailleuse', nom: 'La Tailleuse', mots: 'Elle coupait ce qui dépassait. Tout a fini par dépasser.', faible: 'Quand la haie pousse, le plus sûr est tout contre elle.' },
];
