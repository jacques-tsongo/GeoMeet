# AGENTS.md

## Règles permanentes

**R1 — Aucun fichier de test dans le projet.**
Les scripts d'essai vivent uniquement dans le dossier temporaire du système
(`os.tmpdir()`), jamais dans le dépôt. Les installer dans ce dossier temporaire,
puis supprimer le dossier après les essais. Le projet ne doit contenir aucun
`*.test.*`, `*.spec.*`, ni dossier `tests/` ou `__tests__/`.

**R2 — Protéger la base de données.**
La base de `.env` (`DATABASE_URL`) peut être la production Render : ne jamais
lancer de test ni de migration contre elle. Utiliser une base séparée fournie
dans `TEST_DATABASE_URL`. Refuser d'exécuter un essai si cette variable est
absente ou identique à `DATABASE_URL`.

**R3 — Console propre.**
Ne jamais ajouter de `console.log` ni de message qui s'affiche en fonctionnement
normal. Les protections échouent ou ignorent sans bruit.

**R4 — Honnêteté.**
Pour chaque correction, distinguer explicitement ce qui est **exécuté et prouvé
avec la sortie réelle** de ce qui reste **non vérifié** (rendu visuel, GPS réel,
téléphone). Ne jamais affirmer que cela fonctionne sans preuve.

**R5 — Secrets.**
Ne jamais afficher le contenu de `.env`. N'écrire aucun secret dans un fichier
versionné.

**R6 — Structure de la base.**
`database/geomeet.sql` contient toute la structure PostgreSQL (tables, index,
contraintes, triggers, après les migrations), sans aucune donnée utilisateur. Il
doit rester importable tel quel sur une base vide (`psql -f database/geomeet.sql`).
Le mettre à jour à chaque modification de structure, en même temps que les
migrations.
