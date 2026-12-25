import pytest

from backend.tests.conftest import day, fields_with_errors


def stage_changes(api, deal):
    timeline = api.get(f"/deals/{deal['id']}/timeline")
    return [a["description"] for a in timeline if a["type"] == "stage_change"]


def test_create_read_update_delete(api):
    acme = api.organization()
    jane = api.contact(acme)
    deal = api.deal(acme, main_contact_id=jane["id"], close_date=day(5), value=99.95)
    path = f"/deals/{deal['id']}"
    assert (deal["main_contact_name"], deal["value"], deal["close_date"]) == ("Jane Smith", 99.95, day(5))
    api.edit_deal(deal, name="Renamed", close_date=None)
    assert (api.get(path)["name"], api.get(path)["close_date"]) == ("Renamed", None)
    api.delete(path, 204)
    api.get(path, 404)


def test_required_fields(api):
    missing = fields_with_errors(api.post("/deals", {}, 422))
    assert missing == {"name", "organization_id", "stage", "value"}


@pytest.mark.parametrize(
    "field, value",
    [
        ("value", -1),
        ("value", "lots"),
        ("value", 1.234),
        ("probability", -1),
        ("probability", 101),
        ("probability", 12.5),
        ("stage", "maybe"),
        ("name", " "),
        ("organization_id", 99),
    ],
)
def test_field_rules(api, field, value):
    acme = api.organization()
    body = {"name": "X", "organization_id": acme["id"], "stage": "new", "value": 1, field: value}
    assert fields_with_errors(api.post("/deals", body, 422)) == {field}


def test_zero_value_and_edge_probabilities_are_allowed(api):
    acme = api.organization()
    assert api.deal(acme, value=0, probability=0)["probability"] == 0
    assert api.deal(acme, value=0, probability=100)["probability"] == 100


def test_main_contact_must_belong_to_the_organization(api):
    acme, other = api.organization(), api.organization("Other")
    sam = api.contact(other, "Sam")
    body = {"name": "X", "organization_id": acme["id"], "stage": "new", "value": 1, "main_contact_id": sam["id"]}
    assert fields_with_errors(api.post("/deals", body, 422)) == {"main_contact_id"}
    deal = api.deal(acme)
    answer = api.put(f"/deals/{deal['id']}", body, 422)
    assert fields_with_errors(answer) == {"main_contact_id"}


@pytest.mark.parametrize(
    "stage, usual",
    [("new", 10), ("qualified", 25), ("proposal", 50), ("negotiation", 75), ("won", 100), ("lost", 0)],
)
def test_stage_sets_the_usual_probability(api, stage, usual):
    acme = api.organization()
    assert api.deal(acme, stage=stage)["probability"] == usual
    start = api.deal(acme, stage="won" if stage == "new" else "new")
    assert api.edit_deal(start, stage=stage)["probability"] == usual


def test_probability_set_by_hand(api):
    deal = api.deal(api.organization())
    assert api.edit_deal(deal, probability=33)["probability"] == 33
    assert api.edit_deal(deal, name="Renamed")["probability"] == 33  # kept
    assert api.edit_deal(deal, stage="proposal")["probability"] == 50  # until the stage changes
    # Both in one save keeps what was typed, even if it's the number it had before.
    assert api.edit_deal(deal, stage="negotiation", probability=60)["probability"] == 60
    assert api.edit_deal(deal, stage="won", probability=60)["probability"] == 60


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_closing_keeps_the_close_date(api, stage):
    acme = api.organization()
    by_form, by_drag = (api.deal(acme, close_date=day(20)) for _ in range(2))
    assert api.edit_deal(by_form, stage=stage)["close_date"] == day(20)
    api.patch(f"/deals/{by_drag['id']}/move", {"stage": stage, "index": 0})
    assert api.get(f"/deals/{by_drag['id']}")["close_date"] == day(20)


@pytest.mark.parametrize(
    "stage, close_date, late",
    [
        ("negotiation", day(-1), True),
        ("new", day(-300), True),
        ("new", day(0), False),
        ("new", day(1), False),
        ("won", day(-1), False),
        ("lost", day(-1), False),
        ("proposal", None, False),
    ],
)
def test_is_late(api, stage, close_date, late):
    assert api.deal(api.organization(), stage=stage, close_date=close_date)["is_late"] is late


def test_expected_revenue_is_rounded_to_cents(api):
    acme = api.organization()
    assert api.deal(acme, value=48000, stage="qualified")["expected_revenue"] == 12000
    assert api.deal(acme, value=0.5, probability=1)["expected_revenue"] == 0.01  # half a cent up
    assert api.deal(acme, value=99.99, probability=33)["expected_revenue"] == 33


def test_each_stage_change_writes_one_entry(api):
    deal = api.deal(api.organization(), stage="proposal")
    assert stage_changes(api, deal) == []
    api.edit_deal(deal, stage="negotiation")
    api.edit_deal(deal, stage="negotiation", name="Same stage")
    assert stage_changes(api, deal) == ["Moved from Proposal to Negotiation"]
    api.edit_deal(deal, stage="lost")
    assert stage_changes(api, deal)[0] == "Moved from Negotiation to Lost"
    assert len(stage_changes(api, deal)) == 2


def test_delete_impact_counts_stage_changes(api, count):
    acme = api.organization()
    deal, other = api.deal(acme), api.deal(acme, "Other")
    api.edit_deal(deal, stage="won")
    api.activity(deal=deal)
    api.activity(deal=other)
    assert api.get(f"/deals/{deal['id']}/delete-impact") == {"activities": 2}
    api.delete(f"/deals/{deal['id']}")
    assert count().activities == 1
    assert count().deals == 1
