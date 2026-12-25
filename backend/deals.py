"""Deals, and the pipeline board they sit on."""

from datetime import date
from decimal import Decimal

from fastapi import APIRouter
from pydantic import BaseModel, Field
from sqlalchemy import ColumnElement, Connection, delete, func, insert, select, update

from backend import activities, db
from backend.activities import ActivityOut
from backend.db import Conn
from backend.rules import (
    STAGE_PROBABILITY,
    STAGES,
    Money,
    RequiredText,
    Stage,
    Today,
    expected_revenue,
    field_error,
    is_late,
    not_found,
)

d, c, o = db.deals.c, db.contacts.c, db.organizations.c


class DealIn(BaseModel):
    name: RequiredText
    organization_id: int
    main_contact_id: int | None = None
    stage: Stage
    value: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    probability: int | None = Field(
        default=None,
        ge=0,
        le=100,
        description="Leave it out unless it was set by hand: the deal then keeps its "
        "probability, or takes the usual one of its new stage.",
    )
    close_date: date | None = None


class DealOut(BaseModel):
    id: int
    name: str
    organization_id: int
    organization_name: str
    main_contact_id: int | None
    main_contact_name: str | None
    stage: Stage
    value: Money
    probability: int
    close_date: date | None
    position: int
    expected_revenue: Money
    is_late: bool


class MoveIn(BaseModel):
    stage: Stage
    index: int = Field(ge=0)


class BoardColumn(BaseModel):
    stage: Stage
    deals: list[DealOut]


class DealImpact(BaseModel):
    activities: int


def find(conn: Connection, today: date, where: ColumnElement[bool] | None = None) -> list[DealOut]:
    """Deals in board order: by stage, then by their place in the column."""
    query = (
        select(db.deals, o.name.label("organization_name"), c.name.label("main_contact_name"))
        .join(db.organizations, d.organization_id == o.id)
        .outerjoin(db.contacts, d.main_contact_id == c.id)
        .order_by(d.position, d.id)
    )
    if where is not None:
        query = query.where(where)
    found = [
        DealOut(
            **row,
            expected_revenue=expected_revenue(row["value"], row["probability"]),
            is_late=is_late(row["stage"], row["close_date"], today),
        )
        for row in conn.execute(query).mappings()
    ]
    return sorted(found, key=lambda deal: STAGES.index(deal.stage))


def get(conn: Connection, deal_id: int, today: date) -> DealOut:
    found = find(conn, today, d.id == deal_id)
    if not found:
        raise not_found("deal")
    return found[0]


def _check_links(conn: Connection, data: DealIn) -> None:
    if not conn.scalar(select(o.id).where(o.id == data.organization_id)):
        raise field_error("organization_id", "This organization no longer exists.")
    if data.main_contact_id is not None:
        works_at = conn.scalar(select(c.organization_id).where(c.id == data.main_contact_id))
        if works_at != data.organization_id:
            raise field_error("main_contact_id", "Choose a contact from the deal's organization.")


# ---- The board ----


def _column_ids(conn: Connection, stage: Stage) -> list[int]:
    return list(conn.scalars(select(d.id).where(d.stage == stage).order_by(d.position, d.id)))


def _renumber(conn: Connection, ids: list[int]) -> None:
    for position, deal_id in enumerate(ids):
        conn.execute(
            update(db.deals)
            .where(d.id == deal_id, d.position != position)
            .values(position=position)
        )


def _place(conn: Connection, deal_id: int, stage: Stage, index: int | None = None) -> None:
    """Put a deal at an index of its (new) column, or at the end, with no gaps left."""
    ids = [i for i in _column_ids(conn, stage) if i != deal_id]
    ids.insert(len(ids) if index is None else index, deal_id)
    _renumber(conn, ids)


def board(conn: Connection, today: date, stages: list[Stage]) -> list[BoardColumn]:
    found = find(conn, today, d.stage.in_(stages))
    return [
        BoardColumn(stage=stage, deals=[deal for deal in found if deal.stage == stage])
        for stage in STAGES
        if stage in stages
    ]


