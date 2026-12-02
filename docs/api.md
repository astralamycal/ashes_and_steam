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
401 (invité/non authentifié), 403 (rôle insuffisant), 404 (route API inconnue),
409 (conflit de compte) et 500 (erreur interne; aucun détail interne n'est exposé).

| Méthode | Adresse                | Rôles autorisés                     | Réponse                                                                                                                      |
| ------- | ---------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| GET     | `/api/health`          | Invité, utilisateur, éditeur, admin | `200` — `{ "data": { "status": "ok" } }`                                                                                     |
| POST    | `/api/auth/register`   | Invité                              | Corps `{ "username": "...", "email": "...", "password": "..." }`; crée un compte et ouvre une session (`201`)                |
| POST    | `/api/auth/login`      | Invité                              | Corps `{ "email": "...", "password": "..." }`; ouvre une session (`200`) ou renvoie `401` si les identifiants sont invalides |
| POST    | `/api/auth/logout`     | Tous les rôles                      | Détruit la session (`200`)                                                                                                   |
| GET     | `/api/auth/me`         | Utilisateur, éditeur, admin         | Renvoie l'identité de session (`200`), ou `401` pour un invité                                                               |
| GET     | `/api/test/protected`  | Utilisateur, éditeur, admin         | `200` — accès confirmé; invité : `401` JSON                                                                                  |
| POST    | `/api/test/validation` | Invité, utilisateur, éditeur, admin | Corps `{ "username": "..." }`; `200` avec les données validées ou `400` avec le champ fautif                                 |

L'invité n'est pas enregistré en base : c'est une requête sans utilisateur dans
la session. Les routes authentifiées lisent `req.session.user` (`id` et rôle).
L'inscription ouvre automatiquement une session; la connexion renouvelle aussi
l'identifiant de session. Le mot de passe n'est jamais inclus dans les réponses.

Les sessions sont stockées dans PostgreSQL. Le cookie de session est `HttpOnly`,
`SameSite=Lax`, et marqué `Secure` en production. La clé `SESSION_SECRET` est
obligatoire.
