"""Organizations: the companies we do business with."""

from datetime import date
from decimal import Decimal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import Connection, and_, delete, func, insert, or_, select, update

from backend import contacts, db, deals
from backend.contacts import ContactOut
from backend.db import Conn
from backend.deals import DealOut
from backend.rules import (
    OPEN_STAGES,
    Money,
    OptionalText,
    RequiredText,
    Today,
    is_open,
    not_found,
)

o, c, d, a = db.organizations.c, db.contacts.c, db.deals.c, db.activities.c


class OrganizationIn(BaseModel):
    name: RequiredText
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None


class OrganizationOut(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    open_deal_count: int
    open_value: Money


class OrganizationPage(OrganizationOut):
    won_value: Money
    contacts: list[ContactOut]
    deals: list[DealOut]


class OrganizationImpact(BaseModel):
    contacts: int
    deals: int
    activities: int


def find(conn: Connection, organization_id: int | None = None) -> list[OrganizationOut]:
    contact_count = (
        select(func.count()).where(c.organization_id == o.id).correlate(db.organizations)
    )
    their_open_deals = and_(d.organization_id == o.id, d.stage.in_(OPEN_STAGES))
    open_count = select(func.count()).where(their_open_deals).correlate(db.organizations)
    open_value = (
        select(func.coalesce(func.sum(d.value), 0))
        .where(their_open_deals)
        .correlate(db.organizations)
    )
    query = select(
        db.organizations,
        contact_count.scalar_subquery().label("contact_count"),
        open_count.scalar_subquery().label("open_deal_count"),
        open_value.scalar_subquery().label("open_value"),
    ).order_by(func.lower(o.name), o.id)
    if organization_id is not None:
        query = query.where(o.id == organization_id)
    return [OrganizationOut(**row) for row in conn.execute(query).mappings()]


def get(conn: Connection, organization_id: int) -> OrganizationOut:
    found = find(conn, organization_id)
    if not found:
        raise not_found("organization")
    return found[0]


def page(conn: Connection, organization_id: int, today: date) -> OrganizationPage:
    organization = get(conn, organization_id)
    their_deals = deals.find(conn, today, d.organization_id == organization_id)
    return OrganizationPage(
        **organization.model_dump(),
        won_value=sum((x.value for x in their_deals if x.stage == "won"), Decimal(0)),
        contacts=contacts.find(conn, c.organization_id == organization_id),
        # Open deals first, so what needs attention is at the top.
        deals=sorted(their_deals, key=lambda x: not is_open(x.stage)),
    )


def create(conn: Connection, data: OrganizationIn) -> OrganizationOut:
    result = conn.execute(insert(db.organizations).values(**data.model_dump()))
    return get(conn, result.inserted_primary_key[0])


def change(conn: Connection, organization_id: int, data: OrganizationIn) -> OrganizationOut:
    get(conn, organization_id)
    conn.execute(
        update(db.organizations).where(o.id == organization_id).values(**data.model_dump())
    )
    return get(conn, organization_id)


def _links(organization_id: int):
    """Its contacts, its deals, and the activities that go with them."""
    contact_ids = select(c.id).where(c.organization_id == organization_id)
    deal_ids = select(d.id).where(d.organization_id == organization_id)
    # An activity that is also on another organization's deal stays there (decision 5).
    activity = or_(
        a.deal_id.in_(deal_ids), and_(a.contact_id.in_(contact_ids), a.deal_id.is_(None))
    )
    return contact_ids, deal_ids, activity


def delete_impact(conn: Connection, organization_id: int) -> OrganizationImpact:
    get(conn, organization_id)
    _, _, their_activities = _links(organization_id)
    return OrganizationImpact(
        contacts=conn.scalar(select(func.count()).where(c.organization_id == organization_id)),
        deals=conn.scalar(select(func.count()).where(d.organization_id == organization_id)),
        activities=conn.scalar(select(func.count(a.id)).where(their_activities)),
    )


def remove(conn: Connection, organization_id: int, today: date) -> None:
    get(conn, organization_id)
    contact_ids, _, their_activities = _links(organization_id)
    conn.execute(delete(db.activities).where(their_activities))
    conn.execute(
        update(db.activities).where(a.contact_id.in_(contact_ids)).values(contact_id=None)
    )
    for deal in deals.find(conn, today, d.organization_id == organization_id):
        deals.remove(conn, deal.id, today)
    conn.execute(delete(db.contacts).where(c.organization_id == organization_id))
    conn.execute(delete(db.organizations).where(o.id == organization_id))


router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("")
def list_organizations(conn: Conn) -> list[OrganizationOut]:
    return find(conn)


@router.post("", status_code=201)
def create_organization(data: OrganizationIn, conn: Conn) -> OrganizationOut:
    return create(conn, data)


@router.get("/{organization_id}")
def get_organization(organization_id: int, conn: Conn, today: Today) -> OrganizationPage:
    return page(conn, organization_id, today)


@router.put("/{organization_id}")
def update_organization(
    organization_id: int, data: OrganizationIn, conn: Conn
) -> OrganizationOut:
    return change(conn, organization_id, data)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: int, conn: Conn, today: Today) -> None:
    remove(conn, organization_id, today)


@router.get("/{organization_id}/delete-impact")
def get_organization_delete_impact(organization_id: int, conn: Conn) -> OrganizationImpact:
    return delete_impact(conn, organization_id)
