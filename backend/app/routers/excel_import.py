from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Body
from sqlalchemy.orm import Session
from typing import Optional
from .. import models, schemas
from ..database import get_db
import openpyxl
import io
import datetime

router = APIRouter(prefix="/excel", tags=["excel"])

# Column name mappings (normalized header -> model field)
COLUMN_MAP = {
    # SKU variations
    "sku": "sku",
    "item code": "sku",
    "item_code": "sku",
    "code": "sku",
    "product code": "sku",
    "product_code": "sku",
    # Name
    "name": "name",
    "item name": "name",
    "item_name": "name",
    "product name": "name",
    "product_name": "name",
    "description": "description",
    "desc": "description",
    # Category
    "category": "category",
    "type": "category",
    "product type": "category",
    # Quantity
    "quantity": "quantity",
    "qty": "quantity",
    "stock": "quantity",
    "stock qty": "quantity",
    "units": "quantity",
    # Prices
    "purchase price": "purchase_price",
    "purchase_price": "purchase_price",
    "cost": "purchase_price",
    "cost price": "purchase_price",
    "buying price": "purchase_price",
    "selling price": "selling_price",
    "selling_price": "selling_price",
    "price": "selling_price",
    "retail price": "selling_price",
    "sale price": "selling_price",
    # Supplier
    "supplier": "supplier",
    "vendor": "supplier",
    "manufacturer": "supplier",
    # Location
    "location": "bin_location",
    "bin location": "bin_location",
    "bin_location": "bin_location",
    "bin": "bin_location",
    "shelf": "bin_location",
    # Warehouse
    "warehouse": "warehouse_id",
    "warehouse id": "warehouse_id",
    "warehouse_id": "warehouse_id",
    # Barcode
    "barcode": "barcode",
    "upc": "barcode",
    "ean": "barcode",
    # Unit
    "unit": "unit",
    "uom": "unit",
    "unit of measure": "unit",
    # Reorder
    "reorder threshold": "reorder_threshold",
    "reorder_threshold": "reorder_threshold",
    "reorder point": "reorder_threshold",
    "reorder level": "reorder_threshold",
    # Min stock
    "min stock": "min_stock",
    "min_stock": "min_stock",
    "minimum stock": "min_stock",
    # Tags
    "tags": "tags",
    "keywords": "tags",
    # Notes
    "notes": "notes",
    "remarks": "notes",
    "comments": "notes",
    # Weight
    "weight": "weight",
}


def _normalize_header(h: str) -> str:
    return str(h).strip().lower().replace("-", " ").replace("_", " ") if h else ""


def _map_headers(raw_headers: list) -> dict:
    """Return {raw_header: model_field} for recognized headers."""
    mapping = {}
    for h in raw_headers:
        normalized = _normalize_header(h)
        # Exact match first
        if normalized in COLUMN_MAP:
            mapping[str(h)] = COLUMN_MAP[normalized]
            continue
        # Partial/fuzzy match
        for key, field in COLUMN_MAP.items():
            if key in normalized or normalized in key:
                mapping[str(h)] = field
                break
    return mapping


def _cell_value(cell) -> str:
    """Safe cell value extraction."""
    if cell is None or cell.value is None:
        return ""
    return str(cell.value).strip()


