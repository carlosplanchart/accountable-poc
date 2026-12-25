"""Activities: notes, calls, emails, and the stage changes the system writes."""

from datetime import date, datetime
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, model_validator
from sqlalchemy import ColumnElement, Connection, Select, delete, insert, select, update

from backend import db
from backend.db import Conn
from backend.rules import (
    STAGE_NAME,
    FollowUpState,
    RequiredText,
    Stage,
    Today,
    field_error,
    follow_up_state,
    local_now,
    not_found,
)

a, c, d = db.activities.c, db.contacts.c, db.deals.c


class ActivityIn(BaseModel):
    type: Literal["note", "call", "email", "stage_change"]
    contact_id: int | None = None
    deal_id: int | None = None
    description: RequiredText
    occurred_at: datetime
    follow_up_date: date | None = None
    follow_up_done: bool = False

    @model_validator(mode="after")
    def _tidy(self):
        # Times are kept as local date-times with no time zone (decision 10).
        self.occurred_at = self.occurred_at.replace(tzinfo=None)
        if self.follow_up_date is None:
            self.follow_up_done = False
        return self


class DoneIn(BaseModel):
    done: bool


class ActivityOut(BaseModel):
    id: int
    type: Literal["note", "call", "email", "stage_change"]
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    description: str
    occurred_at: datetime
    follow_up_date: date | None
    follow_up_done: bool
    follow_up_state: FollowUpState | None


def _select() -> Select:
    return (
        select(db.activities, c.name.label("contact_name"), d.name.label("deal_name"))
        .outerjoin(db.contacts, a.contact_id == c.id)
        .outerjoin(db.deals, a.deal_id == d.id)
    )


def _out(rows, today: date) -> list[ActivityOut]:
    return [
        ActivityOut(
            **row, follow_up_state=follow_up_state(row["follow_up_date"], row["follow_up_done"], today)
        )
        for row in rows
    ]


def newest(
    conn: Connection, today: date, where: ColumnElement[bool] | None = None, limit: int | None = None
) -> list[ActivityOut]:
    query = _select().order_by(a.occurred_at.desc(), a.id.desc()).limit(limit)
    if where is not None:
        query = query.where(where)
    return _out(conn.execute(query).mappings(), today)


def by_follow_up(conn: Connection, today: date, where: ColumnElement[bool]) -> list[ActivityOut]:
    query = _select().where(where).order_by(a.follow_up_date, a.id)
    return _out(conn.execute(query).mappings(), today)


def get(conn: Connection, activity_id: int, today: date) -> ActivityOut:
    rows = newest(conn, today, a.id == activity_id)
    if not rows:
        raise not_found("activity")
    return rows[0]


def _refuse_stage_change(kind: str) -> None:
    if kind == "stage_change":
        raise HTTPException(400, detail="Stage changes are written by the system and can't be changed.")


def _check_links(conn: Connection, data: ActivityIn) -> None:
    if data.contact_id is None and data.deal_id is None:
        raise field_error("contact_id", "Choose a contact or a deal.")
    if data.contact_id and not conn.scalar(select(c.id).where(c.id == data.contact_id)):
        raise field_error("contact_id", "This contact no longer exists.")
    if data.deal_id and not conn.scalar(select(d.id).where(d.id == data.deal_id)):
        raise field_error("deal_id", "This deal no longer exists.")


def create(conn: Connection, data: ActivityIn, today: date) -> ActivityOut:
    _refuse_stage_change(data.type)
    _check_links(conn, data)
    new_id = conn.execute(insert(db.activities).values(**data.model_dump())).inserted_primary_key[0]
    return get(conn, new_id, today)


def change(conn: Connection, activity_id: int, data: ActivityIn, today: date) -> ActivityOut:
    _refuse_stage_change(get(conn, activity_id, today).type)
    _refuse_stage_change(data.type)
    _check_links(conn, data)
    conn.execute(update(db.activities).where(a.id == activity_id).values(**data.model_dump()))
    return get(conn, activity_id, today)


def remove(conn: Connection, activity_id: int, today: date) -> None:
    _refuse_stage_change(get(conn, activity_id, today).type)
    conn.execute(delete(db.activities).where(a.id == activity_id))


def mark_done(conn: Connection, activity_id: int, done: bool, today: date) -> ActivityOut:
    activity = get(conn, activity_id, today)
    _refuse_stage_change(activity.type)
    if activity.follow_up_date is None:
        raise HTTPException(400, detail="This activity has no follow-up.")
    conn.execute(update(db.activities).where(a.id == activity_id).values(follow_up_done=done))
    return get(conn, activity_id, today)


def stage_change_text(old: Stage, new: Stage) -> str:
    return f"Moved from {STAGE_NAME[old]} to {STAGE_NAME[new]}"


def write_stage_change(conn: Connection, deal_id: int, old: Stage, new: Stage, today: date) -> None:
    conn.execute(
        insert(db.activities).values(
            type="stage_change",
            deal_id=deal_id,
            description=stage_change_text(old, new),
            occurred_at=local_now(today),
        )
    )


router = APIRouter(prefix="/activities", tags=["activities"])


@router.post("", status_code=201)
def create_activity(data: ActivityIn, conn: Conn, today: Today) -> ActivityOut:
    return create(conn, data, today)


@router.put("/{activity_id}")
def update_activity(activity_id: int, data: ActivityIn, conn: Conn, today: Today) -> ActivityOut:
    return change(conn, activity_id, data, today)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Conn, today: Today) -> None:
    remove(conn, activity_id, today)


@router.patch("/{activity_id}/done")
def set_activity_done(activity_id: int, data: DoneIn, conn: Conn, today: Today) -> ActivityOut:
    return mark_done(conn, activity_id, data.done, today)
