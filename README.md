# GeoMeet

GeoMeet est une application web moderne de partage temporaire de localisation en temps reel entre deux utilisateurs.

## Installation

1. Installer les dependances :

```bash
npm install
```

2. Creer la base MySQL :

```bash
mysql -u root -p < database/schema.sql
```

3. Copier l'environnement :

```bash
cp .env.example .env
```

4. Modifier `.env` avec vos identifiants MySQL, puis lancer le backend :

```bash
npm run dev
```

L'API est disponible sur `http://localhost:5900` (health : `/health`, docs : `/api/docs`).

## Frontend (React + Vite)

Le client React est un projet séparé dans `frontend/` :

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Le client Vite est servi sur `http://localhost:5173` et appelle l'API via `VITE_API_URL`
(par défaut `http://localhost:5900/api`) et Socket.IO via `VITE_SOCKET_URL`.

## Déploiement

- **Backend (Render)** : définir `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`,
  `JWT_SECRET` (obligatoire en production), `DB_SSL_CA` (contenu PEM de `ca.pem`),
  `FRONTEND_URL` (URL Vercel) et `NODE_ENV=production`.
- **Frontend (Vercel)** : définir `VITE_API_URL` (ex : `https://xxx.onrender.com/api`) et
  `VITE_SOCKET_URL` (ex : `https://xxx.onrender.com`), puis redéployer. Le fichier
  `frontend/vercel.json` gère le routage SPA.

## Fonctionnalites

- Inscription et connexion avec JWT.
- Recherche d'utilisateurs.
- Demandes de rencontre avec acceptation/refus.
- Sessions de rencontre actives.
- Partage de localisation en temps reel avec Socket.IO.
- Carte Leaflet affichant les deux positions, distance et itineraire OSRM.
- Tableau de bord responsive avec demandes, sessions et utilisateurs en ligne.
