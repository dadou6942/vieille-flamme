# Le Dernier Lampiste

*Le soleil est mort un mardi. Il restait quelqu’un pour allumer les lampes.*

Un jeu de survie en 2D, vu du dessus, pour téléphone. Ta lanterne tire toute seule sur ce qui entre dans son **cercle** ; la **cire** des ombres te fait monter de niveau ; les **réverbères** que tu rallumes te protègent.

**Jouer :** https://dadou6942.github.io/vieille-flamme/

## Où en est le jeu

| Étape | Contenu | État |
|---|---|---|
| 1. Prototype | Un quartier, 3 ennemis, 6 améliorations, 3 réverbères | Troisième version, en attente de retour |
| 2. La nuit complète | 5 réverbères, le Veilleur Creux, l’aube, les évolutions, les Veuves de suie | À faire |
| 3. Entre les nuits | Équipement, talents, la cité et ses habitants | À faire |
| 4. Finition | Son, effets, équilibrage, accessibilité, performances | À faire |

La question posée par l’étape 1 : **courir de lampe en lampe dans la nuit, est-ce lisible, jouable et amusant ?**

## Jouer

- **Glisser** le pouce n’importe où : marcher. **Lâcher** : s’arrêter, et rien d’autre.
- La lanterne tire seule sur ce qui passe la ligne claire : c’est sa portée exacte.
- **Rallumer les trois réverbères** en restant dans leur cercle, même sans bouger. On peut en sortir et y revenir, rien n’est perdu.
- **Ramasser la cire** : barre pleine, une amélioration à choisir parmi trois.
- **Marcher sur une fiole d’huile** : tout s’embrase autour. Il y en a une près de chaque réverbère, et les gros ennemis en lâchent.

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
`npx tsx outils/charge.ts` mesure le jeu avec 300 ombres.

### Organisation

| Dossier | Rôle |
|---|---|
| `src/donnees/` | Tout l’équilibrage et tous les textes : vie et portée, ennemis, armes, améliorations, vagues, quartier |
| `src/moteur/` | Les règles, sans affichage ni navigateur : c’est ce que testent `tests/` |
| `src/rendu/` | Canvas 2D : décor et silhouettes dessinés en code, carte de lumière, particules |
| `src/son/` | Ambiance et effets synthétisés (WebAudio) |
| `src/interface/` | Jauges, écrans, choix d’amélioration |
| `outils/` | Pilote automatique, simulation d’équilibrage, captures, icônes |

Pour régler la difficulté, commencer par `src/donnees/vagues.ts` (la rue) et `REVERBERE` dans `src/donnees/quartier.ts` (les lampes), puis lancer `npm run equilibrage`. Les styles à surveiller sont `novice`, qui n’esquive rien, et `promeneur`, le même en moins pressé.

## Choix de conception

### Ce que les essais ont changé

**Premier essai.** Une seule jauge servait de vie, de vue et de ressource, et le halo se refermait à chaque coup : écran presque noir, jauge incompréhensible, immobilité invincible après quelques améliorations.

**Deuxième essai.** La vie avait sa jauge, mais la cire remplissait aussi une flamme qui partait quand on levait le pouce : personne ne comprenait la flamme, et l’on ne pouvait plus s’arrêter sans la perdre. Les réverbères étaient intenables, parce que des Mains de suie frappaient justement qui restait dans leur cercle.

Les règles actuelles :

- **On voit tout, tout le temps.** La nuit est bleue, jamais noire. Un test vérifie la clarté de l’écran, même avec la vie au plus bas.
- **Le halo est une portée, tracée d’une ligne claire.** Il ne rétrécit jamais.
- **Une barre, un sens.** Le cœur est la vie. La cire est le niveau, et rien d’autre.
- **Aucun geste caché.** Lâcher arrête la marche. L’embrasement est devenu un objet qu’on voit par terre, la fiole : pour s’en servir, on marche dessus. La Grande Flambée, elle, part toute seule.
- **Le cercle d’un réverbère protège qui s’y tient.** Les ombres y ralentissent et y brûlent, la lampe les repousse à chaque quart du chemin, les Moucheurs n’y chargent pas, et l’effort reste acquis si l’on sort. Un test vérifie qu’un joueur qui n’esquive rien arrive à tenir les lampes sans bouger.
- **S’arrêter est permis, s’installer loin des lampes non.** Passé six secondes au même endroit, les ombres affluent peu à peu. Un test vérifie qu’un joueur très amélioré n’y survit pas.
- **Les vagues respirent.** Elles montent et retombent toutes les 30 secondes, et jamais plus de deux Moucheurs ne chargent à la fois.
- **Chaque amélioration dit ce qu’elle apporte, en une phrase**, et sa famille : Puissance, Lumière ou Vie.

### Le reste

- **Troisième ennemi : le Mime** plutôt que la Veuve de suie. Il fait douter des lueurs qui guident vers les réverbères. On le reconnaît : sa lueur cligne, celle des vrais réverbères jamais.
- **Une seule arme pour l’instant**, la lanterne. Le choix de l’arme de départ viendra avec les évolutions.
- **Pas de boss à l’étape 1** : le troisième réverbère termine la nuit.
- **Son et installation hors ligne dès maintenant**, en version simple : quand la vie baisse, le monde s’étouffe et un cœur se met à battre.
- **Définition adaptative** : si le téléphone peine, le jeu réduit la finesse de l’image avant de perdre en fluidité.
- **Code en français**, comme le jeu : les noms des règles et ceux de l’écran sont les mêmes.
- **Rien n’est emprunté** à un autre jeu : dessins, icônes, textes et sons sont produits par le code de ce dépôt. Seule exception, la police *IM Fell English* d’Igino Marini, sous licence libre OFL.

## Mise en ligne

`.github/workflows/ci.yml` vérifie chaque envoi (types, règles, parties au toucher), puis publie la **branche par défaut** sur GitHub Pages.
Réglage à faire une fois : *Settings → Pages → Build and deployment → Source : GitHub Actions*.
