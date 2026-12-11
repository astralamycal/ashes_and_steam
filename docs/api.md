# Contrat de l'API

## Conventions

### Adresses et format

- Toutes les routes sont préfixées par `/api`.
- Une réponse réussie a la forme `{ "data": ... }`.
- Les noms de propriétés sont en `camelCase`.
- Les dates sont au format ISO 8601, par exemple `"2026-12-01T10:00:00.000Z"`.
  La date d'une note de quart est une date calendaire : `"2026-12-03"`.

### Valeurs

- Un montant `Decimal` est une chaîne à deux décimales, par exemple `"12.50"`.
  En entrée, le maximum est `"99999999.99"` et les montants négatifs sont refusés.
- Les adresses e-mail sont débarrassées des espaces autour et mises en minuscules.
- Les rôles enregistrés sont `User`, `Editor` et `Admin`. L'invité n'a pas de compte.
- Le créneau d'une note de quart (`shift`) vaut `MATIN` ou `SOIR`.

### Droits de l'éditeur

En plus des droits d'un utilisateur, l'éditeur peut seulement :

- ajouter, supprimer et modifier des produits (en modification : `unitPrice` et
  `stock` uniquement) ;
- consulter et envoyer les messages, comme l'admin.

### Validation et pagination

- Les corps de requête sont validés côté serveur avec Zod. Les routes
  d'inscription, de connexion et de vérification refusent les propriétés inconnues.
- Les listes paginées utilisent `limit` (entier de 1 à 100, défaut 50) et
  `offset` (entier positif ou nul, défaut 0).

### Erreurs

Les erreurs utilisent toujours la même enveloppe :

```json
{
    "error": {
        "code": "VALIDATION_ERROR",
        "message": "Request body validation failed",
        "details": [{ "field": "username", "message": "..." }]
    }
}
```

