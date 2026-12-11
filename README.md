# Ashes and Steam

Application web fullstack pour la zone franche de **Cendres et Vapeur**, développée en **Node.js**, **React** et **PostgreSQL** via **Prisma**.

## Livrables

- Ce repository avec instructions: https://github.com/astralamycal/ashes_and_steam
- Maquette Figma: http://figma.com/design/9kFLQzKZyjeMLdTNLZqldE/Ashes-n--Steam?node-id=265-2812
- Lien du Trello: https://trello.com/b/6UutLkVZ/ashes-and-steam

## Installation

### Préréquis

- Node 24
- Avoir un compte [Stripe](https://stripe.com) 
- Stripe dans le terminal

### Installation en local:

```
git clone https://github.com/astralamycal/ashes_and_steam
cd ashes_and_steam
```

**Préparation stripe**

Préréquis: Avoir un compte [Stripe](https://stripe.com) et Stripe installé dans le terminal
  
```shell
stripe login
stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired,payment_intent.succeeded,payment_intent.payment_failed --forward-to localhost:8080/api/stripe/webhook
```
Puis:

**Pour Windows**

```shell
./install.ps1
```

**Pour Linux**

```bash
chmod u+x init.sh
init.sh
```

**Lien du site: http://localhost:8080**

## Architecture et rôle des dossiers

### Racine du projet

- **`server.ts`** : point d'entrée du serveur backend, Express, sessions, routes HTTP et WebSocket.
- **`docs/db-schema.md`** : documentation de la base de données PostgreSQL et diagramme relationnel.
- **`rules.md`** : règles de développement de l'équipe (bonnes pratiques, sécurité/RGPD, clean code, conventions de commits).

### Code source (`src/`)

- **`src/routers/`** : définition des endpoints de l'API (et des événements temps réel). Les routes restent fines : elles appliquent les middlewares d'authentification, de droits et de validation, puis délèguent au contrôleur.
- **`src/controllers/`** : gestion des requêtes et réponses HTTP. Récupère les données validées de la requête (`req`), appelle le service métier correspondant et renvoie la réponse JSON avec le bon code HTTP (`200`, `201`, `401`, `403`, `404`, `500`...).
- **`src/services/`** : cœur de la logique métier et des règles du domaine (gestion des rôles, authentification/2FA, calcul des prix et remises, achats/transactions, votes sur les décrets, notes de quart, fluctuation de la bourse du cuivre, simulation de toxicité, messagerie/logs).
- **`src/shared/`** : schémas Zod, DTO et types partagés entre le backend et le frontend.
- **`src/middlewares/`** : authentification, rôles, validation des requêtes et gestion centralisée des erreurs.
- **`src/utils/`** : fonctions utilitaires génériques et réutilisables.
- **`src/views/`** : interface utilisateur frontend en React :
    - **`src/views/pages/`** : pages principales de l'application (vitrine, panier/facture, calendrier de rotation, dashboard admin, télégraphe de l'ombre, contact, journal des survivants).
    - **`src/views/assets/`** : fichiers statiques de l'interface (styles CSS 3, icônes SVG, polices, médias).
    - **`src/views/components/`** : composants React réutilisables.

## Rôle de l'équipe

| Membre  | Rôles                      |
| ------- | -------------------------- |
| Nathan  | Tech Lead Front et renfort |
| Amy     | Tech Lead Back et renfort  |
| Maxime  | Front et mise en prod      |
| Emery   | Maquette, Front (CSS)      |
| Maëva   | Maquette, Front            |
| Esteban | BDD, Back assist           |
| Robin   | Back Main                  |
| Gabriel | Back assist et testeur     |

## Validation par l'équipe

Merci à chacun de relire et valider cette structure avant le début des développements :

- [ ] `@astralamycal`
- [ ] `@nihiloow`
- [ ] `@maximemlly`