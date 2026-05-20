from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db
import datetime

router = APIRouter(prefix="/cashflow", tags=["cashflow"])


@router.post("/simulate", response_model=schemas.CashflowSimResult)
def simulate_cashflow(payload: schemas.CashflowSimRequest, db: Session = Depends(get_db)):
    now = datetime.datetime.utcnow()

    # 1. Get company balance
    balance_row = db.query(models.CompanyBalance).filter(models.CompanyBalance.id == 1).first()
    current_balance = balance_row.balance if balance_row else 0.0

    # 2. Upcoming liabilities (unpaid payables)
    unpaid_payables = (
        db.query(models.Invoice)
        .filter(
            models.Invoice.invoice_type == "payable",
            models.Invoice.status.in_(["unpaid", "pending", "overdue", "recurring"]),
        )
        .all()
    )
    upcoming_liabilities = sum(inv.amount - inv.paid_amount for inv in unpaid_payables)

    # 3. Expected income (unpaid receivables)
    unpaid_receivables = (
        db.query(models.Invoice)
        .filter(
            models.Invoice.invoice_type == "receivable",
            models.Invoice.status.in_(["unpaid", "pending", "recurring"]),
        )
        .all()
    )
    expected_income = sum(inv.amount - inv.paid_amount for inv in unpaid_receivables)

    # 4. Net projected balance
    projected_balance = (
        current_balance
        - upcoming_liabilities
        + expected_income
        - payload.additional_expenses
        - payload.planned_purchases
    )

    # 5. Daily cash burn
    timeframe = max(1, payload.timeframe_days)
    net_daily_change = (expected_income - upcoming_liabilities - payload.additional_expenses - payload.planned_purchases) / timeframe

    # 6. Daily projections
    daily_projections = []
    running_balance = current_balance
    shortfall_date = None

    for day in range(1, timeframe + 1):
        running_balance += net_daily_change
        proj_date = now + datetime.timedelta(days=day)
        daily_projections.append({
            "day": day,
            "date": proj_date.strftime("%Y-%m-%d"),
            "balance": round(running_balance, 2),
        })
        if running_balance < 0 and shortfall_date is None:
            shortfall_date = proj_date.strftime("%Y-%m-%d")

    # 7. Risk score
    indicators = []
    if projected_balance < 0:
        risk_score = max(0.0, min(15.0, 15.0 + projected_balance / abs(current_balance + 0.01) * 15))
        indicators.append("DANGER: Projected negative balance")
        indicators.append(f"Shortfall of ${abs(projected_balance):,.2f} expected")
    elif projected_balance < current_balance * 0.2:
        risk_score = 30.0
        indicators.append("WARNING: Low projected balance")
        indicators.append(f"Balance will drop to {round(projected_balance / current_balance * 100, 1)}% of current")
    elif projected_balance < current_balance * 0.5:
        risk_score = 55.0
        indicators.append("CAUTION: Moderate cash burn")
        indicators.append("Consider deferring non-essential expenditures")
    else:
        risk_score = min(100.0, 70.0 + (projected_balance / (current_balance + 0.01)) * 10)
        indicators.append("SAFE: Healthy projected balance")

    if upcoming_liabilities > expected_income:
        diff = upcoming_liabilities - expected_income
        indicators.append(f"Net liability exposure: ${diff:,.2f}")
    else:
        surplus = expected_income - upcoming_liabilities
        indicators.append(f"Net income surplus: ${surplus:,.2f}")

    overdue_invoices = [inv for inv in unpaid_payables if inv.status == "overdue"]
    if overdue_invoices:
        overdue_total = sum(inv.amount - inv.paid_amount for inv in overdue_invoices)
        indicators.append(f"Overdue payables: ${overdue_total:,.2f} — immediate attention required")

    # 8. Safe to spend (keep 10% buffer)
    buffer = current_balance * 0.10
    safe_to_spend = max(0.0, current_balance - upcoming_liabilities + expected_income - buffer)

    return schemas.CashflowSimResult(
        scenario_name=payload.scenario_name,
        current_balance=round(current_balance, 2),
        projected_balance=round(projected_balance, 2),
        risk_score=round(risk_score, 1),
        safe_to_spend=round(safe_to_spend, 2),
        shortfall_date=shortfall_date,
        indicators=indicators,
        daily_projections=daily_projections,
    )
