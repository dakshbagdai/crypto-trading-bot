import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  CheckCircle,
  X,
  FileText,
  AlertTriangle,
  Clock,
  TrendingDown,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import GlassPanel from '../components/ui/GlassPanel';
import NeonBadge from '../components/ui/NeonBadge';
import Modal from '../components/ui/Modal';
import { invoicesApi } from '../api/client';
import { useStore } from '../store';
import type { Invoice } from '../types';

const MOCK_INVOICES: Invoice[] = [
  { id: 1, invoice_number: 'INV-2024-001', invoice_type: 'receivable', counterparty: 'NeuroCorp', amount: 28500, paid_amount: 28500, status: 'paid', due_date: '2024-11-30T00:00:00Z', issue_date: '2024-11-01T00:00:00Z', is_recurring: false, created_at: '2024-11-01T10:00:00Z', payment_date: '2024-11-28T00:00:00Z' },
  { id: 2, invoice_number: 'INV-2024-002', invoice_type: 'payable', counterparty: 'QuantumTech Corp', amount: 45000, paid_amount: 0, status: 'overdue', due_date: '2024-12-01T00:00:00Z', issue_date: '2024-11-15T00:00:00Z', is_recurring: false, notes: 'Q4 processor batch', created_at: '2024-11-15T10:00:00Z' },
  { id: 3, invoice_number: 'INV-2024-003', invoice_type: 'receivable', counterparty: 'DataVault Corp', amount: 12800, paid_amount: 0, status: 'unpaid', due_date: '2024-12-25T00:00:00Z', issue_date: '2024-12-01T00:00:00Z', is_recurring: false, created_at: '2024-12-01T10:00:00Z' },
  { id: 4, invoice_number: 'INV-2024-004', invoice_type: 'payable', counterparty: 'BioNex Labs', amount: 8900, paid_amount: 8900, status: 'paid', due_date: '2024-12-10T00:00:00Z', issue_date: '2024-11-20T00:00:00Z', is_recurring: false, created_at: '2024-11-20T10:00:00Z', payment_date: '2024-12-08T00:00:00Z' },
  { id: 5, invoice_number: 'INV-2024-005', invoice_type: 'receivable', counterparty: 'SenseTech', amount: 19200, paid_amount: 0, status: 'overdue', due_date: '2024-11-15T00:00:00Z', issue_date: '2024-10-15T00:00:00Z', is_recurring: false, notes: 'Sensor array order', created_at: '2024-10-15T10:00:00Z' },
  { id: 6, invoice_number: 'INV-2024-006', invoice_type: 'payable', counterparty: 'PowerGen Industries', amount: 32000, paid_amount: 16000, status: 'pending', due_date: '2024-12-28T00:00:00Z', issue_date: '2024-12-01T00:00:00Z', is_recurring: false, notes: 'Power cell batch - 50% advance paid', created_at: '2024-12-01T10:00:00Z' },
  { id: 7, invoice_number: 'INV-2024-007', invoice_type: 'receivable', counterparty: 'LinkTech Global', amount: 5500, paid_amount: 5500, status: 'recurring', due_date: '2025-01-15T00:00:00Z', issue_date: '2024-12-15T00:00:00Z', is_recurring: true, recurrence_interval: 'monthly', created_at: '2024-12-15T10:00:00Z' },
  { id: 8, invoice_number: 'INV-2024-008', invoice_type: 'payable', counterparty: 'NeuroCorp', amount: 67000, paid_amount: 0, status: 'unpaid', due_date: '2025-01-10T00:00:00Z', issue_date: '2024-12-20T00:00:00Z', is_recurring: false, notes: 'Year-end supply order', created_at: '2024-12-20T10:00:00Z' },
];

const EMPTY_FORM = {
  invoice_number: '', invoice_type: 'receivable' as 'payable' | 'receivable',
  counterparty: '', amount: 0, due_date: '', issue_date: new Date().toISOString().split('T')[0],
  status: 'unpaid' as Invoice['status'], notes: '', is_recurring: false, recurrence_interval: '',
};

interface FormData {
  invoice_number: string;
  invoice_type: 'payable' | 'receivable';
  counterparty: string;
  amount: number;
  due_date: string;
  issue_date: string;
  status: Invoice['status'];
  notes: string;
  is_recurring: boolean;
  recurrence_interval: string;
}

