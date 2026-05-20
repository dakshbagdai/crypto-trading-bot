import React from 'react';
import clsx from 'clsx';

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  neonColor?: 'cyan' | 'purple' | 'green' | 'red' | 'orange';
  title?: string;
  badge?: string;
}

const neonBorderMap: Record<string, string> = {
  cyan: 'rgba(0,245,255,0.35)',
  purple: 'rgba(191,0,255,0.35)',
  green: 'rgba(0,255,136,0.35)',
  red: 'rgba(255,0,64,0.35)',
  orange: 'rgba(255,107,0,0.35)',
};

const neonTextMap: Record<string, string> = {
  cyan: '#00f5ff',
  purple: '#bf00ff',
  green: '#00ff88',
  red: '#ff0040',
  orange: '#ff6b00',
};

const neonGlowMap: Record<string, string> = {
  cyan: '0 0 15px rgba(0,245,255,0.1)',
  purple: '0 0 15px rgba(191,0,255,0.1)',
  green: '0 0 15px rgba(0,255,136,0.1)',
  red: '0 0 15px rgba(255,0,64,0.1)',
  orange: '0 0 15px rgba(255,107,0,0.1)',
};

export default function GlassPanel({
  children,
  className,
  hover = false,
  neonColor,
  title,
  badge,
}: GlassPanelProps) {
  const borderColor = neonColor ? neonBorderMap[neonColor] : undefined;
  const glowColor = neonColor ? neonGlowMap[neonColor] : undefined;
  const textColor = neonColor ? neonTextMap[neonColor] : '#00f5ff';

  return (
    <div
      className={clsx('glass-panel', hover && 'glass-panel-hover', className)}
      style={neonColor ? { borderColor, boxShadow: glowColor } : undefined}
    >
      {(title || badge) && (
        <div
          className="flex items-center justify-between px-4 py-3 border-b"
          style={{ borderColor: 'rgba(0,245,255,0.1)' }}
        >
          {title && (
            <span
              className="font-mono text-xs tracking-widest uppercase font-semibold"
              style={{ color: textColor }}
            >
              {title}
            </span>
          )}
          {badge && (
            <span
              className="font-mono text-xs px-2 py-0.5 rounded"
              style={{
                color: textColor,
                background: `${borderColor?.replace('0.35', '0.1')}`,
                border: `1px solid ${borderColor}`,
              }}
            >
              {badge}
            </span>
          )}
        </div>
      )}
      <div className={title || badge ? 'p-4' : ''}>{children}</div>
    </div>
  );
}
