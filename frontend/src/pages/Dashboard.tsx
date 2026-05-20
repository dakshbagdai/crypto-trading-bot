import React, { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { motion } from 'framer-motion';
import {
  Package,
  Layers,
  AlertTriangle,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  TrendingUp,
  Bot,
  Download,
  Upload,
  AlertCircle,
  Info,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StatCard from '../components/ui/StatCard';
import GlassPanel from '../components/ui/GlassPanel';
import NeonBadge from '../components/ui/NeonBadge';
import { useStore } from '../store';
import { analyticsApi } from '../api/client';
import type { Alert } from '../types';

const NEON_COLORS = ['#00f5ff', '#bf00ff', '#ff6b00', '#00ff88', '#ffb800', '#ff0040'];

const MOCK_VALUE_TREND = [
  { month: 'Jan', total: 2100000, sold: 340000 },
  { month: 'Feb', total: 2250000, sold: 380000 },
  { month: 'Mar', total: 2180000, sold: 420000 },
  { month: 'Apr', total: 2400000, sold: 390000 },
  { month: 'May', total: 2550000, sold: 460000 },
  { month: 'Jun', total: 2480000, sold: 510000 },
  { month: 'Jul', total: 2700000, sold: 530000 },
  { month: 'Aug', total: 2620000, sold: 490000 },
  { month: 'Sep', total: 2780000, sold: 570000 },
  { month: 'Oct', total: 2850000, sold: 590000 },
  { month: 'Nov', total: 2750000, sold: 620000 },
  { month: 'Dec', total: 2847392, sold: 660000 },
];

const MOCK_CATEGORIES = [
  { name: 'Processors', value: 28 },
  { name: 'Memory', value: 22 },
  { name: 'Power Units', value: 18 },
  { name: 'Bio-Tech', value: 15 },
  { name: 'Sensors', value: 11 },
  { name: 'Cables', value: 6 },
];

const MOCK_MOVEMENTS = [
  { id: 1, type: 'in', item: 'Quantum Processor X99', qty: 50, time: '2m ago', sku: 'PROC-X99' },
  { id: 2, type: 'out', item: 'HyperMemory DDR6', qty: 25, time: '8m ago', sku: 'MEM-DDR6' },
  { id: 3, type: 'in', item: 'Plasma Cell Power Unit', qty: 100, time: '15m ago', sku: 'PWR-CELL-9' },
  { id: 4, type: 'out', item: 'BioSynth Compound E-7', qty: 80, time: '34m ago', sku: 'BIO-E7' },
  { id: 5, type: 'in', item: 'Neural Link Cable v3', qty: 200, time: '1h ago', sku: 'NLC-V3' },
  { id: 6, type: 'out', item: 'Quantum Processor X99', qty: 12, time: '2h ago', sku: 'PROC-X99' },
  { id: 7, type: 'adjustment', item: 'Laser Sensor Array', qty: -5, time: '3h ago', sku: 'LSA-77' },
  { id: 8, type: 'out', item: 'HyperMemory DDR6', qty: 40, time: '4h ago', sku: 'MEM-DDR6' },
];

const MOCK_WAREHOUSES = [
  { name: 'Sector Alpha', capacity: 10000, used: 7840, color: '#00f5ff' },
  { name: 'Sector Beta', capacity: 8000, used: 5120, color: '#bf00ff' },
  { name: 'Sector Gamma', capacity: 12000, used: 9360, color: '#ff6b00' },
];

const QUICK_ACTIONS = [
  { label: 'ADD ITEM', icon: <Plus size={16} />, color: '#00f5ff', path: '/inventory' },
  { label: 'NEW INVOICE', icon: <FileText size={16} />, color: '#bf00ff', path: '/invoices' },
  { label: 'SIMULATE CASHFLOW', icon: <TrendingUp size={16} />, color: '#00ff88', path: '/cashflow' },
  { label: 'RUN AI QUERY', icon: <Bot size={16} />, color: '#ffb800', path: '/ai' },
  { label: 'EXPORT DATA', icon: <Download size={16} />, color: '#ff6b00', path: '/analytics' },
  { label: 'IMPORT EXCEL', icon: <Upload size={16} />, color: '#ff0040', path: '/inventory' },
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: 'rgba(13,17,23,0.96)',
        border: '1px solid rgba(0,245,255,0.3)',
        borderRadius: 6,
        padding: '10px 14px',
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: 12,
      }}
    >
      <p style={{ color: '#64748b', marginBottom: 6 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: ${Number(p.value).toLocaleString()}
        </p>
      ))}
    </div>
  );
}

