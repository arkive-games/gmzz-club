package server

import (
	"context"
	"encoding/json"
	"strconv"

	"github.com/jackc/pgx/v5"
)

// Old clients permitted grade 0 and multiple carried relics of one category.
// Keep the first carried item per category and map legacy grade 0 to grade 1.
func migrateRelicRules(ctx context.Context, tx pgx.Tx) error {
	var applied bool
	if err := tx.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM schema_version WHERE version=2)").Scan(&applied); err != nil || applied {
		return err
	}
	groups := map[string]int{}
	for _, relic := range catalog.Relics {
		groups[strconv.Itoa(relic.ID)] = relic.GroupID
	}
	groupJSON, _ := json.Marshal(groups)
	if _, err := tx.Exec(ctx, `
CREATE OR REPLACE FUNCTION pg_temp.club_relics(items jsonb, single_group boolean, groups jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
 SELECT coalesce(jsonb_agg(item ORDER BY ordinal), '[]'::jsonb)
 FROM (
  SELECT DISTINCT ON (CASE WHEN single_group THEN groups->>(entry->>'id') ELSE ordinal::text END)
   CASE WHEN entry->>'level'='0' THEN jsonb_set(entry,'{level}','1'::jsonb) ELSE entry END AS item, ordinal
  FROM jsonb_array_elements(coalesce(items,'[]'::jsonb)) WITH ORDINALITY AS e(entry,ordinal)
  ORDER BY CASE WHEN single_group THEN groups->>(entry->>'id') ELSE ordinal::text END, ordinal
 ) picked
$$`); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `
WITH normalized AS (
 SELECT id, profile || jsonb_build_object(
  'relics',pg_temp.club_relics(profile->'relics',false,$1),
  'default',(profile->'default') || jsonb_build_object('relics',pg_temp.club_relics(profile#>'{default,relics}',true,$1))
 ) AS profile FROM characters
)
UPDATE characters c SET profile=n.profile FROM normalized n WHERE c.id=n.id AND c.profile IS DISTINCT FROM n.profile`, groupJSON); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `
WITH normalized AS (
 SELECT event_id, character_id, config || jsonb_build_object('relics',pg_temp.club_relics(config->'relics',true,$1)) AS config FROM slots
), changed AS (
 UPDATE slots s SET config=n.config FROM normalized n WHERE s.event_id=n.event_id AND s.character_id=n.character_id
 AND s.config IS DISTINCT FROM n.config RETURNING s.event_id
)
UPDATE events SET revision=revision+1 WHERE id IN(SELECT event_id FROM changed)`, groupJSON); err != nil {
		return err
	}
	_, err := tx.Exec(ctx, "INSERT INTO schema_version VALUES(2)")
	return err
}
