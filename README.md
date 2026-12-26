# ValRadar

Assistant d'achat et de vente pour [Valane](https://valane.fr), serveur Minecraft OneBlock.
Là où un site de statistiques montre les données, ValRadar répond à trois questions : combien vaut
un objet, où l'acheter et quelles affaires saisir.

Site non officiel, sans lien avec Valane, Mojang ou Microsoft.

## Pages

| Adresse       | Rôle                                                                    |
| ------------- | ----------------------------------------------------------------------- |
| `/`           | Recherche immédiate, quoi acheter et quoi mettre en vente               |
| `/objets`     | Tous les objets, par catégorie et triables                              |
| `/objets/:id` | Prix conseillé et son évolution, vendeurs, acheteurs, coordonnées       |
| `/affaires`   | Offres sous le prix, objets bientôt en rupture, reventes rentables      |
| `/marche`     | Argent échangé, objets qui rapportent, prix qui bougent                 |
| `/joueurs`    | Rétention des nouveaux, dernière venue, activité quotidienne            |
| `/duel`       | Comparaison de deux joueurs, partageable par son adresse                |
| `/liste`      | Liste de courses, budget et shops à visiter (gardée dans le navigateur) |

## Développement

Node 22 ou plus.

```sh
npm install
npm run dev      # serveur local
npm run check    # format, lint, tests, types et build : la même chose que la CI
```

## Déploiement

Le site est entièrement statique. Sur Netlify, importer le dépôt suffit : `netlify.toml` contient la
commande de build, la redirection des routes et les en-têtes de sécurité. Aucune variable
d'environnement ni clé n'est nécessaire.

## Historique et rétention

L'API ne garde ni l'historique des prix ni les statistiques d'activité. La tâche GitHub « Relevé des
données » (`.github/workflows/collect.yml`) les construit toutes les 6 heures et publie deux fichiers
JSON sur la branche `data`, que le site lit directement. Cette branche ne contient qu'un commit,
remplacé à chaque fois, et ne déclenche pas de déploiement.

- `market.json` : le prix conseillé de chaque objet, sur 60 jours.
- `activity.json` : des totaux recalculés une fois par jour. Aucun pseudo n'est enregistré.

**Rétention** : un nouveau est « encore là après 7 jours » s'il est revenu 7 jours après son arrivée
ou plus tard. Seuls comptent les joueurs arrivés depuis au moins 7 jours, au cours des 9 dernières
semaines. L'API ne listant pas tous les joueurs, le calcul porte sur ceux qu'elle cite dans les
classements, les guildes et les shops : le résultat est donc optimiste.

La collecte envoie environ 650 requêtes par jour, sous la limite de 2 par seconde de l'API. Pour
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
tools/scene/   dessin de la bannière, bloc par bloc (`npm run art`)
```

`domain/` ne dépend ni de React ni du réseau : c'est là que se trouvent les règles à modifier et à
tester en priorité.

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