@router.post("/upload", response_model=schemas.ExcelPreview)
async def upload_excel(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided")

    ext = file.filename.rsplit(".", 1)[-1].lower()
    if ext not in ("xlsx", "xls", "xlsm"):
        raise HTTPException(
            status_code=400,
            detail="Only Excel files (.xlsx, .xls, .xlsm) are supported",
        )

    content = await file.read()
    try:
        wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to read workbook: {str(exc)}")

    ws = wb.active
    rows = list(ws.iter_rows())

    if not rows:
        raise HTTPException(status_code=400, detail="The spreadsheet is empty")

    # First row = headers
    raw_headers = [_cell_value(cell) for cell in rows[0]]
    raw_headers = [h for h in raw_headers if h]  # drop empty trailing columns

    mapped_columns = _map_headers(raw_headers)

    # Build preview rows (next 10 data rows)
    preview_rows = []
    data_rows = rows[1:]
    for row in data_rows[:10]:
        row_dict = {}
        for idx, header in enumerate(raw_headers):
            if idx < len(row):
                row_dict[header] = _cell_value(row[idx])
        preview_rows.append(row_dict)

    total_rows = max(0, len(data_rows))

    return schemas.ExcelPreview(
        headers=raw_headers,
        mapped_columns=mapped_columns,
        preview_rows=preview_rows,
        total_rows=total_rows,
    )


@router.post("/confirm")
async def confirm_import(
    column_mapping: dict = Body(...),
    rows: list = Body(...),
    update_existing: bool = Body(False),
    db: Session = Depends(get_db),
):
    """
    Process confirmed import.
    column_mapping: {excel_header: model_field}
    rows: list of dicts {excel_header: value}
    update_existing: if True, update quantity+price when SKU exists
    """
    created_count = 0
    updated_count = 0
    skipped_count = 0
    errors = []

    now = datetime.datetime.utcnow()

    for row_idx, row in enumerate(rows, start=2):
        try:
            # Map row values to model fields
            mapped: dict = {}
            for excel_col, model_field in column_mapping.items():
                raw_val = row.get(excel_col, "")
                if raw_val != "" and raw_val is not None:
                    mapped[model_field] = raw_val

            if not mapped.get("sku"):
                errors.append({"row": row_idx, "error": "SKU is required", "data": row})
                skipped_count += 1
                continue

            sku = str(mapped["sku"]).strip()

            # Type coercions
            def safe_float(v, default=0.0):
                try:
                    return float(str(v).replace(",", "").replace("$", ""))
                except (ValueError, TypeError):
                    return default

            def safe_int(v, default=1):
                try:
                    return int(float(str(v)))
                except (ValueError, TypeError):
                    return default

            quantity = safe_float(mapped.get("quantity", 0.0))
            purchase_price = safe_float(mapped.get("purchase_price", 0.0))
            selling_price = safe_float(mapped.get("selling_price", 0.0))
            warehouse_id = safe_int(mapped.get("warehouse_id", 1))
            reorder_threshold = safe_float(mapped.get("reorder_threshold", 10.0))
            min_stock = safe_float(mapped.get("min_stock", 5.0))
            weight = safe_float(mapped.get("weight", None)) if "weight" in mapped else None

            existing = db.query(models.InventoryItem).filter(
                models.InventoryItem.sku == sku
            ).first()

            if existing:
                if update_existing:
                    if "quantity" in mapped:
                        existing.quantity = quantity
                    if "purchase_price" in mapped:
                        existing.purchase_price = purchase_price
                    if "selling_price" in mapped:
                        existing.selling_price = selling_price
                    if purchase_price > 0 and selling_price > 0:
                        existing.profit_margin = round(
                            (selling_price - purchase_price) / purchase_price * 100, 2
                        )
                    if "supplier" in mapped:
                        existing.supplier = str(mapped["supplier"])
                    if "bin_location" in mapped:
                        existing.bin_location = str(mapped["bin_location"])
                    existing.updated_at = now
                    updated_count += 1
                else:
                    skipped_count += 1
                continue

            # Validate required fields for new item
            name = str(mapped.get("name", "")).strip()
            if not name:
                errors.append({
                    "row": row_idx,
                    "error": f"'name' is required for new item with SKU={sku}",
                    "data": row,
                })
                skipped_count += 1
                continue

            category = str(mapped.get("category", "Uncategorized")).strip() or "Uncategorized"
            margin = round((selling_price - purchase_price) / purchase_price * 100, 2) if purchase_price > 0 else 0.0

            item = models.InventoryItem(
                sku=sku,
                name=name,
                description=str(mapped.get("description", "")) or None,
                category=category,
                tags=str(mapped.get("tags", "")) or None,
                quantity=quantity,
                unit=str(mapped.get("unit", "pcs")) or "pcs",
                purchase_price=purchase_price,
                selling_price=selling_price,
                profit_margin=margin,
                warehouse_id=warehouse_id,
                bin_location=str(mapped.get("bin_location", "")) or None,
                supplier=str(mapped.get("supplier", "")) or None,
                reorder_threshold=reorder_threshold,
                min_stock=min_stock,
                barcode=str(mapped.get("barcode", "")) or None,
                notes=str(mapped.get("notes", "")) or None,
                weight=weight,
                is_active=True,
                created_at=now,
                updated_at=now,
            )
            db.add(item)
            created_count += 1

        except Exception as exc:
            errors.append({"row": row_idx, "error": str(exc), "data": row})
            skipped_count += 1

    try:
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database commit failed: {str(exc)}")

    return {
        "created_count": created_count,
        "updated_count": updated_count,
        "skipped_count": skipped_count,
        "total_processed": len(rows),
        "errors": errors,
        "message": (
            f"Import complete: {created_count} created, {updated_count} updated, "
            f"{skipped_count} skipped."
        ),
    }
