import React, { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  Upload,
  LayoutGrid,
  List,
  Pencil,
  Trash2,
  Clock,
  Package,
  AlertTriangle,
  ChevronUp,
  ChevronDown,
  X,
  CheckCircle,
} from 'lucide-react';
import GlassPanel from '../components/ui/GlassPanel';
import NeonBadge from '../components/ui/NeonBadge';
import Modal from '../components/ui/Modal';
import { inventoryApi, excelApi } from '../api/client';
import { useStore } from '../store';
import type { InventoryItem, StockMovement } from '../types';

const MOCK_INVENTORY: InventoryItem[] = [
  {
    id: 1, sku: 'PROC-X99', barcode: '001234567890', name: 'Quantum Processor X99',
    description: 'Next-gen quantum computing processor', category: 'Processors', tags: 'quantum,cpu,high-end',
    quantity: 3, unit: 'pcs', purchase_price: 4500, selling_price: 6800, profit_margin: 51.1,
    warehouse_id: 1, bin_location: 'A1-01', supplier: 'QuantumTech Corp', reorder_threshold: 10,
    min_stock: 5, created_at: '2024-01-15T10:00:00Z', updated_at: '2024-12-20T08:30:00Z',
    is_active: true, notes: 'High demand item',
  },
  {
    id: 2, sku: 'MEM-DDR6', barcode: '001234567891', name: 'HyperMemory DDR6',
    description: '128GB DDR6 Server RAM Module', category: 'Memory', tags: 'ram,memory,server',
    quantity: 47, unit: 'pcs', purchase_price: 890, selling_price: 1250, profit_margin: 40.4,
    warehouse_id: 1, bin_location: 'B2-15', supplier: 'NeuroCorp', reorder_threshold: 20,
    min_stock: 10, created_at: '2024-02-01T10:00:00Z', updated_at: '2024-12-18T14:00:00Z',
    is_active: true,
  },
  {
    id: 3, sku: 'PWR-CELL-9', barcode: '001234567892', name: 'Plasma Cell Power Unit',
    description: 'High-output plasma energy cell', category: 'Power Units', tags: 'power,plasma,cell',
    quantity: 1, unit: 'pcs', purchase_price: 2200, selling_price: 3400, profit_margin: 54.5,
    warehouse_id: 2, bin_location: 'C3-07', supplier: 'PowerGen Industries', reorder_threshold: 15,
    min_stock: 5, created_at: '2024-03-01T10:00:00Z', updated_at: '2024-12-19T09:00:00Z',
    is_active: true, notes: 'Critical stock level',
  },
  {
    id: 4, sku: 'BIO-E7', barcode: '001234567893', name: 'BioSynth Compound E-7',
    description: 'Synthetic biological compound for neural interfaces', category: 'Bio-Tech',
    tags: 'biosynth,neural,compound', quantity: 450, unit: 'vials', purchase_price: 45,
    selling_price: 120, profit_margin: 166.7, warehouse_id: 3, bin_location: 'D1-22',
    supplier: 'BioNex Labs', reorder_threshold: 100, min_stock: 50,
    expiration_date: '2025-01-15T00:00:00Z',
    created_at: '2024-04-01T10:00:00Z', updated_at: '2024-12-17T16:00:00Z', is_active: true,
  },
  {
    id: 5, sku: 'NLC-V3', barcode: '001234567894', name: 'Neural Link Cable v3',
    description: 'High-speed neural data transfer cable', category: 'Cables', tags: 'cable,neural,data',
    quantity: 820, unit: 'pcs', purchase_price: 25, selling_price: 65, profit_margin: 160.0,
    warehouse_id: 1, bin_location: 'E4-01', supplier: 'LinkTech Global', reorder_threshold: 200,
    min_stock: 100, created_at: '2024-05-01T10:00:00Z', updated_at: '2024-12-20T10:00:00Z',
    is_active: true,
  },
  {
    id: 6, sku: 'LSA-77', barcode: '001234567895', name: 'Laser Sensor Array 77',
    description: '360° laser detection sensor module', category: 'Sensors', tags: 'sensor,laser,detection',
    quantity: 134, unit: 'pcs', purchase_price: 320, selling_price: 550, profit_margin: 71.9,
    warehouse_id: 2, bin_location: 'F2-11', supplier: 'SenseTech', reorder_threshold: 30,
    min_stock: 15, created_at: '2024-06-01T10:00:00Z', updated_at: '2024-12-16T11:00:00Z',
    is_active: true,
  },
  {
    id: 7, sku: 'GPU-NEO4', barcode: '001234567896', name: 'NeoGraphics GPU Neo4',
    description: 'Holographic rendering GPU with 64GB HBM4', category: 'Processors', tags: 'gpu,graphics,holo',
    quantity: 18, unit: 'pcs', purchase_price: 3800, selling_price: 5500, profit_margin: 44.7,
    warehouse_id: 1, bin_location: 'A2-03', supplier: 'QuantumTech Corp', reorder_threshold: 10,
    min_stock: 5, created_at: '2024-07-01T10:00:00Z', updated_at: '2024-12-20T12:00:00Z',
    is_active: true,
  },
  {
    id: 8, sku: 'SSD-QNTM', barcode: '001234567897', name: 'Quantum SSD 8TB',
    description: 'Quantum-encrypted solid state drive', category: 'Memory', tags: 'storage,ssd,quantum',
    quantity: 92, unit: 'pcs', purchase_price: 780, selling_price: 1100, profit_margin: 41.0,
    warehouse_id: 1, bin_location: 'B3-08', supplier: 'DataVault Corp', reorder_threshold: 25,
    min_stock: 10, created_at: '2024-08-01T10:00:00Z', updated_at: '2024-12-19T15:00:00Z',
    is_active: true,
  },
];

