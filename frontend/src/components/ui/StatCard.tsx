import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'up' | 'down' | 'neutral';
  icon: React.ReactNode;
  color?: 'cyan' | 'purple' | 'green' | 'amber' | 'red' | 'orange';
  prefix?: string;
  suffix?: string;
}

const colorMap = {
  cyan: {
    text: '#00f5ff',
    glow: 'rgba(0,245,255,0.8)',
    bg: 'rgba(0,245,255,0.08)',
    border: 'rgba(0,245,255,0.25)',
    gradient: 'linear-gradient(90deg, transparent, #00f5ff, transparent)',
  },
  purple: {
    text: '#bf00ff',
    glow: 'rgba(191,0,255,0.8)',
    bg: 'rgba(191,0,255,0.08)',
    border: 'rgba(191,0,255,0.25)',
    gradient: 'linear-gradient(90deg, transparent, #bf00ff, transparent)',
  },
  green: {
    text: '#00ff88',
    glow: 'rgba(0,255,136,0.8)',
    bg: 'rgba(0,255,136,0.08)',
    border: 'rgba(0,255,136,0.25)',
    gradient: 'linear-gradient(90deg, transparent, #00ff88, transparent)',
  },
  amber: {
    text: '#ffb800',
    glow: 'rgba(255,184,0,0.8)',
    bg: 'rgba(255,184,0,0.08)',
    border: 'rgba(255,184,0,0.25)',
    gradient: 'linear-gradient(90deg, transparent, #ffb800, transparent)',
  },
  red: {
    text: '#ff0040',
    glow: 'rgba(255,0,64,0.8)',
    bg: 'rgba(255,0,64,0.08)',
    border: 'rgba(255,0,64,0.25)',
    gradient: 'linear-gradient(90deg, transparent, #ff0040, transparent)',
  },
  orange: {
    text: '#ff6b00',
    glow: 'rgba(255,107,0,0.8)',
    bg: 'rgba(255,107,0,0.08)',
    border: 'rgba(255,107,0,0.25)',
    gradient: 'linear-gradient(90deg, transparent, #ff6b00, transparent)',
  },
};

export default function StatCard({
  title,
  value,
  change,
  changeType = 'neutral',
  icon,
  color = 'cyan',
  prefix,
  suffix,
}: StatCardProps) {
  const c = colorMap[color];

  const changeIcon =
    changeType === 'up' ? (
      <TrendingUp size={12} />
    ) : changeType === 'down' ? (
      <TrendingDown size={12} />
    ) : (
      <Minus size={12} />
    );

  const changeColor =
    changeType === 'up' ? '#00ff88' : changeType === 'down' ? '#ff0040' : '#64748b';

  return (
    <div
      className="stat-card"
      style={{
        borderColor: c.border,
      }}
    >
      {/* Top gradient line override */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '1px',
          background: c.gradient,
          opacity: 0.8,
        }}
      />

      {/* Background grid pattern */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `linear-gradient(${c.text}08 1px, transparent 1px), linear-gradient(90deg, ${c.text}08 1px, transparent 1px)`,
          backgroundSize: '20px 20px',
          borderRadius: '8px',
          pointerEvents: 'none',
        }}
      />

      <div style={{ position: 'relative', zIndex: 1 }}>
        {/* Header row */}
        <div className="flex items-start justify-between mb-3">
          <span
            className="font-mono text-xs tracking-widest uppercase"
            style={{ color: '#64748b' }}
          >
            {title}
          </span>
          <div
            className="flex items-center justify-center rounded"
            style={{
              width: 36,
              height: 36,
              background: c.bg,
              border: `1px solid ${c.border}`,
              color: c.text,
            }}
          >
            {icon}
          </div>
        </div>

        {/* Value */}
        <div
          className="font-mono font-bold mb-2"
          style={{
            fontSize: '1.75rem',
            color: c.text,
            textShadow: `0 0 10px ${c.glow}`,
            lineHeight: 1.1,
          }}
        >
          {prefix && <span style={{ fontSize: '1rem', opacity: 0.8 }}>{prefix}</span>}
          {typeof value === 'number' ? value.toLocaleString() : value}
          {suffix && <span style={{ fontSize: '1rem', opacity: 0.8 }}>{suffix}</span>}
        </div>

        {/* Change indicator */}
        {change && (
          <div
            className="flex items-center gap-1 font-mono text-xs"
            style={{ color: changeColor }}
          >
            {changeIcon}
            <span>{change}</span>
          </div>
        )}
      </div>
    </div>
  );
}
