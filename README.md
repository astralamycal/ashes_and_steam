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

## Démarrage avec Docker (`init.sh`)

Pour lancer toute l'application avec Docker, utilisez le script depuis la racine du dépôt. Il crée le fichier `.env` si nécessaire, démarre PostgreSQL, applique les migrations, lance le backend et le frontend, puis charge les données de développement.

Prérequis : Docker avec le plugin Compose (`docker compose`) et OpenSSL. Lancez :

```bash
cd ashes_and_steam
chmod +x init.sh   # seulement si ./init.sh indique « Permission denied »
./init.sh
```

À la première exécution, le script copie `.env.example`, génère les secrets locaux de session, de 2FA et du seed, puis demande interactivement les paramètres PostgreSQL, le port et l'adresse publique de l'application. Les champs PostgreSQL peuvent garder leurs valeurs proposées pour un environnement local.

Il propose aussi de configurer Stripe et SMTP. Ces services sont facultatifs : laissez les valeurs vides si vous ne les utilisez pas. Pour les paiements de test, saisissez une clé Stripe de test (`sk_test_…`) et le secret de signature du webhook (`whsec_…`). Les secrets sont saisis sans être affichés. Appuyez sur Entrée pour conserver la valeur existante; saisissez `-` pour effacer une valeur facultative.

Le script conserve un `.env` déjà présent. Si le volume PostgreSQL existe déjà, il ne demande pas de changer ses identifiants, car ils doivent correspondre à ceux utilisés lors de l'initialisation de cette base. Si le volume existe mais que `.env` a été perdu, le script s'arrête : restaurez l'ancien fichier `.env` pour éviter de perdre l'accès à la base.

Une fois le script terminé, ouvrez [http://localhost:8080](http://localhost:8080). Le seed crée les trois comptes de test listés ci-dessus; leur mot de passe est la valeur `SEED_PASSWORD` dans `.env`.

Pour afficher les journaux ou arrêter les conteneurs, utilisez les commandes Docker Compose affichées à la fin de `init.sh`. Pour relancer la configuration après avoir modifié `.env`, exécutez de nouveau `./init.sh`.

### Windows

Installez et démarrez Docker Desktop avec le moteur Linux et Compose, puis ouvrez PowerShell dans le dossier du dépôt et lancez :

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

Vous pouvez aussi lancer `install.bat` depuis l'Explorateur de fichiers ou un terminal. Le script crée `.env`, démarre les conteneurs et charge les données de développement comme `init.sh`. L'installation ne nécessite pas Node.js ni OpenSSL sur Windows; Docker Desktop doit être en cours d'exécution.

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
