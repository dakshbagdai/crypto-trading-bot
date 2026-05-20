import React from 'react';
import { Outlet } from 'react-router-dom';
import { X, CheckCircle, AlertTriangle, Info, AlertCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import Sidebar from './Sidebar';
import Header from './Header';
import { useStore } from '../../store';

const notifIconMap = {
  success: <CheckCircle size={14} color="#00ff88" />,
  error: <AlertCircle size={14} color="#ff0040" />,
  warning: <AlertTriangle size={14} color="#ffb800" />,
  info: <Info size={14} color="#00f5ff" />,
};

const notifColorMap = {
  success: { border: 'rgba(0,255,136,0.3)', text: '#00ff88' },
  error: { border: 'rgba(255,0,64,0.3)', text: '#ff0040' },
  warning: { border: 'rgba(255,184,0,0.3)', text: '#ffb800' },
  info: { border: 'rgba(0,245,255,0.3)', text: '#00f5ff' },
};

export default function Layout() {
  const { notifications, removeNotification } = useStore();

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#080b14' }}>
      {/* Scan line effect */}
      <div className="scan-line" />

      {/* Sidebar */}
      <Sidebar />

      {/* Main area */}
      <div style={{ marginLeft: 260, flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Header />

        {/* Page content */}
        <main
          className="grid-bg"
          style={{
            marginTop: 56,
            flex: 1,
            minHeight: 'calc(100vh - 56px)',
            padding: '24px',
            overflowY: 'auto',
          }}
        >
          <Outlet />
        </main>
      </div>

      {/* Toast Notifications */}
      <div className="toast">
        <AnimatePresence>
          {notifications.map((notif) => {
            const colors = notifColorMap[notif.type];
            return (
              <motion.div
                key={notif.id}
                initial={{ x: 50, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 50, opacity: 0 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="toast-item"
                style={{
                  borderColor: colors.border,
                  background: 'rgba(13,17,23,0.98)',
                }}
              >
                <div className="flex items-start gap-3">
                  <div style={{ marginTop: 1 }}>{notifIconMap[notif.type]}</div>
                  <span style={{ flex: 1, fontSize: '13px', color: '#cbd5e1' }}>
                    {notif.message}
                  </span>
                  <button
                    onClick={() => removeNotification(notif.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#475569',
                      padding: 0,
                      lineHeight: 1,
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
