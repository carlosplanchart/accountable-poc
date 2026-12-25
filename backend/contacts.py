"""Contacts: the people we deal with."""

import re
from datetime import date
from typing import Annotated, Literal

from fastapi import APIRouter
from pydantic import AfterValidator, BaseModel
from sqlalchemy import ColumnElement, Connection, delete, func, insert, or_, select, update

from backend import activities, db, deals
from backend.activities import ActivityOut
from backend.db import Conn
from backend.deals import DealOut
from backend.rules import OptionalText, RequiredText, Today, field_error, not_found

c, o, d, a = db.contacts.c, db.organizations.c, db.deals.c, db.activities.c

Status = Literal["lead", "qualified", "customer"]


def _looks_like_email(email: str | None) -> str | None:
    if email is not None and not re.fullmatch(r"[^\s@]+@[^\s@.]+(\.[^\s@.]+)+", email):
        raise ValueError("Enter an email address like name@example.com.")
    return email


class ContactIn(BaseModel):
    name: RequiredText
    email: Annotated[OptionalText, AfterValidator(_looks_like_email)] = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int
    status: Status = "lead"


class ContactOut(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    organization_id: int
    organization_name: str
    status: Status


class ContactPage(ContactOut):
    deals: list[DealOut]


class ContactImpact(BaseModel):
    activities: int
    deals_unlinked: int


def find(conn: Connection, *where: ColumnElement[bool]) -> list[ContactOut]:
    query = (
        select(db.contacts, o.name.label("organization_name"))
        .join(db.organizations, c.organization_id == o.id)
        .where(*where)
        .order_by(func.lower(c.name), c.id)
    )
    return [ContactOut(**row) for row in conn.execute(query).mappings()]


def get(conn: Connection, contact_id: int) -> ContactOut:
    found = find(conn, c.id == contact_id)
    if not found:
        raise not_found("contact")
    return found[0]


def page(conn: Connection, contact_id: int, today: date) -> ContactPage:
    contact = get(conn, contact_id)
    return ContactPage(
        **contact.model_dump(), deals=deals.find(conn, today, d.main_contact_id == contact_id)
    )


def _check_organization(conn: Connection, organization_id: int) -> None:
    if not conn.scalar(select(o.id).where(o.id == organization_id)):
        raise field_error("organization_id", "This organization no longer exists.")


def create(conn: Connection, data: ContactIn) -> ContactOut:
    _check_organization(conn, data.organization_id)
    result = conn.execute(insert(db.contacts).values(**data.model_dump()))
    return get(conn, result.inserted_primary_key[0])


def change(conn: Connection, contact_id: int, data: ContactIn) -> ContactOut:
    old = get(conn, contact_id)
    _check_organization(conn, data.organization_id)
    if data.organization_id != old.organization_id:
        # A deal's main contact has to belong to the deal's organization (R-FRM-5).
        count = conn.scalar(select(func.count()).where(d.main_contact_id == contact_id))
        if count:
            what = "1 deal" if count == 1 else f"{count} deals"
            raise field_error(
                "organization_id",
                f"{old.name} is the main contact on {what} at {old.organization_name}. "
                "Choose another main contact there first.",
            )
    conn.execute(update(db.contacts).where(c.id == contact_id).values(**data.model_dump()))
    return get(conn, contact_id)


def timeline(conn: Connection, contact_id: int, today: date) -> list[ActivityOut]:
    """Their own activities, and those on the deals where they are the main contact."""
    get(conn, contact_id)
    their_deals = select(d.id).where(d.main_contact_id == contact_id)
    return activities.newest(
        conn, today, or_(a.contact_id == contact_id, a.deal_id.in_(their_deals))
    )


def delete_impact(conn: Connection, contact_id: int) -> ContactImpact:
    get(conn, contact_id)
    return ContactImpact(
        activities=conn.scalar(
            select(func.count()).where(a.contact_id == contact_id, a.deal_id.is_(None))
        ),
        deals_unlinked=conn.scalar(select(func.count()).where(d.main_contact_id == contact_id)),
    )


def remove(conn: Connection, contact_id: int) -> None:
    get(conn, contact_id)
    # A deal never loses its history: what is also on a deal stays there (decision 5).
    conn.execute(
        update(db.activities)
        .where(a.contact_id == contact_id, a.deal_id.is_not(None))
        .values(contact_id=None)
    )
    conn.execute(delete(db.activities).where(a.contact_id == contact_id))
    conn.execute(
        update(db.deals).where(d.main_contact_id == contact_id).values(main_contact_id=None)
    )
    conn.execute(delete(db.contacts).where(c.id == contact_id))


router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("")
def list_contacts(conn: Conn, status: Status | None = None) -> list[ContactOut]:
    return find(conn, *([c.status == status] if status else []))


@router.post("", status_code=201)
def create_contact(data: ContactIn, conn: Conn) -> ContactOut:
    return create(conn, data)


@router.get("/{contact_id}")
def get_contact(contact_id: int, conn: Conn, today: Today) -> ContactPage:
    return page(conn, contact_id, today)


@router.put("/{contact_id}")
def update_contact(contact_id: int, data: ContactIn, conn: Conn) -> ContactOut:
    return change(conn, contact_id, data)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Conn) -> None:
    remove(conn, contact_id)


@router.get("/{contact_id}/timeline")
def get_contact_timeline(contact_id: int, conn: Conn, today: Today) -> list[ActivityOut]:
    return timeline(conn, contact_id, today)


@router.get("/{contact_id}/delete-impact")
def get_contact_delete_impact(contact_id: int, conn: Conn) -> ContactImpact:
    return delete_impact(conn, contact_id)
