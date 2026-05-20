from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, asc, desc
from typing import Optional, List
from .. import models, schemas
from ..database import get_db
import datetime
import json

router = APIRouter(prefix="/inventory", tags=["inventory"])


def _calc_health_score(db: Session) -> float:
    """Compute inventory health score 0-100."""
    total = db.query(models.InventoryItem).filter(models.InventoryItem.is_active == True).count()
    if total == 0:
        return 100.0
    low = (db.query(models.InventoryItem)
           .filter(models.InventoryItem.is_active == True,
                   models.InventoryItem.quantity <= models.InventoryItem.reorder_threshold)
           .count())
    score = max(0.0, round(100.0 - (low / total) * 100, 1))
    return score


@router.get("/stats", response_model=schemas.DashboardStats)
def get_stats(db: Session = Depends(get_db)):
    items = db.query(models.InventoryItem).filter(models.InventoryItem.is_active == True).all()

    total_items = len(items)
    total_value = sum(i.quantity * i.purchase_price for i in items)
    low_stock_count = sum(1 for i in items if i.quantity <= i.reorder_threshold)
    total_warehouses = db.query(models.Warehouse).filter(models.Warehouse.is_active == True).count()

    # Monthly revenue: sum of paid receivable invoices in the last 30 days
    thirty_days_ago = datetime.datetime.utcnow() - datetime.timedelta(days=30)
    monthly_revenue = (
        db.query(models.Invoice)
        .filter(
            models.Invoice.invoice_type == "receivable",
            models.Invoice.status == "paid",
            models.Invoice.payment_date >= thirty_days_ago,
        )
        .all()
    )
    monthly_revenue_sum = sum(inv.amount for inv in monthly_revenue)

    # Outstanding invoices (unpaid receivable)
    outstanding = (
        db.query(models.Invoice)
        .filter(
            models.Invoice.invoice_type == "receivable",
            models.Invoice.status.in_(["unpaid", "pending", "overdue"]),
        )
        .all()
    )
    outstanding_sum = sum(inv.amount - inv.paid_amount for inv in outstanding)

    # Overdue amount (all types)
    overdue = (
        db.query(models.Invoice)
        .filter(models.Invoice.status == "overdue")
        .all()
    )
    overdue_sum = sum(inv.amount - inv.paid_amount for inv in overdue)

    health_score = _calc_health_score(db)

    return schemas.DashboardStats(
        total_items=total_items,
        total_value=round(total_value, 2),
        low_stock_count=low_stock_count,
        total_warehouses=total_warehouses,
        monthly_revenue=round(monthly_revenue_sum, 2),
        outstanding_invoices=round(outstanding_sum, 2),
        overdue_amount=round(overdue_sum, 2),
        inventory_health_score=health_score,
    )


@router.get("/", response_model=List[schemas.InventoryItemResponse])
def list_items(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    warehouse_id: Optional[int] = Query(None),
    low_stock: Optional[bool] = Query(None),
    sort_by: str = Query("name"),
    order: str = Query("asc"),
    db: Session = Depends(get_db),
):
    q = db.query(models.InventoryItem).filter(models.InventoryItem.is_active == True)

    if search:
        like = f"%{search}%"
        q = q.filter(
            or_(
                models.InventoryItem.name.ilike(like),
                models.InventoryItem.sku.ilike(like),
                models.InventoryItem.category.ilike(like),
                models.InventoryItem.supplier.ilike(like),
                models.InventoryItem.tags.ilike(like),
            )
        )

    if category:
        q = q.filter(models.InventoryItem.category.ilike(f"%{category}%"))

    if warehouse_id is not None:
        q = q.filter(models.InventoryItem.warehouse_id == warehouse_id)

    if low_stock:
        q = q.filter(models.InventoryItem.quantity <= models.InventoryItem.reorder_threshold)

    sort_column = getattr(models.InventoryItem, sort_by, models.InventoryItem.name)
    q = q.order_by(asc(sort_column) if order == "asc" else desc(sort_column))

    return q.all()


