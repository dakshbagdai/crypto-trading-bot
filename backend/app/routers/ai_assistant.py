from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from .. import models, schemas
from ..database import get_db
import json
import os
import datetime

router = APIRouter(prefix="/ai", tags=["ai"])

QUICK_SUGGESTIONS = [
    "What items are running low on stock?",
    "Summarize my current cash flow situation",
    "Which products have the highest profit margins?",
    "List all overdue invoices and amounts",
    "What is my total inventory value by category?",
    "Which warehouse has the highest utilization?",
    "What items are expiring soon?",
    "Give me a financial health summary of the business",
]


def _build_context(db: Session) -> dict:
    now = datetime.datetime.utcnow()
    thirty_days_ago = now - datetime.timedelta(days=30)

    items = db.query(models.InventoryItem).filter(models.InventoryItem.is_active == True).all()
    total_items = len(items)
    total_value = sum(i.quantity * i.purchase_price for i in items)

    low_stock_items = [
        i for i in items if i.quantity <= i.reorder_threshold
    ]
    low_stock_top10 = sorted(low_stock_items, key=lambda x: x.quantity)[:10]
    low_stock_data = [
        {
            "sku": i.sku,
            "name": i.name,
            "quantity": i.quantity,
            "reorder_threshold": i.reorder_threshold,
            "category": i.category,
        }
        for i in low_stock_top10
    ]

    invoices = db.query(models.Invoice).all()
    overdue_invoices = [inv for inv in invoices if inv.status == "overdue"]
    overdue_data = [
        {
            "invoice_number": inv.invoice_number,
            "counterparty": inv.counterparty,
            "type": inv.invoice_type,
            "amount": inv.amount,
            "outstanding": inv.amount - inv.paid_amount,
        }
        for inv in overdue_invoices
    ]

    total_payable = sum(
        inv.amount - inv.paid_amount for inv in invoices
        if inv.invoice_type == "payable" and inv.status not in ("paid",)
    )
    total_receivable = sum(
        inv.amount - inv.paid_amount for inv in invoices
        if inv.invoice_type == "receivable" and inv.status not in ("paid",)
    )

    balance_row = db.query(models.CompanyBalance).filter(models.CompanyBalance.id == 1).first()
    company_balance = balance_row.balance if balance_row else 0.0

    warehouses = db.query(models.Warehouse).filter(models.Warehouse.is_active == True).all()
    warehouse_data = [
        {
            "name": wh.name,
            "capacity": wh.capacity,
            "current_usage": wh.current_usage,
            "utilization_pct": round(wh.current_usage / wh.capacity * 100, 1) if wh.capacity > 0 else 0,
        }
        for wh in warehouses
    ]

    # Category breakdown
    categories: dict = {}
    for item in items:
        if item.category not in categories:
            categories[item.category] = {"count": 0, "value": 0.0}
        categories[item.category]["count"] += 1
        categories[item.category]["value"] += item.quantity * item.purchase_price

    # Expiring items (within 90 days)
    expiring_soon = [
        {"sku": i.sku, "name": i.name, "expiration_date": i.expiration_date.strftime("%Y-%m-%d"), "quantity": i.quantity}
        for i in items
        if i.expiration_date and i.expiration_date <= now + datetime.timedelta(days=90)
    ]

    return {
        "company_balance": company_balance,
        "total_inventory_items": total_items,
        "total_inventory_value": round(total_value, 2),
        "low_stock_count": len(low_stock_items),
        "low_stock_items": low_stock_data,
        "overdue_invoices": overdue_data,
        "overdue_total": sum(i["outstanding"] for i in overdue_data),
        "total_payable_outstanding": round(total_payable, 2),
        "total_receivable_outstanding": round(total_receivable, 2),
        "warehouses": warehouse_data,
        "category_breakdown": {
            cat: {"count": v["count"], "value": round(v["value"], 2)}
            for cat, v in categories.items()
        },
        "expiring_soon": expiring_soon,
        "unread_alerts": db.query(models.Alert).filter(models.Alert.is_read == False).count(),
    }


@router.post("/query", response_model=schemas.AIQueryResponse)
def ai_query(payload: schemas.AIQueryRequest, db: Session = Depends(get_db)):
    api_key = os.getenv("ANTHROPIC_API_KEY", "")

    context = _build_context(db)
    if payload.context:
        context.update(payload.context)

    if not api_key:
        # Mock response when API key not configured
        return schemas.AIQueryResponse(
            response=(
                "AI assistant is not configured. Please set the ANTHROPIC_API_KEY "
                "environment variable to enable AI-powered responses.\n\n"
                "Based on the current system data, here is a summary:\n"
                f"- Total inventory items: {context['total_inventory_items']}\n"
                f"- Total inventory value: ${context['total_inventory_value']:,.2f}\n"
                f"- Low stock items: {context['low_stock_count']}\n"
                f"- Company balance: ${context['company_balance']:,.2f}\n"
                f"- Outstanding payables: ${context['total_payable_outstanding']:,.2f}\n"
                f"- Outstanding receivables: ${context['total_receivable_outstanding']:,.2f}\n"
                f"- Overdue invoices: {len(context['overdue_invoices'])}"
            ),
            data={"context_summary": context},
            suggestions=QUICK_SUGGESTIONS[:4],
        )

    try:
        import anthropic

        client = anthropic.Anthropic(api_key=api_key)

        system_prompt = (
            "You are CYBERWARE AI, an elite warehouse intelligence system assistant. "
            "You help logistics professionals manage inventory, finances, and operations.\n\n"
            f"Current system state:\n{json.dumps(context, indent=2)}\n\n"
            "Respond concisely and professionally. When listing items, use structured format. "
            "Include specific numbers from the data. If asked about predictions, be analytical "
            "but clear about uncertainty."
        )

        message = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            system=system_prompt,
            messages=[{"role": "user", "content": payload.query}],
        )

        response_text = message.content[0].text if message.content else "No response generated."

        return schemas.AIQueryResponse(
            response=response_text,
            data={"tokens_used": message.usage.output_tokens if message.usage else 0},
            suggestions=QUICK_SUGGESTIONS[:4],
        )

    except Exception as exc:
        return schemas.AIQueryResponse(
            response=f"AI query failed: {str(exc)}. Please check your API key and connection.",
            data={"error": str(exc)},
            suggestions=QUICK_SUGGESTIONS[:4],
        )


@router.get("/suggestions", response_model=schemas.AIQueryResponse)
def get_suggestions():
    return schemas.AIQueryResponse(
        response="Here are some suggested queries to get started with CYBERWARE AI:",
        data=None,
        suggestions=QUICK_SUGGESTIONS,
    )
