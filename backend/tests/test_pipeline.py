import pytest


@pytest.fixture
def cards(api):
    """Four cards in New (A to D) and two in Proposal (X, Y)."""
    acme = api.organization()
    made = {n: api.deal(acme, n, "new") for n in "ABCD"}
    return made | {n: api.deal(acme, n, "proposal") for n in "XY"}


def column(api, stage):
    """The names in a column, read back, after checking the positions have no gaps."""
    deals = [d for d in api.get("/deals") if d["stage"] == stage]
    assert [d["position"] for d in deals] == list(range(len(deals)))
    return "".join(d["name"] for d in deals)


def move(api, card, stage, index, status=None):
    return api.patch(f"/deals/{card['id']}/move", {"stage": stage, "index": index}, status)


@pytest.mark.parametrize(
    "name, index, order",
    [("C", 0, "CABD"), ("A", 1, "BACD"), ("A", 2, "BCAD"), ("D", 1, "ADBC"), ("A", 3, "BCDA"), ("B", 1, "ABCD")],
)
def test_move_within_a_column(api, cards, name, index, order):
    changed = move(api, cards[name], "new", index)
    assert [c["stage"] for c in changed] == ["new"]
    assert "".join(d["name"] for d in changed[0]["deals"]) == order
    assert column(api, "new") == order


@pytest.mark.parametrize("index, order", [(0, "BXY"), (1, "XBY"), (2, "XYB")])
def test_move_to_another_column(api, cards, index, order):
    changed = move(api, cards["B"], "proposal", index)
    assert [c["stage"] for c in changed] == ["new", "proposal"]
    assert column(api, "proposal") == order
    assert column(api, "new") == "ACD"


def test_move_into_and_out_of_an_empty_column(api, cards):
    move(api, cards["X"], "won", 0)
    move(api, cards["Y"], "won", 0)
    assert column(api, "won") == "YX"
    assert column(api, "proposal") == ""


def test_only_a_change_of_stage_sets_probability_and_writes_an_entry(api, cards):
    a = cards["A"]
    api.edit_deal(a, probability=42)
    move(api, a, "new", 3)
    assert api.get(f"/deals/{a['id']}")["probability"] == 42
    assert api.get(f"/deals/{a['id']}/timeline") == []
    move(api, a, "negotiation", 0)
    assert api.get(f"/deals/{a['id']}")["probability"] == 75
    [entry] = api.get(f"/deals/{a['id']}/timeline")
    assert (entry["type"], entry["description"]) == ("stage_change", "Moved from New to Negotiation")


def test_index_out_of_range_goes_to_the_end(api, cards):
    move(api, cards["A"], "new", 99)
    assert column(api, "new") == "BCDA"
    move(api, cards["A"], "proposal", 99)
    assert column(api, "proposal") == "XYA"
    move(api, cards["A"], "new", -1, status=422)


def test_unknown_deal_is_404(api):
    api.patch("/deals/99/move", {"stage": "new", "index": 0}, 404)


def test_other_changes_leave_no_gaps(api, cards):
    api.edit_deal(cards["B"], stage="proposal")  # from the form: to the bottom
    assert (column(api, "new"), column(api, "proposal")) == ("ACD", "XYB")
    api.delete(f"/deals/{cards['A']['id']}")
    assert column(api, "new") == "CD"