const MOCK_MOVEMENTS: StockMovement[] = [
  { id: 1, item_id: 1, movement_type: 'in', quantity: 50, quantity_before: 5, quantity_after: 55, reference: 'PO-2024-001', created_at: '2024-12-20T08:00:00Z', performed_by: 'admin' },
  { id: 2, item_id: 1, movement_type: 'out', quantity: 20, quantity_before: 55, quantity_after: 35, reference: 'SO-2024-112', created_at: '2024-12-19T14:00:00Z', performed_by: 'operator1' },
  { id: 3, item_id: 1, movement_type: 'out', quantity: 12, quantity_before: 35, quantity_after: 23, reference: 'SO-2024-098', created_at: '2024-12-18T10:00:00Z', performed_by: 'operator1' },
  { id: 4, item_id: 1, movement_type: 'adjustment', quantity: -20, quantity_before: 23, quantity_after: 3, notes: 'Damaged units removed', created_at: '2024-12-17T16:00:00Z', performed_by: 'admin' },
];

const CATEGORIES = ['All', 'Processors', 'Memory', 'Power Units', 'Bio-Tech', 'Cables', 'Sensors'];
const WAREHOUSES = ['All', 'Sector Alpha', 'Sector Beta', 'Sector Gamma'];

const EMPTY_FORM = {
  sku: '', name: '', category: 'Processors', quantity: 0, unit: 'pcs',
  purchase_price: 0, selling_price: 0, warehouse_id: 1, bin_location: '',
  supplier: '', reorder_threshold: 10, min_stock: 5, description: '', tags: '', notes: '',
};

function getStockStatus(item: InventoryItem): 'critical' | 'warning' | 'normal' | 'overstocked' {
  if (item.quantity <= item.min_stock) return 'critical';
  if (item.quantity <= item.reorder_threshold) return 'warning';
  if (item.quantity > item.reorder_threshold * 3) return 'overstocked';
  return 'normal';
}

function getQtyColor(item: InventoryItem): string {
  const s = getStockStatus(item);
  if (s === 'critical') return '#ff0040';
  if (s === 'warning') return '#ffb800';
  if (s === 'overstocked') return '#bf00ff';
  return '#00ff88';
}

interface FormData {
  sku: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  purchase_price: number;
  selling_price: number;
  warehouse_id: number;
  bin_location: string;
  supplier: string;
  reorder_threshold: number;
  min_stock: number;
  description: string;
  tags: string;
  notes: string;
}

