import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Search, Bell } from 'lucide-react';
import { useStore } from '../../store';

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'COMMAND CENTER',
  '/inventory': 'INVENTORY DATABASE',
  '/invoices': 'INVOICE MANAGEMENT',
  '/cashflow': 'CASHFLOW SIMULATOR',
  '/ai': 'AI ASSISTANT',
  '/analytics': 'ANALYTICS HUB',
  '/warehouses': 'WAREHOUSE GRID',
  '/settings': 'SYSTEM SETTINGS',
};

export default function Header() {
  const location = useLocation();
  const { alerts, searchQuery, setSearchQuery } = useStore();
  const [currentTime, setCurrentTime] = useState(new Date());

  const unreadCount = alerts.filter((a) => !a.is_read).length;
  const pageTitle = PAGE_TITLES[location.pathname] ?? 'CYBERWARE';

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = currentTime.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 260,
        right: 0,
        height: 56,
        background: 'rgba(13,17,23,0.92)',
        borderBottom: '1px solid rgba(0,245,255,0.1)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 20px',
        gap: '16px',
        zIndex: 99,
      }}
    >
      {/* Page title */}
      <div style={{ minWidth: 200 }}>
        <span
          className="font-mono font-semibold"
          style={{ fontSize: '12px', color: '#00f5ff', letterSpacing: '3px' }}
        >
          {pageTitle}
        </span>
      </div>

      {/* Search bar */}
      <div style={{ flex: 1, position: 'relative', maxWidth: 560 }}>
        <Search
          size={14}
          style={{
            position: 'absolute',
            left: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: '#475569',
          }}
        />
        <input
          type="text"
          className="cyber-input"
          placeholder="SEARCH CYBERWARE..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ paddingLeft: 36, paddingRight: 80, fontSize: '13px' }}
        />
        <span
          className="font-mono"
          style={{
            position: 'absolute',
            right: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '10px',
            color: '#334155',
            letterSpacing: '1px',
          }}
        >
          ⌘K
        </span>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4" style={{ marginLeft: 'auto' }}>
        {/* Bell */}
        <div style={{ position: 'relative' }}>
          <button
            style={{
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              padding: '6px',
              display: 'flex',
              alignItems: 'center',
              borderRadius: '4px',
              transition: 'color 0.15s',
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = '#e2e8f0')}
            onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.color = '#64748b')}
          >
            <Bell size={18} />
          </button>
          {unreadCount > 0 && (
            <span
              className="font-mono"
              style={{
                position: 'absolute',
                top: 2,
                right: 2,
                background: '#ff0040',
                color: '#fff',
                borderRadius: '50%',
                width: 14,
                height: 14,
                fontSize: '9px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 6px rgba(255,0,64,0.8)',
                fontWeight: 700,
              }}
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </div>

        {/* Divider */}
        <div
          style={{
            width: 1,
            height: 24,
            background: 'rgba(0,245,255,0.15)',
          }}
        />

        {/* Clock */}
        <div className="flex items-center gap-3">
          <span
            className="font-mono"
            style={{
              fontSize: '13px',
              color: '#00f5ff',
              letterSpacing: '1px',
              textShadow: '0 0 8px rgba(0,245,255,0.5)',
            }}
          >
            {formattedTime}
          </span>

          {/* SYS:ONLINE indicator */}
          <div className="flex items-center gap-2">
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#00ff88',
                boxShadow: '0 0 8px #00ff88',
                animation: 'pulseNeon 2s ease-in-out infinite',
              }}
            />
            <span
              className="font-mono"
              style={{
                fontSize: '10px',
                color: '#00ff88',
                letterSpacing: '1px',
              }}
            >
              SYS:ONLINE
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
