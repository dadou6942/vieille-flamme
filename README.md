# Le Dernier Lampiste

*Le soleil est mort un mardi. Il restait quelqu’un pour allumer les lampes.*

Un jeu de survie en 2D, vu du dessus, pour téléphone. Tes armes frappent toutes seules ce qui entre dans ton **cercle** ; la **cire** des ombres te fait monter de niveau ; les **réverbères** que tu rallumes te protègent. Au cinquième, quelqu’un vient. Après lui, l’aube.

**Jouer :** https://dadou6942.github.io/vieille-flamme/

## Où en est le jeu

| Étape | Contenu | État |
|---|---|---|
| 1. Prototype | Un quartier, 3 ennemis, 6 améliorations, 3 réverbères | Validé |
| 2. La nuit complète | 5 réverbères, le Veilleur Creux, l’aube, 6 armes et leurs évolutions, les Veuves de suie, et déjà un atelier entre les nuits | En attente de retour |
| 3. Entre les nuits | Équipement à raretés, la cité qui se rallume et ses habitants | À faire |
| 4. Finition | Son, effets, équilibrage, accessibilité, performances | À faire |

La question posée par l’étape 2 : **une fois la nuit finie, a-t-on envie d’en lancer une autre ?**

## Jouer

- **Glisser** le pouce n’importe où : marcher. **Lâcher** : s’arrêter, et rien d’autre.
- Les armes frappent seules. Le fil clair autour du Lampiste est la portée de la lanterne.
- **Rallumer les cinq réverbères** en restant dans leur cercle, même sans bouger. On peut en sortir et y revenir, rien n’est perdu.
- **Vaincre le Veilleur Creux**, qui vient au cinquième. Ses coups s’annoncent au sol, et la lumière d’une lampe allumée le brûle.
- **Ramasser la cire** : barre pleine, une amélioration à choisir parmi trois. On porte trois armes et trois objets.
- **Faire évoluer une arme** : au niveau V, avec l’objet qui lui répond. La carte dit lequel.
- **Ouvrir les coffrets** : trois par nuit, signalés par une lueur dorée. Chacun offre un choix.
- **Marcher sur une fiole d’huile** : tout s’embrase autour. Il y en a une près de chaque réverbère, et les gros ennemis en lâchent.
- **Entre les nuits** : les étincelles gagnées, même en perdant, s’échangent à l’atelier contre des talents qui restent. Les lampes rallumées, toutes nuits comptées, ouvrent d’autres armes de départ. Chaque aube ouvre une nuit plus profonde.

Au clavier : flèches ou ZQSD pour marcher, `1` `2` `3` pour choisir, `Échap` pour la pause, `M` pour le son.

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
`npx tsx outils/charge.ts` mesure le jeu avec 300 ombres, trois armes évoluées et le Veilleur.

### Organisation

| Dossier | Rôle |
|---|---|
| `src/donnees/` | Tout l’équilibrage et tous les textes : vie et portée, ennemis, armes, objets, talents, vagues, quartier |
| `src/moteur/` | Les règles, sans affichage ni navigateur : c’est ce que testent `tests/`. `arsenal.ts` pour les armes, `veilleur.ts` pour le boss |
| `src/rendu/` | Canvas 2D : décor et silhouettes dessinés en code, carte de lumière, particules |
| `src/son/` | Ambiance et effets synthétisés (WebAudio) |
| `src/interface/` | Jauges, écrans, choix d’amélioration, atelier |
| `outils/` | Pilote automatique, simulation d’équilibrage, captures, icônes |

Pour régler la difficulté, commencer par `src/donnees/vagues.ts` (la rue) et `REVERBERE` dans `src/donnees/quartier.ts` (les lampes), puis lancer `npm run equilibrage`. Les styles à surveiller sont `novice`, qui n’esquive rien, `promeneur`, le même en moins pressé, et `curieux`, qui explore. On peut préciser l’arme et les talents : `npm run equilibrage 8 curieux 1000 cloche 2`.

## Choix de conception

### Ce que les essais ont changé

**Premier essai.** Une seule jauge servait de vie, de vue et de ressource, et le halo se refermait à chaque coup : écran presque noir, jauge incompréhensible, immobilité invincible après quelques améliorations.

**Deuxième essai.** La vie avait sa jauge, mais la cire remplissait aussi une flamme qui partait quand on levait le pouce : personne ne comprenait la flamme, et l’on ne pouvait plus s’arrêter sans la perdre. Les réverbères étaient intenables, parce que des Mains de suie frappaient justement qui restait dans leur cercle.