export default function Inventory() {
  const { addNotification } = useStore();
  const [items, setItems] = useState<InventoryItem[]>(MOCK_INVENTORY);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [warehouseFilter, setWarehouseFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState('All');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [sortField, setSortField] = useState<keyof InventoryItem>('sku');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  useEffect(() => {
    setLoading(true);
    inventoryApi.getAll()
      .then((res) => { setItems(res.data); setLastUpdated(new Date()); })
      .catch(() => { setItems(MOCK_INVENTORY); })
      .finally(() => setLoading(false));
  }, []);

  const handleSort = (field: keyof InventoryItem) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const filtered = items
    .filter((item) => {
      const q = search.toLowerCase();
      const matchSearch = !q || item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q) || (item.supplier ?? '').toLowerCase().includes(q);
      const matchCat = category === 'All' || item.category === category;
      const matchStock =
        stockFilter === 'All' ? true :
        stockFilter === 'Low Stock' ? getStockStatus(item) === 'critical' || getStockStatus(item) === 'warning' :
        stockFilter === 'Normal' ? getStockStatus(item) === 'normal' :
        stockFilter === 'Overstocked' ? getStockStatus(item) === 'overstocked' : true;
      return matchSearch && matchCat && matchStock;
    })
    .sort((a, b) => {
      const av = a[sortField];
      const bv = b[sortField];
      if (typeof av === 'number' && typeof bv === 'number') return sortDir === 'asc' ? av - bv : bv - av;
      return sortDir === 'asc'
        ? String(av ?? '').localeCompare(String(bv ?? ''))
        : String(bv ?? '').localeCompare(String(av ?? ''));
    });

  const handleOpenEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setForm({
      sku: item.sku, name: item.name, category: item.category,
      quantity: item.quantity, unit: item.unit, purchase_price: item.purchase_price,
      selling_price: item.selling_price, warehouse_id: item.warehouse_id,
      bin_location: item.bin_location ?? '', supplier: item.supplier ?? '',
      reorder_threshold: item.reorder_threshold, min_stock: item.min_stock,
      description: item.description ?? '', tags: item.tags ?? '', notes: item.notes ?? '',
    });
    setShowAddModal(true);
  };

  const handleOpenHistory = (item: InventoryItem) => {
    setSelectedItem(item);
    inventoryApi.getMovements(item.id).then((res) => setMovements(res.data)).catch(() => setMovements(MOCK_MOVEMENTS));
    setShowHistoryModal(true);
  };

  const handleSave = async () => {
    const margin = form.selling_price > 0
      ? ((form.selling_price - form.purchase_price) / form.purchase_price) * 100
      : 0;
    const payload = { ...form, profit_margin: parseFloat(margin.toFixed(2)) };
    try {
      if (editingItem) {
        await inventoryApi.update(editingItem.id, payload);
        setItems(items.map(i => i.id === editingItem.id ? { ...i, ...payload } : i));
        addNotification('success', `Updated ${form.name}`);
      } else {
        const res = await inventoryApi.create(payload);
        setItems([...items, res.data]);
        addNotification('success', `Created ${form.name}`);
      }
    } catch {
      setItems(editingItem
        ? items.map(i => i.id === editingItem.id ? { ...i, ...payload } : i)
        : [...items, { ...payload, id: Date.now(), profit_margin: margin, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() } as InventoryItem]
      );
      addNotification('info', 'Saved locally (API offline)');
    }
    setShowAddModal(false);
    setEditingItem(null);
    setForm(EMPTY_FORM);
  };

  const handleDelete = async (item: InventoryItem) => {
    if (!confirm(`Delete ${item.name}?`)) return;
    try {
      await inventoryApi.delete(item.id);
      addNotification('success', `Deleted ${item.name}`);
    } catch {
      addNotification('info', 'Removed locally (API offline)');
    }
    setItems(items.filter(i => i.id !== item.id));
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles[0]) {
      setUploadedFile(acceptedFiles[0]);
      excelApi.upload(acceptedFiles[0])
        .then(() => addNotification('success', 'Excel file uploaded successfully'))
        .catch(() => addNotification('info', 'File preview ready (API offline)'));
    }
  }, [addNotification]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'], 'application/vnd.ms-excel': ['.xls'], 'text/csv': ['.csv'] },
    maxFiles: 1,
  });

  const lowStockCount = items.filter(i => getStockStatus(i) === 'critical' || getStockStatus(i) === 'warning').length;
  const totalValue = items.reduce((sum, i) => sum + i.quantity * i.purchase_price, 0);

  const SortIcon = ({ field }: { field: keyof InventoryItem }) =>
    sortField === field
      ? sortDir === 'asc' ? <ChevronUp size={10} /> : <ChevronDown size={10} />
      : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-mono font-bold" style={{ fontSize: '1.1rem', color: '#00f5ff', letterSpacing: '3px' }}>
            ◈ INVENTORY DATABASE
          </h1>
          <p className="font-mono" style={{ fontSize: '11px', color: '#475569', marginTop: 4 }}>
            {items.length} ITEMS TRACKED | LAST UPDATED:{' '}
            {lastUpdated.toLocaleTimeString('en-US', { hour12: false })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button className="neon-btn neon-btn-solid" onClick={() => { setEditingItem(null); setForm(EMPTY_FORM); setShowAddModal(true); }}>
            <Plus size={14} /> ADD ITEM
          </button>
          <button className="neon-btn" onClick={() => setShowImportModal(true)}>
            <Upload size={14} /> IMPORT EXCEL
          </button>
        </div>
      </div>

      {/* Summary row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        {[
          { label: 'TOTAL ITEMS', value: items.length.toLocaleString(), color: '#00f5ff' },
          { label: 'LOW STOCK', value: lowStockCount, color: '#ff0040' },
          { label: 'TOTAL VALUE', value: `$${(totalValue / 1000).toFixed(0)}K`, color: '#00ff88' },
          { label: 'HEALTH SCORE', value: `${Math.max(0, 100 - lowStockCount * 3)}%`, color: '#ffb800' },
        ].map((s) => (
          <div key={s.label} className="glass-panel" style={{ padding: '12px 16px', borderColor: `${s.color}30` }}>
            <p className="font-mono" style={{ fontSize: 9, color: '#475569', letterSpacing: 2 }}>{s.label}</p>
            <p className="font-mono font-bold" style={{ fontSize: '1.3rem', color: s.color, textShadow: `0 0 8px ${s.color}80` }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div style={{ position: 'relative', flex: '1', minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#475569' }} />
          <input className="cyber-input" style={{ paddingLeft: 32 }} placeholder="Search name, SKU, supplier..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="cyber-input" style={{ width: 160 }} value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
        <select className="cyber-input" style={{ width: 160 }} value={warehouseFilter} onChange={(e) => setWarehouseFilter(e.target.value)}>
          {WAREHOUSES.map(w => <option key={w}>{w}</option>)}
        </select>
        <select className="cyber-input" style={{ width: 140 }} value={stockFilter} onChange={(e) => setStockFilter(e.target.value)}>
          {['All', 'Low Stock', 'Normal', 'Overstocked'].map(s => <option key={s}>{s}</option>)}
        </select>
        {/* View toggle */}
        <div className="flex items-center gap-1" style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(0,245,255,0.15)', borderRadius: 4, padding: 2 }}>
          <button onClick={() => setViewMode('table')} style={{ padding: '6px 10px', background: viewMode === 'table' ? 'rgba(0,245,255,0.15)' : 'transparent', border: 'none', borderRadius: 3, color: viewMode === 'table' ? '#00f5ff' : '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <List size={14} />
          </button>
          <button onClick={() => setViewMode('grid')} style={{ padding: '6px 10px', background: viewMode === 'grid' ? 'rgba(0,245,255,0.15)' : 'transparent', border: 'none', borderRadius: 3, color: viewMode === 'grid' ? '#00f5ff' : '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <LayoutGrid size={14} />
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div className="cyber-spinner" />
        </div>
      ) : viewMode === 'table' ? (
        <div className="glass-panel" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="cyber-table">
              <thead>
                <tr>
                  {[
                    { label: 'SKU', field: 'sku' as keyof InventoryItem },
                    { label: 'NAME', field: 'name' as keyof InventoryItem },
                    { label: 'CATEGORY', field: 'category' as keyof InventoryItem },
                    { label: 'QTY', field: 'quantity' as keyof InventoryItem },
                    { label: 'LOCATION', field: 'bin_location' as keyof InventoryItem },
                    { label: 'BUY PRICE', field: 'purchase_price' as keyof InventoryItem },
                    { label: 'SELL PRICE', field: 'selling_price' as keyof InventoryItem },
                    { label: 'MARGIN', field: 'profit_margin' as keyof InventoryItem },
                    { label: 'SUPPLIER', field: 'supplier' as keyof InventoryItem },
                    { label: 'ACTIONS', field: null as unknown as keyof InventoryItem },
                  ].map((col) => (
                    <th key={col.label} onClick={col.field ? () => handleSort(col.field) : undefined} style={{ cursor: col.field ? 'pointer' : 'default', userSelect: 'none' }}>
                      <div className="flex items-center gap-1">
                        {col.label}
                        {col.field && <SortIcon field={col.field} />}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filtered.map((item, idx) => (
                    <motion.tr key={item.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.02 }}>
                      <td>
                        <span className="font-mono" style={{ color: '#00f5ff', fontSize: 12 }}>{item.sku}</span>
                      </td>
                      <td>
                        <div>
                          <p style={{ color: '#e2e8f0', fontSize: 13, marginBottom: 2 }}>{item.name}</p>
                          {item.description && <p style={{ color: '#475569', fontSize: 11 }}>{item.description.slice(0, 50)}{item.description.length > 50 ? '...' : ''}</p>}
                        </div>
                      </td>
                      <td>
                        <span className="font-mono" style={{ fontSize: 11, padding: '2px 6px', background: 'rgba(0,245,255,0.08)', border: '1px solid rgba(0,245,255,0.15)', borderRadius: 3, color: '#00f5ff' }}>{item.category}</span>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold" style={{ color: getQtyColor(item) }}>
                            {item.quantity.toLocaleString()}
                          </span>
                          <span className="font-mono" style={{ fontSize: 10, color: '#475569' }}>{item.unit}</span>
                          {getStockStatus(item) === 'critical' && <AlertTriangle size={12} color="#ff0040" />}
                        </div>
                      </td>
                      <td>
                        <div>
                          <p className="font-mono" style={{ fontSize: 11, color: '#94a3b8' }}>{item.bin_location}</p>
                          <p className="font-mono" style={{ fontSize: 10, color: '#475569' }}>WH-{item.warehouse_id}</p>
                        </div>
                      </td>
                      <td><span className="font-mono" style={{ color: '#94a3b8' }}>${item.purchase_price.toLocaleString()}</span></td>
                      <td><span className="font-mono" style={{ color: '#e2e8f0' }}>${item.selling_price.toLocaleString()}</span></td>
                      <td>
                        <span className="font-mono" style={{ color: item.profit_margin >= 50 ? '#00ff88' : item.profit_margin >= 25 ? '#ffb800' : '#ff6b00' }}>
                          {item.profit_margin.toFixed(1)}%
                        </span>
                      </td>
                      <td><span style={{ color: '#64748b', fontSize: 12 }}>{item.supplier ?? '—'}</span></td>
                      <td>
                        <div className="flex items-center gap-2">
                          <button onClick={() => handleOpenEdit(item)} style={{ background: 'none', border: 'none', color: '#00f5ff', cursor: 'pointer', padding: 4, borderRadius: 3, opacity: 0.7 }} title="Edit">
                            <Pencil size={13} />
                          </button>
                          <button onClick={() => handleOpenHistory(item)} style={{ background: 'none', border: 'none', color: '#bf00ff', cursor: 'pointer', padding: 4, borderRadius: 3, opacity: 0.7 }} title="History">
                            <Clock size={13} />
                          </button>
                          <button onClick={() => handleDelete(item)} style={{ background: 'none', border: 'none', color: '#ff0040', cursor: 'pointer', padding: 4, borderRadius: 3, opacity: 0.7 }} title="Delete">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px', color: '#475569' }}>
                <Package size={32} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                <p className="font-mono" style={{ fontSize: 12 }}>NO ITEMS MATCH FILTERS</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Grid view */
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
          {filtered.map((item) => (
            <motion.div
              key={item.id}
              className="glass-panel glass-panel-hover"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ padding: 16, cursor: 'pointer' }}
            >
              <div className="flex items-start justify-between mb-2">
                <span className="font-mono" style={{ fontSize: 11, color: '#00f5ff' }}>{item.sku}</span>
                <span className="font-mono" style={{ fontSize: 12, color: getQtyColor(item) }}>
                  {item.quantity.toLocaleString()} {item.unit}
                </span>
              </div>
              <p style={{ fontSize: 14, color: '#e2e8f0', marginBottom: 4 }}>{item.name}</p>
              <p style={{ fontSize: 11, color: '#475569', marginBottom: 10 }}>{item.category}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="font-mono" style={{ fontSize: 11, color: '#64748b' }}>${item.selling_price.toLocaleString()}</span>
                <span className="font-mono" style={{ fontSize: 11, color: '#00ff88' }}>{item.profit_margin.toFixed(1)}%</span>
              </div>
              <div className="flex items-center gap-2" style={{ marginTop: 12 }}>
                <button onClick={() => handleOpenEdit(item)} className="neon-btn" style={{ flex: 1, justifyContent: 'center', padding: '6px 0', fontSize: 9 }}><Pencil size={10} /> EDIT</button>
                <button onClick={() => handleOpenHistory(item)} className="neon-btn neon-btn-purple" style={{ flex: 1, justifyContent: 'center', padding: '6px 0', fontSize: 9 }}><Clock size={10} /> HISTORY</button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => { setShowAddModal(false); setEditingItem(null); setForm(EMPTY_FORM); }}
        title={editingItem ? `EDIT: ${editingItem.sku}` : 'ADD NEW ITEM'}
        maxWidth="700px"
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {[
            { label: 'SKU *', key: 'sku' as keyof FormData, type: 'text' },
            { label: 'NAME *', key: 'name' as keyof FormData, type: 'text' },
            { label: 'QUANTITY *', key: 'quantity' as keyof FormData, type: 'number' },
            { label: 'UNIT', key: 'unit' as keyof FormData, type: 'text' },
            { label: 'PURCHASE PRICE ($)', key: 'purchase_price' as keyof FormData, type: 'number' },
            { label: 'SELLING PRICE ($)', key: 'selling_price' as keyof FormData, type: 'number' },
            { label: 'WAREHOUSE ID', key: 'warehouse_id' as keyof FormData, type: 'number' },
            { label: 'BIN LOCATION', key: 'bin_location' as keyof FormData, type: 'text' },
            { label: 'SUPPLIER', key: 'supplier' as keyof FormData, type: 'text' },
            { label: 'REORDER THRESHOLD', key: 'reorder_threshold' as keyof FormData, type: 'number' },
            { label: 'MIN STOCK', key: 'min_stock' as keyof FormData, type: 'number' },
            { label: 'TAGS', key: 'tags' as keyof FormData, type: 'text' },
          ].map((field) => (
            <div key={field.key}>
              <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>{field.label}</label>
              <input
                type={field.type}
                className="cyber-input"
                value={String(form[field.key])}
                onChange={(e) => {
                  const val = field.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value;
                  setForm({ ...form, [field.key]: val });
                }}
              />
            </div>
          ))}
          <div>
            <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>CATEGORY *</label>
            <select className="cyber-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.slice(1).map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>MARGIN (AUTO)</label>
            <div className="cyber-input" style={{ color: form.purchase_price > 0 ? '#00ff88' : '#475569', fontFamily: 'JetBrains Mono' }}>
              {form.purchase_price > 0 ? `${(((form.selling_price - form.purchase_price) / form.purchase_price) * 100).toFixed(1)}%` : '—'}
            </div>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>DESCRIPTION</label>
            <textarea className="cyber-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>NOTES</label>
            <textarea className="cyber-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
          </div>
        </div>
        <div className="flex items-center justify-end gap-3" style={{ marginTop: 20 }}>
          <button className="neon-btn neon-btn-danger" onClick={() => { setShowAddModal(false); setEditingItem(null); }}>
            <X size={14} /> CANCEL
          </button>
          <button className="neon-btn neon-btn-solid" onClick={handleSave}>
            <CheckCircle size={14} /> {editingItem ? 'SAVE CHANGES' : 'CREATE ITEM'}
          </button>
        </div>
      </Modal>

      {/* Stock History Modal */}
      <Modal isOpen={showHistoryModal} onClose={() => setShowHistoryModal(false)} title={`STOCK HISTORY: ${selectedItem?.sku}`} maxWidth="600px">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {movements.map((mov) => (
            <div key={mov.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'rgba(0,0,0,0.3)', border: `1px solid ${mov.movement_type === 'in' ? 'rgba(0,255,136,0.2)' : mov.movement_type === 'out' ? 'rgba(255,0,64,0.2)' : 'rgba(255,184,0,0.2)'}`, borderRadius: 4 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: mov.movement_type === 'in' ? '#00ff88' : mov.movement_type === 'out' ? '#ff0040' : '#ffb800', flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div className="flex items-center justify-between">
                  <span className="font-mono" style={{ fontSize: 12, color: mov.movement_type === 'in' ? '#00ff88' : mov.movement_type === 'out' ? '#ff0040' : '#ffb800', textTransform: 'uppercase' }}>
                    {mov.movement_type} {mov.movement_type === 'in' ? '+' : mov.movement_type === 'out' ? '-' : '±'}{Math.abs(mov.quantity)}
                  </span>
                  <span className="font-mono" style={{ fontSize: 10, color: '#475569' }}>
                    {new Date(mov.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-mono" style={{ fontSize: 10, color: '#64748b' }}>
                    {mov.quantity_before} → {mov.quantity_after}
                  </span>
                  {mov.reference && <span className="font-mono" style={{ fontSize: 10, color: '#00f5ff' }}>{mov.reference}</span>}
                  {mov.notes && <span style={{ fontSize: 10, color: '#475569' }}>{mov.notes}</span>}
                </div>
                <span className="font-mono" style={{ fontSize: 9, color: '#334155' }}>by {mov.performed_by}</span>
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Import Excel Modal */}
      <Modal isOpen={showImportModal} onClose={() => setShowImportModal(false)} title="IMPORT EXCEL / CSV" maxWidth="550px">
        <div
          {...getRootProps()}
          className={isDragActive ? 'dropzone-active' : ''}
          style={{
            border: '2px dashed rgba(0,245,255,0.2)',
            borderRadius: 8,
            padding: 40,
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
            background: isDragActive ? 'rgba(0,245,255,0.05)' : 'rgba(0,0,0,0.2)',
          }}
        >
          <input {...getInputProps()} />
          <Upload size={36} color="#00f5ff" style={{ margin: '0 auto 12px', opacity: 0.6 }} />
          <p className="font-mono" style={{ color: '#00f5ff', fontSize: 13, marginBottom: 6 }}>
            {isDragActive ? 'DROP FILE HERE' : 'DRAG & DROP OR CLICK TO SELECT'}
          </p>
          <p className="font-mono" style={{ color: '#475569', fontSize: 11 }}>Supports .xlsx, .xls, .csv</p>
        </div>
        {uploadedFile && (
          <div style={{ marginTop: 16, padding: 12, background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.2)', borderRadius: 6 }}>
            <div className="flex items-center gap-2">
              <CheckCircle size={14} color="#00ff88" />
              <span className="font-mono" style={{ fontSize: 12, color: '#00ff88' }}>{uploadedFile.name}</span>
              <span className="font-mono" style={{ fontSize: 10, color: '#475569', marginLeft: 'auto' }}>
                {(uploadedFile.size / 1024).toFixed(1)} KB
              </span>
            </div>
          </div>
        )}
        <div style={{ marginTop: 16, padding: 12, background: 'rgba(0,245,255,0.03)', border: '1px solid rgba(0,245,255,0.1)', borderRadius: 6 }}>
          <p className="font-mono" style={{ fontSize: 10, color: '#64748b', marginBottom: 8 }}>REQUIRED COLUMNS:</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {['sku', 'name', 'category', 'quantity', 'unit', 'purchase_price', 'selling_price'].map(col => (
              <span key={col} className="font-mono" style={{ fontSize: 9, padding: '2px 6px', background: 'rgba(0,245,255,0.08)', border: '1px solid rgba(0,245,255,0.15)', borderRadius: 3, color: '#00f5ff' }}>{col}</span>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-end gap-3" style={{ marginTop: 16 }}>
          <button className="neon-btn" onClick={() => setShowImportModal(false)}>CANCEL</button>
          <button className="neon-btn neon-btn-solid" onClick={() => { addNotification('success', 'Import confirmed'); setShowImportModal(false); }} disabled={!uploadedFile}>
            CONFIRM IMPORT
          </button>
        </div>
      </Modal>
    </div>
  );
}
