# ValRadar

Assistant d'achat et de vente pour [Valane](https://valane.fr), serveur Minecraft OneBlock.
Là où un site de statistiques montre les données, ValRadar répond à trois questions : combien vaut
un objet, où l'acheter et quelles affaires saisir.

Site non officiel, sans lien avec Valane, Mojang ou Microsoft.

## Pages

| Adresse            | Rôle                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `/`                | Recherche immédiate, quoi acheter et quoi mettre en vente                                                                            |
| `/objets`          | Tous les objets, par catégorie et triables                                                                                           |
| `/objets/:id`      | Prix conseillé, vendeurs, acheteurs, évolution, simulateur de vente, alerte                                                          |
| `/affaires`        | Offres sous le prix, objets bientôt en rupture, reventes rentables                                                                   |
| `/marche`          | Argent échangé, coût de la vie, plus gros commerçants, prix qui bougent                                                              |
| `/carte`           | Archipel des commerçants, de jour ou de nuit : fiche d'île, affaires, rachats. Filtres `?vue=`, `?categorie=`, `?objet=`, `?joueur=` |
| `/joueurs`         | Rétention, activité, temps de jeu, répartition des richesses, guildes                                                                |
| `/joueurs/:pseudo` | Profil de n'importe quel joueur : stats, palmarès, shops, annonces                                                                   |
| `/guildes/:id`     | Membres, banque et alliés                                                                                                            |
| `/moi`             | Conseils sur ses propres shops, objets suivis et alertes de prix                                                                     |
| `/duel`            | Comparaison de deux joueurs, partageable par son adresse                                                                             |
| `/liste`           | Liste de courses autonome : texte libre, choix des vendeurs, budget, prix maximum par objet, achats à cocher, alertes                |
| `/jeu`             | « Plus cher ou moins cher ? », avec les vrais prix                                                                                   |
| `/outils`          | Tous les outils                                                                                                                      |
| `/radar`           | Radar du marché, `?mode=penuries`, `affaires`, `reventes` ou `prix`, sur tout le marché ou une seule catégorie                       |
| `/balance`         | Balance de troc, partageable par son adresse, avec des appoints proposés pour équilibrer                                             |
| `/meteo`           | Conseils du jour, ruptures prévues sur 7 jours et tension de chaque catégorie                                                        |
| `/ciel`            | Joueurs classés, en constellations : `?joueur=`, `?domaine=` pour s'approcher, `?guilde=` pour relier ses membres                    |
| `/shop`            | Shop virtuel : revenu estimé d'un coffre rempli à son goût                                                                           |
| `/atelier`         | Éditeur d'île en blocs, partageable par lien (`?ile=`) ou en image, avec son prix en jeu                                             |

La touche `/` ou Ctrl+K ouvre la recherche partout. Pseudo, liste, suivi, coffre, île et record
restent dans le navigateur.

## Développement

Node 22 ou plus.

```sh
npm install
npm run dev      # serveur local
npm run check    # format, lint, tests, types et build : la même chose que la CI
```

### Un univers par famille de pages

`app/biomes.ts` associe chaque page à un univers : mine, bazar, port, archipel, village, forge ou
forêt. `styles/biomes.css` lui donne une bannière et une teinte, dont toute la palette découle à
clarté constante. Utiliser `--accent`, `--heading` et `--panel` plutôt qu'une couleur fixe suffit
pour suivre l'univers de la page. L'accueil garde la palette de base.

### Pas de trajet

Les îles de Valane sont séparées par des barrières : des coordonnées ou un itinéraire n'y servent à
rien. Le site donne donc des commandes à copier, `/market search <pseudo>` pour un shop et
`/ah search <pseudo>` pour une annonce (voir `components/CopyCommand.tsx`).

### Dessiner en cubes

`components/pixel/voxels.ts` rend tous les cubes isométriques de l'interface : îles de la carte et
atelier. Les liens de l'atelier codent chaque bloc par une lettre, dans l'ordre de `NAMES`
(`features/workshop/palette.ts`) : on peut ajouter des blocs à la fin, jamais changer cet ordre, sinon
les îles déjà partagées changeraient de matière.

