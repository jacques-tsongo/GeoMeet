# GeoMeet

Application web de partage temporaire de localisation en temps reel entre deux utilisateurs.

- **Frontend** : React + Vite (hebergement Vercel)
- **Backend** : Node.js + Express + Socket.IO (hebergement Render)
- **Base de donnees** : PostgreSQL (Render), pilote `pg` (node-postgres)

> PostgreSQL est le seul SGBD utilise. MySQL a ete retire.

## Architecture

| Environnement | Frontend | Backend | Base de donnees |
| --- | --- | --- | --- |
| Local | Vite (`localhost:5173`) | Express (`localhost:5900`) | PostgreSQL Render via **External Database URL** + `sslmode=require` |
| Production | Vercel | Render | PostgreSQL Render via **Internal Database URL** (reseau prive) |

La connexion est pilotee par une seule variable : `DATABASE_URL`. Aucune URL ni
identifiant n'est ecrit dans le code.

## Installation (local)

```bash
# Backend
npm install

# Frontend
cd frontend
npm install
cd ..
```

### 1. Variables d'environnement

Copier les exemples et renseigner les vraies valeurs (ne jamais committer `.env`) :

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```

Dans `.env` (backend local) :

```dotenv
PORT=5900
JWT_SECRET=<secret long et aleatoire>
JWT_EXPIRES_IN=7d

# External Database URL Render + TLS obligatoire
DATABASE_URL=postgresql://geomeet_user:MOT_DE_PASSE@dpg-xxxxx-a.oregon-postgres.render.com/geomeet?sslmode=require

FRONTEND_URL=http://localhost:5173,https://geomeet-pi.vercel.app
NODE_ENV=development
```

Dans `frontend/.env` :

```dotenv
VITE_API_URL=http://localhost:5900/api
VITE_SOCKET_URL=http://localhost:5900
```

### 2. Initialiser le schema PostgreSQL

```bash
npm run db:migrate
```

Le backend applique aussi les migrations automatiquement au demarrage
(desactivable avec `AUTO_MIGRATE=false`).

### 3. Demarrer

```bash
npm run dev            # backend : http://localhost:5900
cd frontend && npm run dev   # frontend : http://localhost:5173
```

Health : `GET /health` - Documentation API : `GET /api/docs`.

## Deploiement

### Render (backend)

Variables d'environnement :

- `DATABASE_URL` = **Internal Database URL** Render (meme region, Oregon)
- `JWT_SECRET` = secret long et aleatoire
- `FRONTEND_URL` = `https://geomeet-pi.vercel.app`
- `NODE_ENV` = `production`
- `AUTO_MIGRATE` = `true` (optionnel, defaut)
- `PORT` est injecte automatiquement par Render

Build : `npm install` - Start : `npm start`.

### Vercel (frontend)

Variables d'environnement (Production, puis redeployer) :

- `VITE_API_URL` = `https://geomeet.onrender.com/api`
- `VITE_SOCKET_URL` = `https://geomeet.onrender.com`

Le routage SPA et les en-tetes `Cache-Control: no-store` sont geres par
`frontend/vercel.json`.

## Migrations et donnees

- Migrations versionnees : `database/migrations/` (appliquees dans l'ordre).
- Suivi : table `schema_migrations`.
- Import depuis l'ancienne base MySQL (export JSON) :
  voir `database/scripts/import-json.js` et placer les fichiers dans
  `database/backup/`.

## Fonctionnalites

- Inscription / connexion JWT, revocation a la deconnexion.
- Recherche d'utilisateurs.
- Demandes de rencontre (acceptation / refus).
- Sessions actives et partage de localisation temps reel (Socket.IO).
- Carte Leaflet : positions des deux participants, distance, itineraire OSRM.
- Tableau de bord responsive.
