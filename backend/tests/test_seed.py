from collections import Counter, defaultdict
from datetime import date, timedelta
from itertools import pairwise

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import insert, select

from backend import db
from backend.main import app
from backend.rules import OPEN_STAGES, STAGE_NAME, STAGE_PROBABILITY, is_late
from backend.seed import seed
from backend.tests.conftest import TODAY


def load(engine, today=TODAY):
    with engine.begin() as conn:
        seed(conn, today)
    return read(engine)


def read(engine):
    with engine.connect() as conn:
        return {
            name: [dict(row) for row in conn.execute(select(table).order_by(table.c.id)).mappings()]
            for name, table in db.metadata.tables.items()
        }


# The awkward days: the 1st, the end of a short month, and a leap day.
@pytest.fixture(params=[TODAY, date(2027, 1, 1), date(2027, 2, 28), date(2028, 2, 29)], ids=str)
def today(request):
    return request.param


@pytest.fixture
def data(engine, today):
    return load(engine, today)


def test_counts_and_mix(data, today):
    assert len(data["organizations"]) == 12
    assert len({o["industry"] for o in data["organizations"]}) >= 6
    assert len(data["contacts"]) == 30
    assert min(Counter(c["status"] for c in data["contacts"]).values()) >= 8
    assert len(data["deals"]) == 30
    stages = Counter(d["stage"] for d in data["deals"])
    assert set(stages) == set(STAGE_PROBABILITY)
    assert (stages["won"], stages["lost"]) == (8, 4)
    assert sum(is_late(d["stage"], d["close_date"], today) for d in data["deals"]) >= 3
    assert all(5_000 <= d["value"] <= 250_000 for d in data["deals"])

    assert len(data["activities"]) == 60
    waiting = [a["follow_up_date"] for a in data["activities"] if a["follow_up_date"] and not a["follow_up_done"]]
    assert sum(f < today for f in waiting) >= 4
    assert sum(today <= f <= today + timedelta(days=14) for f in waiting) >= 4
    assert sum(a["follow_up_done"] for a in data["activities"]) >= 3


def test_dates(data, today):
    first_month = today.year * 12 + today.month - 12
    for deal in data["deals"]:
        closes = deal["close_date"]
        if deal["stage"] in OPEN_STAGES:
            assert closes <= today + timedelta(days=125)
        else:
            assert closes <= today
            assert closes.year * 12 + closes.month - 1 >= first_month - 1
    assert all(a["occurred_at"].date() <= today for a in data["activities"])


def test_the_rules_hold(data):
    contacts = {c["id"]: c for c in data["contacts"]}
    by_hand = 0
    positions = defaultdict(list)
    for deal in data["deals"]:
        if deal["main_contact_id"]:
            assert contacts[deal["main_contact_id"]]["organization_id"] == deal["organization_id"]
        by_hand += deal["probability"] != STAGE_PROBABILITY[deal["stage"]]
        positions[deal["stage"]].append(deal["position"])
    assert by_hand in (1, 2)
    for taken in positions.values():
        assert sorted(taken) == list(range(len(taken)))


def test_stage_changes_follow_on_from_each_other(data):
    moves = defaultdict(list)
    for activity in data["activities"]:
        if activity["type"] == "stage_change":
            moves[activity["deal_id"]].append(activity)
    for deal in data["deals"]:
        history = sorted(moves[deal["id"]], key=lambda a: a["occurred_at"])
        if deal["stage"] == "new":
            assert history == []
            continue
        steps = [a["description"].removeprefix("Moved from ").split(" to ") for a in history]
        assert steps[-1][1] == STAGE_NAME[deal["stage"]]
        for before, after in pairwise(steps):
            assert before[1] == after[0]


def test_twice_gives_the_same_data(engine):
    first = load(engine)
    with engine.begin() as conn:
        conn.execute(insert(db.organizations).values(name="Mine"))
    assert load(engine) == first


def test_works_while_the_app_has_the_database_open(engine):
    load(engine)
    with engine.connect() as app_connection:
        app_connection.execute(select(db.deals)).all()
        assert len(load(engine)["deals"]) == 30


def test_a_new_database_is_filled_once(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "new" / "first.db"))
    with TestClient(app) as client:
        assert len(client.get("/api/organizations").json()) == 12
        for organization in client.get("/api/organizations").json():
            client.delete(f"/api/organizations/{organization['id']}")
    with TestClient(app) as client:  # starting again keeps the changes
        assert client.get("/api/organizations").json() == []
    db.get_engine().dispose()
