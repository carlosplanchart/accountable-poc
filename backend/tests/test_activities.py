from backend.tests.conftest import day, fields_with_errors


def test_required_fields(api):
    assert fields_with_errors(api.post("/activities", {}, 422)) == {"type", "description", "occurred_at"}
    body = {"type": "note", "description": "Hi", "occurred_at": f"{day(0)}T09:00"}
    assert fields_with_errors(api.post("/activities", body, 422)) == {"contact_id"}
    jane = api.contact(api.organization())
    blank = {**body, "contact_id": jane["id"], "description": " "}
    assert fields_with_errors(api.post("/activities", blank, 422)) == {"description"}
    assert fields_with_errors(api.post("/activities", {**body, "deal_id": 99}, 422)) == {"deal_id"}


def test_edit_and_delete(api):
    acme = api.organization()
    jane, deal = api.contact(acme), api.deal(acme)
    made = api.activity(jane)
    path = f"/activities/{made['id']}"
    body = {"type": "call", "deal_id": deal["id"], "description": "Rang", "occurred_at": f"{day(-3)}T08:30"}
    saved = api.put(path, body)
    assert (saved["type"], saved["contact_id"], saved["deal_name"]) == ("call", None, "Acme renewal")
    assert saved["occurred_at"] == f"{day(-3)}T08:30:00"
    api.delete(path, 204)
    api.delete(path, 404)
    assert api.get(f"/deals/{deal['id']}/timeline") == []


def test_mark_done_and_follow_up_state(api):
    jane = api.contact(api.organization())
    states = {offset: api.activity(jane, follow_up_date=day(offset))["follow_up_state"] for offset in (-1, 0, 30)}
    assert states == {-1: "overdue", 0: "due", 30: "due"}
    made = api.activity(jane, follow_up_date=day(-1))
    path = f"/activities/{made['id']}/done"
    assert api.patch(path, {"done": True})["follow_up_state"] == "done"
    assert api.patch(path, {"done": False})["follow_up_state"] == "overdue"
    plain = api.activity(jane)
    assert plain["follow_up_state"] is None
    api.patch(f"/activities/{plain['id']}/done", {"done": True}, 400)


def test_stage_changes_cannot_be_created_edited_or_deleted(api):
    deal = api.deal(api.organization())
    api.edit_deal(deal, stage="won")
    [entry] = api.get(f"/deals/{deal['id']}/timeline")
    path = f"/activities/{entry['id']}"
    note = {"type": "note", "deal_id": deal["id"], "description": "Hi", "occurred_at": f"{day(0)}T09:00"}
    api.post("/activities", {**note, "type": "stage_change"}, 400)
    api.put(path, note, 400)
    api.delete(path, 400)
    api.patch(f"{path}/done", {"done": True}, 400)
    mine = api.activity(deal=deal)
    api.put(f"/activities/{mine['id']}", {**note, "type": "stage_change"}, 400)
    assert api.get(f"/deals/{deal['id']}/timeline")[0] == entry
