from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
import datetime


# ─── Warehouse ────────────────────────────────────────────────────────────────

class WarehouseCreate(BaseModel):
    name: str
    location: str
    capacity: float
    current_usage: float = 0.0
    description: Optional[str] = None
    is_active: bool = True


class WarehouseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    location: str
    capacity: float
    current_usage: float
    description: Optional[str] = None
    is_active: bool
    created_at: datetime.datetime


# ─── Inventory Item ───────────────────────────────────────────────────────────

class InventoryItemCreate(BaseModel):
    sku: str
    barcode: Optional[str] = None
    name: str
    description: Optional[str] = None
    category: str
    tags: Optional[str] = None
    quantity: float
    unit: str = "pcs"
    purchase_price: float
    selling_price: float
    warehouse_id: int
    bin_location: Optional[str] = None
    supplier: Optional[str] = None
    reorder_threshold: float = 10.0
    min_stock: float = 5.0
    image_url: Optional[str] = None
    expiration_date: Optional[datetime.datetime] = None
    is_active: bool = True
    weight: Optional[float] = None
    notes: Optional[str] = None


class InventoryItemUpdate(BaseModel):
    sku: Optional[str] = None
    barcode: Optional[str] = None
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    tags: Optional[str] = None
    quantity: Optional[float] = None
    unit: Optional[str] = None
    purchase_price: Optional[float] = None
    selling_price: Optional[float] = None
    warehouse_id: Optional[int] = None
    bin_location: Optional[str] = None
    supplier: Optional[str] = None
    reorder_threshold: Optional[float] = None
    min_stock: Optional[float] = None
    image_url: Optional[str] = None
    expiration_date: Optional[datetime.datetime] = None
    is_active: Optional[bool] = None
    weight: Optional[float] = None
    notes: Optional[str] = None


class InventoryItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    sku: str
    barcode: Optional[str] = None
    name: str
    description: Optional[str] = None
    category: str
    tags: Optional[str] = None
    quantity: float
    unit: str
    purchase_price: float
    selling_price: float
    profit_margin: float
    warehouse_id: int
    bin_location: Optional[str] = None
    supplier: Optional[str] = None
    reorder_threshold: float
    min_stock: float
    image_url: Optional[str] = None
    expiration_date: Optional[datetime.datetime] = None
    created_at: datetime.datetime
    updated_at: datetime.datetime
    is_active: bool
    weight: Optional[float] = None
    notes: Optional[str] = None
    last_movement: Optional[datetime.datetime] = None


# ─── Invoice ──────────────────────────────────────────────────────────────────

class InvoiceCreate(BaseModel):
    invoice_number: str
    invoice_type: str  # "payable" or "receivable"
    counterparty: str
    amount: float
    paid_amount: float = 0.0
    status: str = "unpaid"
    due_date: Optional[datetime.datetime] = None
    issue_date: datetime.datetime
    notes: Optional[str] = None
    payment_date: Optional[datetime.datetime] = None
    is_recurring: bool = False
    recurrence_interval: Optional[str] = None


class InvoiceUpdate(BaseModel):
    invoice_number: Optional[str] = None
    invoice_type: Optional[str] = None
    counterparty: Optional[str] = None
    amount: Optional[float] = None
    paid_amount: Optional[float] = None
    status: Optional[str] = None
    due_date: Optional[datetime.datetime] = None
    issue_date: Optional[datetime.datetime] = None
    notes: Optional[str] = None
    payment_date: Optional[datetime.datetime] = None
    is_recurring: Optional[bool] = None
    recurrence_interval: Optional[str] = None


class InvoiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    invoice_number: str
    invoice_type: str
    counterparty: str
    amount: float
    paid_amount: float
    status: str
    due_date: Optional[datetime.datetime] = None
    issue_date: datetime.datetime
    notes: Optional[str] = None
    payment_date: Optional[datetime.datetime] = None
    is_recurring: bool
    recurrence_interval: Optional[str] = None
    created_at: datetime.datetime
    updated_at: datetime.datetime


# ─── Stock Movement ───────────────────────────────────────────────────────────

class StockMovementCreate(BaseModel):
    movement_type: str  # "in", "out", "adjustment", "transfer"
    quantity: float
    reference: Optional[str] = None
    notes: Optional[str] = None
    warehouse_id: Optional[int] = None
    performed_by: str = "System"


class StockMovementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    item_id: int
    movement_type: str
    quantity: float
    quantity_before: float
    quantity_after: float
    reference: Optional[str] = None
    notes: Optional[str] = None
    warehouse_id: Optional[int] = None
    created_at: datetime.datetime
    performed_by: str


# ─── Alert ────────────────────────────────────────────────────────────────────

class AlertResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    alert_type: str
    severity: str
    title: str
    message: str
    item_id: Optional[int] = None
    is_read: bool
    created_at: datetime.datetime


# ─── Company Balance ──────────────────────────────────────────────────────────

class CompanyBalanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    balance: float
    currency: str
    last_updated: datetime.datetime


# ─── Dashboard / Analytics ────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_items: int
    total_value: float
    low_stock_count: int
    total_warehouses: int
    monthly_revenue: float
    outstanding_invoices: float
    overdue_amount: float
    inventory_health_score: float


# ─── Cashflow Simulation ──────────────────────────────────────────────────────

class CashflowSimRequest(BaseModel):
    additional_expenses: float = 0.0
    planned_purchases: float = 0.0
    timeframe_days: int = 30
    scenario_name: str = "Default Scenario"


class CashflowSimResult(BaseModel):
    scenario_name: str
    current_balance: float
    projected_balance: float
    risk_score: float
    safe_to_spend: float
    shortfall_date: Optional[str] = None
    indicators: List[str]
    daily_projections: List[Dict[str, Any]]


# ─── AI Assistant ─────────────────────────────────────────────────────────────

class AIQueryRequest(BaseModel):
    query: str
    context: Optional[Dict[str, Any]] = None


class AIQueryResponse(BaseModel):
    response: str
    data: Optional[Dict[str, Any]] = None
    suggestions: List[str] = []


# ─── Excel Import ─────────────────────────────────────────────────────────────

class ExcelPreview(BaseModel):
    headers: List[str]
    mapped_columns: Dict[str, str]
    preview_rows: List[Dict[str, Any]]
    total_rows: int


class BulkActionRequest(BaseModel):
    action: str
    item_ids: List[int]