Les règles actuelles :

- **On voit tout, tout le temps.** La nuit est bleue, jamais noire. Un test vérifie la clarté de l’écran, même avec la vie au plus bas.
- **Le halo est une portée, tracée d’un fil clair**, fin et discret : une ligne plus épaisse prenait trop de place à l’écran. Il ne rétrécit jamais.
- **Une barre, un sens.** Le cœur est la vie. La cire est le niveau, et rien d’autre.
- **Aucun geste caché.** Lâcher arrête la marche. L’embrasement est devenu un objet qu’on voit par terre, la fiole : pour s’en servir, on marche dessus. Toutes les armes partent seules.
- **Le cercle d’un réverbère protège qui s’y tient.** Les ombres y ralentissent et y brûlent, la lampe les repousse à chaque quart du chemin, les Moucheurs n’y chargent pas, et l’effort reste acquis si l’on sort. Un test vérifie qu’un joueur qui n’esquive rien arrive à tenir les lampes sans bouger.
- **S’arrêter est permis, s’installer loin des lampes non.** Passé six secondes au même endroit, les ombres affluent peu à peu. Elles accourent plus vite, ne reculent presque plus, et s’endurcissent tant qu’on s’entête. Un test vérifie qu’aucun équipement n’y survit, même la cloche qui repousse tout. Face au Veilleur, cette règle s’efface.
- **Les vagues respirent.** Elles montent et retombent toutes les 30 secondes, et jamais plus de deux Moucheurs ne chargent à la fois.
- **Chaque amélioration dit ce qu’elle apporte, en une phrase**, et sa famille : Puissance, Lumière ou Vie.

### L’étape 2

- **Une première version de l’atelier dès maintenant**, alors qu’elle était prévue à l’étape 3 : sans rien à gagner d’une nuit à l’autre, on ne relançait pas. L’équipement à raretés et les habitants restent pour l’étape 3.
- **On gagne toujours quelque chose.** Une nuit perdue, ou abandonnée, rapporte ses étincelles et ses lampes. L’écran de fin dit ce que la suivante peut ouvrir. Rien ne s’achète autrement qu’en jouant, rien ne fait attendre.
- **La première nuit n’est pas faite pour être gagnée à coup sûr.** Sans talent, le pilote `curieux` voit l’aube entre une fois sur six et une fois sur deux, selon l’arme de départ ; avec deux rangs partout, 12 fois sur 12.
- **La cinquième lampe ne termine rien, elle réveille.** Le Veilleur a une vie fixe : arriver tôt est possible, mais on y arrive moins armé.
- **Tous les coups du Veilleur sont marqués au sol avant de tomber**, et un test l’exige. L’attirer près d’une lampe allumée lui fait perdre moitié plus de vie : les lampes servent encore à la fin.
- **La Veuve de suie est lente, ses larmes aussi.** La lumière d’un réverbère qu’on tient les sèche, pour ne jamais retrouver le défaut du deuxième essai.
- **La Grande Flambée est devenue la cloche**, une arme à part entière. Le bronze résonne dans les grands corps creux : l’Ancien et le Veilleur en souffrent davantage.
- **Quatre armes peuvent ouvrir la nuit** (lanterne, encensoir, cloche, perche). Les cierges et les phalènes ne se trouvent qu’en chemin.
- **Une évolution prête est toujours proposée** au niveau suivant : aucune chance à tenter.
- **Trois guides au plus au bord de l’écran**, la lampe la plus proche en premier : cinq se mélangeaient.

### Le reste

- **Le Mime** fait douter des lueurs qui guident vers les réverbères. On le reconnaît : sa lueur cligne, celle des vrais réverbères jamais.
- **Son et installation hors ligne** en version simple : quand la vie baisse, le monde s’étouffe et un cœur se met à battre.
- **Définition adaptative** : si le téléphone peine, le jeu réduit la finesse de l’image avant de perdre en fluidité.
- **Code en français**, comme le jeu : les noms des règles et ceux de l’écran sont les mêmes.
- **Rien n’est emprunté** à un autre jeu : dessins, icônes, textes et sons sont produits par le code de ce dépôt. Seule exception, la police *IM Fell English* d’Igino Marini, sous licence libre OFL.

## Mise en ligne

`.github/workflows/ci.yml` vérifie chaque envoi (types, règles, parties au toucher), puis publie la **branche par défaut** sur GitHub Pages.
Réglage à faire une fois : *Settings → Pages → Build and deployment → Source : GitHub Actions*.
