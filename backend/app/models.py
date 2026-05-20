from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from .database import Base
import datetime


class Warehouse(Base):
    __tablename__ = "warehouses"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    location = Column(String, nullable=False)
    capacity = Column(Float, nullable=False)
    current_usage = Column(Float, default=0.0)
    description = Column(String, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    items = relationship("InventoryItem", back_populates="warehouse")


class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String, unique=True, nullable=False, index=True)
    barcode = Column(String, nullable=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String, nullable=False)
    tags = Column(String, nullable=True)
    quantity = Column(Float, nullable=False, default=0.0)
    unit = Column(String, default="pcs")
    purchase_price = Column(Float, nullable=False)
    selling_price = Column(Float, nullable=False)
    profit_margin = Column(Float, nullable=False, default=0.0)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=False)
    bin_location = Column(String, nullable=True)
    supplier = Column(String, nullable=True)
    reorder_threshold = Column(Float, default=10.0)
    min_stock = Column(Float, default=5.0)
    image_url = Column(String, nullable=True)
    expiration_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
    is_active = Column(Boolean, default=True)
    weight = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    last_movement = Column(DateTime, nullable=True)

    warehouse = relationship("Warehouse", back_populates="items")
    movements = relationship("StockMovement", back_populates="item")
    alerts = relationship("Alert", back_populates="item")


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    invoice_number = Column(String, unique=True, nullable=False, index=True)
    invoice_type = Column(String, nullable=False)  # "payable" or "receivable"
    counterparty = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    paid_amount = Column(Float, default=0.0)
    status = Column(String, nullable=False, default="unpaid")  # "paid", "unpaid", "overdue", "pending", "recurring"
    due_date = Column(DateTime, nullable=True)
    issue_date = Column(DateTime, nullable=False)
    notes = Column(Text, nullable=True)
    payment_date = Column(DateTime, nullable=True)
    is_recurring = Column(Boolean, default=False)
    recurrence_interval = Column(String, nullable=True)  # "monthly", "weekly", "quarterly"
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)


class StockMovement(Base):
    __tablename__ = "stock_movements"

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("inventory_items.id"), nullable=False)
    movement_type = Column(String, nullable=False)  # "in", "out", "adjustment", "transfer"
    quantity = Column(Float, nullable=False)
    quantity_before = Column(Float, nullable=False)
    quantity_after = Column(Float, nullable=False)
    reference = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    warehouse_id = Column(Integer, ForeignKey("warehouses.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    performed_by = Column(String, default="System")

    item = relationship("InventoryItem", back_populates="movements")


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    alert_type = Column(String, nullable=False)  # "low_stock", "overdue_invoice", "expiry", "anomaly", "system"
    severity = Column(String, nullable=False)  # "critical", "warning", "info"
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    item_id = Column(Integer, ForeignKey("inventory_items.id"), nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    item = relationship("InventoryItem", back_populates="alerts")


class CompanyBalance(Base):
    __tablename__ = "company_balance"

    id = Column(Integer, primary_key=True, default=1)
    balance = Column(Float, nullable=False)
    currency = Column(String, default="USD")
    last_updated = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)
