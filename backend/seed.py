"""The sample data. `python -m backend.seed` deletes everything and loads it again.

Every date is an offset from today, so the data never goes stale (decision 9).
The names and amounts are the same on every reset.
"""

import argparse
import random
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, delete, insert, inspect

from backend import db
from backend.activities import stage_change_text
from backend.rules import STAGE_PROBABILITY, Stage

ORGANIZATIONS = [
    # name, website, industry, notes
    ("Lumen Software", "lumensoftware.example", "Software", "Renews every January. Prefers annual billing."),
    ("Ironvale Manufacturing", "ironvale.example", "Manufacturing", "Two plants. IT decisions go through Dev Patel."),
    ("Harbor Health", "harborhealth.example", "Healthcare", "Needs a data protection review before signing."),
    (
        "Brightside Retail",
        "brightsideretail.example",
        "Retail",
        "42 stores. Nothing goes live in November or December.",
    ),
    ("Northwind Logistics", "northwindlogistics.example", "Logistics", "Fleet of 180 vehicles across three depots."),
    ("Crestline Finance", "crestlinefinance.example", "Finance", "Procurement takes about six weeks."),
    ("Westbrook College", "westbrookcollege.example", "Education", "Budget is set in April for the new school year."),
    ("Seaview Hotels", "seaviewhotels.example", "Hospitality", "Nine hotels. Quietest in January and February."),
    ("Pinegrove Clinics", "pinegroveclinics.example", "Healthcare", "Introduced by Harbor Health."),
    ("Atlas Freight", "atlasfreight.example", "Logistics", None),
    (
        "Copperfield Foods",
        "copperfieldfoods.example",
        "Manufacturing",
        "Family business. Visit in person when possible.",
    ),
    ("Juniper Analytics", "juniperanalytics.example", "Software", None),
]

CONTACTS = [
    # name, job title, organization, status
    ("Marco Rossi", "Head of Data", "Lumen Software", "customer"),
    ("Priya Nair", "Finance Director", "Lumen Software", "customer"),
    ("Tom Becker", "Support Manager", "Lumen Software", "lead"),
    ("Dev Patel", "IT Director", "Ironvale Manufacturing", "customer"),
    ("Helen Marsh", "Plant Manager", "Ironvale Manufacturing", "qualified"),
    ("Luis Ortega", "Procurement Lead", "Ironvale Manufacturing", "lead"),
    ("Aisha Khan", "Chief Operating Officer", "Harbor Health", "customer"),
    ("Ben Foster", "Clinical Systems Lead", "Harbor Health", "qualified"),
    ("Grace Lee", "Privacy Officer", "Harbor Health", "lead"),
    ("Kim Sato", "Store Systems Manager", "Brightside Retail", "customer"),
    ("Nina Petrova", "Marketing Director", "Brightside Retail", "qualified"),
    ("Owen Hughes", "Buyer", "Brightside Retail", "lead"),
    ("Jordan Shaw", "Fleet Manager", "Northwind Logistics", "qualified"),
    ("Carla Mendes", "Operations Director", "Northwind Logistics", "customer"),
    ("Sam Whitfield", "Depot Supervisor", "Northwind Logistics", "lead"),
    ("Oliver Brandt", "Head of Treasury", "Crestline Finance", "customer"),
    ("Yuki Tanaka", "Compliance Manager", "Crestline Finance", "qualified"),
    ("Ravi Menon", "Payroll Manager", "Crestline Finance", "lead"),
    ("Tara Lin", "IT Lead", "Westbrook College", "qualified"),
    ("David Okafor", "Dean of Studies", "Westbrook College", "lead"),
    ("Emma Walsh", "Digital Manager", "Seaview Hotels", "qualified"),
    ("Pierre Laurent", "General Manager", "Seaview Hotels", "customer"),
    ("Sofia Reyes", "Revenue Manager", "Seaview Hotels", "lead"),
    ("Maya Goldberg", "Practice Manager", "Pinegrove Clinics", "qualified"),
    ("Chris Dalton", "IT Coordinator", "Pinegrove Clinics", "lead"),
    ("Ingrid Olsen", "Head of Operations", "Atlas Freight", "customer"),
    ("Leo Fischer", "Transport Planner", "Atlas Freight", "lead"),
    ("Rosa Copperfield", "Managing Director", "Copperfield Foods", "customer"),
    ("Amir Haddad", "Production Manager", "Copperfield Foods", "qualified"),
    ("Zoe Carter", "Founder", "Juniper Analytics", "lead"),
]

