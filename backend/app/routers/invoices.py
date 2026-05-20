from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, asc, desc
from typing import Optional, List
from .. import models, schemas
from ..database import get_db
import datetime

router = APIRouter(prefix="/invoices", tags=["invoices"])


@router.get("/stats")
def get_invoice_stats(db: Session = Depends(get_db)):
    all_invoices = db.query(models.Invoice).all()
    now = datetime.datetime.utcnow()
    seven_days = now + datetime.timedelta(days=7)

    totals_by_status = {}
    for inv in all_invoices:
        totals_by_status[inv.status] = totals_by_status.get(inv.status, 0) + 1

    upcoming_count = sum(
        1 for inv in all_invoices
        if inv.status in ("unpaid", "pending")
        and inv.due_date is not None
        and now <= inv.due_date <= seven_days
    )

    overdue_total = sum(
        inv.amount - inv.paid_amount
        for inv in all_invoices
        if inv.status == "overdue"
    )

    total_receivable = sum(
        inv.amount - inv.paid_amount
        for inv in all_invoices
        if inv.invoice_type == "receivable"
        and inv.status in ("unpaid", "pending", "overdue", "recurring")
    )

    total_payable = sum(
        inv.amount - inv.paid_amount
        for inv in all_invoices
        if inv.invoice_type == "payable"
        and inv.status in ("unpaid", "pending", "overdue", "recurring")
    )

    return {
        "totals_by_status": totals_by_status,
        "upcoming_count": upcoming_count,
        "overdue_total": round(overdue_total, 2),
        "total_receivable": round(total_receivable, 2),
        "total_payable": round(total_payable, 2),
        "total_invoices": len(all_invoices),
    }


@router.get("/", response_model=List[schemas.InvoiceResponse])
def list_invoices(
    status: Optional[str] = Query(None),
    invoice_type: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("issue_date"),
    order: str = Query("desc"),
    db: Session = Depends(get_db),
):
    q = db.query(models.Invoice)

    if status:
        q = q.filter(models.Invoice.status == status)

    if invoice_type:
        q = q.filter(models.Invoice.invoice_type == invoice_type)

    if search:
        like = f"%{search}%"
        q = q.filter(
            or_(
                models.Invoice.invoice_number.ilike(like),
                models.Invoice.counterparty.ilike(like),
                models.Invoice.notes.ilike(like),
            )
        )

    sort_column = getattr(models.Invoice, sort_by, models.Invoice.issue_date)
    q = q.order_by(asc(sort_column) if order == "asc" else desc(sort_column))

    return q.all()


@router.get("/{invoice_id}", response_model=schemas.InvoiceResponse)
def get_invoice(invoice_id: int, db: Session = Depends(get_db)):
    invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice


@router.post("/", response_model=schemas.InvoiceResponse, status_code=201)
def create_invoice(payload: schemas.InvoiceCreate, db: Session = Depends(get_db)):
    existing = db.query(models.Invoice).filter(
        models.Invoice.invoice_number == payload.invoice_number
    ).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"Invoice number '{payload.invoice_number}' already exists",
        )

    now = datetime.datetime.utcnow()
    invoice = models.Invoice(
        **payload.model_dump(),
        created_at=now,
        updated_at=now,
    )
    db.add(invoice)
    db.commit()
    db.refresh(invoice)

    # Auto-create overdue alert if already past due date
    if invoice.due_date and invoice.due_date < now and invoice.status != "paid":
        alert = models.Alert(
            alert_type="overdue_invoice",
            severity="critical" if invoice.amount > 10000 else "warning",
            title=f"Overdue Invoice Created: {invoice.invoice_number}",
            message=(
                f"Invoice {invoice.invoice_number} ({invoice.counterparty}) "
                f"of ${invoice.amount:,.2f} was created with a past due date."
            ),
            item_id=None,
            is_read=False,
            created_at=now,
        )
        db.add(alert)
        db.commit()

    return invoice


@router.put("/{invoice_id}", response_model=schemas.InvoiceResponse)
def update_invoice(invoice_id: int, payload: schemas.InvoiceUpdate, db: Session = Depends(get_db)):
    invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(invoice, field, value)

    invoice.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(invoice)
    return invoice


@router.delete("/{invoice_id}", status_code=204)
def delete_invoice(invoice_id: int, db: Session = Depends(get_db)):
    invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    db.delete(invoice)
    db.commit()


@router.post("/{invoice_id}/pay", response_model=schemas.InvoiceResponse)
def pay_invoice(invoice_id: int, db: Session = Depends(get_db)):
    invoice = db.query(models.Invoice).filter(models.Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    if invoice.status == "paid":
        raise HTTPException(status_code=400, detail="Invoice is already paid")

    now = datetime.datetime.utcnow()
    invoice.paid_amount = invoice.amount
    invoice.status = "paid"
    invoice.payment_date = now
    invoice.updated_at = now

    # Adjust company balance
    balance = db.query(models.CompanyBalance).filter(models.CompanyBalance.id == 1).first()
    if balance:
        if invoice.invoice_type == "payable":
            balance.balance = max(0.0, balance.balance - invoice.amount)
        elif invoice.invoice_type == "receivable":
            balance.balance += invoice.amount
        balance.last_updated = now

    db.commit()
    db.refresh(invoice)
    return invoice
