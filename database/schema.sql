-- ============================================================
-- GeoMeet - initialisation PostgreSQL
-- ------------------------------------------------------------
-- La source de vérité du schéma est le dossier database/migrations,
-- appliqué par le système de migrations versionnées :
--
--     npm run db:migrate
--
-- Le backend applique aussi les migrations automatiquement au démarrage
-- (sauf AUTO_MIGRATE=false).
--
-- Ce fichier permet une initialisation manuelle via psql :
--     psql "$DATABASE_URL" -f database/schema.sql
-- ============================================================

\ir migrations/001_initial_schema.sql
\ir migrations/002_securite_lot1.sql
