import pytest

from backend.tests.conftest import day, fields_with_errors


def test_create_read_update_delete(api):
    made = api.organization("  Acme Ltd ", website="acme.example", industry="", notes="Hello")
    assert made["name"] == "Acme Ltd"
    assert made["industry"] is None
    path = f"/organizations/{made['id']}"
    api.put(path, {"name": "Acme Group", "industry": "Retail"})
    saved = api.get(path)
    assert (saved["name"], saved["industry"], saved["website"]) == ("Acme Group", "Retail", None)
    api.delete(path, 204)
    api.get(path, 404)
    assert api.get("/organizations") == []


@pytest.mark.parametrize("body", [{}, {"name": ""}, {"name": "   "}])
def test_name_is_required(api, body):
    assert fields_with_errors(api.post("/organizations", body, 422)) == {"name"}


def test_missing_organization_is_404(api):
    for call in (
        lambda: api.get("/organizations/99", 404),
        lambda: api.put("/organizations/99", {"name": "X"}, 404),
        lambda: api.delete("/organizations/99", 404),
        lambda: api.get("/organizations/99/delete-impact", 404),
    ):
        call()


def test_page_has_contacts_deals_and_figures(api):
    acme, other = api.organization(), api.organization("Other")
    api.contact(acme)
    api.contact(other, "Someone Else")
    api.deal(acme, "Won one", "won", 500)
    api.deal(acme, "Lost one", "lost", 70)
    api.deal(acme, "Open late", "proposal", 1000.50, close_date=day(-1))
    api.deal(acme, "Open", "new", 2000)
    api.deal(other, "Not theirs", "new", 9999)

    page = api.get(f"/organizations/{acme['id']}")
    assert [c["name"] for c in page["contacts"]] == ["Jane Smith"]
    assert {d["name"] for d in page["deals"]} == {"Won one", "Lost one", "Open late", "Open"}
    assert [d["name"] for d in page["deals"] if d["is_late"]] == ["Open late"]
    assert page["open_deal_count"] == 2
    assert page["open_value"] == 3000.50
    assert page["won_value"] == 500

    row = next(o for o in api.get("/organizations") if o["id"] == acme["id"])
    assert (row["contact_count"], row["open_deal_count"], row["open_value"]) == (1, 2, 3000.50)


def test_delete_impact_matches_what_delete_does(api, count):
    acme, other = api.organization(), api.organization("Other")
    jane, sam = api.contact(acme), api.contact(other, "Sam")
    deal, other_deal = api.deal(acme, main_contact_id=jane["id"]), api.deal(other, "Other deal")
    api.edit_deal(deal, stage="qualified")  # writes a stage change
    api.activity(jane)
    api.activity(deal=deal)
    api.activity(jane, deal)  # on both, and counted once
    api.activity(sam)
    shared = api.activity(jane, other_deal)  # belongs to the other organization's deal

    path = f"/organizations/{acme['id']}"
    assert api.get(f"{path}/delete-impact") == {"contacts": 1, "deals": 1, "activities": 4}
    before = count()
    api.delete(path)
    after = count()
    assert before.contacts - after.contacts == 1
    assert before.deals - after.deals == 1
    assert before.activities - after.activities == 4
    [kept] = api.get(f"/deals/{other_deal['id']}/timeline")
    assert (kept["id"], kept["contact_id"]) == (shared["id"], None)


def test_delete_is_one_transaction(api, count, monkeypatch):
    from backend import deals

    acme = api.organization()
    api.activity(api.contact(acme))
    api.deal(acme)
    before = count()

    def fail(*_):
        raise RuntimeError("stop half way")

    monkeypatch.setattr(deals, "remove", fail)
    with pytest.raises(RuntimeError):
        api.delete(f"/organizations/{acme['id']}")
    assert count() == before
