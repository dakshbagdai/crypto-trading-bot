export interface InventoryItem {
  id: number;
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  category: string;
  tags?: string;
  quantity: number;
  unit: string;
  purchase_price: number;
  selling_price: number;
  profit_margin: number;
  warehouse_id: number;
  bin_location?: string;
  supplier?: string;
  reorder_threshold: number;
  min_stock: number;
  expiration_date?: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
  notes?: string;
  last_movement?: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  invoice_type: 'payable' | 'receivable';
  counterparty: string;
  amount: number;
  paid_amount: number;
  status: 'paid' | 'unpaid' | 'overdue' | 'pending' | 'recurring';
  due_date?: string;
  issue_date: string;
  notes?: string;
  payment_date?: string;
  is_recurring: boolean;
  recurrence_interval?: string;
  created_at: string;
}

export interface Warehouse {
  id: number;
  name: string;
  location: string;
  capacity: number;
  current_usage: number;
  description?: string;
  is_active: boolean;
}

export interface StockMovement {
  id: number;
  item_id: number;
  movement_type: 'in' | 'out' | 'adjustment' | 'transfer';
  quantity: number;
  quantity_before: number;
  quantity_after: number;
  reference?: string;
  notes?: string;
  created_at: string;
  performed_by: string;
}

export interface Alert {
  id: number;
  alert_type: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  item_id?: number;
  is_read: boolean;
  created_at: string;
}

export interface DashboardStats {
  total_items: number;
  total_value: number;
  low_stock_count: number;
  total_warehouses: number;
  monthly_revenue: number;
  outstanding_invoices: number;
  overdue_amount: number;
  inventory_health_score: number;
}

export interface CashflowResult {
  scenario_name: string;
  current_balance: number;
  projected_balance: number;
  risk_score: number;
  safe_to_spend: number;
  shortfall_date?: string;
  indicators: string[];
  daily_projections: Array<{ day: number; date: string; balance: number }>;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  data?: Record<string, unknown>;
}

export interface InvoiceStats {
  total_payable: number;
  total_receivable: number;
  overdue_amount: number;
  overdue_count: number;
  due_soon_count: number;
  paid_this_month: number;
}

export interface AnalyticsOverview {
  total_value: number;
  value_change_pct: number;
  turnover_rate: number;
  top_category: string;
}
