import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Send, Zap, TrendingDown, RefreshCw, Package, DollarSign, AlertTriangle, Clock, ChevronRight, Cpu } from 'lucide-react';
import { aiApi } from '../api/client';
import type { AIMessage } from '../types';

const QUICK_CHIPS = [
  { label: 'LOW STOCK REPORT', icon: <AlertTriangle size={11} />, query: 'Give me a full low stock report - list all items below reorder threshold with urgency levels.' },
  { label: 'TOP MOVERS', icon: <TrendingDown size={11} />, query: 'What are the top 10 fastest moving products this month? Show movement volumes.' },
  { label: 'REORDER NOW', icon: <RefreshCw size={11} />, query: 'What items should I reorder right now? Prioritize by urgency and show suggested order quantities.' },
  { label: 'DEAD STOCK', icon: <Package size={11} />, query: 'Show all items that have had no movement in the last 90 days. Estimate value tied up.' },
  { label: 'CASH POSITION', icon: <DollarSign size={11} />, query: 'Analyze my current cash position. Include balance, outstanding invoices, and overdue amounts.' },
  { label: 'DEMAND FORECAST', icon: <Zap size={11} />, query: 'Predict demand for the next 30 days. Which products will need restocking soon?' },
  { label: 'OVERDUE ALERTS', icon: <Clock size={11} />, query: 'List all overdue invoices and flag any critical payment issues.' },
  { label: 'PROFIT ANALYSIS', icon: <ChevronRight size={11} />, query: 'Which product categories have the highest profit margins? Where should I focus procurement?' },
];

const INITIAL_MESSAGE: AIMessage = {
  id: 'init',
  role: 'assistant',
  content: `CYBERWARE INTELLIGENCE SYSTEM INITIALIZED\n\nI am your warehouse operations AI. I have full access to your inventory database, invoice records, stock movements, and financial data.\n\nI can help you:\n• Analyze inventory health and identify risks\n• Forecast demand and suggest reorders\n• Review financial position and cash flow\n• Detect anomalies and dead stock\n• Search any product, supplier, or location\n\nAsk me anything about your operations.`,
  timestamp: new Date().toISOString(),
};

function TypingIndicator() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '12px 16px' }}>
      <div style={{ display: 'flex', gap: 5 }}>
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            style={{ width: 6, height: 6, borderRadius: '50%', background: '#bf00ff' }}
            animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.2, 0.8] }}
            transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
          />
        ))}
      </div>
      <span className="font-mono" style={{ fontSize: 10, color: '#64748b', letterSpacing: 1 }}>
        PROCESSING...
      </span>
    </div>
  );
}

function MessageBubble({ msg }: { msg: AIMessage }) {
  const isUser = msg.role === 'user';

  if (isUser) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}
      >
        <div
          style={{
            maxWidth: '70%',
            background: 'rgba(0,245,255,0.07)',
            border: '1px solid rgba(0,245,255,0.25)',
            borderRadius: '8px 8px 2px 8px',
            padding: '12px 16px',
          }}
        >
          <p style={{ color: '#e2e8f0', fontSize: 13, lineHeight: 1.6, margin: 0 }}>{msg.content}</p>
          <div
            className="font-mono"
            style={{ fontSize: 9, color: '#475569', marginTop: 6, textAlign: 'right', letterSpacing: 1 }}
          >
            {new Date(msg.timestamp).toLocaleTimeString()}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      style={{ display: 'flex', gap: 12, marginBottom: 16 }}
    >
      <div
        style={{
          width: 32,
          height: 32,
          flexShrink: 0,
          borderRadius: 6,
          background: 'rgba(191,0,255,0.15)',
          border: '1px solid rgba(191,0,255,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 2,
        }}
      >
        <Cpu size={14} style={{ color: '#bf00ff' }} />
      </div>
      <div style={{ flex: 1 }}>
        <div
          style={{
            background: 'rgba(13,17,23,0.9)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderLeft: '2px solid #bf00ff',
            borderRadius: '2px 8px 8px 8px',
            padding: '12px 16px',
          }}
        >
          <div
            className="font-mono"
            style={{ fontSize: 9, color: '#bf00ff', letterSpacing: 2, marginBottom: 8 }}
          >
            ◈ CYBERWARE AI
          </div>
          <pre
            style={{
              color: '#cbd5e1',
              fontSize: 13,
              lineHeight: 1.7,
              margin: 0,
              whiteSpace: 'pre-wrap',
              fontFamily: 'Inter, sans-serif',
            }}
          >
            {msg.content}
          </pre>
        </div>
        <div
          className="font-mono"
          style={{ fontSize: 9, color: '#475569', marginTop: 4, paddingLeft: 4, letterSpacing: 1 }}
        >
          {new Date(msg.timestamp).toLocaleTimeString()}
        </div>
      </div>
    </motion.div>
  );
}

