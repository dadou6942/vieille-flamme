# Nouveaux dessins des habitants : trois familles proposées

Les cinq habitants jouables (2.3.0) et Lou (2.4.0) faisaient jouet à côté du Noctambre : deux points pour les yeux, des joues roses, le même corps en cône pour tous. Voici de quoi les remplacer. **Rien ici n'est dans le jeu** : on attend un choix, famille entière ou personnage par personnage.

| Famille | Fichier | Idée |
| --- | --- | --- |
| A. Dans l'ombre | `ombre.mjs` | Pas de visage, comme le Noctambre. |
| B. Masqués | `masques.mjs` | Chacun porte le visage de son métier. |
| C. De profil | `profil.mjs` | De vrais visages, toujours de côté. |

Voir tous les dessins en grand : `node outils/illustrations/propositions/peindre.mjs dossier`.

## Une fois le choix fait

Chaque personnage est déjà découpé comme dans la rue : `corps`, `tete`, `coiffe`, `bras`, et `lampe` (`p` : le dessin, `x`, `y`, `l` : sa place et sa largeur sur la feuille, `feux` : ses flammes). `familles.mjs` donne les morceaux sous les noms de `dessins.mjs`.

1. Recopier les morceaux choisis dans `RUE`, puis repeindre la planche.
2. `GENS`, dans `src/rendu/lampiste.ts` : la lampe, `robe` (pas de pieds), et trois réglages nouveaux, `large` (les bottes de Hugo, plus écartées), `flotte` (la boule de Rose, au-dessus de sa main) et `autres` (ses autres flammes).
3. `dessinerLueurs`, dans `src/rendu/rendu.ts` : un petit halo sur chaque flamme de `autres`. Sans lui, la lumière de la scène les rend brunes.
4. Lou, dans `src/rendu/buts.ts` : la place et la taille du lampion, sa tête éveillée, sa lanterne éteinte, son pompon.
5. Les portraits (`buste`), l'accueil, la doublure de Lila et la dernière nuit suivent les mêmes morceaux : les regarder un par un.
6. Supprimer ce dossier.
