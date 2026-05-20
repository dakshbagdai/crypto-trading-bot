import { create } from 'zustand';
import { inventoryApi, invoicesApi, analyticsApi } from '../api/client';
import type { InventoryItem, Invoice, Alert, DashboardStats } from '../types';

interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

interface LoadingState {
  inventory: boolean;
  invoices: boolean;
  analytics: boolean;
}

interface AppState {
  inventory: InventoryItem[];
  invoices: Invoice[];
  alerts: Alert[];
  dashboardStats: DashboardStats | null;
  balance: number;
  loading: LoadingState;
  notifications: Notification[];
  sidebarOpen: boolean;
  searchQuery: string;

  // Actions
  fetchInventory: () => Promise<void>;
  fetchInvoices: () => Promise<void>;
  fetchAlerts: () => Promise<void>;
  fetchDashboardStats: () => Promise<void>;
  addNotification: (type: Notification['type'], message: string) => void;
  removeNotification: (id: string) => void;
  toggleSidebar: () => void;
  setSearchQuery: (query: string) => void;
}

const MOCK_STATS: DashboardStats = {
  total_items: 1284,
  total_value: 2847392,
  low_stock_count: 23,
  total_warehouses: 3,
  monthly_revenue: 184250,
  outstanding_invoices: 67800,
  overdue_amount: 12400,
  inventory_health_score: 78,
};

const MOCK_ALERTS: Alert[] = [
  {
    id: 1,
    alert_type: 'low_stock',
    severity: 'critical',
    title: 'Critical Stock: PROC-X99',
    message: 'Quantum Processor X99 has only 3 units remaining (threshold: 10)',
    item_id: 1,
    is_read: false,
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 2,
    alert_type: 'overdue_invoice',
    severity: 'warning',
    title: 'Overdue Invoice #INV-2024-089',
    message: 'Invoice from NeuroCorp is 15 days overdue. Amount: $8,400',
    is_read: false,
    created_at: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 3,
    alert_type: 'expiry',
    severity: 'warning',
    title: 'Expiring Stock Warning',
    message: 'BioSynth Compound E-7 expires in 14 days. Qty: 450 units',
    item_id: 7,
    is_read: false,
    created_at: new Date(Date.now() - 14400000).toISOString(),
  },
  {
    id: 4,
    alert_type: 'reorder',
    severity: 'info',
    title: 'Reorder Suggestion: MEM-DDR6',
    message: 'HyperMemory DDR6 is below reorder threshold. Suggest ordering 500 units.',
    item_id: 4,
    is_read: true,
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 5,
    alert_type: 'low_stock',
    severity: 'critical',
    title: 'Critical: PWR-CELL-9',
    message: 'Plasma Cell Power Unit has 1 unit remaining',
    item_id: 12,
    is_read: false,
    created_at: new Date(Date.now() - 1800000).toISOString(),
  },
];

export const useStore = create<AppState>((set, get) => ({
  inventory: [],
  invoices: [],
  alerts: MOCK_ALERTS,
  dashboardStats: MOCK_STATS,
  balance: 284750,
  loading: { inventory: false, invoices: false, analytics: false },
  notifications: [],
  sidebarOpen: true,
  searchQuery: '',

  fetchInventory: async () => {
    set((s) => ({ loading: { ...s.loading, inventory: true } }));
    try {
      const res = await inventoryApi.getAll();
      set({ inventory: res.data });
    } catch {
      // Use mock data if API unavailable
    } finally {
      set((s) => ({ loading: { ...s.loading, inventory: false } }));
    }
  },

  fetchInvoices: async () => {
    set((s) => ({ loading: { ...s.loading, invoices: true } }));
    try {
      const res = await invoicesApi.getAll();
      set({ invoices: res.data });
    } catch {
      // Use mock data if API unavailable
    } finally {
      set((s) => ({ loading: { ...s.loading, invoices: false } }));
    }
  },

  fetchAlerts: async () => {
    try {
      const res = await analyticsApi.getOverview();
      if (res.data?.alerts) {
        set({ alerts: res.data.alerts });
      }
    } catch {
      // Keep mock alerts
    }
  },

  fetchDashboardStats: async () => {
    try {
      const res = await inventoryApi.getStats();
      if (res.data) {
        set({ dashboardStats: res.data });
      }
    } catch {
      set({ dashboardStats: MOCK_STATS });
    }
  },

  addNotification: (type, message) => {
    const id = `notif-${Date.now()}-${Math.random()}`;
    set((s) => ({
      notifications: [...s.notifications, { id, type, message }],
    }));
    setTimeout(() => {
      get().removeNotification(id);
    }, 5000);
  },

  removeNotification: (id) => {
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
    }));
  },

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  setSearchQuery: (query) => set({ searchQuery: query }),
}));
