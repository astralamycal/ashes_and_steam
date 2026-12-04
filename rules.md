## Règles d'utilisation de l'IA :

### Responsabilité

1.  Ne rien commiter qu'on ne sait pas expliquer à l'oral.
2.  Relire tout le diff avant chaque commit.
3.  Commiter son travail sous son propre compte, pour pouvoir isoler ses lignes.

### Méthode avec l'IA

1.  Faire lire le code existant à l'IA avant toute proposition ou correction.
2.  Écrire les décisions avant de coder un nouveau module.
3.  Traiter un seul sous-chantier à la fois, validé avant le suivant.
4.  Avancer dans l'ordre : base de données, validation, service, route, interface.
5.  Demander les risques avant de coder, et exiger que l'IA signale ses incertitudes.
6.  Nettoyer le code avant d'ajouter une nouvelle fonctionnalité.
7.  Récupérer la dernière version avant de demander une modification. Ne coller un fichier complet que si personne d'autre ne l'a changé.

### Clean code

1.  DRY, KISS, YAGNI et SOLID, responsabilité unique en priorité. KISS et YAGNI freinent les abstractions inutiles.
2.  Noms explicites en anglais, camelCase, const par défaut, jamais var.
3.  Retours anticipés plutôt que else imbriqués, fonctions pures quand c'est possible.
4.  Fichiers sous 200 à 300 lignes.
5.  Routes fines : authentifier, valider, déléguer. La logique métier vit dans les services.
6.  Erreurs métier typées, traduites en réponses HTTP à un seul endroit.
7.  Aucun console.log de débogage, aucun emoji dans l'interface (icônes SVG).
8.  Même configuration ESLint et Prettier pour tous, posée au premier jour.
9.  Tests sur les règles sensibles : rôles, prix, remises, codes 2FA.

### Sécurité et RGPD, prototype compris

1.  Valider toute entrée côté serveur avec un schéma strict, par exemple Zod.
2.  Calculer côté serveur les prix, remises, rôles et statuts. Ne jamais croire le client.
3.  Vérifier les droits sur chaque route et chaque connexion WebSocket.
4.  Utiliser des requêtes paramétrées et échapper les contenus saisis (chat, notes, contact).
5.  Hacher les mots de passe. Faire expirer les codes 2FA, à usage unique et à essais limités.
6.  Mettre .env dans le .gitignore dès le premier commit et fournir un .env.example factice.
7.  Ne mettre aucun secret dans le front. Un secret poussé sur Git se révoque, l'effacer ne suffit pas.
8.  Ne jamais coller de secret, de .env ou de vraie donnée personnelle dans une IA. Tester avec des données fictives.
9.  Collecter le minimum de données et prévoir leur suppression.

### Anti « AI slop »

1.  Retirer les commentaires générés. Garder seulement ceux qui expliquent un pourquoi, comme une règle métier.
2.  Supprimer le code mort, les abstractions sans usage et les try/catch qui masquent les erreurs.
3.  Vérifier dans la documentation officielle toute fonction ou option inconnue.
4.  Avant d'installer un paquet suggéré, vérifier qu'il existe, qu'il est maintenu et que l'équipe l'accepte.
5.  Refuser les tests qui passent sans rien vérifier.
6.  Demander de petites modifications relisibles, jamais « fais tout le module ».

### Git, branches, commits et versions

1.  Documenter et maintenir dans le `README.md` : le nommage des branches, le principe d'une branche par carte, la relecture des pull requests par un autre membre, le format des commits et le versioning `Majeur.mineur.correctif` (SemVer).
2.  Créer une branche dédiée par carte/tâche en suivant le préfixe adapté : `feat/...`, `fix/...`, `chore/...`, `test/...` (ex. `feat/auth-2fa`, `fix/expired-2fa-check`).
3.  Ouvrir une pull request pour fusionner et faire relire le code par un autre membre de l'équipe avant merge, afin d'éviter les conflits et d'identifier clairement l'auteur de chaque contribution pour la soutenance.
4.  Suivre Conventional Commits en minuscules avec les types autorisés : `feat:`, `fix:`, `chore:`, `test:`, `docs:`.
5.  Garder une seule intention par commit et écrire un message précis :
    *   Exemple `feat:` : `feat: add two-factor code verification on login`
    *   Exemple `fix:` : `fix: reject expired 2FA code` (jamais `fix: bugs`)
6.  Appliquer le versioning `Majeur.mineur.correctif` : incrémenter `correctif` (patch) pour un `fix:`, `mineur` (minor) pour une nouvelle `feat:` rétrocompatible, et `Majeur` (major) lors d'une rupture de compatibilité.
7.  Poser un tag Git annoté à chaque jalon validé (ex. `git tag -a v0.1.0 -m "Jalon 1 : authentification"` puis `git push --tags`).