import shutil
from datetime import date, timedelta
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, func, select

from backend import db
from backend.main import app

TODAY = date(2026, 12, 23)


def day(offset: int) -> str:
    return (TODAY + timedelta(days=offset)).isoformat()


@pytest.fixture(scope="session")
def empty_database(tmp_path_factory):
    """Creating the tables is slow on Windows, so it's done once and copied."""
    path = tmp_path_factory.mktemp("template") / "empty.db"
    engine = create_engine(f"sqlite:///{path}")
    db.metadata.create_all(engine)
    engine.dispose()
    return path


@pytest.fixture
def engine(empty_database, tmp_path, monkeypatch):
    """A fresh, empty database for each test."""
    path = tmp_path / "test.db"
    shutil.copyfile(empty_database, path)
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    engine = db.get_engine()
    yield engine
    engine.dispose()


class Api:
    """The API as the frontend calls it, with a fixed today, and shortcuts to make records."""

    def __init__(self, client: TestClient):
        self.client = client

    def call(self, method: str, path: str, body=None, status: int | None = None):
        answer = self.client.request(method, f"/api{path}", json=body, params={"today": TODAY})
        if status is None:
            assert answer.is_success, answer.text
        else:
            assert answer.status_code == status, answer.text
        return answer.json() if answer.content else None

    def get(self, path, status=None):
        return self.call("GET", path, None, status)

    def post(self, path, body, status=None):
        return self.call("POST", path, body, status)

    def put(self, path, body, status=None):
        return self.call("PUT", path, body, status)

    def patch(self, path, body, status=None):
        return self.call("PATCH", path, body, status)

    def delete(self, path, status=None):
        return self.call("DELETE", path, None, status)

    # ---- Records ----

    def organization(self, name="Acme Ltd", **fields):
        return self.post("/organizations", {"name": name, **fields})

    def contact(self, organization, name="Jane Smith", **fields):
        return self.post(
            "/contacts", {"name": name, "organization_id": organization["id"], **fields}
        )

    def deal(self, organization, name="Acme renewal", stage="new", value=1000, **fields):
        body = {"name": name, "organization_id": organization["id"], "stage": stage, "value": value}
        return self.post("/deals", {**body, **fields})

    def activity(self, contact=None, deal=None, days=-1, **fields):
        body = {
            "type": "note",
            "contact_id": contact and contact["id"],
            "deal_id": deal and deal["id"],
            "description": "Spoke",
            "occurred_at": f"{day(days)}T10:00:00",
        }
        return self.post("/activities", {**body, **fields})

    def edit_deal(self, deal, **fields):
        """Save the deal form. The probability is only sent when it was typed in."""
        names = ("name", "organization_id", "main_contact_id", "stage", "value", "close_date")
        return self.put(f"/deals/{deal['id']}", {**{n: deal[n] for n in names}, **fields})


@pytest.fixture
def api(engine) -> Api:
    return Api(TestClient(app))


@pytest.fixture
def count(engine):
    """How many rows each table has."""

    def counts():
        with engine.connect() as conn:
            return SimpleNamespace(
                **{
                    name: conn.scalar(select(func.count()).select_from(table))
                    for name, table in db.metadata.tables.items()
                }
            )

    return counts


def fields_with_errors(answer) -> set[str]:
    return {error["loc"][-1] for error in answer["detail"]}
