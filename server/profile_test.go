package server

import (
	"context"
	"encoding/json"
	"reflect"
	"testing"
)

func TestRelicCatalogAndLoadoutGroups(t *testing.T) {
	groups := map[int]int{}
	for _, relic := range catalog.Relics {
		groups[relic.GroupID]++
		if relic.Icon == "" {
			t.Fatalf("missing icon for %s", relic.Name)
		}
	}
	if !reflect.DeepEqual(groups, map[int]int{1: 6, 2: 6, 3: 6}) {
		t.Fatalf("unexpected relic categories: %v", groups)
	}
	loadout := Loadout{TalentID: 101, Relics: []Level{{2085001, 1}, {2085004, 2}, {2085006, 3}}}
	if err := validateLoadout(loadout, 1200001); err != nil {
		t.Fatal(err)
	}
	loadout.Relics = []Level{{2085001, 1}, {2085012, 3}}
	if validateLoadout(loadout, 1200001) == nil {
		t.Fatal("same-category relics must be rejected")
	}
}

func TestLegacyRelicMigration(t *testing.T) {
	app := testApp(t)
	c := registerClient(t, app.Handler(), "legacy_relics")
	id := c.character("旧封印物档案")
	ctx := context.Background()
	tx, err := app.db.Begin(ctx)
	if err != nil {
		t.Fatal(err)
	}
	defer tx.Rollback(ctx)
	legacy := `{"relics":[{"id":2085001,"level":0},{"id":2085012,"level":2},{"id":2085004,"level":3}],"puppets":[],"fellows":[],"default":{"talentId":101,"healing":"","relics":[{"id":2085001,"level":0},{"id":2085012,"level":2},{"id":2085004,"level":3}],"puppet":null,"fellow":null}}`
	if _, err = tx.Exec(ctx, "UPDATE characters SET profile=$2 WHERE id=$1", id, []byte(legacy)); err != nil {
		t.Fatal(err)
	}
	if _, err = tx.Exec(ctx, "DELETE FROM schema_version WHERE version=2"); err != nil {
		t.Fatal(err)
	}
	clubID, eventID := uid(), uid()
	if _, err = tx.Exec(ctx, "INSERT INTO clubs(id,name) VALUES($1,'legacy migration club')", clubID); err != nil {
		t.Fatal(err)
	}
	if _, err = tx.Exec(ctx, "INSERT INTO events(id,club_id,title,starts_at,deadline) VALUES($1,$2,'legacy lineup',now()+interval '2 hours',now()+interval '1 hour')", eventID, clubID); err != nil {
		t.Fatal(err)
	}
	if _, err = tx.Exec(ctx, "INSERT INTO slots(event_id,team,position,character_id,config) VALUES($1,1,0,$2,($3::jsonb->'default') || '{\"name\":\"历史名称\",\"score\":1000}'::jsonb)", eventID, id, []byte(legacy)); err != nil {
		t.Fatal(err)
	}
	if err = migrateRelicRules(ctx, tx); err != nil {
		t.Fatal(err)
	}
	var normalized []byte
	if err = tx.QueryRow(ctx, "SELECT profile FROM characters WHERE id=$1", id).Scan(&normalized); err != nil {
		t.Fatal(err)
	}
	var profile Profile
	if err = json.Unmarshal(normalized, &profile); err != nil {
		t.Fatal(err)
	}
	if len(profile.Relics) != 3 || profile.Relics[0].Level != 1 || !reflect.DeepEqual(profile.Default.Relics, []Level{{2085001, 1}, {2085004, 3}}) {
		t.Fatalf("invalid legacy migration: %+v", profile)
	}
	if err = migrateRelicRules(ctx, tx); err != nil {
		t.Fatalf("migration must be idempotent: %v", err)
	}
	var snapshot []byte
	var revision int
	if err = tx.QueryRow(ctx, "SELECT config,revision FROM slots JOIN events ON events.id=slots.event_id WHERE event_id=$1", eventID).Scan(&snapshot, &revision); err != nil {
		t.Fatal(err)
	}
	var result struct {
		Name   string  `json:"name"`
		Score  int     `json:"score"`
		Relics []Level `json:"relics"`
	}
	if err = json.Unmarshal(snapshot, &result); err != nil {
		t.Fatal(err)
	}
	if result.Name != "历史名称" || result.Score != 1000 || revision != 1 || !reflect.DeepEqual(result.Relics, profile.Default.Relics) {
		t.Fatalf("snapshot metadata/revision not preserved: %s (revision %d)", snapshot, revision)
	}
}

func TestCharacterLoadoutEditing(t *testing.T) {
	app := testApp(t)
	c := registerClient(t, app.Handler(), "loadout_editor")
	character := Character{Name: "治疗观众", ProfessionID: 1200002, Score: 12345, Profile: Profile{
		Relics: []Level{{2085001, 1}, {2085012, 3}}, Puppets: []Level{{100, 50}}, Fellows: []Level{{41000004, 0}},
		Default: Loadout{TalentID: 201, Healing: "yuxin", Relics: []Level{{2085001, 1}}, Puppet: &Level{100, 50}, Fellow: &Level{41000004, 0}},
	}}
	id := stringField(c.call("POST", "/characters", character, 200), "id")
	check := func(want Profile) {
		t.Helper()
		state := c.call("GET", "/state", nil, 200)
		var characters []struct {
			Profile Profile `json:"profile"`
		}
		if err := json.Unmarshal(state["characters"], &characters); err != nil {
			t.Fatal(err)
		}
		if len(characters) != 1 || !reflect.DeepEqual(characters[0].Profile, want) {
			t.Fatalf("loadout did not persist: %+v", characters)
		}
	}
	check(character.Profile)
	character.Profile.Fellows[0].Level = 6
	character.Profile.Default.Fellow.Level = 6
	c.call("PUT", "/characters/"+id, character, 400)
	character.Profile.Fellows[0].Level = 5
	character.Profile.Default.Fellow.Level = 5
	c.call("PUT", "/characters/"+id, character, 200)
	check(character.Profile)
	character.Profile.Relics[0].Level = 2
	c.call("PUT", "/characters/"+id, character, 400) // stale default grade is rejected
	character.Profile.Default.Relics[0].Level = 2
	character.Profile.Default.Healing = "other"
	c.call("PUT", "/characters/"+id, character, 200)
	check(character.Profile)
	character.Profile.Puppets = []Level{}
	c.call("PUT", "/characters/"+id, character, 400) // removed inventory must clear its default
	character.Profile.Default.Puppet = nil
	character.Profile.Default.TalentID = 202
	character.Profile.Default.Healing = ""
	c.call("PUT", "/characters/"+id, character, 200)
	check(character.Profile)
}
