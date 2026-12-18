-- ============================================================
-- GeoMeet - Migration 002 : sécurité du lot 1
-- Idempotente. Le lanceur exécute ce fichier dans une transaction.
-- ============================================================

-- 1) Terminer les sessions actives en double : pour chaque paire
--    d'utilisateurs, seule la session active la plus récente (id le plus
--    grand) est conservée.
WITH ranked_active_sessions AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY LEAST(user1_id, user2_id), GREATEST(user1_id, user2_id)
      ORDER BY id DESC
    ) AS position
  FROM meeting_sessions
  WHERE is_active
)
UPDATE meeting_sessions AS ms
SET is_active = FALSE,
    ended_at = now()
FROM ranked_active_sessions AS ranked
WHERE ms.id = ranked.id
  AND ranked.position > 1;

-- 2) Une seule session active par paire d'utilisateurs (filet de sécurité
--    au niveau de la base, en complément de l'acceptation transactionnelle).
CREATE UNIQUE INDEX IF NOT EXISTS uniq_active_session_pair
  ON meeting_sessions (LEAST(user1_id, user2_id), GREATEST(user1_id, user2_id))
  WHERE is_active;

-- 3) Supprimer les positions orphelines : aucun participant n'a de session
--    active, ces positions ne doivent plus être conservées.
DELETE FROM locations AS l
WHERE NOT EXISTS (
  SELECT 1
  FROM meeting_sessions AS ms
  WHERE ms.is_active
    AND (ms.user1_id = l.user_id OR ms.user2_id = l.user_id)
);

-- 4) Effacer les URL de photos existantes (les photos seront téléversées
--    dans un lot ultérieur ; aucune URL externe n'est conservée).
UPDATE users
SET photo = NULL
WHERE photo IS NOT NULL;
