/** Le facteur a posé son sac tout en haut de la ville. Chaque expédition menée au bout en rapporte une lettre, dans cet ordre. */
export interface Lettre {
  /** À qui elle était adressée, ce qu'elle disait, et qui la signait. */
  a: string;
  texte: string;
  de: string;
}

export const LETTRES: readonly Lettre[] = [
  { a: 'À ma sœur, à Sifflenoir', texte: 'Ne viens pas dimanche, le train ne marche plus. Viens quand même.', de: 'Ta sœur' },
  { a: 'Au voisin d’en face', texte: 'Depuis que la lune est partie, votre fenêtre est la seule chose que je regarde. Ne tirez pas les rideaux. Je ne vois presque rien, je vous assure.', de: 'Le troisième étage' },
  { a: 'À Hugo, à la forge', texte: 'Tu m’avais promis une cloche pour le baptême de la petite. Elle a six ans. Elle demande si c’est encore possible.', de: 'Sa mère' },
  { a: 'À maman', texte: 'On a mis des bougies partout, on dirait ton anniversaire. Je n’ai pas soufflé. Promis.', de: 'Tom' },
  { a: 'Au bureau des objets trouvés', texte: 'J’ai laissé un parapluie noir dans le train de cinq heures dix. Il ne vaut rien. Mais il pleut tout le temps, là-bas, et je m’inquiète pour lui.', de: 'Un voyageur' },
  { a: 'À Alice, marchande de bougies', texte: 'Vous en glissez toujours une de plus dans le sac, et vous faites semblant de vous être trompée. Je voulais vous dire que je sais compter.', de: 'Un client' },
  { a: 'À la direction du théâtre', texte: 'Je demande le remboursement de ma place, la pièce n’ayant pas eu lieu. Si elle a lieu un jour, oubliez cette lettre, et gardez-moi le fauteuil.', de: 'Rang 3, place 14' },
  { a: 'À monsieur Jules, à l’observatoire', texte: 'Mon fils demande si les étoiles sont tombées, ou si on les a rangées. Je lui ai dit que vous saviez. Dites que vous savez.', de: 'Un père' },
  { a: 'À Lou, pour quand elle dort', texte: 'J’ai accroché une lampe près de la porte. Comme ça, même les yeux fermés, tu sauras laquelle est la nôtre.', de: 'Papa' },
  { a: 'À la Nuit', texte: 'Tu peux rester encore un peu. Mais après, il faudra rentrer chez toi. Moi aussi, j’aime veiller tard, et on me dit non.', de: 'Lou' },
  { a: 'À Rose', texte: 'Je rentrerai tard. Ne m’attends pas pour la soupe. Laisse la porte.', de: 'Toujours moi' },
  { a: 'À celui qui allume', texte: 'Nous n’avons jamais su ton nom. Le soir, on disait : tiens, il est passé. C’était notre façon de dire bonne nuit.', de: 'Toute la rue' },
];