export default function AIPage() {
  const [messages, setMessages] = useState<AIMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = async (queryText?: string) => {
    const query = (queryText || input).trim();
    if (!query || isLoading) return;

    const userMsg: AIMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: query,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    setHistory((prev) => [query, ...prev.slice(0, 19)]);

    try {
      const res = await aiApi.query(query);
      const aiMsg: AIMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.data.response,
        timestamp: new Date().toISOString(),
        data: res.data.data,
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      const errMsg: AIMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content:
          'SYSTEM ERROR: Unable to reach the AI service. Ensure the backend is running and ANTHROPIC_API_KEY is configured.\n\nFallback mode: The warehouse system is operational but AI queries are unavailable.',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 56px)', gap: 0, overflow: 'hidden' }}>
      {/* Left: Query History */}
      <div
        style={{
          width: 220,
          flexShrink: 0,
          background: 'rgba(13,17,23,0.95)',
          borderRight: '1px solid rgba(0,245,255,0.08)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '16px 14px 12px', borderBottom: '1px solid rgba(0,245,255,0.08)' }}>
          <span className="font-mono" style={{ fontSize: 9, color: '#475569', letterSpacing: 3 }}>
            QUERY HISTORY
          </span>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>
          {history.length === 0 ? (
            <div style={{ padding: '20px 14px', textAlign: 'center' }}>
              <span className="font-mono" style={{ fontSize: 10, color: '#334155' }}>
                NO HISTORY
              </span>
            </div>
          ) : (
            history.map((h, i) => (
              <div
                key={i}
                onClick={() => sendMessage(h)}
                style={{
                  padding: '10px 14px',
                  borderBottom: '1px solid rgba(255,255,255,0.03)',
                  cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) =>
                  ((e.currentTarget as HTMLDivElement).style.background = 'rgba(0,245,255,0.04)')
                }
                onMouseLeave={(e) =>
                  ((e.currentTarget as HTMLDivElement).style.background = 'transparent')
                }
              >
                <p
                  style={{
                    fontSize: 11,
                    color: '#64748b',
                    margin: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    lineHeight: 1.4,
                  }}
                >
                  {h}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Main: Chat */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Chat header */}
        <div
          style={{
            padding: '0 24px',
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(0,245,255,0.08)',
            background: 'rgba(13,17,23,0.8)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: 'rgba(191,0,255,0.15)',
                border: '1px solid rgba(191,0,255,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bot size={18} style={{ color: '#bf00ff' }} />
            </div>
            <div>
              <div className="font-mono" style={{ fontSize: 13, color: '#e2e8f0', letterSpacing: 1 }}>
                CYBERWARE AI
              </div>
              <div className="font-mono" style={{ fontSize: 9, color: '#64748b', letterSpacing: 2 }}>
                LOGISTICS INTELLIGENCE SYSTEM
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <motion.div
              style={{ width: 6, height: 6, borderRadius: '50%', background: '#00ff88' }}
              animate={{ boxShadow: ['0 0 4px #00ff88', '0 0 10px #00ff88', '0 0 4px #00ff88'] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <span className="font-mono" style={{ fontSize: 10, color: '#00ff88', letterSpacing: 2 }}>
              ONLINE
            </span>
          </div>
        </div>

        {/* Quick chips */}
        <div
          style={{
            padding: '12px 24px',
            borderBottom: '1px solid rgba(0,245,255,0.06)',
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            background: 'rgba(8,11,20,0.5)',
            flexShrink: 0,
          }}
        >
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip.label}
              onClick={() => sendMessage(chip.query)}
              disabled={isLoading}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 10px',
                background: 'rgba(0,245,255,0.05)',
                border: '1px solid rgba(0,245,255,0.15)',
                borderRadius: 4,
                color: '#94a3b8',
                cursor: 'pointer',
                transition: 'all 0.15s',
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 9,
                letterSpacing: 1,
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLButtonElement;
                el.style.background = 'rgba(0,245,255,0.12)';
                el.style.color = '#00f5ff';
                el.style.borderColor = 'rgba(0,245,255,0.4)';
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLButtonElement;
                el.style.background = 'rgba(0,245,255,0.05)';
                el.style.color = '#94a3b8';
                el.style.borderColor = 'rgba(0,245,255,0.15)';
              }}
            >
              {chip.icon}
              {chip.label}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          {messages.map((msg) => (
            <MessageBubble key={msg.id} msg={msg} />
          ))}
          <AnimatePresence>
            {isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={{
                  display: 'flex',
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    flexShrink: 0,
                    borderRadius: 6,
                    background: 'rgba(191,0,255,0.15)',
                    border: '1px solid rgba(191,0,255,0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Cpu size={14} style={{ color: '#bf00ff' }} />
                </div>
                <div
                  style={{
                    background: 'rgba(13,17,23,0.9)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderLeft: '2px solid #bf00ff',
                    borderRadius: '2px 8px 8px 8px',
                    minWidth: 100,
                  }}
                >
                  <TypingIndicator />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid rgba(0,245,255,0.08)',
            background: 'rgba(13,17,23,0.9)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="QUERY CYBERWARE AI... (Enter to send)"
                disabled={isLoading}
                className="cyber-input font-mono"
                style={{ fontSize: 13, paddingRight: 100 }}
              />
              <span
                className="font-mono"
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: 9,
                  color: '#334155',
                  letterSpacing: 1,
                  pointerEvents: 'none',
                }}
              >
                ENTER ↵
              </span>
            </div>
            <button
              onClick={() => sendMessage()}
              disabled={isLoading || !input.trim()}
              style={{
                width: 42,
                height: 42,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: input.trim() ? 'rgba(191,0,255,0.15)' : 'rgba(255,255,255,0.03)',
                border: `1px solid ${input.trim() ? 'rgba(191,0,255,0.4)' : 'rgba(255,255,255,0.08)'}`,
                borderRadius: 6,
                cursor: input.trim() ? 'pointer' : 'not-allowed',
                transition: 'all 0.2s',
                flexShrink: 0,
              }}
            >
              <Send size={16} style={{ color: input.trim() ? '#bf00ff' : '#334155' }} />
            </button>
          </div>
          <div className="font-mono" style={{ fontSize: 9, color: '#334155', marginTop: 8, letterSpacing: 1 }}>
            CYBERWARE AI v2.0 · POWERED BY CLAUDE · ALL QUERIES LOGGED
          </div>
        </div>
      </div>
    </div>
  );
}
