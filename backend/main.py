"""
House Tax Portal - FastAPI backend (VTU community project)

All data is SIMULATED (see generate_data.py).
Run:
    python generate_data.py              # once, creates ./data/*.csv
    uvicorn main:app --reload --port 8000
API docs open at http://localhost:8000/docs
"""

import csv
import os
import random
from datetime import date, datetime
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")

CURRENT_FY = "2025-26"
ALL_FYS = ["2023-24", "2024-25", "2025-26"]
PENALTY_RATE = 0.05  # PLACEHOLDER: replace with your panchayat's real late-fee rule

# Demo officer login (use real authentication in a real deployment)
OFFICER_USER = "officer"
OFFICER_PASS = "officer123"
OFFICER_TOKEN = "demo-officer-token"

PAYMENT_FIELDS = ["payment_id", "property_id", "fy", "group", "due_date", "status",
                  "payment_date", "days_from_due", "channel", "reminder_sent",
                  "time_taken_min", "amount_paid"]
QUERY_FIELDS = ["query_id", "property_id", "fy", "group", "topic", "channel",
                "response_hours", "status", "details", "created_at", "response"]


# ---------------------------------------------------------------- data layer
def _load(name):
    path = os.path.join(DATA_DIR, name)
    if not os.path.exists(path):
        raise SystemExit(f"data/{name} not found. Run:  python generate_data.py")
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def _num(v, cast=int):
    return cast(v) if v not in ("", None) else None


properties = {}
for r in _load("properties.csv"):
    r["annual_tax"] = int(r["annual_tax"])
    properties[r["property_id"]] = r

payments = []
for r in _load("payments.csv"):
    r["payment_id"] = int(r["payment_id"])
    r["amount_paid"] = int(r["amount_paid"] or 0)
    r["reminder_sent"] = int(r["reminder_sent"] or 0)
    r["time_taken_min"] = _num(r["time_taken_min"])
    r["days_from_due"] = _num(r["days_from_due"])
    payments.append(r)
pay_index = {(r["property_id"], r["fy"]): r for r in payments}

queries = []
for r in _load("queries.csv"):
    r["query_id"] = int(r["query_id"])
    r["response_hours"] = _num(r["response_hours"], float)
    r["status"] = "resolved"
    r.setdefault("details", "")
    r.setdefault("created_at", "")
    r.setdefault("response", "")
    queries.append(r)


