"""The dashboard: every figure is worked out here from the current data."""

import calendar
from datetime import date
from decimal import Decimal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import Connection

from backend import activities, deals
from backend.activities import ActivityOut
from backend.db import Conn
from backend.deals import DealOut
from backend.rules import (
    OPEN_STAGES,
    Money,
    Stage,
    Today,
    follow_up_overdue,
    follow_up_upcoming,
    is_open,
)

MONTHS = 12
RECENT = 10


class Greeting(BaseModel):
    text: str
    highlight: str  # The phrase of the text that is set in green


class KeyFigures(BaseModel):
    won_this_month: Money
    won_last_month: Money
    won_change_percent: int | None  # None when nothing was won last month
    won_12_months: Money
    open_value: Money
    open_count: int
    expected_revenue: Money
    win_rate: int | None  # A percentage. None when no deals closed


class Month(BaseModel):
    month: str  # "2026-12"
    won_count: int
    won_revenue: Money
    lost_count: int


class StageFigure(BaseModel):
    stage: Stage
    count: int
    value: Money


class FollowUps(BaseModel):
    overdue: list[ActivityOut]
    upcoming: list[ActivityOut]


class Dashboard(BaseModel):
    greeting: Greeting
    figures: KeyFigures
    monthly: list[Month]
    funnel: list[StageFigure]
    pipeline_by_stage: list[StageFigure]
    follow_ups: FollowUps
    recent: list[ActivityOut]


def _value(found: list[DealOut]) -> Decimal:
    return sum((deal.value for deal in found), Decimal(0))


def _month_keys(today: date) -> list[str]:
    """The 12 months up to and including this one, oldest first."""
    this = today.year * 12 + today.month - 1
    return [f"{m // 12}-{m % 12 + 1:02}" for m in range(this - MONTHS + 1, this + 1)]


def _monthly(found: list[DealOut], today: date) -> list[Month]:
    months = []
    for key in _month_keys(today):
        closed = [x for x in found if x.close_date and x.close_date.isoformat()[:7] == key]
        won = [x for x in closed if x.stage == "won"]
        lost = [x for x in closed if x.stage == "lost"]
        months.append(
            Month(month=key, won_count=len(won), won_revenue=_value(won), lost_count=len(lost))
        )
    return months


def _figures(open_deals: list[DealOut], monthly: list[Month]) -> KeyFigures:
    this, last = monthly[-1].won_revenue, monthly[-2].won_revenue
    won, lost = sum(m.won_count for m in monthly), sum(m.lost_count for m in monthly)
    return KeyFigures(
        won_this_month=this,
        won_last_month=last,
        won_change_percent=round((this / last - 1) * 100) if last else None,
        won_12_months=sum((m.won_revenue for m in monthly), Decimal(0)),
        open_value=_value(open_deals),
        open_count=len(open_deals),
        expected_revenue=sum((x.expected_revenue for x in open_deals), Decimal(0)),
        win_rate=round(100 * won / (won + lost)) if won + lost else None,
    )


def _funnel(found: list[DealOut]) -> list[StageFigure]:
    """What reached each stage: open at that stage or a later one, plus deals won."""
    path: list[Stage] = [*OPEN_STAGES, "won"]
    bands = []
    for i, stage in enumerate(path):
        reached = [x for x in found if x.stage in path[i:]]
        bands.append(StageFigure(stage=stage, count=len(reached), value=_value(reached)))
    return bands


def _by_stage(found: list[DealOut]) -> list[StageFigure]:
    columns = {stage: [x for x in found if x.stage == stage] for stage in OPEN_STAGES}
    return [StageFigure(stage=s, count=len(x), value=_value(x)) for s, x in columns.items()]


def _greeting(monthly: list[Month], overdue: int, late: int, today: date) -> Greeting:
    *earlier, this = [m.won_revenue for m in monthly]
    if this > max(earlier):
        return Greeting(
            text=f"{calendar.month_name[today.month]} is your best month of the last 12.",
            highlight="best month",
        )
    if overdue:
        many = f"{overdue} follow-ups" if overdue > 1 else "1 follow-up"
        return Greeting(text=f"{many} {'are' if overdue > 1 else 'is'} overdue.", highlight=many)
    if late:
        many = f"{late} deals" if late > 1 else "1 deal"
        return Greeting(text=f"{many} {'are' if late > 1 else 'is'} running late.", highlight=many)
    return Greeting(text="Here's where sales stand.", highlight="where sales stand")


def dashboard(conn: Connection, today: date) -> Dashboard:
    found = deals.find(conn, today)
    open_deals = [x for x in found if is_open(x.stage)]
    monthly = _monthly(found, today)
    overdue = activities.by_follow_up(conn, today, follow_up_overdue(today))
    return Dashboard(
        greeting=_greeting(monthly, len(overdue), sum(x.is_late for x in open_deals), today),
        figures=_figures(open_deals, monthly),
        monthly=monthly,
        funnel=_funnel(found),
        pipeline_by_stage=_by_stage(found),
        follow_ups=FollowUps(
            overdue=overdue,
            upcoming=activities.by_follow_up(conn, today, follow_up_upcoming(today)),
        ),
        recent=activities.newest(conn, today, limit=RECENT),
    )


router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("")
def get_dashboard(conn: Conn, today: Today) -> Dashboard:
    return dashboard(conn, today)
