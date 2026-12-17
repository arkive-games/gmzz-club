package server

import (
	"encoding/json"
	"testing"
	"time"
)

func TestEventTimesAndStrategicTag(t *testing.T) {
	app := testApp(t)
	h := app.Handler()
	owner := registerClient(t, h, "eventowner")
	platform := registerClient(t, h, "eventplatform")
	if err := app.Promote(t.Context(), "eventplatform"); err != nil {
		t.Fatal(err)
	}
	club := stringField(platform.call("POST", "/clubs", map[string]string{"name": "Event timing", "ownerId": owner.id}, 200), "id")
	base := "/clubs/" + club
	start := time.Now().UTC().Truncate(time.Second).Add(48 * time.Hour)
	id := stringField(owner.call("POST", base+"/events", map[string]any{"title": "Default", "startsAt": start}, 200), "id")
	assertEvent := func(deadline, gather time.Time, strategic bool) {
		t.Helper()
		var events []struct {
			ID        string    `json:"id"`
			Deadline  time.Time `json:"deadline"`
			GatherAt  time.Time `json:"gather_at"`
			Strategic bool      `json:"strategic"`
		}
		if err := json.Unmarshal(owner.call("GET", base, nil, 200)["events"], &events); err != nil {
			t.Fatal(err)
		}
		for _, event := range events {
			if event.ID == id {
				if !event.Deadline.Equal(deadline) || !event.GatherAt.Equal(gather) || event.Strategic != strategic {
					t.Fatalf("unexpected event times or tag: %+v", event)
				}
				return
			}
		}
		t.Fatal("activity not returned")
	}
	assertEvent(start.Add(-4*time.Hour), start.Add(-30*time.Minute), false)

	deadline, gather := start.Add(-2*time.Hour), start.Add(-20*time.Minute)
	fields := map[string]any{"title": "终末猎杀（猎龙）", "startsAt": start, "deadline": deadline, "gatherAt": start.Add(time.Minute), "strategic": true, "teamCount": 3}
	owner.call("POST", base+"/events", fields, 400)
	fields["gatherAt"] = gather
	id = stringField(owner.call("POST", base+"/events", fields, 200), "id")
	assertEvent(deadline, gather, true)

	// Older editors may still submit an update without the two new fields.
	delete(fields, "gatherAt")
	delete(fields, "strategic")
	fields["startsAt"] = start.Add(time.Hour)
	owner.call("PUT", "/events/"+id, fields, 200)
	assertEvent(deadline, gather.Add(time.Hour), true)
}