function AlertSeverityIcon({ severity }: { severity: Alert['severity'] }) {
  if (severity === 'critical') return <AlertCircle size={14} color="#ff0040" />;
  if (severity === 'warning') return <AlertTriangle size={14} color="#ff6b00" />;
  return <Info size={14} color="#00f5ff" />;
}

export default function Dashboard() {
  const { dashboardStats, alerts, fetchDashboardStats } = useStore();
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const navigate = useNavigate();
  const [_categoryData, setCategoryData] = useState(MOCK_CATEGORIES);
  const [valueTrend, setValueTrend] = useState(MOCK_VALUE_TREND);

  useEffect(() => {
    fetchDashboardStats();
    // Try to fetch analytics data
    analyticsApi.getCategoryBreakdown().then((res) => {
      if (res.data) setCategoryData(res.data);
    }).catch(() => {});
    analyticsApi.getInventoryValue().then((res) => {
      if (res.data) setValueTrend(res.data);
    }).catch(() => {});
    setLastUpdated(new Date());
  }, [fetchDashboardStats]);

  const stats = dashboardStats;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.07 },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.4, ease: 'easeOut' } },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div>
          <h1
            className="font-mono font-bold"
            style={{ fontSize: '1.1rem', color: '#00f5ff', letterSpacing: '3px' }}
          >
            ◈ COMMAND CENTER
          </h1>
          <p className="font-mono" style={{ fontSize: '11px', color: '#475569', marginTop: 4 }}>
            LAST UPDATED:{' '}
            {lastUpdated.toLocaleTimeString('en-US', {
              hour12: false,
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: '#00ff88',
              boxShadow: '0 0 8px #00ff88',
            }}
          />
          <span className="font-mono" style={{ fontSize: '10px', color: '#00ff88' }}>
            LIVE DATA STREAM
          </span>
        </div>
      </div>

      {/* Row 1: Stat cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}
      >
        <motion.div variants={itemVariants}>
          <StatCard
            title="Total Inventory Value"
            value={stats ? Math.round(stats.total_value / 1000) : 2847}
            prefix="$"
            suffix="K"
            change="+12.4% this month"
            changeType="up"
            icon={<Package size={18} />}
            color="cyan"
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            title="Active SKUs"
            value={stats?.total_items ?? 1284}
            change="+8 this week"
            changeType="up"
            icon={<Layers size={18} />}
            color="purple"
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            title="Low Stock Alerts"
            value={stats?.low_stock_count ?? 23}
            change="3 critical"
            changeType="down"
            icon={<AlertTriangle size={18} />}
            color="red"
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <StatCard
            title="Outstanding Invoices"
            value={stats ? Math.round((stats.outstanding_invoices ?? 67800) / 1000) : 68}
            prefix="$"
            suffix="K"
            change={`$${((stats?.overdue_amount ?? 12400) / 1000).toFixed(1)}K overdue`}
            changeType="down"
            icon={<FileText size={18} />}
            color="amber"
          />
        </motion.div>
      </motion.div>

      {/* Row 2: Charts + Alerts */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{ display: 'grid', gridTemplateColumns: '1fr 280px 280px', gap: 16 }}
      >
        {/* Value Trend Chart */}
        <motion.div variants={itemVariants}>
          <GlassPanel title="INVENTORY VALUE TREND" badge="12 MONTHS" neonColor="cyan">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={valueTrend} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,245,255,0.06)" />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: 'rgba(0,245,255,0.1)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => `$${(v / 1000000).toFixed(1)}M`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  wrapperStyle={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: '#64748b' }}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  name="Total Value"
                  stroke="#00f5ff"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: '#00f5ff', strokeWidth: 0 }}
                />
                <Line
                  type="monotone"
                  dataKey="sold"
                  name="Sold Value"
                  stroke="#bf00ff"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: '#bf00ff', strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </GlassPanel>
        </motion.div>

        {/* Category Donut */}
        <motion.div variants={itemVariants}>
          <GlassPanel title="INVENTORY BY CATEGORY" neonColor="purple">
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie
                  data={MOCK_CATEGORIES}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={60}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {MOCK_CATEGORIES.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={NEON_COLORS[index % NEON_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: 'rgba(13,17,23,0.96)',
                    border: '1px solid rgba(0,245,255,0.3)',
                    borderRadius: 6,
                    fontFamily: 'JetBrains Mono',
                    fontSize: 11,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ marginTop: 8 }}>
              {MOCK_CATEGORIES.map((cat, i) => (
                <div key={cat.name} className="flex items-center justify-between" style={{ marginBottom: 4 }}>
                  <div className="flex items-center gap-2">
                    <div
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 1,
                        background: NEON_COLORS[i % NEON_COLORS.length],
                      }}
                    />
                    <span className="font-mono" style={{ fontSize: 9, color: '#94a3b8' }}>
                      {cat.name}
                    </span>
                  </div>
                  <span className="font-mono" style={{ fontSize: 9, color: NEON_COLORS[i % NEON_COLORS.length] }}>
                    {cat.value}%
                  </span>
                </div>
              ))}
            </div>
          </GlassPanel>
        </motion.div>

        {/* Alerts */}
        <motion.div variants={itemVariants}>
          <GlassPanel
            title="SYSTEM ALERTS"
            badge={`${alerts.filter((a) => !a.is_read).length} UNREAD`}
            neonColor="red"
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {alerts.slice(0, 5).map((alert) => (
                <div
                  key={alert.id}
                  style={{
                    padding: '8px 10px',
                    background: alert.is_read ? 'rgba(255,255,255,0.02)' : 'rgba(255,0,64,0.04)',
                    border: `1px solid ${
                      alert.severity === 'critical'
                        ? 'rgba(255,0,64,0.2)'
                        : alert.severity === 'warning'
                        ? 'rgba(255,107,0,0.2)'
                        : 'rgba(0,245,255,0.15)'
                    }`,
                    borderRadius: 4,
                  }}
                >
                  <div className="flex items-start gap-2">
                    <AlertSeverityIcon severity={alert.severity} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p
                        className="font-mono"
                        style={{
                          fontSize: 10,
                          color: alert.is_read ? '#64748b' : '#e2e8f0',
                          marginBottom: 2,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {alert.title}
                      </p>
                      <div className="flex items-center gap-2">
                        <NeonBadge status={alert.severity} />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </GlassPanel>
        </motion.div>
      </motion.div>

      {/* Row 3: Movements + Quick Actions + Warehouses */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}
      >
        {/* Recent Movements */}
        <motion.div variants={itemVariants}>
          <GlassPanel title="RECENT MOVEMENTS" badge="LIVE" neonColor="green">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {MOCK_MOVEMENTS.map((mov) => (
                <div
                  key={mov.id}
                  className="flex items-center justify-between"
                  style={{
                    padding: '7px 0',
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                  }}
                >
                  <div className="flex items-center gap-2" style={{ flex: 1, minWidth: 0 }}>
                    {mov.type === 'in' ? (
                      <ArrowUpRight size={14} color="#00ff88" />
                    ) : mov.type === 'out' ? (
                      <ArrowDownRight size={14} color="#ff0040" />
                    ) : (
                      <div style={{ width: 14, height: 14, background: '#ffb800', borderRadius: 2 }} />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <p
                        className="font-mono"
                        style={{
                          fontSize: 10,
                          color: '#cbd5e1',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {mov.item}
                      </p>
                      <p className="font-mono" style={{ fontSize: 9, color: '#475569' }}>
                        {mov.sku}
                      </p>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p
                      className="font-mono"
                      style={{
                        fontSize: 11,
                        color: mov.type === 'in' ? '#00ff88' : mov.type === 'out' ? '#ff0040' : '#ffb800',
                      }}
                    >
                      {mov.type === 'in' ? '+' : mov.type === 'out' ? '-' : '±'}{Math.abs(mov.qty)}
                    </p>
                    <p className="font-mono" style={{ fontSize: 9, color: '#334155' }}>
                      {mov.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </GlassPanel>
        </motion.div>

        {/* Quick Actions */}
        <motion.div variants={itemVariants}>
          <GlassPanel title="QUICK ACTIONS" neonColor="cyan">
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 10,
              }}
            >
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  onClick={() => navigate(action.path)}
                  className="neon-btn"
                  style={{
                    borderColor: action.color,
                    color: action.color,
                    padding: '10px 12px',
                    justifyContent: 'center',
                    flexDirection: 'column',
                    gap: 6,
                    width: '100%',
                    height: 72,
                    fontSize: '9px',
                    letterSpacing: '1px',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLElement).style.background = `${action.color}18`;
                    (e.currentTarget as HTMLElement).style.boxShadow = `0 0 12px ${action.color}40`;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLElement).style.background = 'transparent';
                    (e.currentTarget as HTMLElement).style.boxShadow = 'none';
                  }}
                >
                  {action.icon}
                  {action.label}
                </button>
              ))}
            </div>
          </GlassPanel>
        </motion.div>

        {/* Warehouse Status */}
        <motion.div variants={itemVariants}>
          <GlassPanel title="WAREHOUSE STATUS" neonColor="orange">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {MOCK_WAREHOUSES.map((wh) => {
                const pct = Math.round((wh.used / wh.capacity) * 100);
                return (
                  <div key={wh.name}>
                    <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
                      <span className="font-mono" style={{ fontSize: 11, color: '#94a3b8' }}>
                        {wh.name}
                      </span>
                      <span className="font-mono" style={{ fontSize: 11, color: wh.color }}>
                        {pct}%
                      </span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          background: pct > 85
                            ? '#ff0040'
                            : pct > 70
                            ? '#ff6b00'
                            : wh.color,
                          boxShadow: `0 0 6px ${wh.color}60`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between" style={{ marginTop: 4 }}>
                      <span className="font-mono" style={{ fontSize: 9, color: '#475569' }}>
                        {wh.used.toLocaleString()} units
                      </span>
                      <span className="font-mono" style={{ fontSize: 9, color: '#334155' }}>
                        / {wh.capacity.toLocaleString()} capacity
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Health score */}
              <div
                style={{
                  marginTop: 4,
                  padding: '12px',
                  background: 'rgba(0,245,255,0.04)',
                  border: '1px solid rgba(0,245,255,0.1)',
                  borderRadius: 6,
                  textAlign: 'center',
                }}
              >
                <p className="font-mono" style={{ fontSize: 9, color: '#475569', marginBottom: 4 }}>
                  INVENTORY HEALTH SCORE
                </p>
                <p
                  className="font-mono font-bold"
                  style={{
                    fontSize: '1.8rem',
                    color:
                      (dashboardStats?.inventory_health_score ?? 78) >= 80
                        ? '#00ff88'
                        : (dashboardStats?.inventory_health_score ?? 78) >= 60
                        ? '#ffb800'
                        : '#ff0040',
                    textShadow: '0 0 10px currentColor',
                  }}
                >
                  {dashboardStats?.inventory_health_score ?? 78}
                  <span style={{ fontSize: '1rem', opacity: 0.6 }}>/100</span>
                </p>
              </div>
            </div>
          </GlassPanel>
        </motion.div>
      </motion.div>

      {/* Row 4: Full-width area chart */}
      <motion.div variants={itemVariants} initial="hidden" animate="visible">
        <GlassPanel title="MONTHLY REVENUE STREAM" badge="LAST 12 MONTHS" neonColor="purple">
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart
              data={MOCK_VALUE_TREND.map((d) => ({ ...d, revenue: d.sold }))}
              margin={{ top: 5, right: 10, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#bf00ff" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#bf00ff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(191,0,255,0.06)" />
              <XAxis
                dataKey="month"
                tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#475569', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}K`}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#bf00ff"
                strokeWidth={2}
                fill="url(#revenueGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </GlassPanel>
      </motion.div>
    </div>
  );
}
