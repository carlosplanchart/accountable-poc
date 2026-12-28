"""The database: where it is, its tables, and a connection for each request."""

import os
import warnings
from collections.abc import Iterator
from datetime import datetime
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Any

from fastapi import Depends
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    ColumnElement,
    Connection,
    Date,
    DateTime,
    Engine,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    Numeric,
    String,
    Table,
    Text,
    create_engine,
    event,
    false,
    func,
    insert,
    select,
)
from sqlalchemy.exc import SAWarning

ROOT = Path(__file__).resolve().parent.parent

# SQLite keeps money as a float. That is exact to the cent for numeric(12,2),
# and SQLAlchemy hands it back as a Decimal, so its warning doesn't apply here.
warnings.filterwarnings("ignore", message=".*does \\*not\\* support Decimal", category=SAWarning)

metadata = MetaData()


def _timestamps() -> list[Column]:
    return [
        Column("created_at", DateTime, nullable=False, default=datetime.now),
        Column("updated_at", DateTime, nullable=False, default=datetime.now, onupdate=datetime.now),
    ]


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column("website", Text),
    Column("industry", Text),
    Column("notes", Text),
    *_timestamps(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column("email", Text),
    Column("phone", Text),
    Column("job_title", Text),
    Column("organization_id", ForeignKey("organizations.id"), nullable=False, index=True),
    Column("status", String(20), nullable=False),
    *_timestamps(),
    CheckConstraint("status IN ('lead', 'qualified', 'customer')", name="contact_status"),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", Text, nullable=False),
    Column("organization_id", ForeignKey("organizations.id"), nullable=False, index=True),
    Column("main_contact_id", ForeignKey("contacts.id"), index=True),
    Column("stage", String(20), nullable=False),
    Column("value", Numeric(12, 2), nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False),
    *_timestamps(),
    CheckConstraint("stage IN ('new', 'qualified', 'proposal', 'negotiation', 'won', 'lost')", name="deal_stage"),
    CheckConstraint("value >= 0", name="deal_value"),
    CheckConstraint("probability BETWEEN 0 AND 100", name="deal_probability"),
    Index("ix_deals_stage_position", "stage", "position"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String(20), nullable=False),
    Column("contact_id", ForeignKey("contacts.id"), index=True),
    Column("deal_id", ForeignKey("deals.id"), index=True),
    Column("description", Text, nullable=False),
    Column("occurred_at", DateTime, nullable=False),
    Column("follow_up_date", Date, index=True),
    Column("follow_up_done", Boolean, nullable=False, default=False, server_default=false()),
    *_timestamps(),
    CheckConstraint("type IN ('note', 'call', 'email', 'stage_change')", name="activity_type"),
    CheckConstraint("contact_id IS NOT NULL OR deal_id IS NOT NULL", name="activity_link"),
)


def database_path() -> Path:
    path = Path(os.environ.get("ACCOUNTABLE_DB", "data/accountable.db"))
    return path if path.is_absolute() else ROOT / path


@lru_cache
def _engine_for(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}", connect_args={"timeout": 15})

    @event.listens_for(engine, "connect")
    def _foreign_keys_on(connection, _record):
        connection.execute("PRAGMA foreign_keys = ON")

    return engine


def get_engine() -> Engine:
    return _engine_for(database_path())


def add(conn: Connection, table: Table, values: dict[str, Any]) -> int:
    """Insert a row, and return its id."""
    return conn.execute(insert(table).values(**values).returning(table.c.id)).scalar_one()


def count(conn: Connection, *where: ColumnElement[bool]) -> int:
    """How many rows match. The table comes from the conditions."""
    return conn.execute(select(func.count()).where(*where)).scalar_one()


def get_connection() -> Iterator[Connection]:
    """One transaction for each request: saved if it succeeds, undone if it fails."""
    with get_engine().begin() as conn:
        yield conn


# The "function" scope commits before the answer is sent, so a client that
# reads again straight after a change always sees that change.
Conn = Annotated[Connection, Depends(get_connection, scope="function")]
