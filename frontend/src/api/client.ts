import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000',
  timeout: 30000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.message);
    return Promise.reject(error);
  }
);

export const inventoryApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/inventory/', { params }),
  getById: (id: number) => api.get(`/inventory/${id}`),
  getStats: () => api.get('/inventory/stats'),
  create: (data: unknown) => api.post('/inventory/', data),
  update: (id: number, data: unknown) => api.put(`/inventory/${id}`, data),
  delete: (id: number) => api.delete(`/inventory/${id}`),
  addMovement: (id: number, data: unknown) => api.post(`/inventory/${id}/movement`, data),
  getMovements: (id: number) => api.get(`/inventory/${id}/movements`),
};

export const invoicesApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/invoices/', { params }),
  getStats: () => api.get('/invoices/stats'),
  getById: (id: number) => api.get(`/invoices/${id}`),
  create: (data: unknown) => api.post('/invoices/', data),
  update: (id: number, data: unknown) => api.put(`/invoices/${id}`, data),
  delete: (id: number) => api.delete(`/invoices/${id}`),
  markPaid: (id: number) => api.post(`/invoices/${id}/pay`),
};

export const analyticsApi = {
  getOverview: () => api.get('/analytics/overview'),
  getInventoryValue: () => api.get('/analytics/inventory-value'),
  getTopProducts: () => api.get('/analytics/top-products'),
  getCategoryBreakdown: () => api.get('/analytics/category-breakdown'),
  getWarehouseUtilization: () => api.get('/analytics/warehouse-utilization'),
  getMovementTrends: () => api.get('/analytics/movement-trends'),
};

export const cashflowApi = {
  simulate: (data: unknown) => api.post('/cashflow/simulate', data),
};

export const aiApi = {
  query: (query: string) => api.post('/ai/query', { query }),
  getSuggestions: () => api.get('/ai/suggestions'),
};

export const excelApi = {
  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post('/excel/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  confirm: (data: unknown) => api.post('/excel/confirm', data),
};

export default api;
