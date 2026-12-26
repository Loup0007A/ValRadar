# ValRadar

Assistant d'achat et de vente pour [Valane](https://valane.fr), serveur Minecraft OneBlock.
Là où un site de statistiques montre les données, ValRadar répond à trois questions : combien vaut
un objet, où l'acheter et quelles affaires saisir.

Site non officiel, sans lien avec Valane, Mojang ou Microsoft.

## Pages

| Adresse       | Rôle                                                                    |
| ------------- | ----------------------------------------------------------------------- |
| `/`           | Recherche et meilleures affaires                                        |
| `/objets`     | Tous les objets en shop ou à l'hôtel des ventes, avec leur prix         |
| `/objets/:id` | Prix conseillé, vendeurs, acheteurs et coordonnées                      |
| `/affaires`   | Offres sous le prix conseillé et reventes rentables                     |
| `/liste`      | Liste de courses, budget et shops à visiter (gardée dans le navigateur) |
| `/duel`       | Comparaison de deux joueurs, partageable par son adresse                |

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

## Organisation

```
src/
  api/         appels à api.valane.fr, validation des réponses, cache
  domain/      calculs purs, sans React : catalogue, prix, affaires, courses
  features/    une page ou un outil par dossier
  components/  éléments partagés
  lib/         formats, saison, titre de page
  styles/      couleurs et briques visuelles communes
  app/         routes et mise en page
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