# Open deals close a number of days from today. A minus sign means late.
OPEN_DEALS: list[tuple[str, str, str | None, Stage, int, int, int | None]] = [
    # name, organization, main contact, stage, value, close in days, probability set by hand
    ("Fleet tracking pilot", "Northwind Logistics", "Jordan Shaw", "new", 24_000, 82, None),
    ("Clinic scheduling", "Pinegrove Clinics", "Maya Goldberg", "new", 18_500, 67, None),
    ("POS upgrade", "Brightside Retail", None, "new", 36_000, 108, None),
    ("Analytics add-on", "Lumen Software", "Marco Rossi", "new", 12_000, 40, None),
    ("Campus Wi-Fi survey", "Westbrook College", "Tara Lin", "new", 9_500, -8, None),
    ("Reporting starter", "Juniper Analytics", "Zoe Carter", "new", 5_500, 55, None),
    ("Warehouse sensors", "Ironvale Manufacturing", "Helen Marsh", "qualified", 62_000, 68, None),
    ("Loyalty platform", "Brightside Retail", "Nina Petrova", "qualified", 48_000, 59, None),
    ("Booking engine", "Seaview Hotels", "Emma Walsh", "qualified", 27_500, -13, None),
    ("Compliance reporting", "Crestline Finance", "Yuki Tanaka", "qualified", 55_000, 118, None),
    ("Traceability system", "Copperfield Foods", "Amir Haddad", "qualified", 71_000, 95, 40),
    ("ERP integration", "Ironvale Manufacturing", "Dev Patel", "proposal", 240_000, 39, None),
    ("Patient portal", "Harbor Health", "Aisha Khan", "proposal", 84_000, 54, None),
    ("Route optimization", "Northwind Logistics", "Jordan Shaw", "proposal", 46_000, -5, None),
    ("Learning portal", "Westbrook College", "Tara Lin", "proposal", 31_000, 33, None),
    ("Treasury dashboard", "Crestline Finance", "Oliver Brandt", "negotiation", 142_000, 36, None),
    ("Data platform renewal", "Lumen Software", "Marco Rossi", "negotiation", 96_000, 31, 90),
    ("Guest app rollout", "Seaview Hotels", "Emma Walsh", "negotiation", 38_000, 32, None),
]

# Closed deals closed on a day of the month, a number of months ago.
CLOSED_DEALS: list[tuple[str, str, str, Stage, int, int, int]] = [
    # name, organization, main contact, stage, value, months ago, day
    ("Store rollout phase 1", "Brightside Retail", "Kim Sato", "won", 140_000, 0, 5),
    ("Annual support", "Lumen Software", "Priya Nair", "won", 52_000, 1, 20),
    ("Driver app", "Atlas Freight", "Ingrid Olsen", "won", 86_000, 2, 14),
    ("Telehealth module", "Harbor Health", "Aisha Khan", "won", 45_000, 4, 14),
    ("Treasury migration", "Crestline Finance", "Oliver Brandt", "won", 118_000, 5, 9),
    ("Front desk tablets", "Seaview Hotels", "Pierre Laurent", "won", 24_000, 7, 21),
    ("Line monitoring", "Copperfield Foods", "Rosa Copperfield", "won", 72_000, 8, 17),
    ("Depot dashboards", "Northwind Logistics", "Carla Mendes", "won", 38_500, 10, 11),
    ("Kiosk pilot", "Seaview Hotels", "Emma Walsh", "lost", 22_000, 2, 2),
    ("Payroll sync", "Crestline Finance", "Ravi Menon", "lost", 30_000, 3, 12),
    ("Timetable planner", "Westbrook College", "David Okafor", "lost", 16_000, 6, 24),
    ("Spare parts portal", "Ironvale Manufacturing", "Luis Ortega", "lost", 41_000, 9, 18),
]