function isDueSoon(invoice: Invoice): boolean {
  if (!invoice.due_date || invoice.status === 'paid') return false;
  const due = new Date(invoice.due_date);
  const now = new Date();
  const diff = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diff >= 0 && diff <= 7;
}

function isOverdue(invoice: Invoice): boolean {
  if (!invoice.due_date || invoice.status === 'paid') return false;
  return new Date(invoice.due_date) < new Date();
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function Invoices() {
  const { addNotification } = useStore();
  const [invoices, setInvoices] = useState<Invoice[]>(MOCK_INVOICES);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [sortField, setSortField] = useState<'amount' | 'due_date' | 'status'>('due_date');
  const [showModal, setShowModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [form, setForm] = useState<FormData>(EMPTY_FORM);
  const [showPayModal, setShowPayModal] = useState(false);
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  useEffect(() => {
    setLoading(true);
    invoicesApi.getAll()
      .then((res) => { setInvoices(res.data); setLastUpdated(new Date()); })
      .catch(() => setInvoices(MOCK_INVOICES))
      .finally(() => setLoading(false));
  }, []);

  const totalPayable = invoices.filter(i => i.invoice_type === 'payable' && i.status !== 'paid').reduce((s, i) => s + (i.amount - i.paid_amount), 0);
  const totalReceivable = invoices.filter(i => i.invoice_type === 'receivable' && i.status !== 'paid').reduce((s, i) => s + (i.amount - i.paid_amount), 0);
  const overdueAmt = invoices.filter(i => i.status === 'overdue' || (isOverdue(i) && i.status !== 'paid')).reduce((s, i) => s + (i.amount - i.paid_amount), 0);
  const dueSoonCount = invoices.filter(isDueSoon).length;

  const filtered = invoices.filter(inv => {
    const q = search.toLowerCase();
    const matchSearch = !q || inv.invoice_number.toLowerCase().includes(q) || inv.counterparty.toLowerCase().includes(q);
    const matchStatus = statusFilter === 'All' || inv.status === statusFilter.toLowerCase();
    const matchType = typeFilter === 'All' || inv.invoice_type === typeFilter.toLowerCase();
    return matchSearch && matchStatus && matchType;
  }).sort((a, b) => {
    if (sortField === 'amount') return b.amount - a.amount;
    if (sortField === 'due_date') return new Date(a.due_date ?? '9999').getTime() - new Date(b.due_date ?? '9999').getTime();
    return a.status.localeCompare(b.status);
  });

  const handleOpenEdit = (inv: Invoice) => {
    setEditingInvoice(inv);
    setForm({
      invoice_number: inv.invoice_number, invoice_type: inv.invoice_type,
      counterparty: inv.counterparty, amount: inv.amount,
      due_date: inv.due_date ? inv.due_date.split('T')[0] : '',
      issue_date: inv.issue_date.split('T')[0], status: inv.status,
      notes: inv.notes ?? '', is_recurring: inv.is_recurring,
      recurrence_interval: inv.recurrence_interval ?? '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    const payload = { ...form };
    try {
      if (editingInvoice) {
        await invoicesApi.update(editingInvoice.id, payload);
        setInvoices(invoices.map(i => i.id === editingInvoice.id ? { ...i, ...payload } : i));
        addNotification('success', `Updated invoice ${form.invoice_number}`);
      } else {
        const res = await invoicesApi.create(payload);
        setInvoices([...invoices, res.data]);
        addNotification('success', `Created invoice ${form.invoice_number}`);
      }
    } catch {
      const newId = Date.now();
      if (editingInvoice) {
        setInvoices(invoices.map(i => i.id === editingInvoice.id ? { ...i, ...payload } : i));
      } else {
        setInvoices([...invoices, { ...payload, id: newId, paid_amount: 0, created_at: new Date().toISOString() } as Invoice]);
      }
      addNotification('info', 'Saved locally (API offline)');
    }
    setShowModal(false);
    setEditingInvoice(null);
    setForm(EMPTY_FORM);
  };

  const handleDelete = async (inv: Invoice) => {
    if (!confirm(`Delete invoice ${inv.invoice_number}?`)) return;
    try {
      await invoicesApi.delete(inv.id);
      addNotification('success', `Deleted ${inv.invoice_number}`);
    } catch {
      addNotification('info', 'Removed locally (API offline)');
    }
    setInvoices(invoices.filter(i => i.id !== inv.id));
  };

  const handlePay = async () => {
    if (!payingInvoice) return;
    try {
      await invoicesApi.markPaid(payingInvoice.id);
      addNotification('success', `Marked ${payingInvoice.invoice_number} as PAID`);
    } catch {
      addNotification('info', 'Marked paid locally (API offline)');
    }
    setInvoices(invoices.map(i => i.id === payingInvoice.id ? { ...i, status: 'paid', paid_amount: i.amount, payment_date: new Date().toISOString() } : i));
    setShowPayModal(false);
    setPayingInvoice(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-mono font-bold" style={{ fontSize: '1.1rem', color: '#00f5ff', letterSpacing: '3px' }}>◈ INVOICE MANAGEMENT</h1>
          <p className="font-mono" style={{ fontSize: '11px', color: '#475569', marginTop: 4 }}>
            {invoices.length} INVOICES | LAST UPDATED: {lastUpdated.toLocaleTimeString('en-US', { hour12: false })}
          </p>
        </div>
        <button className="neon-btn neon-btn-solid" onClick={() => { setEditingInvoice(null); setForm(EMPTY_FORM); setShowModal(true); }}>
          <Plus size={14} /> NEW INVOICE
        </button>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <div className="stat-card" style={{ borderColor: 'rgba(255,0,64,0.25)' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(90deg, transparent, #ff0040, transparent)' }} />
          <div className="flex items-center justify-between mb-2">
            <p className="font-mono" style={{ fontSize: 9, color: '#64748b', letterSpacing: 2 }}>TOTAL PAYABLE</p>
            <TrendingDown size={16} color="#ff0040" />
          </div>
          <p className="font-mono font-bold" style={{ fontSize: '1.6rem', color: '#ff0040', textShadow: '0 0 10px rgba(255,0,64,0.8)' }}>${(totalPayable / 1000).toFixed(1)}K</p>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(0,255,136,0.25)' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(90deg, transparent, #00ff88, transparent)' }} />
          <div className="flex items-center justify-between mb-2">
            <p className="font-mono" style={{ fontSize: 9, color: '#64748b', letterSpacing: 2 }}>TOTAL RECEIVABLE</p>
            <TrendingUp size={16} color="#00ff88" />
          </div>
          <p className="font-mono font-bold" style={{ fontSize: '1.6rem', color: '#00ff88', textShadow: '0 0 10px rgba(0,255,136,0.8)' }}>${(totalReceivable / 1000).toFixed(1)}K</p>
        </div>
        <div className="stat-card flicker" style={{ borderColor: 'rgba(255,0,64,0.3)' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(90deg, transparent, #ff0040, transparent)' }} />
          <div className="flex items-center justify-between mb-2">
            <p className="font-mono" style={{ fontSize: 9, color: '#64748b', letterSpacing: 2 }}>OVERDUE</p>
            <AlertTriangle size={16} color="#ff0040" />
          </div>
          <p className="font-mono font-bold" style={{ fontSize: '1.6rem', color: '#ff0040' }}>${(overdueAmt / 1000).toFixed(1)}K</p>
          <p className="font-mono" style={{ fontSize: 10, color: '#ff0040', opacity: 0.7 }}>
            {invoices.filter(i => i.status === 'overdue' || isOverdue(i)).length} invoices
          </p>
        </div>
        <div className="stat-card" style={{ borderColor: 'rgba(255,184,0,0.25)' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, background: 'linear-gradient(90deg, transparent, #ffb800, transparent)' }} />
          <div className="flex items-center justify-between mb-2">
            <p className="font-mono" style={{ fontSize: 9, color: '#64748b', letterSpacing: 2 }}>DUE IN 7 DAYS</p>
            <Clock size={16} color="#ffb800" />
          </div>
          <p className="font-mono font-bold" style={{ fontSize: '1.6rem', color: '#ffb800', textShadow: '0 0 10px rgba(255,184,0,0.8)' }}>{dueSoonCount}</p>
          <p className="font-mono" style={{ fontSize: 10, color: '#ffb800', opacity: 0.7 }}>invoices due soon</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#475569' }} />
          <input className="cyber-input" style={{ paddingLeft: 32 }} placeholder="Search invoice #, counterparty..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="cyber-input" style={{ width: 150 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          {['All', 'Paid', 'Unpaid', 'Overdue', 'Pending', 'Recurring'].map(s => <option key={s}>{s}</option>)}
        </select>
        <select className="cyber-input" style={{ width: 160 }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          {['All', 'Receivable', 'Payable'].map(t => <option key={t}>{t}</option>)}
        </select>
        <select className="cyber-input" style={{ width: 150 }} value={sortField} onChange={(e) => setSortField(e.target.value as typeof sortField)}>
          <option value="due_date">Sort: Due Date</option>
          <option value="amount">Sort: Amount</option>
          <option value="status">Sort: Status</option>
        </select>
      </div>

      {/* Invoice table */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div className="cyber-spinner" />
        </div>
      ) : (
        <div className="glass-panel" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>INVOICE #</th>
                  <th>TYPE</th>
                  <th>COUNTERPARTY</th>
                  <th>AMOUNT</th>
                  <th>PAID</th>
                  <th>STATUS</th>
                  <th>ISSUE DATE</th>
                  <th>DUE DATE</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filtered.map((inv, idx) => {
                    const over = isOverdue(inv) && inv.status !== 'paid';
                    const soon = isDueSoon(inv);
                    return (
                      <motion.tr key={inv.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.025 }}>
                        <td>
                          <div className="flex items-center gap-2">
                            {inv.is_recurring && <RefreshCw size={10} color="#00f5ff" />}
                            <span className="font-mono" style={{ color: '#00f5ff', fontSize: 12 }}>{inv.invoice_number}</span>
                          </div>
                        </td>
                        <td>
                          <span
                            className="font-mono"
                            style={{
                              fontSize: 10, padding: '2px 8px', borderRadius: 4,
                              background: inv.invoice_type === 'receivable' ? 'rgba(0,255,136,0.1)' : 'rgba(255,0,64,0.1)',
                              color: inv.invoice_type === 'receivable' ? '#00ff88' : '#ff0040',
                              border: `1px solid ${inv.invoice_type === 'receivable' ? 'rgba(0,255,136,0.25)' : 'rgba(255,0,64,0.25)'}`,
                              textTransform: 'uppercase',
                            }}
                          >
                            {inv.invoice_type === 'receivable' ? '↑ REC' : '↓ PAY'}
                          </span>
                        </td>
                        <td><span style={{ fontSize: 13, color: '#e2e8f0' }}>{inv.counterparty}</span></td>
                        <td><span className="font-mono" style={{ color: '#e2e8f0' }}>${inv.amount.toLocaleString()}</span></td>
                        <td>
                          <span className="font-mono" style={{ color: inv.paid_amount >= inv.amount ? '#00ff88' : '#64748b' }}>
                            ${inv.paid_amount.toLocaleString()}
                          </span>
                        </td>
                        <td><NeonBadge status={inv.status} /></td>
                        <td><span className="font-mono" style={{ fontSize: 12, color: '#64748b' }}>{formatDate(inv.issue_date)}</span></td>
                        <td>
                          <span
                            className="font-mono"
                            style={{
                              fontSize: 12,
                              color: over ? '#ff0040' : soon ? '#ffb800' : '#64748b',
                              fontWeight: (over || soon) ? 600 : 400,
                            }}
                          >
                            {over && '⚠ '}{formatDate(inv.due_date)}
                          </span>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            {inv.status !== 'paid' && (
                              <button onClick={() => { setPayingInvoice(inv); setShowPayModal(true); }} style={{ background: 'none', border: 'none', color: '#00ff88', cursor: 'pointer', padding: 4, borderRadius: 3 }} title="Mark Paid">
                                <CheckCircle size={13} />
                              </button>
                            )}
                            <button onClick={() => handleOpenEdit(inv)} style={{ background: 'none', border: 'none', color: '#00f5ff', cursor: 'pointer', padding: 4, borderRadius: 3 }} title="Edit">
                              <Pencil size={13} />
                            </button>
                            <button onClick={() => handleDelete(inv)} style={{ background: 'none', border: 'none', color: '#ff0040', cursor: 'pointer', padding: 4, borderRadius: 3 }} title="Delete">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div style={{ textAlign: 'center', padding: 40, color: '#475569' }}>
                <FileText size={32} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                <p className="font-mono" style={{ fontSize: 12 }}>NO INVOICES MATCH FILTERS</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* New/Edit Invoice Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditingInvoice(null); }} title={editingInvoice ? `EDIT: ${editingInvoice.invoice_number}` : 'CREATE NEW INVOICE'} maxWidth="620px">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {[
            { label: 'INVOICE NUMBER *', key: 'invoice_number' as keyof FormData, type: 'text' },
            { label: 'COUNTERPARTY *', key: 'counterparty' as keyof FormData, type: 'text' },
            { label: 'AMOUNT ($) *', key: 'amount' as keyof FormData, type: 'number' },
            { label: 'ISSUE DATE *', key: 'issue_date' as keyof FormData, type: 'date' },
            { label: 'DUE DATE', key: 'due_date' as keyof FormData, type: 'date' },
            { label: 'RECURRENCE INTERVAL', key: 'recurrence_interval' as keyof FormData, type: 'text' },
          ].map((f) => (
            <div key={f.key}>
              <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>{f.label}</label>
              <input
                type={f.type}
                className="cyber-input"
                value={String(form[f.key])}
                onChange={(e) => {
                  const v = f.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value;
                  setForm({ ...form, [f.key]: v });
                }}
              />
            </div>
          ))}
          <div>
            <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>TYPE *</label>
            <select className="cyber-input" value={form.invoice_type} onChange={(e) => setForm({ ...form, invoice_type: e.target.value as 'payable' | 'receivable' })}>
              <option value="receivable">Receivable (money coming in)</option>
              <option value="payable">Payable (money going out)</option>
            </select>
          </div>
          <div>
            <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>STATUS</label>
            <select className="cyber-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Invoice['status'] })}>
              {['unpaid', 'paid', 'overdue', 'pending', 'recurring'].map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
            </select>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>NOTES</label>
            <textarea className="cyber-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input type="checkbox" id="is_recurring" checked={form.is_recurring} onChange={(e) => setForm({ ...form, is_recurring: e.target.checked })} style={{ accentColor: '#00f5ff', width: 16, height: 16 }} />
            <label htmlFor="is_recurring" className="font-mono" style={{ fontSize: 11, color: '#00f5ff', cursor: 'pointer' }}>IS RECURRING</label>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3" style={{ marginTop: 20 }}>
          <button className="neon-btn neon-btn-danger" onClick={() => setShowModal(false)}><X size={14} /> CANCEL</button>
          <button className="neon-btn neon-btn-solid" onClick={handleSave}><CheckCircle size={14} /> {editingInvoice ? 'SAVE CHANGES' : 'CREATE INVOICE'}</button>
        </div>
      </Modal>

      {/* Pay Confirmation Modal */}
      <Modal isOpen={showPayModal} onClose={() => { setShowPayModal(false); setPayingInvoice(null); }} title="CONFIRM PAYMENT" maxWidth="440px">
        {payingInvoice && (
          <div>
            <div style={{ padding: 16, background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.2)', borderRadius: 8, marginBottom: 20 }}>
              <p className="font-mono" style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>MARKING AS PAID:</p>
              <p className="font-mono font-bold" style={{ fontSize: 16, color: '#00f5ff', marginBottom: 4 }}>{payingInvoice.invoice_number}</p>
              <p style={{ color: '#94a3b8', marginBottom: 4 }}>{payingInvoice.counterparty}</p>
              <p className="font-mono font-bold" style={{ fontSize: 20, color: '#00ff88' }}>${payingInvoice.amount.toLocaleString()}</p>
            </div>
            <div className="flex items-center justify-end gap-3">
              <button className="neon-btn" onClick={() => { setShowPayModal(false); setPayingInvoice(null); }}>CANCEL</button>
              <button className="neon-btn neon-btn-success" onClick={handlePay}><CheckCircle size={14} /> CONFIRM PAYMENT</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
