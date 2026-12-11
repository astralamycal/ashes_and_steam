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

Le backend est découpé par couche, puis par domaine métier. Les mêmes domaines se retrouvent dans chaque couche : `auth` (inscription, connexion, 2FA), `account` (profil, export RGPD, suppression du compte), `catalog` (articles, likes, catégories), `economy` (cours du cuivre, variation des prix, alerte rouge), `checkout` (panier, codes promo, achats, Stripe), `admin` (gestion des habitants et des commandes) et `colony` (événements, notes, décrets, votes, messages, journal, qualité de l'air, contact).

- **`src/routers/`** : `API.ts` crée les contrôleurs et branche les routes ; `routes/<domaine>.routes.ts` déclare les endpoints d'un domaine. Les routes restent fines : authentification, droits, validation, puis délégation au contrôleur.
- **`src/controllers/<domaine>/`** : gestion des requêtes et réponses HTTP. Récupère les données validées (`req`), appelle le service et renvoie la réponse JSON avec le bon code HTTP. `requestHelpers.ts` regroupe la lecture des paramètres commune à tous les contrôleurs.
- **`src/services/<domaine>/`** : logique métier et règles du domaine. Les types et contrats volumineux d'un service vivent à côté de lui (`*.types.ts`) ; `mailer/` envoie les e-mails, `ws/` gère les connexions WebSocket.
- **`src/mappers/`** : conversion des données de la base en DTO, un fichier par domaine (`<domaine>.mapper.ts`).
- **`src/shared/`** : schémas Zod et DTO partagés entre le backend et le frontend.
- **`src/middlewares/`** : authentification, rôles, validation des requêtes, limitation de débit et gestion centralisée des erreurs.
- **`src/utils/`** : client Prisma, traduction des erreurs Prisma, hachage des mots de passe, masquage des adresses e-mail.
- **`prisma/seed.ts`** : données de démonstration ; les données sont dans `prisma/seed/data/` et chaque étape dans `prisma/seed/steps/`.
- **`src/views/`** : interface utilisateur frontend en React. `App.tsx` déclare les routes, `main.tsx` monte l'application.
    - **`src/views/pages/<domaine>/`** : une page par route, rangée par domaine : `auth` (connexion, inscription, 2FA), `shop` (comptoir, article, panier, paiement, facture), `account` (profil, achats), `colony` (calendrier, notes, votes, télégraphe, journal, qualité de l'air), `admin` et `editor`. Les morceaux qui ne servent qu'à une page (sous-composants, logique) sont rangés à côté d'elle. `ErrorPage`, `LegalPage` et `ContactPage` restent à la racine.
    - **`src/views/components/<groupe>/`** : composants React réutilisables : `ui` (boutons, champs, messages, pagination), `layout` (en-tête, menu, pied de page, contrôle des rôles), puis `auth`, `shop`, `calendar`, `admin` et `colony`.
    - **`src/views/api/`** : appels à l'API et types des réponses ; **`src/views/hooks/`** : hooks React (`useApi`, `useSocket`, mesures d'écran) ; **`src/views/utils/`** : fonctions pures (montants, dates, grille de cartes, erreurs de formulaire).
    - **`src/views/assets/`** : fichiers statiques de l'interface (styles CSS 3, icônes SVG, polices, médias).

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