## Déploiement

Le site est entièrement statique. Sur Netlify, importer le dépôt suffit : `netlify.toml` contient la
commande de build, la redirection des routes et les en-têtes de sécurité. Aucune variable
d'environnement ni clé n'est nécessaire.

## Historique et rétention

L'API ne garde ni l'historique des prix ni les statistiques d'activité. La tâche GitHub « Relevé des
données » (`.github/workflows/collect.yml`) les construit toutes les 6 heures environ (elle se
réveille chaque heure, car GitHub saute parfois des passages, et s'arrête si le dernier relevé est
récent) et publie trois fichiers
JSON sur la branche `data`, que le site lit directement. Cette branche ne contient qu'un commit,
remplacé à chaque fois, et ne déclenche pas de déploiement.

- `market.json` : le prix conseillé de chaque objet, sur 60 jours.
- `activity.json` : des totaux recalculés une fois par jour. Aucun pseudo n'y figure.
- `boards.json` : les 100 premiers de chaque classement public, pour le palmarès des profils. Remplacé
  à chaque relevé, sans historique par joueur.

Si GitHub ne répond pas, le site lit la copie livrée avec lui dans `public/archive/`, rafraîchie à
chaque déploiement par `npm run refresh-archive`.

**Rétention** : un nouveau est « encore là après 7 jours » s'il est revenu 7 jours après son arrivée
ou plus tard. Seuls comptent les joueurs arrivés depuis au moins 7 jours, au cours des 9 dernières
semaines. Ni l'API ni valane.fr ne listant tous les joueurs, le calcul porte sur ceux cités dans les
classements, les guildes et les shops : le résultat est donc optimiste.

La collecte envoie environ 850 requêtes par jour, sous la limite de 2 par seconde de l'API. Pour
l'arrêter : onglet Actions du dépôt, « Relevé des données », puis « Disable workflow ».

## Organisation

```
src/
  api/         API de Valane et relevés archivés : appels, validation, cache
  domain/      calculs purs, sans React : prix, affaires, rétention, courses
  features/    une page ou un outil par dossier
  components/  éléments partagés, dont graphiques (charts/) et pixel art (pixel/)
  lib/         formats, saison, titre de page
  styles/      couleurs et briques visuelles communes
  app/         routes et mise en page
collector/     relevé des données, lancé par GitHub
tools/         copie de secours des relevés, et dans scene/ le dessin des bannières, bloc par bloc (`npm run art`)
```

`domain/` ne dépend ni de React ni du réseau : c'est là que se trouvent les règles à modifier et à
tester en priorité.

Les têtes de joueurs viennent de [mc-heads.net](https://mc-heads.net).

## Comment un prix est calculé

1. **Ventes réelles** : médiane des ventes en shop sur 7 jours. Fiable à partir de 10 ventes,
   indicatif à partir de 3.
2. **À défaut, prix demandés** : médiane des shops en stock ou des annonces de l'hôtel des ventes,
   selon la source qui a le plus d'offres. Au mieux indicatif, à partir de 3 offres dont la plus
   chère ne dépasse pas 5 fois la moins chère.

Une offre devient une bonne affaire à partir de 20 % sous ce prix, sauf s'il est fragile.

### Objets de même nom

L'API ne dit pas quel objet exact vend un shop : tous les livres enchantés s'appellent « Livre
enchanté ». ValRadar compare donc le prix le plus bas et le plus haut des shops en stock à ceux
publiés par `/shop/prices` pour chaque variante. S'ils coïncident, les shops vendent le même objet ;
sinon, la page prévient que des variantes sont mélangées et n'affiche ni prix tiré des shops ni
affaire.

C'est une déduction, pas une certitude. Si l'API ajoute un jour `itemKey` aux shops, la fonction
`identify` de `src/domain/catalog.ts` pourra être remplacée par une simple jointure.
