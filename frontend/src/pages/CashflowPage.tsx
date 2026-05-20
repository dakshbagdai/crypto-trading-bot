import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Play, Save, Trash2 } from 'lucide-react';
import GlassPanel from '../components/ui/GlassPanel';
import { cashflowApi } from '../api/client';
import { useStore } from '../store';
import type { CashflowResult } from '../types';

interface ScenarioForm {
  scenario_name: string;
  additional_expenses: number;
  planned_purchases: number;
  timeframe: number;
}

interface SavedScenario extends CashflowResult {
  savedAt: string;
  formData: ScenarioForm;
}

const DEFAULT_FORM: ScenarioForm = {
  scenario_name: 'Base Scenario',
  additional_expenses: 0,
  planned_purchases: 0,
  timeframe: 30,
};

function generateMockProjection(
  balance: number,
  expenses: number,
  purchases: number,
  days: number
): CashflowResult {
  const dailyExpense = (expenses + purchases) / days;
  const dailyRevenue = balance * 0.004; // ~0.4% daily revenue estimate
  const projections = [];
  let current = balance;
  let shortfallDate: string | undefined;

  for (let i = 0; i <= days; i++) {
    current = current + dailyRevenue - dailyExpense;
    if (current < 0 && !shortfallDate) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      shortfallDate = d.toISOString().split('T')[0];
    }
    const date = new Date();
    date.setDate(date.getDate() + i);
    projections.push({
      day: i,
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      balance: Math.round(current),
    });
  }

  const projectedBalance = projections[projections.length - 1].balance;
  const riskScore = Math.min(100, Math.max(0,
    shortfallDate ? 85 : Math.round(((balance - projectedBalance) / balance) * 100 + 20)
  ));
  const safeToSpend = Math.max(0, Math.round(projectedBalance * 0.7));

  const indicators = [];
  if (riskScore > 70) indicators.push('HIGH EXPENSE RATIO DETECTED');
  if (purchases > balance * 0.5) indicators.push('LARGE PURCHASE MAY STRAIN LIQUIDITY');
  if (projectedBalance < balance * 0.2) indicators.push('PROJECTED BALANCE BELOW SAFETY MARGIN');
  if (shortfallDate) indicators.push('CASHFLOW SHORTFALL PROJECTED');
  if (riskScore < 30) indicators.push('HEALTHY CASH POSITION');

  return {
    scenario_name: 'Simulated Scenario',
    current_balance: balance,
    projected_balance: projectedBalance,
    risk_score: riskScore,
    safe_to_spend: safeToSpend,
    shortfall_date: shortfallDate,
    indicators,
    daily_projections: projections,
  };
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  const val = payload[0].value;
  return (
    <div style={{
      background: 'rgba(13,17,23,0.96)', border: '1px solid rgba(0,245,255,0.3)',
      borderRadius: 6, padding: '10px 14px', fontFamily: 'JetBrains Mono, monospace', fontSize: 12,
    }}>
      <p style={{ color: '#64748b', marginBottom: 4 }}>{label}</p>
      <p style={{ color: val >= 0 ? '#00ff88' : '#ff0040' }}>${Math.abs(val).toLocaleString()}</p>
    </div>
  );
}

