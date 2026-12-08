"""
Synthetic data generator - House Tax Collection through Digital Media
VTU Community Project

NOTE: ALL data produced here is SIMULATED. Label it as such in your report.

Run:  python generate_data.py
Creates a ./data folder with properties.csv, payments.csv, queries.csv
and prints a before/after summary (compliance, convenience, response time).

Design:
- 500 properties across 5 wards of a fictional gram panchayat
- FY 2023-24 and 2024-25  = BASELINE (counter payment, no reminders)
- FY 2025-26              = PILOT YEAR
    * "pilot" group (50%)   -> digital reminders + online payment option
    * "control" group (50%) -> continues as before (no reminders)
  Having a control group lets you argue the improvement is due to the
  digital workflow and not just chance.
"""

import csv
import os
import random
from datetime import date, timedelta

random.seed(42)  # same data every run; change the number for a new dataset

NUM_PROPERTIES = 500
WARDS = ["Ward 1 - Hosahalli", "Ward 2 - Kereyur", "Ward 3 - Basavanapura",
         "Ward 4 - Doddakere", "Ward 5 - Sannakki"]
FIRST = ["Ramesh", "Suresh", "Lakshmi", "Savitha", "Manjunath", "Geetha",
         "Basavaraj", "Shobha", "Mahesh", "Anitha", "Nagaraj", "Kavitha",
         "Prakash", "Rekha", "Shivakumar", "Vijaya", "Mohan", "Sunitha",
         "Raju", "Padma"]
LAST = ["Gowda", "Naik", "Patil", "Hegde", "Shetty", "Reddy", "Kumar",
        "Murthy", "Rao", "Swamy"]
PROP_TYPES = [("Residential", 0.80), ("Commercial", 0.15), ("Vacant plot", 0.05)]
TAX_RANGE = {"Residential": (600, 3500), "Commercial": (2500, 9000),
             "Vacant plot": (300, 1200)}

BASELINE_FYS = ["2023-24", "2024-25"]
PILOT_FY = "2025-26"
ALL_FYS = BASELINE_FYS + [PILOT_FY]

# Simulation assumptions (state these openly in your report)
P_ON_TIME_BASE, P_LATE_BASE = 0.52, 0.20          # rest unpaid
P_ON_TIME_PILOT, P_LATE_PILOT = 0.74, 0.17        # rest unpaid
P_ONLINE_IF_PILOT = 0.65                          # share using online option
COUNTER_MIN = (90, 25)                            # mean, sd (travel + queue)
ONLINE_MIN = (8, 3)
RESP_HRS_BASE = (72, 24)                          # query response, hours
RESP_HRS_PILOT = (18, 6)


def due_date(fy):
    return date(int(fy[:4]), 9, 30)


def weighted_choice(pairs):
    r, acc = random.random(), 0
    for item, w in pairs:
        acc += w
        if r <= acc:
            return item
    return pairs[-1][0]


def positive_gauss(mean, sd, floor=1):
    return max(floor, random.gauss(mean, sd))


def make_properties():
    props = []
    for i in range(1, NUM_PROPERTIES + 1):
        ptype = weighted_choice(PROP_TYPES)
        lo, hi = TAX_RANGE[ptype]
        props.append({
            "property_id": f"GP{i:04d}",
            "owner_name": f"{random.choice(FIRST)} {random.choice(LAST)}",
            "ward": random.choice(WARDS),
            "property_type": ptype,
            "annual_tax": round(random.randint(lo, hi), -1),
            "phone": f"90000{random.randint(10000, 99999)}",  # dummy numbers
            "group": random.choice(["pilot", "control"]),
        })
    return props


def make_payments(props):
    rows, pid = [], 1
    for p in props:
        for fy in ALL_FYS:
            digital = (fy == PILOT_FY and p["group"] == "pilot")
            p_on = P_ON_TIME_PILOT if digital else P_ON_TIME_BASE
            p_late = P_LATE_PILOT if digital else P_LATE_BASE
            r = random.random()
            due = due_date(fy)

            status, pay_date, channel, minutes, amount = "unpaid", "", "", "", 0
            if r < p_on:
                status = "on_time"
                pay_date = due - timedelta(days=random.randint(0, 45))
            elif r < p_on + p_late:
                status = "late"
                pay_date = due + timedelta(days=random.randint(1, 120))

            if status != "unpaid":
                online = digital and random.random() < P_ONLINE_IF_PILOT
                channel = "online" if online else "counter"
                mean, sd = ONLINE_MIN if online else COUNTER_MIN
                minutes = round(positive_gauss(mean, sd, 2))
                amount = p["annual_tax"]

            rows.append({
                "payment_id": pid,
                "property_id": p["property_id"],
                "fy": fy,
                "group": p["group"],
                "due_date": due.isoformat(),
                "status": status,
                "payment_date": pay_date.isoformat() if pay_date else "",
                "days_from_due": (pay_date - due).days if pay_date else "",
                "channel": channel,
                "reminder_sent": 1 if digital else 0,
                "time_taken_min": minutes,
                "amount_paid": amount,
            })
            pid += 1
    return rows


def make_queries(props):
    rows, qid = [], 1
    topics = ["Tax amount dispute", "Receipt not received", "Name correction",
              "Payment not reflected", "Rebate eligibility", "Due date query"]
    for p in props:
        for fy in ALL_FYS:
            if random.random() < 0.15:  # ~15% raise a query each year
                digital = (fy == PILOT_FY and p["group"] == "pilot")
                mean, sd = RESP_HRS_PILOT if digital else RESP_HRS_BASE
                rows.append({
                    "query_id": qid,
                    "property_id": p["property_id"],
                    "fy": fy,
                    "group": p["group"],
                    "topic": random.choice(topics),
                    "channel": "portal" if digital else "in_person",
                    "response_hours": round(positive_gauss(mean, sd, 1), 1),
                })
                qid += 1
    return rows


def save(path, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


def pct(n, d):
    return f"{(100 * n / d):.1f}%" if d else "n/a"


def avg(vals):
    vals = list(vals)
    return round(sum(vals) / len(vals), 1) if vals else 0


def summary(payments, queries):
    print("\n=== SUMMARY (simulated data) ===")
    print(f"{'FY / Group':<22}{'On-time':>10}{'Paid any':>10}"
          f"{'Avg mins':>10}{'Avg resp hrs':>14}")
    for fy in ALL_FYS:
        for g in ["control", "pilot"]:
            pr = [r for r in payments if r["fy"] == fy and r["group"] == g]
            qr = [r for r in queries if r["fy"] == fy and r["group"] == g]
            on = sum(1 for r in pr if r["status"] == "on_time")
            paid = sum(1 for r in pr if r["status"] != "unpaid")
            mins = avg(r["time_taken_min"] for r in pr if r["time_taken_min"] != "")
            resp = avg(r["response_hours"] for r in qr)
            print(f"{fy + ' / ' + g:<22}{pct(on, len(pr)):>10}"
                  f"{pct(paid, len(pr)):>10}{mins:>10}{resp:>14}")


def main():
    os.makedirs("data", exist_ok=True)
    props = make_properties()
    payments = make_payments(props)
    queries = make_queries(props)
    save("data/properties.csv", props)
    save("data/payments.csv", payments)
    save("data/queries.csv", queries)
    print(f"Created data/properties.csv ({len(props)} rows)")
    print(f"Created data/payments.csv   ({len(payments)} rows)")
    print(f"Created data/queries.csv    ({len(queries)} rows)")
    summary(payments, queries)


if __name__ == "__main__":
    main()