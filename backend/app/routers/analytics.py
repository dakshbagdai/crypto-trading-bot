from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from .. import models
from ..database import get_db
import datetime
from collections import defaultdict

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/overview")
def get_overview(db: Session = Depends(get_db)):
    now = datetime.datetime.utcnow()
    thirty_days_ago = now - datetime.timedelta(days=30)

    items = db.query(models.InventoryItem).filter(models.InventoryItem.is_active == True).all()

    total_items = len(items)
    total_inventory_value = sum(i.quantity * i.purchase_price for i in items)
    total_retail_value = sum(i.quantity * i.selling_price for i in items)
    potential_profit = total_retail_value - total_inventory_value
    avg_margin = (
        sum(i.profit_margin for i in items) / total_items if total_items > 0 else 0.0
    )
    low_stock_count = sum(1 for i in items if i.quantity <= i.reorder_threshold)
    out_of_stock = sum(1 for i in items if i.quantity == 0)

    # Invoice stats
    invoices = db.query(models.Invoice).all()
    total_payable = sum(
        i.amount - i.paid_amount for i in invoices
        if i.invoice_type == "payable" and i.status not in ("paid",)
    )
    total_receivable = sum(
        i.amount - i.paid_amount for i in invoices
        if i.invoice_type == "receivable" and i.status not in ("paid",)
    )
    overdue_amount = sum(
        i.amount - i.paid_amount for i in invoices if i.status == "overdue"
    )

    # Movements last 30 days
    recent_movements = (
        db.query(models.StockMovement)
        .filter(models.StockMovement.created_at >= thirty_days_ago)
        .all()
    )
    total_in = sum(m.quantity for m in recent_movements if m.movement_type == "in")
    total_out = sum(m.quantity for m in recent_movements if m.movement_type == "out")

    # Balance
    balance = db.query(models.CompanyBalance).filter(models.CompanyBalance.id == 1).first()
    company_balance = balance.balance if balance else 0.0

    return {
        "total_items": total_items,
        "total_inventory_value": round(total_inventory_value, 2),
        "total_retail_value": round(total_retail_value, 2),
        "potential_profit": round(potential_profit, 2),
        "avg_profit_margin": round(avg_margin, 2),
        "low_stock_count": low_stock_count,
        "out_of_stock": out_of_stock,
        "total_payable": round(total_payable, 2),
        "total_receivable": round(total_receivable, 2),
        "overdue_amount": round(overdue_amount, 2),
        "stock_in_30d": round(total_in, 2),
        "stock_out_30d": round(total_out, 2),
        "company_balance": round(company_balance, 2),
        "warehouses": db.query(models.Warehouse).filter(models.Warehouse.is_active == True).count(),
        "unread_alerts": db.query(models.Alert).filter(models.Alert.is_read == False).count(),
    }


@router.get("/inventory-value")
def get_inventory_value(db: Session = Depends(get_db)):
    """Monthly inventory value snapshots for the last 12 months."""
    now = datetime.datetime.utcnow()
    result = []

    for i in range(11, -1, -1):
        month_end = now - datetime.timedelta(days=30 * i)
        month_start = month_end - datetime.timedelta(days=30)
        label = month_end.strftime("%b %Y")

        # Items existing before this month
        items_at_time = db.query(models.InventoryItem).filter(
            models.InventoryItem.created_at <= month_end,
            models.InventoryItem.is_active == True,
        ).all()

        # Approximate qty at month end: current qty + net OUT movements after month_end
        value = 0.0
        for item in items_at_time:
            # movements after month_end for this item
            later_in = (
                db.query(func.coalesce(func.sum(models.StockMovement.quantity), 0))
                .filter(
                    models.StockMovement.item_id == item.id,
                    models.StockMovement.movement_type == "in",
                    models.StockMovement.created_at > month_end,
                )
                .scalar()
            ) or 0.0
            later_out = (
                db.query(func.coalesce(func.sum(models.StockMovement.quantity), 0))
                .filter(
                    models.StockMovement.item_id == item.id,
                    models.StockMovement.movement_type == "out",
                    models.StockMovement.created_at > month_end,
                )
                .scalar()
            ) or 0.0
            approx_qty = max(0.0, item.quantity - later_in + later_out)
            value += approx_qty * item.purchase_price

        result.append({
            "month": label,
            "date": month_end.strftime("%Y-%m-%d"),
            "value": round(value, 2),
        })

    return result