# The stages each open deal has been through, with how many days ago it moved.
OPEN_MOVES = {
    "Warehouse sensors": [("new", "qualified", 12)],
    "Loyalty platform": [("new", "qualified", 20)],
    "Booking engine": [("new", "qualified", 34)],
    "Compliance reporting": [("new", "qualified", 6)],
    "Traceability system": [("new", "qualified", 9)],
    "ERP integration": [("new", "qualified", 41), ("qualified", "proposal", 15)],
    "Patient portal": [("qualified", "proposal", 11)],
    "Route optimization": [("qualified", "proposal", 27)],
    "Learning portal": [("qualified", "proposal", 8)],
    "Treasury dashboard": [("qualified", "proposal", 30), ("proposal", "negotiation", 7)],
    "Data platform renewal": [("qualified", "proposal", 25), ("proposal", "negotiation", 10)],
    "Guest app rollout": [("qualified", "proposal", 19), ("proposal", "negotiation", 1)],
}
# Where each lost deal was when it was lost. Won deals were in negotiation.
LOST_FROM = {
    "Kiosk pilot": "proposal",
    "Payroll sync": "qualified",
    "Timetable planner": "new",
    "Spare parts portal": "negotiation",
}

# type, contact, deal, description, days ago, follow-up in days, follow-up done
ACTIVITIES = [
    # Overdue follow-ups
    ("email", None, "Route optimization", "Send revised quote", 9, -7, False),
    ("call", "Dev Patel", None, "Chase signed NDA", 8, -4, False),
    ("call", "Emma Walsh", None, "Call back about budget", 6, -2, False),
    ("note", None, "Campus Wi-Fi survey", "Confirm the survey date with the college", 12, -3, False),
    # Upcoming follow-ups
    ("call", None, "Treasury dashboard", "Demo for the finance team", 3, 0, False),
    ("email", "Priya Nair", None, "Send onboarding pack", 4, 6, False),
    ("note", "Kim Sato", None, "Check in after the rollout", 5, 12, False),
    ("call", None, "ERP integration", "Walk through the project plan", 2, 3, False),
    ("email", None, "Patient portal", "Share the data protection answers", 4, 8, False),
    # Further ahead than 14 days
    ("note", "Pierre Laurent", None, "Plan the yearly review", 10, 30, False),
    # Done
    ("email", None, "Data platform renewal", "Sent the renewal terms", 13, -6, True),
    ("call", None, "Loyalty platform", "Agreed the workshop agenda", 16, -9, True),
    ("note", "Carla Mendes", None, "Asked for a reference for a new customer", 21, -14, True),
    # No follow-up
    ("call", "Oliver Brandt", None, "Walked through the pricing tiers", 1, None, False),
    ("email", None, "ERP integration", "Sent the revised proposal", 1, None, False),
    ("note", None, "Data platform renewal", "Budget approved for the first quarter", 2, None, False),
    ("call", "Tara Lin", None, "Introduced the support team", 6, None, False),
    ("note", None, "Guest app rollout", "Pilot hotel is happy with the test version", 4, None, False),
    ("email", None, "Fleet tracking pilot", "Sent the hardware price list", 7, None, False),
    ("call", None, "Clinic scheduling", "First call. Three clinics, 40 staff", 5, None, False),
    ("note", None, "Analytics add-on", "Interested once the renewal is signed", 11, None, False),
    ("call", None, "Warehouse sensors", "Site visit booked for the main plant", 9, None, False),
    ("email", None, "Compliance reporting", "Shared two example reports", 5, None, False),
    ("note", None, "Traceability system", "Wants to be live before the audit", 7, None, False),
    ("call", "Zoe Carter", None, "Met at the trade fair. Small team, growing fast", 14, None, False),
    ("email", "Grace Lee", None, "Sent our security overview", 17, None, False),
    ("call", "Leo Fischer", None, "Asked about route planning. Call again next quarter", 23, None, False),
    ("note", "Chris Dalton", None, "Runs the network at all three clinics", 26, None, False),
    ("email", None, "Booking engine", "Asked for a new decision date", 15, None, False),
    ("call", "Rosa Copperfield", None, "Happy with line monitoring after eight months", 18, None, False),
    ("email", None, "Reporting starter", "Sent a link to the demo", 8, None, False),
    ("note", None, "Learning portal", "Compared with two other suppliers", 13, None, False),
]


