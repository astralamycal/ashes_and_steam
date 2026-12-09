# Ashes and Steam

Application web fullstack pour la zone franche de **Cendres et Vapeur**, développée en **Node.js**, **React** et **PostgreSQL** via **Prisma**.

## Livrables

- Ce repository avec instructions: https://github.com/astralamycal/ashes_and_steam
- Maquette Figma: http://figma.com/design/9kFLQzKZyjeMLdTNLZqldE/Ashes-n--Steam?node-id=265-2812
- Lien du Trello: https://trello.com/b/6UutLkVZ/ashes-and-steam

## Installation

### Préréquis

- Node 24
- Une instance PostgreSQL qui tourne déjà

### Installation en local:

```
git clone https://github.com/astralamycal/ashes_and_steam
cd ashes_and_steam
cp .env.example .env
npm install
```

Ouvrez le fichier .env et modifier les valeurs suivantes:

- PORT
- SESSION_SECRET
- SALT_ROUNDS
- SEED_PASSWORD
- TWO_FACTOR_HMAC_SECRET
- SMTP_USER
- SMTP_PASS
- SMTP_FROM
- STRIPE_SECRET_KEY

Initialisez ensuite le schéma et les données de développement depuis la racine du projet :

```bash
npx prisma migrate deploy --config prisma7.config.ts
npx prisma db seed --config prisma7.config.ts
```

Le seed utilise `DATABASE_URL` et `SEED_PASSWORD` depuis `.env`. Le mot de passe seed doit contenir au moins 12 caractères.

Ouvrez un premier terminal:

```
npm run devstart
```

Puis dans un autre terminal:

```
npm run dev
```

Addresses locales:

- Base de donnée Prisma: http://localhost:5432
- Back-end: http://localhost:3000
- Front-end: http://localhost:5173
- Server mail: http://localhost:587

## Comptes de test du seed et Stripe

Le seed crée uniquement des comptes fictifs, destinés au développement et aux tests. Les identifiants sont :

| Rôle   | Email                               |
| ------ | ----------------------------------- |
| User   | `user@seed.ashes-and-steam.local`   |
| Editor | `editor@seed.ashes-and-steam.local` |
| Admin  | `admin@seed.ashes-and-steam.local`  |

Les trois comptes utilisent le mot de passe défini par `SEED_PASSWORD` dans `.env` (au moins 12 caractères). La valeur est hachée avant d'être stockée en base; elle n'est pas inscrite ici.

**Carte test Stripe: utiliser les valeurs du .env: STRIPE_SECRET_KEY**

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

## Git, branches, relectures et versions

- Une branche dédiée est créée par tâche avec les préfixes `feat/`, `fix/`, `chore/` ou `test/`.
- Exemple : `feat/auth-2fa`, `fix/expired-2fa-check`.
- Les commits utilisent Conventional Commits en minuscules : `feat:`, `fix:`, `chore:`, `test:` ou `docs:`.
- Chaque commit garde une seule intention et utilise un message précis.
- Toute tâche est proposée par une pull request ouverte avant fusion.
- Une autre personne de l'équipe doit relire la pull request avant le merge.
- Les releases suivent SemVer `Majeur.mineur.correctif` : patch pour `fix:`, mineur pour une `feat:` rétrocompatible, majeur pour une rupture.
- Un tag Git annoté est posé sur chaque jalon validé.
