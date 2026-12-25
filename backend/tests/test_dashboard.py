import pytest

from backend.tests.conftest import day


@pytest.fixture
def acme(api):
    return api.organization()


@pytest.fixture
def sales(api, acme):
    """A small set of deals whose answers are easy to work out by hand."""
    for name, stage, value, close_date in [
        ("n", "new", 1000, day(10)),  # expected 100
        ("q", "qualified", 2000, day(-1)),  # expected 500, late
        ("p", "proposal", 4000, None),  # expected 2000
        ("g1", "negotiation", 8000, day(30)),  # expected 6000
        ("g2", "negotiation", 100, day(30)),  # expected 75
        ("w-dec", "won", 300, "2026-12-01"),
        ("w-nov-1", "won", 400, "2026-11-30"),
        ("w-nov-2", "won", 200, "2026-11-01"),
        ("w-jan", "won", 50, "2026-01-01"),
        ("w-too-old", "won", 7000, "2025-12-31"),
        ("w-no-date", "won", 10, None),
        ("l-dec", "lost", 60, "2026-12-31"),
        ("l-jun", "lost", 60, "2026-06-15"),
        ("l-too-old", "lost", 60, "2025-12-01"),
    ]:
        api.deal(acme, name, stage, value, close_date=close_date)


def test_key_figures(api, sales):
    figures = api.get("/dashboard")["figures"]
    assert figures == {
        "won_this_month": 300,
        "won_last_month": 600,
        "won_change_percent": -50,
        "won_12_months": 950,
        "open_value": 15100,
        "open_count": 5,
        "expected_revenue": 8675,
        "win_rate": 67,  # 4 won, 2 lost
    }


def test_months(api, sales):
    months = api.get("/dashboard")["monthly"]
    assert [m["month"] for m in months] == [f"2026-{m:02}" for m in range(1, 13)]
    assert [m["won_count"] for m in months] == [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1]
    assert [m["won_revenue"] for m in months] == [50, 0, 0, 0, 0, 0, 0, 0, 0, 0, 600, 300]
    assert [m["lost_count"] for m in months] == [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1]


def test_months_cross_the_year(api, acme):
    answer = api.client.get("/api/dashboard", params={"today": "2027-02-28"}).json()
    months = [m["month"] for m in answer["monthly"]]
    assert (months[0], months[9:]) == ("2026-03", ["2026-12", "2027-01", "2027-02"])


def test_funnel_and_pipeline_by_stage(api, sales):
    answer = api.get("/dashboard")
    won = 300 + 400 + 200 + 50 + 7000 + 10
    assert [(f["stage"], f["count"], f["value"]) for f in answer["funnel"]] == [
        ("new", 11, 15100 + won),
        ("qualified", 10, 14100 + won),
        ("proposal", 9, 12100 + won),
        ("negotiation", 8, 8100 + won),
        ("won", 6, won),
    ]
    assert [(f["stage"], f["count"], f["value"]) for f in answer["pipeline_by_stage"]] == [
        ("new", 1, 1000),
        ("qualified", 1, 2000),
        ("proposal", 1, 4000),
        ("negotiation", 2, 8100),
    ]


def test_empty_database(api):
    answer = api.get("/dashboard")
    assert answer["figures"]["win_rate"] is None
    assert answer["figures"]["won_change_percent"] is None
    assert len(answer["monthly"]) == 12
    assert answer["greeting"]["text"] == "Here's where sales stand."


def test_follow_ups(api, acme):
    jane = api.contact(acme)
    for offset in (15, 14, 0, -1, -20):
        api.activity(jane, description=str(offset), follow_up_date=day(offset))
    done = api.activity(jane, description="done", follow_up_date=day(1))
    api.patch(f"/activities/{done['id']}/done", {"done": True})
    api.activity(jane, description="none")
    follow_ups = api.get("/dashboard")["follow_ups"]
    assert [a["description"] for a in follow_ups["overdue"]] == ["-20", "-1"]
    assert [a["description"] for a in follow_ups["upcoming"]] == ["0", "14"]


def test_recent_is_the_ten_newest(api, acme):
    deal = api.deal(acme)
    for offset in range(-12, 0):
        api.activity(deal=deal, days=offset, description=str(offset))
    api.edit_deal(deal, stage="qualified")
    recent = [a["description"] for a in api.get("/dashboard")["recent"]]
    assert recent == ["Moved from New to Qualified", *map(str, range(-1, -10, -1))]


def test_greeting_rules_in_order(api, acme):
    def text():
        greeting = api.get("/dashboard")["greeting"]
        assert greeting["highlight"] in greeting["text"]
        return greeting["text"]

    assert text() == "Here's where sales stand."
    api.deal(acme, close_date=day(-1))
    assert text() == "1 deal is running late."
    api.deal(acme, close_date=day(-2))
    assert text() == "2 deals are running late."
    jane = api.contact(acme)
    api.activity(jane, follow_up_date=day(-1))
    assert text() == "1 follow-up is overdue."
    api.activity(jane, follow_up_date=day(-1))
    assert text() == "2 follow-ups are overdue."
    api.deal(acme, stage="won", value=500, close_date="2026-05-05")
    assert text() == "2 follow-ups are overdue."
    api.deal(acme, stage="won", value=501, close_date=day(0))
    assert text() == "December is your best month of the last 12."


def test_changes_show_up(api, acme):
    deal = api.deal(acme, value=900, close_date=day(2))
    assert api.get("/dashboard")["figures"]["won_this_month"] == 0
    api.patch(f"/deals/{deal['id']}/move", {"stage": "won", "index": 0})
    api.activity(deal=deal, description="Send invoice", follow_up_date=day(1))
    answer = api.get("/dashboard")
    assert answer["figures"]["won_this_month"] == 900
    assert (answer["figures"]["open_count"], answer["figures"]["win_rate"]) == (0, 100)
    assert [a["description"] for a in answer["follow_ups"]["upcoming"]] == ["Send invoice"]