@router.get("/top-products")
def get_top_products(db: Session = Depends(get_db)):
    """Top 10 items by movement count."""
    movements = db.query(models.StockMovement).all()

    count_map = defaultdict(int)
    qty_map = defaultdict(float)
    for m in movements:
        count_map[m.item_id] += 1
        if m.movement_type == "out":
            qty_map[m.item_id] += m.quantity

    top_ids = sorted(count_map, key=lambda k: count_map[k], reverse=True)[:10]

    result = []
    for item_id in top_ids:
        item = db.query(models.InventoryItem).filter(models.InventoryItem.id == item_id).first()
        if item:
            result.append({
                "id": item.id,
                "sku": item.sku,
                "name": item.name,
                "category": item.category,
                "movement_count": count_map[item_id],
                "total_sold_qty": round(qty_map[item_id], 2),
                "estimated_revenue": round(qty_map[item_id] * item.selling_price, 2),
                "current_stock": item.quantity,
            })

    return result


@router.get("/category-breakdown")
def get_category_breakdown(db: Session = Depends(get_db)):
    """Value and count per category."""
    items = db.query(models.InventoryItem).filter(models.InventoryItem.is_active == True).all()

    categories = defaultdict(lambda: {"count": 0, "total_value": 0.0, "retail_value": 0.0, "avg_margin": []})
    for item in items:
        c = item.category
        categories[c]["count"] += 1
        categories[c]["total_value"] += item.quantity * item.purchase_price
        categories[c]["retail_value"] += item.quantity * item.selling_price
        categories[c]["avg_margin"].append(item.profit_margin)

    result = []
    for cat, data in categories.items():
        margins = data["avg_margin"]
        avg_m = round(sum(margins) / len(margins), 2) if margins else 0.0
        result.append({
            "category": cat,
            "item_count": data["count"],
            "total_value": round(data["total_value"], 2),
            "retail_value": round(data["retail_value"], 2),
            "avg_profit_margin": avg_m,
        })

    result.sort(key=lambda x: x["total_value"], reverse=True)
    return result


@router.get("/warehouse-utilization")
def get_warehouse_utilization(db: Session = Depends(get_db)):
    """Usage stats per warehouse."""
    warehouses = db.query(models.Warehouse).filter(models.Warehouse.is_active == True).all()

    result = []
    for wh in warehouses:
        items = (
            db.query(models.InventoryItem)
            .filter(
                models.InventoryItem.warehouse_id == wh.id,
                models.InventoryItem.is_active == True,
            )
            .all()
        )
        total_value = sum(i.quantity * i.purchase_price for i in items)
        utilization_pct = round(
            (wh.current_usage / wh.capacity) * 100 if wh.capacity > 0 else 0.0, 1
        )
        result.append({
            "id": wh.id,
            "name": wh.name,
            "location": wh.location,
            "capacity": wh.capacity,
            "current_usage": wh.current_usage,
            "utilization_pct": utilization_pct,
            "item_count": len(items),
            "total_value": round(total_value, 2),
            "available_space": round(wh.capacity - wh.current_usage, 2),
        })

    return result


@router.get("/movement-trends")
def get_movement_trends(db: Session = Depends(get_db)):
    """Daily in/out stock movements for the last 30 days."""
    now = datetime.datetime.utcnow()
    thirty_days_ago = now - datetime.timedelta(days=30)

    movements = (
        db.query(models.StockMovement)
        .filter(models.StockMovement.created_at >= thirty_days_ago)
        .all()
    )

    daily = defaultdict(lambda: {"in": 0.0, "out": 0.0, "adjustment": 0.0, "transfer": 0.0})
    for m in movements:
        day_key = m.created_at.strftime("%Y-%m-%d")
        daily[day_key][m.movement_type] = daily[day_key].get(m.movement_type, 0.0) + m.quantity

    result = []
    for i in range(30, -1, -1):
        d = now - datetime.timedelta(days=i)
        day_str = d.strftime("%Y-%m-%d")
        data = daily.get(day_str, {"in": 0.0, "out": 0.0, "adjustment": 0.0, "transfer": 0.0})
        result.append({
            "date": day_str,
            "label": d.strftime("%b %d"),
            "in": round(data.get("in", 0.0), 2),
            "out": round(data.get("out", 0.0), 2),
            "adjustment": round(data.get("adjustment", 0.0), 2),
            "transfer": round(data.get("transfer", 0.0), 2),
            "net": round(data.get("in", 0.0) - data.get("out", 0.0), 2),
        })

    return result