def _month_back(today: date, months: int, day: int) -> date:
    """A day of an earlier month. In this month, never later than today."""
    index = today.year * 12 + today.month - 1 - months
    if months == 0:
        day = min(day, today.day)
    return date(index // 12, index % 12 + 1, day)


def seed(conn: Connection, today: date) -> None:
    """Empty the tables and load the sample data, as one transaction."""
    rng = random.Random(2026)

    def at(day: date) -> datetime:
        return datetime.combine(day, time(rng.randint(9, 16), rng.randrange(0, 60, 5)))

    def ago(days: int) -> datetime:
        return at(today - timedelta(days=days))

    for table in (db.activities, db.deals, db.contacts, db.organizations):
        conn.execute(delete(table))

    added = datetime.combine(today - timedelta(days=400), time(9))
    stamps = {"created_at": added, "updated_at": added}

    organization_ids = {name: i for i, (name, *_) in enumerate(ORGANIZATIONS, 1)}
    websites = {name: website for name, website, *_ in ORGANIZATIONS}
    conn.execute(
        insert(db.organizations),
        [
            dict(id=organization_ids[name], name=name, website=website, industry=industry, notes=notes, **stamps)
            for name, website, industry, notes in ORGANIZATIONS
        ],
    )

    contact_ids = {name: i for i, (name, *_) in enumerate(CONTACTS, 1)}
    conn.execute(
        insert(db.contacts),
        [
            dict(
                id=contact_ids[name],
                name=name,
                email=f"{name.lower().replace(' ', '.')}@{websites[organization]}",
                # 555-01xx numbers are set aside for made-up people.
                phone=f"({rng.randint(201, 989)}) 555-01{contact_ids[name]:02}",
                job_title=job_title,
                organization_id=organization_ids[organization],
                status=status,
                **stamps,
            )
            for name, job_title, organization, status in CONTACTS
        ],
    )

    deals = [
        (name, organization, contact, stage, value, today + timedelta(days=days), by_hand)
        for name, organization, contact, stage, value, days, by_hand in OPEN_DEALS
    ] + [
        (name, organization, contact, stage, value, _month_back(today, months, day), None)
        for name, organization, contact, stage, value, months, day in CLOSED_DEALS
    ]
    deal_ids = {name: i for i, (name, *_) in enumerate(deals, 1)}
    next_position = dict.fromkeys(STAGE_PROBABILITY, 0)
    rows, moves = [], []
    for name, organization, contact, stage, value, close_date, by_hand in deals:
        rows.append(
            dict(
                id=deal_ids[name],
                name=name,
                organization_id=organization_ids[organization],
                main_contact_id=contact_ids[contact] if contact else None,
                stage=stage,
                value=value,
                probability=STAGE_PROBABILITY[stage] if by_hand is None else by_hand,
                close_date=close_date,
                position=next_position[stage],
                **stamps,
            )
        )
        next_position[stage] += 1
        if stage == "won":
            moves.append((name, "negotiation", "won", at(close_date)))
        elif stage == "lost":
            moves.append((name, LOST_FROM[name], "lost", at(close_date)))
        else:
            moves += [(name, old, new, ago(days)) for old, new, days in OPEN_MOVES.get(name, [])]
    conn.execute(insert(db.deals), rows)

    entries = [
        {
            "type": kind,
            "contact_id": contact_ids[contact] if contact else None,
            "deal_id": deal_ids[deal] if deal else None,
            "description": description,
            "occurred_at": ago(days),
            "follow_up_date": None if follow_up is None else today + timedelta(days=follow_up),
            "follow_up_done": done,
        }
        for kind, contact, deal, description, days, follow_up, done in ACTIVITIES
    ] + [
        {
            "type": "stage_change",
            "contact_id": None,
            "deal_id": deal_ids[name],
            "description": stage_change_text(old, new),
            "occurred_at": moment,
            "follow_up_date": None,
            "follow_up_done": False,
        }
        for name, old, new, moment in moves
    ]
    entries.sort(key=lambda entry: entry["occurred_at"])
    conn.execute(
        insert(db.activities),
        [dict(id=i, created_at=e["occurred_at"], updated_at=e["occurred_at"], **e) for i, e in enumerate(entries, 1)],
    )


def seed_if_new() -> None:
    """The first time the app starts, create the database and fill it (R-RUN-2)."""
    engine = db.get_engine()
    if inspect(engine).has_table("organizations"):
        return
    db.metadata.create_all(engine)
    with engine.begin() as conn:
        seed(conn, date.today())


def main() -> None:
    parser = argparse.ArgumentParser(description="Reset the data to the sample data.")
    parser.add_argument("--today", type=date.fromisoformat, default=date.today(), help="YYYY-MM-DD, for the tests")
    today = parser.parse_args().today
    engine = db.get_engine()
    db.metadata.create_all(engine)
    with engine.begin() as conn:
        seed(conn, today)
    print("The sample data is loaded.")


if __name__ == "__main__":
    main()
