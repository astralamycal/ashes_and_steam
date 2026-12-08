# Bourse du cuivre — formule de variation des prix

## 1. Principe

Le prix n'est pas modifié petit à petit à chaque événement : il est **recalculé entièrement** à partir de l'état actuel du produit, chaque fois qu'un de ces éléments change (vue comptée, like, unlike, achat validé, stock modifié, nouveau cours du cuivre).

Ce choix règle trois problèmes d'une formule par incréments :

- **Pas de dérive :** retirer un like remet exactement le prix d'avant.
- **Les prix peuvent baisser :** les achats ne comptent que sur les 7 derniers jours, donc un produit qui ne se vend plus redescend tout seul vers son prix de base.
- **Explicable en soutenance :** pour un même état du produit, on obtient toujours le même prix.

## 2. Données utilisées

| Symbole  | Signification                            | Source                                                                                           |
| :------- | :--------------------------------------- | :----------------------------------------------------------------------------------------------- |
| `B`      | Prix de base                             | `products.base_price`                                                                            |
| `V`      | Nombre de vues                           | `products.vue` (une vue par session connectée et par produit)                                    |
| `L`      | Nombre de likes actuels                  | `products.like`                                                                                  |
| `A`      | Unités achetées sur les 7 derniers jours | somme de `product_transactions.quantity`, transactions `PAID` avec `date` ≥ maintenant − 7 jours |
| `S`      | Stock actuel                             | `products.stock`                                                                                 |
| `C`      | Cours du cuivre actuel                   | dernière ligne de `copper_values`                                                                |
| `Cref`   | Cours de référence                       | moyenne de `copper_values.value` sur 30 jours                                                    |
| `alerte` | Alerte Rouge active                      | état de `AirService` (seuil de soufre dépassé ou alerte manuelle)                                |

## 3. Formule

```
P = borner( B × (1 + D) × Fstock × Fcuivre , 0,50 × B , 2 × B ) × Falerte
```

puis arrondi au centime.

### Demande `D`

```
D = 0,02 × ln(1 + V) + 0,05 × ln(1 + L) + 0,10 × ln(1 + A)
```

- Le logarithme fait que les premières vues, les premiers likes et les premiers achats comptent beaucoup, puis de moins en moins. Un afflux de vues ne peut donc pas faire exploser le prix.
- Hiérarchie : un achat pèse plus qu'un like, qui pèse plus qu'une vue.
- Sans vue, sans like et sans achat récent, `D = 0` : le produit est à son prix de base.

### Rareté `Fstock`

```
Fstock = 1 + 0,20 × max(0, (10 − S) / 10)
```

- 10 unités ou plus en stock : pas d'effet.
- En dessous, le prix monte progressivement, jusqu'à +20 % au dernier exemplaire.

### Cuivre `Fcuivre`

```
Fcuivre = borner( 1 − 0,5 × (C − Cref) / Cref , 0,80 , 1,20 )
```

- Si le cuivre vaut plus que d'habitude, il en faut moins pour acheter le même objet : le prix en cuivre baisse. Exemple : cuivre +10 % → prix −5 %.
- L'effet est borné à ±20 %, pour qu'un éditeur ne puisse pas casser tous les prix d'un coup.
- **Décidé (07/12) :** on garde ce sens, cours du cuivre qui monte = prix en cuivre qui baissent.

### Toxicité `Falerte`

```
Falerte = 1,10  si l'Alerte Rouge est active et que le produit fait partie des 10 plus vendus sur 7 jours
Falerte = 1     sinon
```

- **Décidé (07/12) :** pendant une Alerte Rouge, les 10 articles les plus vendus (même calcul que `A`) prennent +10 %.
- Appliqué **après** les bornes : pendant une alerte, un de ces 10 articles peut atteindre 220 % de son prix de base. C'est voulu, pour que l'alerte se voie même sur un produit déjà au plafond.
- **Déjà codé par Esteban (#78, `AlertPriceService`) :** le +10 % n'est pas écrit en base. Il est appliqué à la lecture (`getEffectivePrice`) par-dessus `unit_price`, donc après les bornes. `computePrice` ne s'en occupe pas.
- Quand la formule change le prix d'un produit pendant une alerte, appeler `alertPriceService.updateProductPrice(id, nom, nouveauPrix)` après la transaction, pour que le +10 % parte du bon prix.

### Bornes

- Plancher : 50 % du prix de base.
- Plafond : 200 % du prix de base.

## 4. Exemples (prix de base 20,00 ; cours de référence 18,70)

| Situation                                     |    V |   L | A (7 j) |   S |     C |                Prix |
| :-------------------------------------------- | ---: | --: | ------: | --: | ----: | ------------------: |
| Produit neuf, personne ne s'y intéresse       |    0 |   0 |       0 |  40 | 18,70 |           **20,00** |
| Produit populaire, stock bas                  |  120 |  15 |       6 |   4 | 18,90 |           **31,84** |
| Même produit, un like retiré                  |  120 |  14 |       6 |   4 | 18,90 |           **31,77** |
| Même produit, plus aucun achat depuis 7 jours |  120 |  15 |       0 |   4 | 18,90 |           **27,51** |
| Emballement extrême, cuivre en chute          | 2000 | 300 |      60 |   0 | 15,00 | **40,00** (plafond) |

## 5. Règles d'implémentation

1. **Une fonction pure** `computePrice({ basePrice, views, likes, recentPurchases, stock, copper, copperReference })`, sans accès à la base, testée seule. Tous les coefficients (0,02 ; 0,05 ; 0,10 ; 10 ; 0,20 ; 0,5 ; bornes) dans des constantes nommées en haut du fichier.
2. **Calcul en `Prisma.Decimal`** (decimal.js sait faire `ln()`), arrondi final avec `toDecimalPlaces(2, ROUND_HALF_UP)`.
3. **Une fonction `refreshProductPrice(transaction, productId)`** qui lit les données, appelle `computePrice`, met à jour `unit_price` et ajoute une ligne `product_prices` **seulement si le prix a changé**.
4. **Appelée dans la même `$transaction`** que l'action :
    - vue comptée (`GET /api/products/:productId`, comptes connectés uniquement, une fois par session et par produit) ;
    - like et unlike, seulement si le like a vraiment été créé ou supprimé ;
    - achat validé, dans `TransactionService`, **après** le débit : la facture garde le prix payé ;
    - changement de stock par un éditeur ou un admin.
5. **Nouveau cours du cuivre :** recalculer le prix de tous les produits (un seul passage, dans la même requête que `POST /api/copper-values`).
6. **Début ou fin d'une Alerte Rouge :** rien à recalculer en base, `AlertPriceService` s'en charge.
7. **Prix fixé à la main :** quand un éditeur ou un admin change le prix, la valeur saisie devient `base_price`, puis la formule s'applique.
8. **Journal public :** une ligne seulement pour les changements de prix liés à un achat ou au cuivre, pas pour chaque vue.

## 6. Tests à écrire

- Sans signal, le prix vaut le prix de base.
- Le prix ne sort jamais de [0,50 × B ; 2 × B], même avec des valeurs extrêmes.
- Un like puis un unlike rendent exactement le prix de départ.
- Un achat de plus de 7 jours ne compte plus.
- Stock à 10 ou plus : aucun effet ; stock à 0 : +20 %.
- Cuivre au cours de référence : aucun effet ; effet toujours dans [0,80 ; 1,20].
- Alerte Rouge : déjà couverte par les tests d'`AlertPriceService` ; vérifier seulement qu'un recalcul pendant l'alerte garde le +10 % sur le nouveau prix.
