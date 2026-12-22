# Le Dernier Lampiste

*Le soleil est mort un mardi. Il restait quelqu’un pour allumer les lampes.*

Un jeu de survie en 2D, vu du dessus, pour téléphone. Ta **vie** se perd ; ta **flamme** se remplit avec la cire des ombres, et se libère d’un coup quand tu lèves le pouce.

**Jouer :** https://dadou6942.github.io/vieille-flamme/

## Où en est le jeu

| Étape | Contenu | État |
|---|---|---|
| 1. Prototype | Un quartier, vie et flamme, 3 ennemis, 6 améliorations, 3 réverbères | Deuxième version, en attente de retour |
| 2. La nuit complète | 5 réverbères, le Veilleur Creux, l’aube, les évolutions, les Veuves de suie | À faire |
| 3. Entre les nuits | Équipement, talents, la cité et ses habitants | À faire |
| 4. Finition | Son, effets, équilibrage, accessibilité, performances | À faire |

La question posée par l’étape 1 : **garder sa flamme pleine ou tout embraser, est-ce un choix amusant ?**

## Jouer

- **Glisser** le pouce n’importe où : marcher. La lanterne tire seule sur ce qui entre dans le halo.
- **Lever le pouce quand la flamme est pleine** : tout s’embrase autour de toi, et la flamme retombe à zéro.
- Rallumer les trois réverbères en restant dans leur cercle. Un embrasement sur place les avance de 20 %.
- Ne pas rester planté : la suie s’ouvre sous les pieds de qui s’attarde.

Au clavier : flèches ou ZQSD pour marcher, `1` `2` `3` pour choisir, `Espace` (ou relâcher les flèches) pour embraser, `Échap` pour la pause, `M` pour le son.

## Développer

Il faut Node 22 ou plus récent.

```sh
npm install
npm run dev          # serveur local, visible depuis un téléphone sur le même réseau
npm test             # règles du jeu
npm run build        # types + version de production dans dist/
npm run e2e          # parties au toucher, en format téléphone (après npm run build)
npm run equilibrage  # des nuits jouées par un pilote automatique, en chiffres
```

Deux outils ont besoin de la version construite, servie par `npm run preview` :
`npx tsx outils/jouer.ts moyen 7 60` joue une vraie partie au toucher et range des captures dans `captures/` ;
`npx tsx outils/charge.ts` mesure le jeu avec 300 ombres.

### Organisation

| Dossier | Rôle |
|---|---|
| `src/donnees/` | Tout l’équilibrage et tous les textes : vie et flamme, ennemis, armes, améliorations, vagues, quartier |
| `src/moteur/` | Les règles, sans affichage ni navigateur : c’est ce que testent `tests/` |
| `src/rendu/` | Canvas 2D : décor et silhouettes dessinés en code, carte de lumière, particules |
| `src/son/` | Ambiance et effets synthétisés (WebAudio) |
| `src/interface/` | Jauges, écrans, choix d’amélioration |
| `outils/` | Pilote automatique, simulation d’équilibrage, captures, icônes |

Pour régler la difficulté, commencer par `src/donnees/lampiste.ts` et `src/donnees/vagues.ts`.

## Choix de conception

### Ce que le premier essai a changé

La première version tenait en une seule jauge : la flamme était la vie, la vue et la ressource, et le halo se refermait à chaque coup. Essayée sur téléphone, elle avait trois défauts : un écran presque noir, une jauge simple à voir mais incompréhensible, et une immobilité invincible après quelques améliorations. D’où la règle actuelle.

- **On voit tout, tout le temps.** La nuit est bleue, jamais noire, et les ombres sont visibles partout. Un test vérifie la clarté de l’écran, même avec la vie au plus bas.
- **Le halo est une portée, pas une vue.** C’est la distance de tir de la lanterne. Il ne rétrécit jamais.
- **La vie a sa jauge**, avec un cœur et le seul rouge du jeu. Elle s’affiche aussi sous les pieds dès qu’elle est entamée.
- **La flamme est une réserve de puissance.** C’est là que vit désormais le choix entre lumière et puissance : la garder pleine fait tirer la lanterne 25 % plus vite, la lâcher sauve d’un encerclement ou avance un réverbère. Un Moucheur qui touche en mouche un quart.
- **Une pause, un choix d’amélioration ou un appel ne déclenchent jamais l’embrasement** : seul un vrai lever de pouce compte.
- **L’immobilité se paie.** S’arrêter ne soigne plus et ne brûle plus rien. Après 2,6 secondes au même endroit, des Mains de suie préviennent d’un cercle pâle, puis frappent. Un pas de côté suffit. Un test vérifie qu’un joueur très amélioré ne survit pas sans bouger.
- **Les vagues respirent.** Elles montent et retombent toutes les 30 secondes, et jamais plus de deux Moucheurs ne chargent à la fois.
- **Chaque amélioration dit ce qu’elle apporte, en une phrase**, et sa famille : Puissance (la lanterne), Lumière (l’embrasement) ou Vie. Le prix, c’est de renoncer aux deux autres.

### Le reste

- **Troisième ennemi : le Mime** plutôt que la Veuve de suie. Il fait douter des lueurs qui guident vers les réverbères. On le reconnaît : sa lueur cligne, celle des vrais réverbères jamais.
- **La cire sert à deux choses** : elle remplit la flamme et fait monter de niveau. Une seule chose à ramasser.
- **Une seule arme pour l’instant**, la lanterne. Le choix de l’arme de départ viendra avec les évolutions.
- **Pas de boss à l’étape 1** : le troisième réverbère termine la nuit.
- **Son et installation hors ligne dès maintenant**, en version simple : quand la vie baisse, le monde s’étouffe et un cœur se met à battre.
- **Définition adaptative** : si le téléphone peine, le jeu réduit la finesse de l’image avant de perdre en fluidité.
- **Code en français**, comme le jeu : les noms des règles et ceux de l’écran sont les mêmes.
- **Rien n’est emprunté** à un autre jeu : dessins, icônes, textes et sons sont produits par le code de ce dépôt. Seule exception, la police *IM Fell English* d’Igino Marini, sous licence libre OFL.

## Mise en ligne

`.github/workflows/ci.yml` vérifie chaque envoi (types, règles, parties au toucher), puis publie la **branche par défaut** sur GitHub Pages.
Réglage à faire une fois : *Settings → Pages → Build and deployment → Source : GitHub Actions*.
