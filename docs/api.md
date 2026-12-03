# Contrat de l'API

Toutes les routes sont préfixées par `/api`. Les réponses réussies utilisent
`{ "data": ... }`. Les erreurs utilisent toujours la même enveloppe :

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
inconnue), 409 (conflit de compte, ressource utilisée ou stock insuffisant) et
500 (erreur interne; aucun détail interne n'est exposé).

| Méthode | Adresse                                  | Rôles autorisés                     | Réponse                                                                                                                                                                      |
| ------- | ---------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET     | `/api/health`                            | Invité, utilisateur, éditeur, admin | `200` — `{ "data": { "status": "ok" } }`                                                                                                                                     |
| POST    | `/api/auth/register`                     | Invité                              | Corps `{ "username": "...", "email": "...", "password": "..." }`; crée un compte et ouvre une session (`201`)                                                                |
| POST    | `/api/auth/login`                        | Invité                              | Corps `{ "email": "...", "password": "..." }`; ouvre une session (`200`) ou renvoie `401` si les identifiants sont invalides                                                 |
| POST    | `/api/auth/logout`                       | Tous les rôles                      | Détruit la session (`200`)                                                                                                                                                   |
| GET     | `/api/auth/me`                           | Utilisateur, éditeur, admin         | Renvoie l'identité de session (`200`), ou `401` pour un invité                                                                                                               |
| GET     | `/api/cart`                              | Utilisateur, éditeur, admin         | Renvoie le panier courant et son total calculé avec les prix actuels (`200`), ou `401` pour un invité                                                                        |
| POST    | `/api/cart/items`                        | Utilisateur, éditeur, admin         | Corps `{ "productId": 1, "quantity": 2 }`; ajoute au panier, limité au stock disponible (`200`)                                                                              |
| PATCH   | `/api/cart/items/:productId`             | Utilisateur, éditeur, admin         | Corps `{ "quantity": 2 }`; remplace la quantité si elle est en stock (`200`)                                                                                                 |
| DELETE  | `/api/cart/items/:productId`             | Utilisateur, éditeur, admin         | Retire le produit du panier (`200`)                                                                                                                                          |
| GET     | `/api/products`                          | Invité, utilisateur, éditeur, admin | Liste les produits (`200`)                                                                                                                                                   |
| GET     | `/api/products/:productId`               | Invité, utilisateur, éditeur, admin | Renvoie un produit (`200`) ou `404`                                                                                                                                          |
| POST    | `/api/products`                          | Admin                               | Crée un produit; corps `{ "name", "description", "category_id", "unit_price", "stock", "image_url" }` (`201`)                                                                |
| PATCH   | `/api/products/:productId`               | Admin                               | Modifie les champs fournis; changement de prix ajouté à l'historique (`200`)                                                                                                 |
| DELETE  | `/api/products/:productId`               | Admin                               | Supprime un produit (`200`), ou `409` s'il est lié à une transaction                                                                                                         |
| GET     | `/api/categories`                        | Invité, utilisateur, éditeur, admin | Liste les catégories (`200`)                                                                                                                                                 |
| POST    | `/api/admin/categories`                  | Admin                               | Crée une catégorie; corps `{ "name": "..." }` (`201`)                                                                                                                        |
| PATCH   | `/api/admin/categories/:categoryId`      | Admin                               | Renomme une catégorie; corps `{ "name": "..." }` (`200`)                                                                                                                     |
| DELETE  | `/api/admin/categories/:categoryId`      | Admin                               | Supprime une catégorie (`200`), ou `409` si des produits l'utilisent                                                                                                         |
| GET     | `/api/events`                            | Invité, utilisateur, éditeur, admin | Liste les événements par date (`200`)                                                                                                                                        |
| POST    | `/api/events`                            | Admin                               | Crée un événement; corps `{ "title", "type", "date" }` (`201`)                                                                                                               |
| PATCH   | `/api/events/:eventId`                   | Admin                               | Modifie les champs fournis (`200`)                                                                                                                                           |
| DELETE  | `/api/events/:eventId`                   | Admin                               | Supprime un événement (`200`), ou `409` si des notes de quart le référencent                                                                                                 |
| GET     | `/api/decrees`                           | Invité, utilisateur, éditeur, admin | Liste les décrets (`200`)                                                                                                                                                    |
| GET     | `/api/decrees/:decreeId`                 | Invité, utilisateur, éditeur, admin | Renvoie un décret (`200`) ou `404`                                                                                                                                           |
| PUT     | `/api/decrees`                           | Éditeur, admin                      | Crée un décret; corps `{ "title", "description", "expiration" }` (`201`)                                                                                                     |
| PATCH   | `/api/decrees/:decreeId`                 | Éditeur, admin                      | Ouvre ou ferme un décret; corps `{ "open": true }` (`200`)                                                                                                                   |
| GET     | `/api/admin/transactions`                | Admin                               | Liste les transactions; `limit` (1–100, défaut 50) et `offset` (défaut 0) (`200`)                                                                                            |
| GET     | `/api/admin/transactions/:transactionId` | Admin                               | Renvoie le détail d'une transaction (`200`) ou `404`                                                                                                                         |
| GET     | `/api/admin/promo-codes`                 | Admin                               | Liste les codes promotionnels (`200`)                                                                                                                                        |
| POST    | `/api/admin/promo-codes`                 | Admin                               | Crée un code; corps `{ "code", "discount", "expiration" }` (`201`)                                                                                                           |
| PATCH   | `/api/admin/promo-codes/:promoCodeId`    | Admin                               | Modifie un code ou le désactive avec `active: false` (`200`)                                                                                                                 |
| GET     | `/api/admin/users`                       | Admin                               | Liste les utilisateurs; filtres `role`, `limit` (1–100, défaut 50) et `offset` (défaut 0) (`200`)                                                                            |
| GET     | `/api/admin/users/:userId`               | Admin                               | Renvoie un utilisateur sans son mot de passe (`200`) ou `404`                                                                                                                |
| POST    | `/api/admin/users`                       | Admin                               | Crée un utilisateur; corps `{ "username", "email", "password", "role?", "wallet?" }` (`201`)                                                                                 |
| PATCH   | `/api/admin/users/:userId`               | Admin                               | Modifie les champs fournis; un mot de passe fourni est haché (`200`)                                                                                                         |
| DELETE  | `/api/admin/users/:userId`               | Admin                               | Supprime un utilisateur (`200`); soi-même ou le dernier admin : `409`; utilisateur référencé : `409`                                                                         |
| GET     | `/api/messages`                          | Éditeur, admin                      | Liste les messages du plus récent au plus ancien (`200`)                                                                                                                     |
| POST    | `/api/messages`                          | Éditeur, admin                      | Corps `{ "content": "...", "receiverId": 12 }`; `receiverId` est facultatif ou `null` pour une diffusion; expéditeur depuis la session (`201`), destinataire inconnu : `404` |
| GET     | `/api/logs`                              | Invité, utilisateur, éditeur, admin | Liste tous les logs, sans filtrer sur `public` et sans renvoyer ce champ (`200`)                                                                                             |
| GET     | `/api/test/protected`                    | Utilisateur, éditeur, admin         | `200` — accès confirmé; invité : `401` JSON                                                                                                                                  |
| POST    | `/api/test/validation`                   | Invité, utilisateur, éditeur, admin | Corps `{ "username": "..." }`; `200` avec les données validées ou `400` avec le champ fautif                                                                                 |

Les routes documentées sont enregistrées dans `src/routers/API.ts`. Les
produits nécessitent une catégorie; les catégories se consultent publiquement
et leur gestion est réservée à l'admin. Les créations et suppressions sont
refusées en cas de conflit avec des données liées. Les réponses utilisateur
n'incluent jamais le mot de passe.

Pour créer un message, le client ne peut pas choisir l'expéditeur : celui-ci est
déterminé par la session.

L'invité n'est pas enregistré en base : c'est une requête sans utilisateur dans
la session. Les routes authentifiées lisent `req.session.user` (`id` et rôle).
L'inscription ouvre automatiquement une session; la connexion renouvelle aussi
l'identifiant de session. Le mot de passe n'est jamais inclus dans les réponses.

Le panier est enregistré en base par utilisateur. Les lignes ne conservent pas
de prix : chaque lecture recalcule les sous-totaux et le total à partir du prix
actuel des produits. Les mutations refusent une quantité supérieure au stock.

Les sessions sont stockées dans PostgreSQL. Le cookie de session est `HttpOnly`,
`SameSite=Lax`, et marqué `Secure` en production. La clé `SESSION_SECRET` est
obligatoire.
