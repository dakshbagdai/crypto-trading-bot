import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FileText,
  TrendingUp,
  Bot,
  BarChart3,
  Building2,
  Settings,
} from 'lucide-react';

interface NavItem {
  path: string;
  icon: React.ReactNode;
  label: string;
}

const NAV_ITEMS: NavItem[] = [
  { path: '/dashboard', icon: <LayoutDashboard size={16} />, label: 'COMMAND CENTER' },
  { path: '/inventory', icon: <Package size={16} />, label: 'INVENTORY' },
  { path: '/invoices', icon: <FileText size={16} />, label: 'INVOICES' },
  { path: '/cashflow', icon: <TrendingUp size={16} />, label: 'CASHFLOW SIM' },
  { path: '/ai', icon: <Bot size={16} />, label: 'AI ASSISTANT' },
  { path: '/analytics', icon: <BarChart3 size={16} />, label: 'ANALYTICS' },
  { path: '/warehouses', icon: <Building2 size={16} />, label: 'WAREHOUSES' },
  { path: '/settings', icon: <Settings size={16} />, label: 'SETTINGS' },
];

export default function Sidebar() {
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);

  return (
    <div
      style={{
        width: 260,
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        background: 'rgba(13,17,23,0.97)',
        borderRight: '1px solid rgba(0,245,255,0.12)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 100,
        backdropFilter: 'blur(20px)',
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: '24px 20px 20px',
          borderBottom: '1px solid rgba(0,245,255,0.1)',
        }}
      >
        <div
          className="font-mono font-bold"
          style={{
            fontSize: '1.4rem',
            color: '#00f5ff',
            textShadow: '0 0 15px rgba(0,245,255,0.8)',
            letterSpacing: '2px',
          }}
        >
          ⬡ CYBERWARE
        </div>
        <div
          className="font-mono"
          style={{
            fontSize: '10px',
            color: '#64748b',
            letterSpacing: '3px',
            marginTop: '4px',
          }}
        >
          v2.0 INTELLIGENCE
        </div>
        {/* Logo underline glow */}
        <div
          style={{
            marginTop: '12px',
            height: '1px',
            background: 'linear-gradient(90deg, #00f5ff, transparent)',
            opacity: 0.5,
          }}
        />
      </div>

      {/* Nav section label */}
      <div
        style={{
          padding: '16px 20px 8px',
        }}
      >
        <span
          className="font-mono"
          style={{ fontSize: '9px', color: '#475569', letterSpacing: '3px' }}
        >
          NAVIGATION MATRIX
        </span>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '4px 0', overflowY: 'auto' }}>
        {NAV_ITEMS.map((item) => {
          const isHovered = hoveredItem === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                isActive ? 'nav-item-active' : ''
              }
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '11px 20px',
                color: isActive ? '#00f5ff' : isHovered ? '#e2e8f0' : '#64748b',
                textDecoration: 'none',
                transition: 'all 0.15s ease',
                position: 'relative',
                borderLeft: isActive ? '2px solid #00f5ff' : '2px solid transparent',
                background: isActive
                  ? 'rgba(0,245,255,0.06)'
                  : isHovered
                  ? 'rgba(0,245,255,0.03)'
                  : 'transparent',
              })}
              onMouseEnter={() => setHoveredItem(item.path)}
              onMouseLeave={() => setHoveredItem(null)}
            >
              {({ isActive }) => (
                <>
                  <span
                    style={{
                      color: isActive ? '#00f5ff' : isHovered ? '#e2e8f0' : '#64748b',
                      transition: 'color 0.15s',
                    }}
                  >
                    {item.icon}
                  </span>
                  <span
                    className="font-mono"
                    style={{
                      fontSize: '10px',
                      letterSpacing: '2px',
                      fontWeight: isActive ? 600 : 400,
                    }}
                  >
                    {item.label}
                  </span>
                  {isActive && (
                    <div
                      style={{
                        position: 'absolute',
                        right: 12,
                        width: 4,
                        height: 4,
                        borderRadius: '50%',
                        background: '#00f5ff',
                        boxShadow: '0 0 6px #00f5ff',
                      }}
                    />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom section */}
      <div
        style={{
          borderTop: '1px solid rgba(0,245,255,0.1)',
          padding: '16px 20px',
        }}
      >
        {/* System status */}
        <div
          className="font-mono"
          style={{ fontSize: '9px', color: '#475569', letterSpacing: '2px', marginBottom: '10px' }}
        >
          SYSTEM STATUS
        </div>
        <div className="flex items-center gap-4" style={{ marginBottom: '8px' }}>
          <div className="flex items-center gap-2">
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#00ff88',
                boxShadow: '0 0 6px #00ff88',
                animation: 'pulseNeon 2s ease-in-out infinite',
              }}
            />
            <span className="font-mono" style={{ fontSize: '9px', color: '#00ff88' }}>
              DB ONLINE
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#00f5ff',
                boxShadow: '0 0 6px #00f5ff',
                animation: 'pulseNeon 2s ease-in-out infinite 0.5s',
              }}
            />
            <span className="font-mono" style={{ fontSize: '9px', color: '#00f5ff' }}>
              AI ONLINE
            </span>
          </div>
        </div>
        <div
          className="font-mono"
          style={{ fontSize: '9px', color: '#334155', letterSpacing: '1px' }}
        >
          BUILD 2024.1.0
        </div>
      </div>
    </div>
  );
}
