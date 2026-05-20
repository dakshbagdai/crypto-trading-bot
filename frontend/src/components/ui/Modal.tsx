import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = '600px',
}: ModalProps) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEsc);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className="glass-panel"
            style={{
              width: '90%',
              maxWidth,
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              borderColor: 'rgba(0,245,255,0.3)',
              boxShadow: '0 0 40px rgba(0,245,255,0.1)',
            }}
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-5 py-4 border-b"
              style={{ borderColor: 'rgba(0,245,255,0.15)' }}
            >
              <div className="flex items-center gap-3">
                <div
                  style={{
                    width: 3,
                    height: 18,
                    background: '#00f5ff',
                    boxShadow: '0 0 8px rgba(0,245,255,0.8)',
                    borderRadius: 2,
                  }}
                />
                <span
                  className="font-mono text-sm tracking-widest uppercase font-semibold"
                  style={{ color: '#00f5ff' }}
                >
                  {title}
                </span>
              </div>
              <button
                onClick={onClose}
                className="flex items-center justify-center rounded transition-all duration-200"
                style={{
                  width: 28,
                  height: 28,
                  background: 'rgba(255,0,64,0.1)',
                  border: '1px solid rgba(255,0,64,0.25)',
                  color: '#ff0040',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,0,64,0.2)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,0,64,0.1)';
                }}
              >
                <X size={14} />
              </button>
            </div>

            {/* Content */}
            <div style={{ overflowY: 'auto', padding: '20px' }}>{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