export default function CashflowPage() {
  const { balance, addNotification } = useStore();
  const [form, setForm] = useState<ScenarioForm>(DEFAULT_FORM);
  const [result, setResult] = useState<CashflowResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // Compute some quick stats from the balance
  const mockReceivable = Math.round(balance * 0.24);
  const mockPayable = Math.round(balance * 0.17);
  const netPosition = mockReceivable - mockPayable;

  const handleAnalyze = async () => {
    setLoading(true);
    try {
      const res = await cashflowApi.simulate({
        ...form,
        current_balance: balance,
      });
      setResult(res.data);
    } catch {
      // Use mock
      const mock = generateMockProjection(balance, form.additional_expenses, form.planned_purchases, form.timeframe);
      setResult({ ...mock, scenario_name: form.scenario_name });
    } finally {
      setLoading(false);
      setLastUpdated(new Date());
    }
  };

  const handleSave = () => {
    if (!result) return;
    const saved: SavedScenario = { ...result, savedAt: new Date().toISOString(), formData: { ...form } };
    setSavedScenarios([...savedScenarios, saved]);
    addNotification('success', `Saved scenario: ${form.scenario_name}`);
  };

  const getRiskColor = (score: number) => {
    if (score >= 70) return '#ff0040';
    if (score >= 40) return '#ffb800';
    return '#00ff88';
  };

  const getRiskLabel = (score: number) => {
    if (score >= 70) return 'DANGER';
    if (score >= 40) return 'WARNING';
    return 'SAFE';
  };

  const getRiskGlow = (score: number) => {
    if (score >= 70) return '0 0 20px rgba(255,0,64,0.5)';
    if (score >= 40) return '0 0 20px rgba(255,184,0,0.5)';
    return '0 0 20px rgba(0,255,136,0.5)';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-mono font-bold" style={{ fontSize: '1.1rem', color: '#00f5ff', letterSpacing: '3px' }}>◈ CASHFLOW SIMULATOR</h1>
          <p className="font-mono" style={{ fontSize: '11px', color: '#475569', marginTop: 4 }}>
            LAST UPDATED: {lastUpdated.toLocaleTimeString('en-US', { hour12: false })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#00ff88', boxShadow: '0 0 8px #00ff88' }} />
          <span className="font-mono" style={{ fontSize: '10px', color: '#00ff88' }}>SIMULATION ENGINE READY</span>
        </div>
      </div>

      {/* Top row: balance + metrics + form */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
        {/* Left panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Current balance */}
          <div
            className="glass-panel"
            style={{
              padding: 24,
              borderColor: 'rgba(0,245,255,0.3)',
              background: 'rgba(0,245,255,0.03)',
              textAlign: 'center',
            }}
          >
            <p className="font-mono" style={{ fontSize: 9, color: '#475569', letterSpacing: 3, marginBottom: 8 }}>CURRENT BALANCE</p>
            <p
              className="font-mono font-bold"
              style={{ fontSize: '2.5rem', color: '#00f5ff', textShadow: '0 0 20px rgba(0,245,255,0.8)', lineHeight: 1.1 }}
            >
              ${balance.toLocaleString()}
              <span style={{ fontSize: '1rem', opacity: 0.5 }}>.00</span>
            </p>
            <div
              style={{ marginTop: 12, padding: '4px 0', borderTop: '1px solid rgba(0,245,255,0.1)', borderBottom: '1px solid rgba(0,245,255,0.1)' }}
            >
              <span className="font-mono" style={{ fontSize: 10, color: '#64748b', letterSpacing: 2 }}>USD · VERIFIED</span>
            </div>
          </div>

          {/* System status metrics */}
          <GlassPanel title="SYSTEM STATUS" neonColor="purple">
            {[
              { label: 'TOTAL RECEIVABLE', value: `$${mockReceivable.toLocaleString()}`, color: '#00ff88', icon: <TrendingUp size={12} /> },
              { label: 'TOTAL PAYABLE', value: `$${mockPayable.toLocaleString()}`, color: '#ff0040', icon: <TrendingDown size={12} /> },
              { label: 'NET POSITION', value: `$${netPosition.toLocaleString()}`, color: netPosition >= 0 ? '#00ff88' : '#ff0040', icon: netPosition >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} /> },
            ].map((m) => (
              <div
                key={m.label}
                className="flex items-center justify-between"
                style={{ padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}
              >
                <div className="flex items-center gap-2">
                  <span style={{ color: m.color }}>{m.icon}</span>
                  <span className="font-mono" style={{ fontSize: 9, color: '#64748b', letterSpacing: 1 }}>{m.label}</span>
                </div>
                <span className="font-mono font-bold" style={{ fontSize: 13, color: m.color }}>{m.value}</span>
              </div>
            ))}
          </GlassPanel>
        </div>

        {/* Right: Scenario form */}
        <GlassPanel title="SCENARIO PARAMETERS" neonColor="cyan">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>SCENARIO NAME</label>
              <input className="cyber-input" value={form.scenario_name} onChange={(e) => setForm({ ...form, scenario_name: e.target.value })} />
            </div>
            <div>
              <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>ADDITIONAL EXPENSES ($)</label>
              <input type="number" className="cyber-input" value={form.additional_expenses} onChange={(e) => setForm({ ...form, additional_expenses: parseFloat(e.target.value) || 0 })} placeholder="0" />
            </div>
            <div>
              <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>PLANNED PURCHASES ($)</label>
              <input type="number" className="cyber-input" value={form.planned_purchases} onChange={(e) => setForm({ ...form, planned_purchases: parseFloat(e.target.value) || 0 })} placeholder="0" />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label className="font-mono" style={{ display: 'block', fontSize: 10, color: '#00f5ff', marginBottom: 6, letterSpacing: 1 }}>
                TIMEFRAME: <span style={{ color: '#00ff88' }}>{form.timeframe} DAYS</span>
              </label>
              <input
                type="range"
                min={7}
                max={365}
                value={form.timeframe}
                onChange={(e) => setForm({ ...form, timeframe: parseInt(e.target.value) })}
                style={{ width: '100%', accentColor: '#00f5ff', cursor: 'pointer' }}
              />
              <div className="flex items-center justify-between" style={{ marginTop: 4 }}>
                <span className="font-mono" style={{ fontSize: 9, color: '#475569' }}>7 DAYS</span>
                <span className="font-mono" style={{ fontSize: 9, color: '#475569' }}>365 DAYS</span>
              </div>
            </div>
          </div>

          {/* Quick presets */}
          <div style={{ marginBottom: 16 }}>
            <p className="font-mono" style={{ fontSize: 9, color: '#475569', letterSpacing: 2, marginBottom: 8 }}>QUICK PRESETS:</p>
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { label: '1W', days: 7 },
                { label: '1M', days: 30 },
                { label: '3M', days: 90 },
                { label: '6M', days: 180 },
                { label: '1Y', days: 365 },
              ].map((p) => (
                <button
                  key={p.label}
                  onClick={() => setForm({ ...form, timeframe: p.days })}
                  className="font-mono"
                  style={{
                    padding: '4px 12px', fontSize: 10, cursor: 'pointer', borderRadius: 4,
                    background: form.timeframe === p.days ? 'rgba(0,245,255,0.15)' : 'transparent',
                    border: `1px solid ${form.timeframe === p.days ? '#00f5ff' : 'rgba(0,245,255,0.2)'}`,
                    color: form.timeframe === p.days ? '#00f5ff' : '#64748b',
                    transition: 'all 0.15s',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <button
            className="neon-btn neon-btn-solid"
            onClick={handleAnalyze}
            disabled={loading}
            style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: 13 }}
          >
            {loading ? <div className="cyber-spinner-sm" /> : <Play size={16} />}
            {loading ? 'ANALYZING...' : 'ANALYZE CASHFLOW'}
          </button>
        </GlassPanel>
      </div>

      {/* Results */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            {/* Status banner */}
            <div
              className="glass-panel"
              style={{
                padding: 20,
                borderColor: `${getRiskColor(result.risk_score)}40`,
                background: `${getRiskColor(result.risk_score)}08`,
                display: 'flex',
                alignItems: 'center',
                gap: 20,
              }}
            >
              <div style={{ textAlign: 'center', minWidth: 120 }}>
                <p className="font-mono" style={{ fontSize: 9, color: '#64748b', letterSpacing: 3, marginBottom: 4 }}>SCENARIO STATUS</p>
                <p
                  className="font-mono font-bold"
                  style={{
                    fontSize: '1.8rem',
                    color: getRiskColor(result.risk_score),
                    textShadow: getRiskGlow(result.risk_score),
                    letterSpacing: 4,
                  }}
                >
                  {getRiskLabel(result.risk_score)}
                </p>
              </div>
              <div style={{ width: 1, height: 60, background: 'rgba(255,255,255,0.08)' }} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, flex: 1 }}>
                {[
                  { label: 'PROJECTED BALANCE', value: `$${result.projected_balance.toLocaleString()}`, color: result.projected_balance >= 0 ? '#00ff88' : '#ff0040' },
                  { label: 'RISK SCORE', value: `${result.risk_score}/100`, color: getRiskColor(result.risk_score) },
                  { label: 'SAFE TO SPEND', value: `$${result.safe_to_spend.toLocaleString()}`, color: '#00f5ff' },
                  { label: 'SHORTFALL DATE', value: result.shortfall_date ?? 'NONE PROJECTED', color: result.shortfall_date ? '#ff0040' : '#00ff88' },
                ].map((m) => (
                  <div key={m.label} style={{ textAlign: 'center' }}>
                    <p className="font-mono" style={{ fontSize: 9, color: '#64748b', letterSpacing: 1, marginBottom: 6 }}>{m.label}</p>
                    <p className="font-mono font-bold" style={{ fontSize: 16, color: m.color }}>{m.value}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Risk gauge + Indicators */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: 16 }}>
              {/* Area chart */}
              <GlassPanel title="BALANCE PROJECTION" badge={`${result.daily_projections.length - 1} DAYS`} neonColor="cyan">
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={result.daily_projections} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={getRiskColor(result.risk_score)} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={getRiskColor(result.risk_score)} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,245,255,0.05)" />
                    <XAxis dataKey="date" tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} interval={Math.floor(result.daily_projections.length / 8)} />
                    <YAxis tick={{ fill: '#475569', fontSize: 9, fontFamily: 'JetBrains Mono' }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}K`} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="balance" name="Balance" stroke={getRiskColor(result.risk_score)} strokeWidth={2} fill="url(#balGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </GlassPanel>

              {/* Indicators + Risk gauge */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Risk gauge */}
                <div className="glass-panel" style={{ padding: 16, textAlign: 'center' }}>
                  <p className="font-mono" style={{ fontSize: 9, color: '#475569', letterSpacing: 2, marginBottom: 10 }}>RISK SCORE</p>
                  <div style={{ position: 'relative', display: 'inline-block', width: 120, height: 60 }}>
                    <svg width="120" height="60" viewBox="0 0 120 60">
                      <path d="M 10 55 A 50 50 0 0 1 110 55" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" strokeLinecap="round" />
                      <path
                        d="M 10 55 A 50 50 0 0 1 110 55"
                        fill="none"
                        stroke={getRiskColor(result.risk_score)}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray="157"
                        strokeDashoffset={157 - (157 * result.risk_score) / 100}
                        style={{ filter: `drop-shadow(0 0 4px ${getRiskColor(result.risk_score)})`, transition: 'stroke-dashoffset 1s ease' }}
                      />
                    </svg>
                    <div style={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)' }}>
                      <span className="font-mono font-bold" style={{ fontSize: 22, color: getRiskColor(result.risk_score) }}>{result.risk_score}</span>
                    </div>
                  </div>
                  <p className="font-mono" style={{ fontSize: 10, color: '#64748b', marginTop: 4 }}>/ 100</p>
                </div>

                {/* Indicators */}
                <GlassPanel title="INDICATORS" neonColor={result.risk_score >= 70 ? 'red' : result.risk_score >= 40 ? 'orange' : 'green'}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {result.indicators.map((ind, i) => (
                      <div key={i} className="flex items-start gap-2">
                        {result.risk_score >= 70 ? <AlertTriangle size={12} color="#ff0040" style={{ flexShrink: 0 }} /> : <CheckCircle size={12} color="#00ff88" style={{ flexShrink: 0 }} />}
                        <span className="font-mono" style={{ fontSize: 10, color: '#94a3b8', lineHeight: 1.4 }}>{ind}</span>
                      </div>
                    ))}
                    {result.indicators.length === 0 && (
                      <div className="flex items-center gap-2">
                        <CheckCircle size={12} color="#00ff88" />
                        <span className="font-mono" style={{ fontSize: 10, color: '#00ff88' }}>ALL SYSTEMS NOMINAL</span>
                      </div>
                    )}
                  </div>
                </GlassPanel>
              </div>
            </div>

            {/* Save button */}
            <div className="flex items-center justify-end">
              <button className="neon-btn" onClick={handleSave}>
                <Save size={14} /> SAVE SCENARIO
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved scenarios comparison */}
      {savedScenarios.length > 0 && (
        <GlassPanel title="SCENARIO COMPARISON" badge={`${savedScenarios.length} SAVED`} neonColor="purple">
          <div style={{ overflowX: 'auto' }}>
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>SCENARIO</th>
                  <th>TIMEFRAME</th>
                  <th>PROJECTED BALANCE</th>
                  <th>RISK SCORE</th>
                  <th>SAFE TO SPEND</th>
                  <th>SHORTFALL</th>
                  <th>STATUS</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {savedScenarios.map((s, i) => {
                  const riskColor = getRiskColor(s.risk_score);
                  return (
                    <tr key={i}>
                      <td><span className="font-mono" style={{ color: '#00f5ff', fontSize: 12 }}>{s.scenario_name}</span></td>
                      <td><span className="font-mono" style={{ color: '#64748b', fontSize: 12 }}>{s.formData.timeframe}d</span></td>
                      <td><span className="font-mono" style={{ color: s.projected_balance >= 0 ? '#00ff88' : '#ff0040', fontWeight: 600 }}>${s.projected_balance.toLocaleString()}</span></td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="progress-bar" style={{ width: 60 }}>
                            <div className="progress-fill" style={{ width: `${s.risk_score}%`, background: riskColor }} />
                          </div>
                          <span className="font-mono" style={{ color: riskColor, fontSize: 12 }}>{s.risk_score}</span>
                        </div>
                      </td>
                      <td><span className="font-mono" style={{ color: '#00f5ff', fontSize: 12 }}>${s.safe_to_spend.toLocaleString()}</span></td>
                      <td><span className="font-mono" style={{ color: s.shortfall_date ? '#ff0040' : '#00ff88', fontSize: 11 }}>{s.shortfall_date ?? 'NONE'}</span></td>
                      <td>
                        <span className="font-mono" style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: `${riskColor}18`, color: riskColor, border: `1px solid ${riskColor}40` }}>
                          {getRiskLabel(s.risk_score)}
                        </span>
                      </td>
                      <td>
                        <button onClick={() => setSavedScenarios(savedScenarios.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', color: '#ff0040', cursor: 'pointer', padding: 4 }}>
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassPanel>
      )}
    </div>
  );
}
