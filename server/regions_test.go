package server

import (
	"encoding/json"
	"net/http/httptest"
	"net/url"
	"testing"
)

func TestRegionCreationAndOwners(t *testing.T) {
	app := testApp(t)
	h := app.Handler()
	admin := registerClient(t, h, "region_admin")
	other := registerClient(t, h, "region_owner")
	if err := app.Promote(t.Context(), "region_admin"); err != nil {
		t.Fatal(err)
	}
	if _, err := app.db.Exec(t.Context(), "UPDATE users SET display_name=$2 WHERE id=$1", other.id, "非凡会长"); err != nil {
		t.Fatal(err)
	}
	for _, query := range []string{"region_owner", "非"} {
		req := httptest.NewRequest("GET", "http://localhost/api/users?q="+url.QueryEscape(query), nil)
		req.AddCookie(admin.cookie)
		rec := httptest.NewRecorder()
		h.ServeHTTP(rec, req)
		var matches []struct {
			ID string `json:"id"`
		}
		if rec.Code != 200 || json.Unmarshal(rec.Body.Bytes(), &matches) != nil || len(matches) != 1 || matches[0].ID != other.id {
			t.Fatalf("user search by %q failed: %s", query, rec.Body.String())
		}
	}
	other.call("GET", "/users?q=region", nil, 403)
	input := map[string]any{"name": "灰雾俱乐部", "regionId": 1101, "ownerIds": []string{admin.id}}
	other.call("POST", "/clubs", input, 403)
	input["ownerIds"] = []string{}
	admin.call("POST", "/clubs", input, 400)
	input["ownerIds"] = []string{admin.id, other.id}
	admin.call("POST", "/clubs", input, 400)
	input["ownerIds"] = []string{admin.id}
	input["regionId"] = 99999
	admin.call("POST", "/clubs", input, 400)
	input["regionId"] = 1101
	club := stringField(admin.call("POST", "/clubs", input, 200), "id")
	admin.call("GET", "/clubs/"+club, nil, 200)
	input["name"] = "另一位会长"
	input["ownerIds"] = []string{other.id}
	second := stringField(admin.call("POST", "/clubs", input, 200), "id")
	admin.call("GET", "/clubs/"+second, nil, 403)
	other.call("GET", "/clubs/"+second, nil, 200)
	region := 1102
	character := Character{Name: "观众角色", RegionID: &region, ProfessionID: 1200002, Profile: Profile{Default: Loadout{TalentID: 201, Healing: "other"}}}
	id := stringField(other.call("POST", "/characters", character, 200), "id")
	character.RegionID = nil
	character.Name = "编辑后"
	other.call("PUT", "/characters/"+id, character, 200)
	state := other.call("GET", "/state", nil, 200)
	var chars []struct {
		RegionID int    `json:"region_id"`
		Name     string `json:"name"`
	}
	if err := json.Unmarshal(state["characters"], &chars); err != nil {
		t.Fatal(err)
	}
	if len(chars) != 1 || chars[0].RegionID != 1102 || chars[0].Name != "编辑后" {
		t.Fatalf("region must persist across edits: %v", chars)
	}
	region = 99999
	character.RegionID = &region
	other.call("POST", "/characters", character, 400)
	var clubs []struct {
		ID       string `json:"id"`
		RegionID int    `json:"region_id"`
	}
	if err := json.Unmarshal(state["clubs"], &clubs); err != nil {
		t.Fatal(err)
	}
	for _, c := range clubs {
		if c.RegionID != 1101 {
			t.Fatalf("club region not persisted: %v", c)
		}
	}
}