def move(conn: Connection, deal_id: int, stage: Stage, index: int, today: date) -> list[BoardColumn]:
    """Put a card at its new place. Returns the columns that changed."""
    old = get(conn, deal_id, today).stage
    if stage != old:
        conn.execute(
            update(db.deals)
            .where(d.id == deal_id)
            .values(stage=stage, probability=STAGE_PROBABILITY[stage])
        )
        _renumber(conn, _column_ids(conn, old))
        activities.write_stage_change(conn, deal_id, old, stage, today)
    _place(conn, deal_id, stage, index)
    return board(conn, today, [old, stage])


# ---- Create, change and delete ----


def create(conn: Connection, data: DealIn, today: date) -> DealOut:
    _check_links(conn, data)
    values = data.model_dump()
    if data.probability is None:
        values["probability"] = STAGE_PROBABILITY[data.stage]
    last = conn.scalar(select(func.count()).where(d.stage == data.stage))
    result = conn.execute(insert(db.deals).values(**values, position=last))
    return get(conn, result.inserted_primary_key[0], today)


def change(conn: Connection, deal_id: int, data: DealIn, today: date) -> DealOut:
    old = get(conn, deal_id, today)
    _check_links(conn, data)
    values = data.model_dump()
    if data.probability is None:
        moved = data.stage != old.stage
        values["probability"] = STAGE_PROBABILITY[data.stage] if moved else old.probability
    conn.execute(update(db.deals).where(d.id == deal_id).values(**values))
    if data.stage != old.stage:
        _place(conn, deal_id, data.stage)
        _renumber(conn, _column_ids(conn, old.stage))
        activities.write_stage_change(conn, deal_id, old.stage, data.stage, today)
    return get(conn, deal_id, today)


def timeline(conn: Connection, deal_id: int, today: date) -> list[ActivityOut]:
    get(conn, deal_id, today)
    return activities.newest(conn, today, db.activities.c.deal_id == deal_id)


def delete_impact(conn: Connection, deal_id: int, today: date) -> DealImpact:
    get(conn, deal_id, today)
    count = conn.scalar(select(func.count()).where(db.activities.c.deal_id == deal_id))
    return DealImpact(activities=count)


def remove(conn: Connection, deal_id: int, today: date) -> None:
    stage = get(conn, deal_id, today).stage
    conn.execute(delete(db.activities).where(db.activities.c.deal_id == deal_id))
    conn.execute(delete(db.deals).where(d.id == deal_id))
    _renumber(conn, _column_ids(conn, stage))


router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("")
def list_deals(conn: Conn, today: Today) -> list[DealOut]:
    return find(conn, today)


@router.post("", status_code=201)
def create_deal(data: DealIn, conn: Conn, today: Today) -> DealOut:
    return create(conn, data, today)


@router.get("/{deal_id}")
def get_deal(deal_id: int, conn: Conn, today: Today) -> DealOut:
    return get(conn, deal_id, today)


@router.put("/{deal_id}")
def update_deal(deal_id: int, data: DealIn, conn: Conn, today: Today) -> DealOut:
    return change(conn, deal_id, data, today)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Conn, today: Today) -> None:
    remove(conn, deal_id, today)


@router.patch("/{deal_id}/move")
def move_deal(deal_id: int, data: MoveIn, conn: Conn, today: Today) -> list[BoardColumn]:
    return move(conn, deal_id, data.stage, data.index, today)


@router.get("/{deal_id}/timeline")
def get_deal_timeline(deal_id: int, conn: Conn, today: Today) -> list[ActivityOut]:
    return timeline(conn, deal_id, today)


@router.get("/{deal_id}/delete-impact")
def get_deal_delete_impact(deal_id: int, conn: Conn, today: Today) -> DealImpact:
    return delete_impact(conn, deal_id, today)