`details` n'est présent que lorsqu'une erreur contient des informations de
validation par champ. Les codes HTTP sont 400 (requête ou validation invalide),
401 (invité/non authentifié), 403 (rôle insuffisant), 404 (route ou ressource
inconnue), 409 (conflit de compte, ressource utilisée ou stock insuffisant),
202 (étape d'authentification en attente), 429 (limite de débit atteinte) et 500
(erreur interne; aucun détail interne n'est exposé).

| Méthode | Adresse                                  | Rôles autorisés                     | Réponse                                                                                                                                                                                                                                                                           |
| ------- | ---------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET     | `/api/health`                            | Invité, utilisateur, éditeur, admin | `200` — `{ "data": { "status": "ok" } }`                                                                                                                                                                                                                                          |
| POST    | `/api/auth/register`                     | Invité                              | Corps `{ "username": "...", "email": "...", "password": "..." }`; crée un compte, envoie un code 2FA et ouvre une session en attente (`201`); limite : 5 requêtes/IP/heure (`429`)                                                                                                |
| POST    | `/api/auth/login`                        | Invité                              | Corps `{ "email": "...", "password": "...", "remember?": false }`; vérifie les identifiants, envoie un code 2FA par e-mail et ouvre une session en attente (`200`) ou `401`; limite : 10 requêtes/IP/15 min (`429`)                                                               |
| POST    | `/api/auth/verify`                       | Invité                              | Corps `{ "code": "123456" }`; vérifie le code 2FA de la session en attente et ouvre la session utilisateur (`200`), ou `401`; limite : 10 requêtes/IP/15 min (`429`)                                                                                                              |
| POST    | `/api/auth/resend`                       | Invité                              | Renvoie un nouveau code 2FA pour la session en attente (`200`), ou `401`; limite : 3 requêtes/IP/15 min (`429`)                                                                                                                                                                   |
| POST    | `/api/auth/logout`                       | Tous les rôles                      | Détruit la session (`200`)                                                                                                                                                                                                                                                        |
| GET     | `/api/auth/me`                           | Utilisateur, éditeur, admin         | Renvoie l'identité de session (`200`), ou `401` pour un invité                                                                                                                                                                                                                    |
| GET     | `/api/me`                                | Utilisateur, éditeur, admin         | Renvoie le profil complet sans mot de passe (`200`); `twoFactorEnabled` passe à `true` après une première validation réussie du code 2FA                                                                                                                                          |
| POST    | `/api/me/2fa`                            | Utilisateur, éditeur, admin         | Envoie un code 2FA à l'adresse e-mail du compte connecté (`200`)                                                                                                                                                                                                                  |
| PATCH   | `/api/me`                                | Utilisateur, éditeur, admin         | Corps `{ "username?", "email?", "currentPassword?", "newPassword?", "code" }`; met à jour le profil après vérification 2FA (`200`)                                                                                                                                                |
| GET     | `/api/me/export`                         | Utilisateur, éditeur, admin         | Exporte les données personnelles RGPD du compte connecté (sans mot de passe; `code` facultatif en query/header) (`200`)                                                                                                                                                           |
| DELETE  | `/api/me`                                | Utilisateur, éditeur, admin         | Corps `{ "code": "123456" }`; supprime le compte et ses données liées après vérification 2FA et détruit la session (`200`); dernier admin : `409`                                                                                                                                 |
| GET     | `/api/cart`                              | Utilisateur, éditeur, admin         | Renvoie le panier courant et son total calculé avec les prix actuels (`200`), ou `401` pour un invité                                                                                                                                                                             |
| POST    | `/api/cart/items`                        | Utilisateur, éditeur, admin         | Corps `{ "productId": 1, "quantity": 2 }`; ajoute au panier, limité au stock disponible (`200`)                                                                                                                                                                                   |
| PATCH   | `/api/cart/items/:productId`             | Utilisateur, éditeur, admin         | Corps `{ "quantity": 2 }`; remplace la quantité si elle est en stock (`200`)                                                                                                                                                                                                      |
| DELETE  | `/api/cart/items/:productId`             | Utilisateur, éditeur, admin         | Retire le produit du panier (`200`)                                                                                                                                                                                                                                               |
| GET     | `/api/products`                          | Invité, utilisateur, éditeur, admin | Liste les produits (`200`)                                                                                                                                                                                                                                                        |
| GET     | `/api/products/liked`                    | Utilisateur, éditeur, admin         | Liste les produits likés par l'utilisateur connecté (`200`); invité : `401`                                                                                                                                                                                                       |
| GET     | `/api/products/:productId`               | Invité, utilisateur, éditeur, admin | Renvoie un produit (`200`) ou `404`; pour un compte connecté, compte une vue par session et par produit, puis recalcule le prix                                                                                                                                                   |
| GET     | `/api/products/:productId/prices`        | Invité, utilisateur, éditeur, admin | Historique des prix, du plus ancien au plus récent, sous la forme `{ "id", "price", "createdAt" }` (`200`), ou `404` si le produit n'existe pas                                                                                                                                   |
| POST    | `/api/products`                          | Éditeur, admin                      | Crée un produit; corps `{ "name", "description", "categoryId", "unitPrice", "stock", "imageUrl" }` (`201`)                                                                                                                                                                        |
| PATCH   | `/api/products/:productId`               | Éditeur, admin                      | L'éditeur ne peut modifier que `unitPrice` et `stock`; toute autre propriété renvoie `403`. L'admin peut modifier les champs fournis; le prix saisi devient le prix de base, puis le prix affiché est recalculé et historisé s'il change (`200`)                                  |
| DELETE  | `/api/products/:productId`               | Éditeur, admin                      | Supprime un produit (`200`), ou `409` s'il est lié à une transaction                                                                                                                                                                                                              |
| POST    | `/api/products/:productId/likes`         | Utilisateur, éditeur, admin         | Aime le produit; un like par utilisateur; renvoie le nombre de likes (`200`)                                                                                                                                                                                                      |
| DELETE  | `/api/products/:productId/likes`         | Utilisateur, éditeur, admin         | Retire le like de l'utilisateur et renvoie le nombre restant (`200`), ou `404` si aucun like n'existe                                                                                                                                                                             |
| GET     | `/api/categories`                        | Invité, utilisateur, éditeur, admin | Liste les catégories (`200`)                                                                                                                                                                                                                                                      |
| POST    | `/api/admin/categories`                  | Admin                               | Crée une catégorie; corps `{ "name": "..." }` (`201`)                                                                                                                                                                                                                             |
| PATCH   | `/api/admin/categories/:categoryId`      | Admin                               | Renomme une catégorie; corps `{ "name": "..." }` (`200`)                                                                                                                                                                                                                          |
| DELETE  | `/api/admin/categories/:categoryId`      | Admin                               | Supprime une catégorie (`200`), ou `409` si des produits l'utilisent                                                                                                                                                                                                              |
| GET     | `/api/events`                            | Invité, utilisateur, éditeur, admin | Liste les événements par date (`200`)                                                                                                                                                                                                                                             |
| POST    | `/api/admin/events`                      | Admin                               | Crée un événement; corps `{ "title", "type", "date" }` (`201`)                                                                                                                                                                                                                    |
| PATCH   | `/api/admin/events/:eventId`             | Admin                               | Modifie les champs fournis (`200`)                                                                                                                                                                                                                                                |
| DELETE  | `/api/admin/events/:eventId`             | Admin                               | Supprime un événement (`200`), ou `409` si des notes de quart le référencent                                                                                                                                                                                                      |
| GET     | `/api/entries`                           | Utilisateur, éditeur, admin         | Liste uniquement les notes de quart de l'utilisateur connecté (`200`)                                                                                                                                                                                                             |
| POST    | `/api/entries`                           | Utilisateur, éditeur, admin         | Crée une note; corps `{ "notes", "date", "shift", "eventId?" }`; l'utilisateur vient de la session (`201`), doublon de date/shift : `409`                                                                                                                                         |
| PATCH   | `/api/entries/:entryId`                  | Utilisateur, éditeur, admin         | Modifie une note appartenant à l'utilisateur; corps avec au moins un champ parmi `notes`, `date`, `shift`, `eventId` (`200`)                                                                                                                                                      |
| DELETE  | `/api/entries/:entryId`                  | Utilisateur, éditeur, admin         | Supprime une note appartenant à l'utilisateur (`200`); note inexistante ou appartenant à un autre utilisateur : `404`                                                                                                                                                             |
| GET     | `/api/decrees`                           | Invité, utilisateur, éditeur, admin | Liste les décrets (`200`)                                                                                                                                                                                                                                                         |
| GET     | `/api/decrees/:decreeId`                 | Invité, utilisateur, éditeur, admin | Renvoie un décret (`200`) ou `404`                                                                                                                                                                                                                                                |
| POST    | `/api/decrees`                           | Admin                               | Crée un scrutin (décret à voter); corps `{ "title", "description", "expiration" }` (`201`)                                                                                                                                                                                        |
| PATCH   | `/api/decrees/:decreeId`                 | Admin                               | Ouvre ou ferme un décret; corps `{ "open": true }` (`200`)                                                                                                                                                                                                                        |
| GET     | `/api/decrees/:decreeId/votes`           | Invité, utilisateur, éditeur, admin | Renvoie le décompte agrégé `{ "decreeId", "yes", "no", "total" }` sans identité des votants (`200`)                                                                                                                                                                               |
| POST    | `/api/decrees/:decreeId/votes`           | Utilisateur, éditeur, admin         | Corps `{ "vote": true }`; vote une seule fois sur un décret ouvert et non expiré (`201`), vote déjà effectué ou décret fermé : `409`                                                                                                                                              |
| GET     | `/api/admin/transactions`                | Admin                               | Liste les transactions; `limit` (1–100, défaut 50) et `offset` (défaut 0) (`200`)                                                                                                                                                                                                 |
| GET     | `/api/admin/transactions/:transactionId` | Admin                               | Renvoie le détail d'une transaction (`200`) ou `404`                                                                                                                                                                                                                              |
| GET     | `/api/transactions`                      | Utilisateur, éditeur, admin         | Liste les achats de l'utilisateur connecté; `limit` (1–100, défaut 50) et `offset` (défaut 0) (`200`)                                                                                                                                                                             |
| GET     | `/api/transactions/:transactionId`       | Utilisateur, éditeur, admin         | Renvoie un achat appartenant à l'utilisateur connecté (`200`) ou `404`                                                                                                                                                                                                            |
| POST    | `/api/transactions`                      | Utilisateur, éditeur, admin         | Finalise le panier (`{ "promoCode?": "..." }`); prix calculé côté serveur, wallet débité, stock réservé et panier vidé à la réussite (`201`); solde/stock insuffisant : `409`                                                                                                     |
| POST    | `/api/stripe/checkout`                   | Utilisateur, éditeur, admin         | Crée une transaction `PENDING` et une session Stripe Checkout (`{ "promoCode?", "successUrl?", "cancelUrl?" }`) (`201`)                                                                                                                                                           |
| POST    | `/api/checkout/stripe`                   | Utilisateur, éditeur, admin         | Alias de `/api/stripe/checkout`; crée une transaction `PENDING` et une session Stripe Checkout avec montant calculé côté serveur (`201`)                                                                                                                                          |
| POST    | `/api/stripe/webhook`                    | Stripe webhook                      | Vérifie la signature `stripe-signature` et met à jour la transaction (`PAID`, `CANCELED`, `FAILED`), le stock et le panier (`200`)                                                                                                                                                |
| GET     | `/api/admin/promo-codes`                 | Admin                               | Liste les codes promotionnels (`200`)                                                                                                                                                                                                                                             |
| POST    | `/api/admin/promo-codes`                 | Admin                               | Crée un code; corps `{ "code", "discount", "expiration" }` (`201`)                                                                                                                                                                                                                |
| PATCH   | `/api/admin/promo-codes/:promoCodeId`    | Admin                               | Modifie un code ou le désactive avec `active: false` (`200`)                                                                                                                                                                                                                      |
| POST    | `/api/promo-codes/validate`              | Utilisateur, éditeur, admin         | Corps `{ "code": "..." }`; vérifie que le code est actif, non expiré et autorisé (`200`), code invalide : `400`, non autorisé : `403`                                                                                                                                             |
| GET     | `/api/admin/users`                       | Admin                               | Liste les utilisateurs; filtres `role`, `limit` (1–100, défaut 50) et `offset` (défaut 0) (`200`)                                                                                                                                                                                 |
| GET     | `/api/admin/users/:userId`               | Admin                               | Renvoie un utilisateur sans son mot de passe (`200`) ou `404`                                                                                                                                                                                                                     |
| POST    | `/api/admin/users`                       | Admin                               | Crée un utilisateur; corps `{ "username", "email", "password", "role?", "wallet?" }` (`201`)                                                                                                                                                                                      |
| PATCH   | `/api/admin/users/:userId`               | Admin                               | Modifie les champs fournis; un mot de passe fourni est haché (`200`)                                                                                                                                                                                                              |
| DELETE  | `/api/admin/users/:userId`               | Admin                               | Supprime un utilisateur (`200`); soi-même ou le dernier admin : `409`; utilisateur référencé : `409`                                                                                                                                                                              |
| GET     | `/api/messages`                          | Éditeur, admin                      | Liste les messages par ID décroissant; `limit` (1–100, défaut 50), `offset` (défaut 0) ou curseur `before=<id>` pour charger ceux d'ID inférieur (`200`)                                                                                                                          |
| POST    | `/api/messages`                          | Éditeur, admin                      | Corps `{ "content": "...", "receiverId": 12 }`; `receiverId` est facultatif ou `null` pour une diffusion; expéditeur depuis la session (`201`), destinataire inconnu : `404`; après enregistrement, diffuse l'événement WebSocket `message` au salon `staff`                      |
| GET     | `/api/logs`                              | Invité, utilisateur, éditeur, admin | Liste les logs paginés; `limit` (1–100, défaut 50), `offset` (défaut 0) et `category` facultatif (`EVENT`, `MARKET`, `VOTE`, `ALERT`, `SURVIVOR`) filtrent les résultats et le total. Chaque log renvoie `category` avec `id`, `type`, `message`, `userId` et `createdAt` (`200`) |
| GET     | `/api/air`                               | Invité, utilisateur, éditeur, admin | Renvoie l'état courant du moniteur `{ "level", "threshold", "alert", "manualAlert", "updatedAt" }` (`200`); niveau entre 0 et 100, variations progressives de ±1 point toutes les 10 s; alerte rouge : facteur de prix `1.10` sur les 10 meilleurs vendeurs des 7 derniers jours  |
| POST    | `/api/air/alert`                         | Admin                               | Corps `{ "active?", "level?" }`; déclenche ou lève l'alerte manuelle, applique ou retire la hausse de prix et diffuse les changements sur le WebSocket public (`200`)                                                                                                             |
| POST    | `/api/contact`                           | Invité, utilisateur, éditeur, admin | Corps `{ "name", "email", "message" }`; envoie le message de contact par e-mail après échappement HTML (`200`); limite : 5 requêtes/IP/heure (`429`)                                                                                                                              |
| GET     | `/api/copper-values`                     | Invité, utilisateur, éditeur, admin | Historique du plus récent au plus ancien; `days` facultatif, `limit` 1–100 (défaut 50), `offset` (défaut 0); réponse `{ data, pagination: { total, limit, offset } }` (`200`)                                                                                                     |
| GET     | `/api/copper-values/latest`              | Invité, utilisateur, éditeur, admin | Renvoie le dernier cours du cuivre (`200`), ou `404` si aucun cours n'existe                                                                                                                                                                                                      |
| POST    | `/api/copper-values`                     | Éditeur, admin                      | Corps `{ "value": 19.5 }`; fixe un nouveau cours du cuivre, calcule la tendance et diffuse sur le WebSocket public (`201`)                                                                                                                                                        |

| Les routes sont déclarées dans `src/routers/routes/`, un fichier par domaine. Toute |
| route `/api/test/*` est supprimée et renvoie `404`. Les produits nécessitent |
| une catégorie; les catégories se consultent publiquement et leur gestion est |
| réservée à l'admin. Les créations et suppressions sont refusées en cas de |
| conflit avec des données liées. Les réponses utilisateur n'incluent jamais le |
| mot de passe. |

Le serveur fait aussi varier automatiquement le cours toutes les deux heures :
le montant évolue dans une direction aléatoire, avec une variation maximale
de 2 % par mise à jour. Chaque valeur est enregistrée dans l'historique existant
et diffusée sur le WebSocket public.

Le checkout ne reçoit ni les produits, ni les prix, ni le montant à payer du
client : il utilise le panier en base. La remise promo est un montant fixe,
plafonné au sous-total; le solde du wallet et les stocks sont mis à jour dans
une transaction, et le panier n'est vidé qu'en cas de succès. Les notes de
quart sont privées à leur propriétaire. Les votes sont exposés uniquement sous
forme de décompte agrégé.

Pour créer un message, le client ne peut pas choisir l'expéditeur : celui-ci est
déterminé par la session.

L'invité n'est pas enregistré en base : c'est une requête sans utilisateur dans
la session. Les routes authentifiées lisent `req.session.user` (`id` et rôle). Le 2FA est
obligatoire : l'inscription et chaque connexion ouvrent d'abord une session en
attente; `/api/auth/verify` seul ouvre ensuite la session utilisateur. Une
validation réussie active durablement `twoFactorEnabled` dans le profil, même
si de nouveaux codes sont ensuite demandés. Le mot de passe n'est jamais inclus
dans les réponses.

Le panier est enregistré en base par utilisateur. Les lignes ne conservent pas
de prix : chaque lecture recalcule les sous-totaux et le total à partir du prix
actuel des produits. Les mutations refusent une quantité supérieure au stock.

Les sessions sont stockées dans PostgreSQL. Le cookie de session est `HttpOnly`,
`SameSite=Lax`, et marqué `Secure` en production. La clé `SESSION_SECRET` est
obligatoire.
