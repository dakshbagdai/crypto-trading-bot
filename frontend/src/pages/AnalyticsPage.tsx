import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, AreaChart, Area, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { motion } from 'framer-motion';
import { TrendingUp, BarChart3, Package, Boxes, Activity, Cpu } from 'lucide-react';
import { analyticsApi } from '../api/client';
import GlassPanel from '../components/ui/GlassPanel';

const NEON = ['#00f5ff', '#bf00ff', '#ff6b00', '#00ff88', '#ffb800', '#ff0040'];

const fmt = (n: number) =>
  n >= 1000000 ? `$${(n / 1000000).toFixed(1)}M` : n >= 1000 ? `$${(n / 1000).toFixed(0)}K` : `$${n}`;

// Mock data
const MOCK_MOVEMENTS = Array.from({ length: 30 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (29 - i));
  return {
    date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    in: Math.floor(Math.random() * 300 + 100),
    out: Math.floor(Math.random() * 250 + 80),
  };
});

const MOCK_TOP_PRODUCTS = [
  { name: 'Samsung 4K Monitor', value: 284700, moves: 142 },
  { name: 'Apple MacBook Pro', value: 259800, moves: 89 },
  { name: 'Nike Air Max 270', value: 187400, moves: 234 },
  { name: 'Sony WH-1000XM5', value: 156900, moves: 178 },
  { name: 'iPad Pro 12.9"', value: 142300, moves: 95 },
  { name: 'Adidas Ultraboost', value: 138700, moves: 201 },
  { name: 'External SSD 2TB', value: 112400, moves: 167 },
  { name: 'Forklift Battery', value: 98600, moves: 44 },
  { name: 'Protein Bars 24pk', value: 87300, moves: 412 },
  { name: 'Gaming Chair RGB', value: 76200, moves: 63 },
];

const MOCK_CATEGORIES = [
  { name: 'Electronics', value: 1240000, count: 18 },
  { name: 'Clothing', value: 480000, count: 12 },
  { name: 'Industrial', value: 380000, count: 8 },
  { name: 'Medical', value: 240000, count: 7 },
  { name: 'Food & Bev', value: 180000, count: 9 },
  { name: 'Office', value: 95000, count: 6 },
];

const MOCK_WAREHOUSES = [
  { name: 'Warehouse A - Main Hub', capacity: 50000, used: 37840, items: 1284 },
  { name: 'Warehouse B - Electronics', capacity: 25000, used: 18200, items: 486 },
  { name: 'Cold Storage C', capacity: 15000, used: 9100, items: 218 },
];

const MOCK_FORECAST = Array.from({ length: 12 }, (_, i) => {
  const d = new Date();
  d.setMonth(d.getMonth() + i);
  const isFuture = i > 0;
  return {
    month: d.toLocaleDateString('en-US', { month: 'short' }),
    actual: isFuture ? null : Math.floor(Math.random() * 50000 + 120000),
    forecast: isFuture ? Math.floor(Math.random() * 60000 + 130000) : null,
    lower: isFuture ? Math.floor(Math.random() * 40000 + 100000) : null,
    upper: isFuture ? Math.floor(Math.random() * 80000 + 160000) : null,
  };
});

const MOCK_TURNOVER = MOCK_CATEGORIES.map((c) => ({
  name: c.name,
  rate: Math.round(Math.random() * 6 + 2),
  avg_days: Math.floor(Math.random() * 60 + 15),
}));

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: 'rgba(13,17,23,0.95)',
        border: '1px solid rgba(0,245,255,0.2)',
        borderRadius: 6,
        padding: '10px 14px',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
      }}
    >
      <div style={{ color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, display: 'flex', gap: 8, marginBottom: 2 }}>
          <span style={{ color: '#64748b' }}>{p.name}:</span>
          <span>{typeof p.value === 'number' && p.value > 999 ? p.value.toLocaleString() : p.value}</span>
        </div>
      ))}
    </div>
  );
};

