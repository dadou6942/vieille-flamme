# Le Dernier Lampiste

*Le soleil est mort un mardi. Il restait quelqu’un pour allumer les lampes.*

Un jeu de survie en 2D, vu du dessus, pour téléphone. Une seule jauge, la **flamme**, sert à la fois de vie, de vue et de ressource.

**Jouer :** https://dadou6942.github.io/vieille-flamme/

## Où en est le jeu

| Étape | Contenu | État |
|---|---|---|
| 1. Prototype | Un quartier, la flamme, 3 ennemis, 6 améliorations, 3 réverbères | Fait, en attente de retour |
| 2. La nuit complète | 5 réverbères, le Veilleur Creux, l’aube, les évolutions, les Veuves de suie | À faire |
| 3. Entre les nuits | Équipement, talents, la cité et ses habitants | À faire |
| 4. Finition | Son, effets, équilibrage, accessibilité, performances | À faire |

La question posée par l’étape 1 : **la tension de la lumière est-elle amusante ?**

## Jouer

- **Glisser** le pouce n’importe où : marcher. La lanterne attaque seule ce qu’elle éclaire.
- **Lâcher** : s’arrêter. La lumière se resserre, la flamme remonte, ce qui est proche brûle.
- Rallumer les trois réverbères en tenant dans leur cercle.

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
| `src/donnees/` | Tout l’équilibrage et tous les textes : flamme, ennemis, armes, améliorations, vagues, quartier |
| `src/moteur/` | Les règles, sans affichage ni navigateur : c’est ce que testent `tests/` |
| `src/rendu/` | Canvas 2D : décor et silhouettes dessinés en code, carte de lumière, particules |
| `src/son/` | Ambiance et effets synthétisés (WebAudio) |
| `src/interface/` | Jauges, écrans, choix d’amélioration |
| `outils/` | Pilote automatique, simulation d’équilibrage, captures, icônes |

Pour régler la difficulté, commencer par `src/donnees/flamme.ts` et `src/donnees/vagues.ts`.

## Choix de conception

### Protéger la flamme

- **Le halo est la vérité des règles.** Son rayon décide de ce qu’on voit et de ce que la lanterne peut viser. Les murs arrêtent la lumière, les tirs et le regard.
- **La lumière attire.** Une grande flamme voit et frappe loin, mais fait venir deux fois plus d’ombres qu’une petite. Une petite flamme rend aveugle et discret. Cela évite qu’un mauvais moment devienne une chute sans retour.
- **Une grande flamme a grand faim.** Marcher la consume d’autant plus vite qu’elle est haute. La Nuit seule ne tue pas : cette perte s’arrête avant zéro.
- **Lâcher a un prix.** La lumière qui se concentre voit 20 % moins loin, et une flamme immobile trop longtemps attire les Moucheurs. On ne campe pas.
- **Rallumer, c’est donner.** Tenir un réverbère prend de la flamme au joueur, de plus en plus à chaque lampe. Le refuge en rend une partie, dans la limite d’une réserve.
- **Chaque amélioration affiche un gain et un prix.** Aucune n’est gratuite.

### Le reste

- **Troisième ennemi : le Mime** plutôt que la Veuve de suie. Il met la lumière elle-même en doute, ce que l’étape 1 cherche à éprouver. On le reconnaît : sa lueur cligne, celle des vrais réverbères jamais.
- **La cire sert à deux choses** : elle ravive la flamme et fait monter de niveau. Une seule chose à ramasser.
- **Une seule arme pour l’instant**, la lanterne. Le choix de l’arme de départ viendra avec les évolutions.
- **Pas de boss à l’étape 1** : le troisième réverbère termine la nuit.
- **Son et installation hors ligne dès maintenant**, en version simple : la tension passe beaucoup par l’oreille (quand la flamme baisse, le monde s’étouffe et un cœur se met à battre).
- **Définition adaptative** : si le téléphone peine, le jeu réduit la finesse de l’image avant de perdre en fluidité.
- **Code en français**, comme le jeu : les noms des règles et ceux de l’écran sont les mêmes.
- **Rien n’est emprunté** à un autre jeu : dessins, icônes, textes et sons sont produits par le code de ce dépôt. Seule exception, la police *IM Fell English* d’Igino Marini, sous licence libre OFL.

## Mise en ligne

`.github/workflows/ci.yml` vérifie chaque envoi (types, règles, parties au toucher), puis publie la **branche par défaut** sur GitHub Pages.
Réglage à faire une fois : *Settings → Pages → Build and deployment → Source : GitHub Actions*.