def _save(filename, rows, fields):
    with open(os.path.join(DATA_DIR, filename), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        for r in rows:
            w.writerow({k: ("" if r.get(k) is None else r.get(k)) for k in fields})


def _property_view(pid):
    p = properties[pid]
    row = pay_index[(pid, CURRENT_FY)]
    paid = row["status"] != "unpaid"
    penalty = 0 if paid else round(p["annual_tax"] * PENALTY_RATE)
    return {
        "property_id": pid,
        "owner_name": p["owner_name"],
        "ward": p["ward"],
        "property_type": p["property_type"],
        "annual_tax": p["annual_tax"],
        "fy": CURRENT_FY,
        "due_date": row["due_date"],
        "status": "paid" if paid else "overdue",
        "penalty": penalty,
        "paid_on": row["payment_date"] if paid else None,
        "receipt_no": f"RCPT-{row['payment_id']:06d}" if paid else None,
    }


def _reminder_message(pid):
    v = _property_view(pid)
    total = v["annual_tax"] + v["penalty"]
    return (f"Dear {v['owner_name']}, your house tax of Rs. {total} for {v['fy']} "
            f"(Property {pid}) is overdue. A late penalty applies. "
            f"Please pay online or at the panchayat office.")


def _avg(vals):
    vals = [v for v in vals if v is not None]
    return round(sum(vals) / len(vals), 1) if vals else 0


def _pct(n, d):
    return round(100 * n / d, 1) if d else 0


# ----------------------------------------------------------------- app setup
app = FastAPI(title="House Tax Portal API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def require_officer(x_officer_token: Optional[str] = Header(None)):
    if x_officer_token != OFFICER_TOKEN:
        raise HTTPException(status_code=401, detail="Officer login required")


class PayRequest(BaseModel):
    property_id: str
    method: str = "UPI"


class QueryRequest(BaseModel):
    property_id: str
    topic: str
    details: str = ""


class RespondRequest(BaseModel):
    response: str


class LoginRequest(BaseModel):
    username: str
    password: str


# ------------------------------------------------------------ citizen routes
@app.get("/api/demo-ids")
def demo_ids():
    """A few property IDs for the demo buttons: one paid, three unpaid."""
    paid, unpaid = [], []
    for pid in properties:
        row = pay_index[(pid, CURRENT_FY)]
        (paid if row["status"] != "unpaid" else unpaid).append(pid)
    return {"ids": paid[:1] + unpaid[:3]}


@app.get("/api/properties/search")
def search_property(q: str):
    term = q.strip().lower()
    if not term:
        raise HTTPException(400, "Enter a property ID or owner name")
    for pid in properties:
        if pid.lower() == term:
            return _property_view(pid)
    for pid, p in properties.items():
        if term in p["owner_name"].lower():
            return _property_view(pid)
    raise HTTPException(404, "No property found")


@app.post("/api/payments")
def make_payment(req: PayRequest):
    pid = req.property_id
    if pid not in properties:
        raise HTTPException(404, "No property found")
    row = pay_index[(pid, CURRENT_FY)]
    if row["status"] != "unpaid":
        raise HTTPException(400, "This property is already paid")
    view = _property_view(pid)
    today = date.today()
    due = date.fromisoformat(row["due_date"])
    row["status"] = "on_time" if today <= due else "late"
    row["payment_date"] = today.isoformat()
    row["days_from_due"] = (today - due).days
    row["channel"] = "online"
    row["time_taken_min"] = random.randint(5, 10)
    row["amount_paid"] = view["annual_tax"] + view["penalty"]
    _save("payments.csv", payments, PAYMENT_FIELDS)
    return {"receipt_no": f"RCPT-{row['payment_id']:06d}", "paid_on": row["payment_date"],
            "amount": row["amount_paid"], "method": req.method}


@app.post("/api/queries")
def raise_query(req: QueryRequest):
    if req.property_id not in properties:
        raise HTTPException(404, "No property found")
    q = {
        "query_id": max([x["query_id"] for x in queries], default=0) + 1,
        "property_id": req.property_id,
        "fy": CURRENT_FY,
        "group": properties[req.property_id]["group"],
        "topic": req.topic,
        "channel": "portal",
        "response_hours": None,
        "status": "open",
        "details": req.details,
        "created_at": datetime.now().isoformat(timespec="seconds"),
        "response": "",
    }
    queries.append(q)
    _save("queries.csv", queries, QUERY_FIELDS)
    return q


@app.get("/api/queries/{property_id}")
def property_queries(property_id: str):
    return [q for q in queries if q["property_id"] == property_id and q["created_at"]]


# ------------------------------------------------------------ officer routes
@app.post("/api/officer/login")
def officer_login(req: LoginRequest):
    if req.username == OFFICER_USER and req.password == OFFICER_PASS:
        return {"token": OFFICER_TOKEN}
    raise HTTPException(401, "Wrong username or password")


@app.get("/api/officer/summary", dependencies=[Depends(require_officer)])
def officer_summary():
    wards = {}
    defaulters = []
    demand = collected = paid_count = 0
    for pid, p in properties.items():
        row = pay_index[(pid, CURRENT_FY)]
        w = wards.setdefault(p["ward"], {"ward": p["ward"], "total": 0, "paid": 0, "collected": 0})
        w["total"] += 1
        demand += p["annual_tax"]
        if row["status"] != "unpaid":
            w["paid"] += 1
            w["collected"] += row["amount_paid"]
            collected += row["amount_paid"]
            paid_count += 1
        else:
            v = _property_view(pid)
            defaulters.append({"property_id": pid, "owner_name": v["owner_name"],
                               "ward": v["ward"], "payable": v["annual_tax"] + v["penalty"],
                               "reminder_sent": row["reminder_sent"]})
    for w in wards.values():
        w["pct"] = _pct(w["paid"], w["total"])
    defaulters.sort(key=lambda d: d["payable"], reverse=True)
    return {
        "fy": CURRENT_FY,
        "total_properties": len(properties),
        "paid_count": paid_count,
        "collection_pct": _pct(paid_count, len(properties)),
        "total_demand": demand,
        "collected": collected,
        "wards": sorted(wards.values(), key=lambda w: w["ward"]),
        "defaulters": defaulters[:25],
        "open_queries": sum(1 for q in queries if q["status"] == "open"),
    }


@app.post("/api/officer/remind/{property_id}", dependencies=[Depends(require_officer)])
def send_reminder(property_id: str):
    if property_id not in properties:
        raise HTTPException(404, "No property found")
    row = pay_index[(property_id, CURRENT_FY)]
    if row["status"] != "unpaid":
        raise HTTPException(400, "Already paid, no reminder needed")
    row["reminder_sent"] = 1
    _save("payments.csv", payments, PAYMENT_FIELDS)
    # Prototype: the message is previewed. Connect an SMS/WhatsApp API here later.
    return {"message": _reminder_message(property_id), "to": properties[property_id]["phone"]}


@app.get("/api/officer/queries", dependencies=[Depends(require_officer)])
def open_queries():
    return [q for q in queries if q["status"] == "open"]


@app.post("/api/officer/queries/{query_id}/respond", dependencies=[Depends(require_officer)])
def respond(query_id: int, req: RespondRequest):
    for q in queries:
        if q["query_id"] == query_id and q["status"] == "open":
            created = datetime.fromisoformat(q["created_at"])
            hours = (datetime.now() - created).total_seconds() / 3600
            q["response_hours"] = max(round(hours, 2), 0.01)
            q["response"] = req.response
            q["status"] = "resolved"
            _save("queries.csv", queries, QUERY_FIELDS)
            return q
    raise HTTPException(404, "Open query not found")


# ----------------------------------------------------------------- analytics
@app.get("/api/analytics")
def analytics():
    rows = []
    for fy in ALL_FYS:
        for g in ["control", "pilot"]:
            pr = [r for r in payments if r["fy"] == fy and r["group"] == g]
            qr = [r for r in queries if r["fy"] == fy and r["group"] == g]
            rows.append({
                "fy": fy, "group": g,
                "on_time_pct": _pct(sum(1 for r in pr if r["status"] == "on_time"), len(pr)),
                "paid_pct": _pct(sum(1 for r in pr if r["status"] != "unpaid"), len(pr)),
                "avg_minutes": _avg(r["time_taken_min"] for r in pr),
                "avg_response_hours": _avg(r["response_hours"] for r in qr),
            })
    c = next(r for r in rows if r["fy"] == CURRENT_FY and r["group"] == "control")
    p = next(r for r in rows if r["fy"] == CURRENT_FY and r["group"] == "pilot")

    def drop(a, b):
        return round(100 * (a - b) / a, 1) if a else 0

    return {
        "fy": CURRENT_FY,
        "rows": rows,
        "improvement": {
            "on_time_points": round(p["on_time_pct"] - c["on_time_pct"], 1),
            "paid_points": round(p["paid_pct"] - c["paid_pct"], 1),
            "time_reduction_pct": drop(c["avg_minutes"], p["avg_minutes"]),
            "response_reduction_pct": drop(c["avg_response_hours"], p["avg_response_hours"]),
        },
    }