const PanelHeader = ({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
    <div
      style={{
        width: 32,
        height: 32,
        borderRadius: 6,
        background: 'rgba(0,245,255,0.1)',
        border: '1px solid rgba(0,245,255,0.2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {icon}
    </div>
    <div>
      <div className="font-mono" style={{ fontSize: 11, color: '#00f5ff', letterSpacing: 2, fontWeight: 600 }}>
        {title}
      </div>
      {subtitle && (
        <div className="font-mono" style={{ fontSize: 9, color: '#475569', letterSpacing: 1 }}>
          {subtitle}
        </div>
      )}
    </div>
  </div>
);

export default function AnalyticsPage() {
  const [lastUpdated] = useState(new Date().toLocaleTimeString());
  const [data, setData] = useState({
    movements: MOCK_MOVEMENTS,
    topProducts: MOCK_TOP_PRODUCTS,
    categories: MOCK_CATEGORIES,
    warehouses: MOCK_WAREHOUSES,
    forecast: MOCK_FORECAST,
    turnover: MOCK_TURNOVER,
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const [movements, topProducts, categories, warehouses] = await Promise.all([
          analyticsApi.getMovementTrends(),
          analyticsApi.getTopProducts(),
          analyticsApi.getCategoryBreakdown(),
          analyticsApi.getWarehouseUtilization(),
        ]);
        setData((prev) => ({
          ...prev,
          movements: movements.data?.length ? movements.data : prev.movements,
          topProducts: topProducts.data?.length ? topProducts.data : prev.topProducts,
          categories: categories.data?.length ? categories.data : prev.categories,
          warehouses: warehouses.data?.length ? warehouses.data : prev.warehouses,
        }));
      } catch {
        // use mock data
      }
    };
    loadData();
  }, []);

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.4 } }),
  };

  return (
    <div style={{ padding: '24px', minHeight: 'calc(100vh - 56px)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 className="font-mono" style={{ fontSize: 18, color: '#e2e8f0', letterSpacing: 2, fontWeight: 700 }}>
            ANALYTICS INTELLIGENCE
          </h1>
          <p className="font-mono" style={{ fontSize: 9, color: '#475569', letterSpacing: 3, marginTop: 4 }}>
            WAREHOUSE PERFORMANCE METRICS · LAST UPDATED {lastUpdated}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['7D', '30D', '90D', '1Y'].map((p) => (
            <button
              key={p}
              className="neon-btn font-mono"
              style={{ fontSize: 10, padding: '5px 12px', opacity: p === '30D' ? 1 : 0.5 }}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Grid: 2 columns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* 1. Movement Trends */}
        <motion.div custom={0} variants={cardVariants} initial="hidden" animate="visible">
          <GlassPanel className="p-5">
            <PanelHeader icon={<Activity size={16} style={{ color: '#00f5ff' }} />} title="MOVEMENT TRENDS" subtitle="DAILY IN/OUT — LAST 30 DAYS" />
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={data.movements}>
                <defs>
                  <linearGradient id="gradIn" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00ff88" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00ff88" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradOut" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff0040" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ff0040" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} interval={4} />
                <YAxis tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="in" stroke="#00ff88" fill="url(#gradIn)" strokeWidth={2} name="Stock In" dot={false} />
                <Area type="monotone" dataKey="out" stroke="#ff0040" fill="url(#gradOut)" strokeWidth={2} name="Stock Out" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </GlassPanel>
        </motion.div>

        {/* 2. Top Products */}
        <motion.div custom={1} variants={cardVariants} initial="hidden" animate="visible">
          <GlassPanel className="p-5">
            <PanelHeader icon={<Package size={16} style={{ color: '#bf00ff' }} />} title="TOP PRODUCTS BY VALUE" subtitle="INVENTORY VALUE RANKING" />
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.topProducts.slice(0, 8)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} tickFormatter={(v) => fmt(v)} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} width={130} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" name="Value" radius={[0, 3, 3, 0]}>
                  {data.topProducts.slice(0, 8).map((_, i) => (
                    <Cell key={i} fill={`rgba(191,0,255,${0.9 - i * 0.08})`} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </GlassPanel>
        </motion.div>

        {/* 3. Category Distribution */}
        <motion.div custom={2} variants={cardVariants} initial="hidden" animate="visible">
          <GlassPanel className="p-5">
            <PanelHeader icon={<Boxes size={16} style={{ color: '#ff6b00' }} />} title="CATEGORY DISTRIBUTION" subtitle="VALUE & COUNT BY CATEGORY" />
            <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
              <ResponsiveContainer width="50%" height={200}>
                <PieChart>
                  <Pie data={data.categories} cx="50%" cy="50%" innerRadius={55} outerRadius={85} dataKey="value" stroke="none">
                    {data.categories.map((_, i) => (
                      <Cell key={i} fill={NEON[i % NEON.length]} opacity={0.85} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {data.categories.map((c, i) => {
                  const total = data.categories.reduce((s, x) => s + x.value, 0);
                  const pct = ((c.value / total) * 100).toFixed(1);
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 8, height: 8, borderRadius: 2, background: NEON[i % NEON.length], flexShrink: 0 }} />
                      <span style={{ flex: 1, fontSize: 11, color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</span>
                      <span className="font-mono" style={{ fontSize: 10, color: NEON[i % NEON.length], minWidth: 36, textAlign: 'right' }}>{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </GlassPanel>
        </motion.div>

        {/* 4. Inventory Turnover */}
        <motion.div custom={3} variants={cardVariants} initial="hidden" animate="visible">
          <GlassPanel className="p-5">
            <PanelHeader icon={<TrendingUp size={16} style={{ color: '#00ff88' }} />} title="INVENTORY TURNOVER" subtitle="TURNS PER YEAR BY CATEGORY" />
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.turnover}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="rate" name="Turns/Year" fill="#00ff88" radius={[3, 3, 0, 0]} opacity={0.85} />
                <Bar dataKey="avg_days" name="Avg Days" fill="#ffb800" radius={[3, 3, 0, 0]} opacity={0.75} />
              </BarChart>
            </ResponsiveContainer>
          </GlassPanel>
        </motion.div>

        {/* 5. Warehouse Utilization */}
        <motion.div custom={4} variants={cardVariants} initial="hidden" animate="visible">
          <GlassPanel className="p-5">
            <PanelHeader icon={<BarChart3 size={16} style={{ color: '#ffb800' }} />} title="WAREHOUSE UTILIZATION" subtitle="CAPACITY & USAGE PER FACILITY" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {data.warehouses.map((w, i) => {
                const pct = Math.round((w.used / w.capacity) * 100);
                const color = pct > 80 ? '#ff0040' : pct > 60 ? '#ffb800' : '#00ff88';
                return (
                  <div key={i}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontSize: 12, color: '#cbd5e1' }}>{w.name}</span>
                      <span className="font-mono" style={{ fontSize: 11, color }}>
                        {pct}% — {w.items?.toLocaleString() || 0} items
                      </span>
                    </div>
                    <div className="health-bar">
                      <motion.div
                        className="health-bar-fill"
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 1, delay: 0.5 + i * 0.2 }}
                        style={{
                          background: `linear-gradient(90deg, ${color}88, ${color})`,
                          boxShadow: `0 0 8px ${color}44`,
                        }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                      <span className="font-mono" style={{ fontSize: 9, color: '#334155' }}>
                        {w.used?.toLocaleString() || 0} units used
                      </span>
                      <span className="font-mono" style={{ fontSize: 9, color: '#334155' }}>
                        {w.capacity?.toLocaleString() || 0} total capacity
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassPanel>
        </motion.div>

        {/* 6. Demand Forecast */}
        <motion.div custom={5} variants={cardVariants} initial="hidden" animate="visible">
          <GlassPanel className="p-5">
            <PanelHeader icon={<Cpu size={16} style={{ color: '#ff0040' }} />} title="AI DEMAND FORECAST" subtitle="PROJECTED DEMAND — NEXT 11 MONTHS" />
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data.forecast}>
                <defs>
                  <linearGradient id="gradForecast" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00f5ff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00f5ff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="month" tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}K`} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="actual" stroke="#00f5ff" strokeWidth={2} dot={{ fill: '#00f5ff', r: 3 }} connectNulls={false} name="Actual" />
                <Line type="monotone" dataKey="forecast" stroke="#bf00ff" strokeWidth={2} strokeDasharray="6 3" dot={{ fill: '#bf00ff', r: 3 }} connectNulls={false} name="Forecast" />
                <Line type="monotone" dataKey="upper" stroke="rgba(191,0,255,0.3)" strokeWidth={1} strokeDasharray="3 3" dot={false} connectNulls={false} name="Upper" />
                <Line type="monotone" dataKey="lower" stroke="rgba(191,0,255,0.3)" strokeWidth={1} strokeDasharray="3 3" dot={false} connectNulls={false} name="Lower" />
              </LineChart>
            </ResponsiveContainer>
            <div style={{ marginTop: 12, display: 'flex', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 16, height: 2, background: '#00f5ff' }} />
                <span className="font-mono" style={{ fontSize: 9, color: '#64748b' }}>ACTUAL</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 16, height: 2, background: '#bf00ff', borderTop: '2px dashed #bf00ff' }} />
                <span className="font-mono" style={{ fontSize: 9, color: '#64748b' }}>AI FORECAST</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div style={{ width: 16, height: 2, background: 'rgba(191,0,255,0.4)' }} />
                <span className="font-mono" style={{ fontSize: 9, color: '#64748b' }}>CONFIDENCE BAND</span>
              </div>
            </div>
          </GlassPanel>
        </motion.div>
      </div>
    </div>
  );
}
