"""The rules that several features share, and the field types built on them."""

from datetime import date, datetime, timedelta
from decimal import ROUND_HALF_UP, Decimal
from typing import Annotated, Any, Literal

from fastapi import Depends, HTTPException
from pydantic import AfterValidator, BeforeValidator, PlainSerializer
from sqlalchemy import ColumnElement, and_, false

from backend import db

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]

# In pipeline order.
STAGE_PROBABILITY: dict[Stage, int] = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}
STAGES: list[Stage] = list(STAGE_PROBABILITY)
OPEN_STAGES: list[Stage] = ["new", "qualified", "proposal", "negotiation"]
STAGE_NAME: dict[Stage, str] = {stage: stage.capitalize() for stage in STAGES}

UPCOMING_DAYS = 14

FollowUpState = Literal["overdue", "due", "done"]


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    return is_open(stage) and close_date is not None and close_date < today


def expected_revenue(value: Decimal, probability: int) -> Decimal:
    return to_cents(value * probability / 100)


def to_cents(amount: Decimal) -> Decimal:
    return amount.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def follow_up_state(follow_up_date: date | None, done: bool, today: date) -> FollowUpState | None:
    if follow_up_date is None:
        return None
    if done:
        return "done"
    return "overdue" if follow_up_date < today else "due"


def follow_up_overdue(today: date) -> ColumnElement[bool]:
    a = db.activities.c
    return and_(a.follow_up_done == false(), a.follow_up_date < today)


def follow_up_upcoming(today: date) -> ColumnElement[bool]:
    a = db.activities.c
    last = today + timedelta(days=UPCOMING_DAYS)
    return and_(a.follow_up_done == false(), a.follow_up_date.between(today, last))


def _today(today: date | None = None) -> date:
    """The browser sends its own date, so "today" is the user's (decision 10)."""
    return today or date.today()


Today = Annotated[date, Depends(_today)]


def local_now(today: date) -> datetime:
    """The time now, on the user's date."""
    return datetime.combine(today, datetime.now().time().replace(microsecond=0))


# ---- Errors ----


def field_error(field: str, message: str) -> HTTPException:
    """A 422 in the same shape as FastAPI's own, so forms can show it by the field."""
    return HTTPException(
        422, detail=[{"loc": ["body", field], "msg": message, "type": "value_error"}]
    )


def not_found(kind: str) -> HTTPException:
    return HTTPException(404, detail=f"This {kind} no longer exists.")


# ---- Field types ----


def _required(text: str) -> str:
    text = text.strip()
    if not text:
        raise ValueError("This field is required.")
    return text


def _blank_to_none(value: Any) -> Any:
    if isinstance(value, str):
        return value.strip() or None
    return value


RequiredText = Annotated[str, AfterValidator(_required)]
OptionalText = Annotated[str | None, BeforeValidator(_blank_to_none)]
# Money is a Decimal here and a plain number in JSON.
Money = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]