@router.get("/{item_id}", response_model=schemas.InventoryItemResponse)
def get_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.InventoryItem).filter(
        models.InventoryItem.id == item_id,
        models.InventoryItem.is_active == True,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.post("/", response_model=schemas.InventoryItemResponse, status_code=201)
def create_item(payload: schemas.InventoryItemCreate, db: Session = Depends(get_db)):
    # Check duplicate SKU
    existing = db.query(models.InventoryItem).filter(
        models.InventoryItem.sku == payload.sku
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"SKU '{payload.sku}' already exists")

    margin = round(
        (payload.selling_price - payload.purchase_price) / payload.purchase_price * 100, 2
    ) if payload.purchase_price > 0 else 0.0

    item = models.InventoryItem(
        **payload.model_dump(),
        profit_margin=margin,
        created_at=datetime.datetime.utcnow(),
        updated_at=datetime.datetime.utcnow(),
    )
    db.add(item)
    db.flush()

    # Auto-create low stock alert
    if item.quantity <= item.reorder_threshold:
        alert = models.Alert(
            alert_type="low_stock",
            severity="warning" if item.quantity > item.min_stock else "critical",
            title=f"Low Stock: {item.name}",
            message=(
                f"{item.name} (SKU: {item.sku}) was created with quantity {item.quantity} "
                f"which is at or below the reorder threshold of {item.reorder_threshold}."
            ),
            item_id=item.id,
            is_read=False,
            created_at=datetime.datetime.utcnow(),
        )
        db.add(alert)

    db.commit()
    db.refresh(item)
    return item


@router.put("/{item_id}", response_model=schemas.InventoryItemResponse)
def update_item(item_id: int, payload: schemas.InventoryItemUpdate, db: Session = Depends(get_db)):
    item = db.query(models.InventoryItem).filter(
        models.InventoryItem.id == item_id,
        models.InventoryItem.is_active == True,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    update_data = payload.model_dump(exclude_unset=True)

    # Recalculate margin if prices changed
    new_purchase = update_data.get("purchase_price", item.purchase_price)
    new_selling = update_data.get("selling_price", item.selling_price)
    if "purchase_price" in update_data or "selling_price" in update_data:
        update_data["profit_margin"] = (
            round((new_selling - new_purchase) / new_purchase * 100, 2)
            if new_purchase > 0 else 0.0
        )

    for field, value in update_data.items():
        setattr(item, field, value)

    item.updated_at = datetime.datetime.utcnow()
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=204)
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.InventoryItem).filter(
        models.InventoryItem.id == item_id,
        models.InventoryItem.is_active == True,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    item.is_active = False
    item.updated_at = datetime.datetime.utcnow()
    db.commit()


@router.post("/{item_id}/movement", response_model=schemas.StockMovementResponse, status_code=201)
def add_movement(
    item_id: int,
    payload: schemas.StockMovementCreate,
    db: Session = Depends(get_db),
):
    item = db.query(models.InventoryItem).filter(
        models.InventoryItem.id == item_id,
        models.InventoryItem.is_active == True,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    qty_before = item.quantity

    if payload.movement_type == "in":
        qty_after = qty_before + payload.quantity
    elif payload.movement_type == "out":
        if payload.quantity > qty_before:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock. Available: {qty_before}, Requested: {payload.quantity}",
            )
        qty_after = qty_before - payload.quantity
    elif payload.movement_type in ("adjustment", "transfer"):
        qty_after = max(0.0, qty_before + payload.quantity)
    else:
        raise HTTPException(status_code=400, detail="Invalid movement_type")

    movement = models.StockMovement(
        item_id=item_id,
        movement_type=payload.movement_type,
        quantity=payload.quantity,
        quantity_before=qty_before,
        quantity_after=qty_after,
        reference=payload.reference,
        notes=payload.notes,
        warehouse_id=payload.warehouse_id or item.warehouse_id,
        created_at=datetime.datetime.utcnow(),
        performed_by=payload.performed_by,
    )
    db.add(movement)

    item.quantity = qty_after
    item.last_movement = datetime.datetime.utcnow()
    item.updated_at = datetime.datetime.utcnow()

    # Check if now low stock
    if qty_after <= item.reorder_threshold and qty_before > item.reorder_threshold:
        alert = models.Alert(
            alert_type="low_stock",
            severity="critical" if qty_after <= item.min_stock else "warning",
            title=f"Low Stock Alert: {item.name}",
            message=(
                f"{item.name} (SKU: {item.sku}) has dropped to {qty_after} units, "
                f"below reorder threshold of {item.reorder_threshold}."
            ),
            item_id=item.id,
            is_read=False,
            created_at=datetime.datetime.utcnow(),
        )
        db.add(alert)

    db.commit()
    db.refresh(movement)
    return movement


@router.get("/{item_id}/movements", response_model=List[schemas.StockMovementResponse])
def get_movements(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.InventoryItem).filter(
        models.InventoryItem.id == item_id,
    ).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")

    movements = (
        db.query(models.StockMovement)
        .filter(models.StockMovement.item_id == item_id)
        .order_by(desc(models.StockMovement.created_at))
        .all()
    )
    return movements


@router.post("/bulk-action", status_code=200)
def bulk_action(payload: schemas.BulkActionRequest, db: Session = Depends(get_db)):
    items = db.query(models.InventoryItem).filter(
        models.InventoryItem.id.in_(payload.item_ids)
    ).all()

    if not items:
        raise HTTPException(status_code=404, detail="No items found for provided IDs")

    affected = len(items)

    if payload.action == "delete":
        for item in items:
            item.is_active = False
            item.updated_at = datetime.datetime.utcnow()
        db.commit()
        return {"action": "delete", "affected": affected, "message": f"Soft-deleted {affected} items"}

    elif payload.action == "mark_inactive":
        for item in items:
            item.is_active = False
            item.updated_at = datetime.datetime.utcnow()
        db.commit()
        return {"action": "mark_inactive", "affected": affected, "message": f"Marked {affected} items inactive"}

    elif payload.action == "export_data":
        export = []
        for item in items:
            export.append({
                "id": item.id,
                "sku": item.sku,
                "name": item.name,
                "category": item.category,
                "quantity": item.quantity,
                "unit": item.unit,
                "purchase_price": item.purchase_price,
                "selling_price": item.selling_price,
                "profit_margin": item.profit_margin,
                "warehouse_id": item.warehouse_id,
                "supplier": item.supplier,
                "bin_location": item.bin_location,
            })
        return {
            "action": "export_data",
            "affected": affected,
            "data": export,
            "message": f"Exported {affected} items",
        }

    else:
        raise HTTPException(status_code=400, detail=f"Unknown action: {payload.action}")
