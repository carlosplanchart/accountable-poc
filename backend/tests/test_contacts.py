import pytest

from backend.tests.conftest import fields_with_errors


def test_create_read_update_delete(api):
    acme = api.organization()
    jane = api.contact(acme, email="jane@acme.example", phone="123", job_title="CEO")
    assert jane["status"] == "lead"
    path = f"/contacts/{jane['id']}"
    body = {"name": "Jane Jones", "organization_id": acme["id"], "status": "customer"}
    api.put(path, body)
    saved = api.get(path)
    assert (saved["name"], saved["status"], saved["email"]) == ("Jane Jones", "customer", None)
    assert saved["organization_name"] == "Acme Ltd"
    api.delete(path, 204)
    api.get(path, 404)


def test_name_and_organization_are_required(api):
    assert fields_with_errors(api.post("/contacts", {}, 422)) == {"name", "organization_id"}
    unknown = {"name": "Jane", "organization_id": 99}
    assert fields_with_errors(api.post("/contacts", unknown, 422)) == {"organization_id"}


@pytest.mark.parametrize("email", ["jane", "jane@acme", "@acme.com", "a b@acme.com", "jane@.com", "a@b@c.d"])
def test_bad_email_is_refused(api, email):
    acme = api.organization()
    body = {"name": "Jane", "organization_id": acme["id"], "email": email}
    assert fields_with_errors(api.post("/contacts", body, 422)) == {"email"}


@pytest.mark.parametrize("email", ["", "  ", None, "jane@acme.com", "j.s+x@mail.acme.co.uk"])
def test_good_or_blank_email_is_allowed(api, email):
    saved = api.contact(api.organization(), email=email)
    assert saved["email"] == ((email or "").strip() or None)


def test_status_filter(api):
    acme = api.organization()
    for name, status in [("A", "lead"), ("B", "qualified"), ("C", "customer"), ("D", "lead")]:
        api.contact(acme, name, status=status)
    assert [c["name"] for c in api.get("/contacts")] == ["A", "B", "C", "D"]
    client = api.client
    found = client.get("/api/contacts", params={"status": "lead"}).json()
    assert [c["name"] for c in found] == ["A", "D"]
    assert client.get("/api/contacts", params={"status": "friend"}).status_code == 422


def test_page_has_the_deals_where_they_are_main_contact(api):
    acme = api.organization()
    jane = api.contact(acme)
    api.deal(acme, "Hers", main_contact_id=jane["id"])
    api.deal(acme, "Nobody's")
    assert [d["name"] for d in api.get(f"/contacts/{jane['id']}")["deals"]] == ["Hers"]


def test_delete_keeps_deals_and_what_is_on_them(api, count):
    acme = api.organization()
    jane = api.contact(acme)
    deals = [api.deal(acme, n, main_contact_id=jane["id"]) for n in ("One", "Two")]
    api.activity(jane)
    api.activity(jane)
    both = api.activity(jane, deals[0])
    api.activity(deal=deals[0])

    path = f"/contacts/{jane['id']}"
    assert api.get(f"{path}/delete-impact") == {"activities": 2, "deals_unlinked": 2}
    before = count()
    api.delete(path)
    assert before.activities - count().activities == 2
    assert [d["main_contact_id"] for d in api.get("/deals")] == [None, None]
    kept = {a["id"]: a for a in api.get(f"/deals/{deals[0]['id']}/timeline")}
    assert len(kept) == 2
    assert kept[both["id"]]["contact_id"] is None


def test_timeline_includes_their_deals_newest_first(api):
    acme = api.organization()
    jane, sam = api.contact(acme), api.contact(acme, "Sam")
    hers = api.deal(acme, "Hers", main_contact_id=jane["id"])
    his = api.deal(acme, "His", main_contact_id=sam["id"])
    api.activity(jane, days=-5, description="oldest")
    api.activity(deal=hers, days=-3, description="on her deal")
    api.activity(jane, hers, days=-2, description="on both")
    api.activity(jane, days=-1, description="newer")
    api.activity(deal=his, description="not hers")
    api.patch(f"/deals/{hers['id']}/move", {"stage": "won", "index": 0})

    path = f"/contacts/{jane['id']}/timeline"
    assert [a["description"] for a in api.get(path)] == [
        "Moved from New to Won",
        "newer",
        "on both",
        "on her deal",
        "oldest",
    ]
    # The deal's activities follow the main contact it has now.
    api.edit_deal(hers, stage="won", main_contact_id=sam["id"])
    assert [a["description"] for a in api.get(path)] == ["newer", "on both", "oldest"]


def test_main_contact_cannot_move_to_another_organization(api):
    acme, other = api.organization(), api.organization("Other")
    jane = api.contact(acme)
    deal = api.deal(acme, main_contact_id=jane["id"])
    body = {"name": "Jane", "organization_id": other["id"]}
    path = f"/contacts/{jane['id']}"
    assert fields_with_errors(api.put(path, body, 422)) == {"organization_id"}
    api.edit_deal(deal, main_contact_id=None)
    assert api.put(path, body)["organization_id"] == other["id"]
