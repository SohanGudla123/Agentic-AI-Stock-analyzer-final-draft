import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send, Bot, User, RotateCcw, Bookmark, Zap, Database,
  TrendingUp, TrendingDown, Activity, CheckCircle, AlertCircle,
  ChevronRight, Sparkles, Info,
} from 'lucide-react';
import { fetchStockQuote, getMockQuote } from '../services/stockApi';
import SentimentBadge from '../components/SentimentBadge';

// ─── Constants ────────────────────────────────────────────────────────────────
const HISTORY_KEY = 'tp_chat_history';
const BACKEND     = 'http://localhost:8000';

const IGNORE_WORDS = new Set([
  'WHAT', 'IS', 'THE', 'SHOW', 'ANALYZE', 'OF', 'PRICE', 'TREND', 'AND',
  'OR', 'FOR', 'ME', 'GET', 'TELL', 'ABOUT', 'HOW', 'DOES', 'TODAY',
  'PERFORMANCE', 'ANALYSIS', 'PLEASE', 'CAN', 'GIVE', 'STOCK', 'NSE', 'BSE',
  'MARKET', 'NEWS', 'SENTIMENT', 'COMPARE', 'VS', 'VERSUS', 'CURRENT', 'LATEST',
]);

function extractTicker(text) {
  const words = text.toUpperCase().split(/[\s,?.!]+/);
  return words.find(w => w.length >= 2 && !IGNORE_WORDS.has(w) && /^[A-Z]{2,}$/.test(w)) || null;
}

// ─── Gemini Powered Badge ─────────────────────────────────────────────────────
function GeminiBadge({ model, powered }) {
  const isGemini = powered === 'Gemini AI';
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: '5px',
      padding: '2px 8px', borderRadius: '10px', fontSize: '10px', fontWeight: '600',
      background: isGemini
        ? 'linear-gradient(90deg, rgba(59,130,246,0.15), rgba(139,92,246,0.15))'
        : 'rgba(107,114,128,0.15)',
      border: isGemini
        ? '1px solid rgba(139,92,246,0.3)'
        : '1px solid rgba(107,114,128,0.2)',
      color: isGemini ? '#A78BFA' : '#6B7280',
    }}>
      {isGemini
        ? <><Sparkles size={9} /> Gemini AI · {model || 'gemini'}</>
        : <><Database size={9} /> {powered || 'Local Analysis'}</>
      }
    </div>
  );
}

// ─── Agent Status Panel ───────────────────────────────────────────────────────
function AgentStatusPanel() {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${BACKEND}/api/agent-status`)
      .then(r => r.json())
      .then(d => { setStatus(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="glass-panel" style={{ padding: '16px' }}>
      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Connecting to Gemini…</div>
    </div>
  );

  if (!status) return (
    <div className="glass-panel" style={{ padding: '16px' }}>
      <div style={{ fontSize: '12px', color: 'var(--status-negative)', display: 'flex', alignItems: 'center', gap: '6px' }}>
        <AlertCircle size={13} /> Backend offline
      </div>
    </div>
  );

  const ready = status.agentReady;
  const keyOk = status.geminiKeyConfigured;

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 }} className="glass-panel" style={{ padding: '18px' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
        <div style={{
          width: 28, height: 28, borderRadius: '8px',
          background: 'linear-gradient(135deg, #4285F4, #9B51E0)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <Sparkles size={14} color="#fff" />
        </div>
        <div>
          <div style={{ fontSize: '13px', fontWeight: '700' }}>Google Gemini AI</div>
          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>via LangChain Agent</div>
        </div>
      </div>

      {/* Status rows */}
      {[
        {
          label: 'API Key',
          value: keyOk ? `${status.geminiKeyPrefix}` : 'Not set',
          ok: keyOk,
          sub: 'From backend/.env',
        },
        {
          label: 'Model',
          value: status.model || (ready ? 'Active' : 'Quota limit'),
          ok: ready,
          sub: status.agentReady ? 'Ready for queries' : 'Resets at midnight PT',
        },
        {
          label: 'Framework',
          value: 'LangChain',
          ok: true,
          sub: 'AgentExecutor + Tool Calling',
        },
        {
          label: 'Data Source',
          value: 'Yahoo Finance',
          ok: true,
          sub: '5 financial tools registered',
        },
      ].map(({ label, value, ok, sub }) => (
        <div key={label} style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
          padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)',
        }}>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>{sub}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '12px', fontWeight: '600', fontFamily: 'var(--font-mono)', color: ok ? '#A78BFA' : '#F59E0B' }}>
              {value}
            </div>
            <div style={{ marginTop: '2px' }}>
              {ok
                ? <CheckCircle size={10} color="var(--status-positive)" />
                : <AlertCircle size={10} color="#F59E0B" />
              }
            </div>
          </div>
        </div>
      ))}

      {/* Tools */}
      <div style={{ marginTop: '12px' }}>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
          Registered Tools
        </div>
        {(status.tools || []).map(tool => (
          <div key={tool} style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            padding: '3px 0', fontSize: '11px', color: 'var(--text-secondary)',
          }}>
            <ChevronRight size={10} color="var(--accent-electric-teal)" />
            <code style={{ fontSize: '10px', color: '#2DD4BF' }}>{tool}</code>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ─── Stock Card ───────────────────────────────────────────────────────────────
function StockCard({ data }) {
  if (!data) return null;
  const { symbol, price, previousClose, longName, sector } = data;
  const change = (price || 0) - (previousClose || 0);
  const pct    = previousClose ? ((change / previousClose) * 100).toFixed(2) : '0.00';
  const isPos  = change >= 0;
  return (
    <div style={{
      background: 'linear-gradient(135deg, rgba(59,130,246,0.06), rgba(45,212,191,0.04))',
      border: '1px solid rgba(59,130,246,0.2)',
      borderRadius: '14px', padding: '14px 16px', marginTop: '10px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
        <div>
          <div style={{ fontWeight: '800', fontSize: '15px' }}>{symbol}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '1px' }}>{longName}</div>
        </div>
        <span style={{
          fontSize: '10px', padding: '3px 8px', borderRadius: '6px',
          background: 'rgba(59,130,246,0.15)', color: '#60A5FA', fontWeight: '600',
        }}>{sector || 'NSE'}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
        <span className="financial-number" style={{ fontSize: '22px', fontWeight: '800' }}>
          ₹{Number(price).toLocaleString('en-IN')}
        </span>
        <span style={{ fontSize: '13px', fontWeight: '600', color: isPos ? 'var(--status-positive)' : 'var(--status-negative)', display: 'flex', alignItems: 'center', gap: '3px' }}>
          {isPos ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
          {isPos ? '+' : ''}{Number(change).toFixed(2)} ({pct}%)
        </span>
      </div>
      <div style={{ marginTop: '8px' }}>
        <SentimentBadge sentiment={isPos ? 'positive' : 'negative'} size="sm" />
      </div>
    </div>
  );
}

// ─── Message Bubble ───────────────────────────────────────────────────────────
function Message({ msg }) {
  const isUser = msg.sender === 'user';
  // Parse markdown-like bold
  const parseText = (text) => {
    const parts = text.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, i) =>
      i % 2 === 1 ? <strong key={i}>{part}</strong> : part
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      style={{ display: 'flex', gap: '10px', alignSelf: isUser ? 'flex-end' : 'flex-start', maxWidth: '82%' }}
    >
      {!isUser && (
        <div style={{
          width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
          background: 'linear-gradient(135deg, #4285F4, #9B51E0)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 12px rgba(139,92,246,0.4)',
        }}>
          <Sparkles size={16} color="#fff" />
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{
          padding: '12px 16px',
          borderRadius: isUser ? '18px 18px 4px 18px' : '4px 18px 18px 18px',
          background: isUser
            ? 'linear-gradient(135deg, #2563EB, #1D4ED8)'
            : 'rgba(255,255,255,0.04)',
          border: isUser ? 'none' : '1px solid rgba(255,255,255,0.08)',
          fontSize: '14px', lineHeight: '1.65', whiteSpace: 'pre-line',
        }}>
          {parseText(msg.text)}
        </div>

        {msg.stockCard && <StockCard data={msg.stockCard} />}

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '4px' }}>
          <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{msg.time}</span>
          {!isUser && msg.powered && <GeminiBadge model={msg.model} powered={msg.powered} />}
        </div>
      </div>

      {isUser && (
        <div style={{
          width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
          background: 'rgba(255,255,255,0.08)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <User size={16} />
        </div>
      )}
    </motion.div>
  );
}

// ─── API Flow Diagram (educational panel) ─────────────────────────────────────
function ApiFlowPanel() {
  const steps = [
    { icon: <User size={11} />,       label: 'Your Query',          color: '#3B82F6' },
    { icon: <Activity size={11} />,   label: 'FastAPI Backend',     color: '#8B5CF6' },
    { icon: <Sparkles size={11} />,   label: 'Gemini AI (API Key)', color: '#F59E0B' },
    { icon: <Database size={11} />,   label: 'Yahoo Finance Tools', color: '#2DD4BF' },
    { icon: <Sparkles size={11} />,   label: 'AI Analysis',         color: '#EC4899' },
    { icon: <CheckCircle size={11} />,label: 'Response to You',     color: '#22C55E' },
  ];
  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.2 }} className="glass-panel" style={{ padding: '18px' }}>
      <div style={{ fontSize: '12px', fontWeight: '700', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        <Zap size={13} color="var(--accent-gold)" /> API Key Flow
      </div>
      {steps.map((step, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 0' }}>
          <div style={{
            width: 22, height: 22, borderRadius: '6px', flexShrink: 0,
            background: `${step.color}20`, border: `1px solid ${step.color}40`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: step.color,
          }}>
            {step.icon}
          </div>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{step.label}</span>
          {i < steps.length - 1 && (
            <div style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '10px' }}>↓</div>
          )}
        </div>
      ))}
      <div style={{
        marginTop: '12px', padding: '8px', borderRadius: '8px',
        background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)',
        fontSize: '10px', color: '#A78BFA', lineHeight: '1.5',
      }}>
        <strong>Key:</strong> <code style={{ fontFamily: 'monospace' }}>AQ.Ab8RN6...</code><br />
        Configured in <code>backend/.env</code><br />
        Project: <code>trade-predictor</code>
      </div>
    </motion.div>
  );
}

// ─── Main Assistant ───────────────────────────────────────────────────────────
const INIT_MESSAGES = [{
  id: 1, sender: 'ai',
  text: '✨ Hello! I\'m **FinAI** — your Google Gemini-powered financial research assistant.\n\nI can analyze Indian stocks using real-time data from Yahoo Finance. Try asking:\n\n• "Analyze RELIANCE fundamentals"\n• "What is the price of TCS?"\n• "Compare INFY vs WIPRO"\n• "How is the Indian market today?"',
  time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  powered: 'Gemini AI',
  model: 'gemini-2.0-flash',
}];

const QUICK_QUERIES = [
  'What is RELIANCE price?',
  'Analyze TCS fundamentals',
  'Compare INFY vs WIPRO',
  'Market overview today',
  'HDFCBANK news sentiment',
  'Should I buy SBIN?',
];

async function callBackend(userText) {
  const res = await fetch(`${BACKEND}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: userText }),
    signal: AbortSignal.timeout(45000),  // 45s — Gemini may take time
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();  // { text, stock, model, powered, elapsed }
}

function Assistant() {
  const [messages, setMessages] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return saved.length > 0 ? saved : INIT_MESSAGES;
    } catch { return INIT_MESSAGES; }
  });
  const [input,    setInput]    = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingMsg, setTypingMsg] = useState('Thinking…');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(messages.slice(-50))); } catch {}
  }, [messages]);

  const handleSend = async (text = input) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;
    setInput('');

    const time = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    setMessages(prev => [...prev, { id: Date.now(), sender: 'user', text: trimmed, time }]);
    setIsTyping(true);
    setTypingMsg('Gemini AI is analyzing…');

    // Save to query history
    try {
      const hist = JSON.parse(localStorage.getItem('tp_query_history') || '[]');
      hist.unshift({ id: Date.now(), stock: extractTicker(trimmed) || 'General', time: 'Just now', summary: trimmed });
      localStorage.setItem('tp_query_history', JSON.stringify(hist.slice(0, 20)));
    } catch {}

    try {
      // Step 1: call backend (which uses Gemini API key)
      setTypingMsg('Calling Gemini API…');
      const data = await callBackend(trimmed);

      // Step 2: optionally fetch live stock card
      let stockCard = null;
      if (data.stock) {
        setTypingMsg('Fetching live price…');
        try { stockCard = await fetchStockQuote(data.stock); }
        catch { stockCard = getMockQuote(data.stock); }
      }

      setIsTyping(false);
      setMessages(prev => [...prev, {
        id: Date.now() + 1, sender: 'ai',
        text: data.text,
        stockCard,
        time,
        model:   data.model   || 'gemini',
        powered: data.powered || 'Gemini AI',
      }]);

    } catch (err) {
      setIsTyping(false);
      const errText = err.message?.includes('504') || err.message?.includes('timeout')
        ? '⚠️ Request timed out. The backend may be starting up — please try again in a moment.'
        : `⚠️ Could not reach the AI backend. Please ensure the FastAPI server is running:\n\`python -m uvicorn main:app --reload\`\n\nError: ${err.message}`;

      setMessages(prev => [...prev, {
        id: Date.now() + 1, sender: 'ai', text: errText, time,
        powered: 'Error', model: null,
      }]);
    }
  };

  const clearChat = () => {
    setMessages(INIT_MESSAGES);
    localStorage.removeItem(HISTORY_KEY);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      style={{ display: 'flex', gap: '20px', height: 'calc(100vh - 140px)' }}>

      {/* ── Main Chat Panel ─────────────────────────────────────────────── */}
      <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

        {/* Header */}
        <div style={{
          padding: '16px 20px', borderBottom: '1px solid var(--glass-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: 42, height: 42, borderRadius: '12px', flexShrink: 0,
              background: 'linear-gradient(135deg, #4285F4, #9B51E0)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 20px rgba(139,92,246,0.35)',
            }}>
              <Sparkles size={22} color="#fff" />
            </div>
            <div>
              <div style={{ fontWeight: '700', fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                FinAI Research Assistant
                <span style={{
                  fontSize: '10px', padding: '2px 7px', borderRadius: '6px',
                  background: 'linear-gradient(90deg, rgba(66,133,244,0.2), rgba(155,81,224,0.2))',
                  color: '#A78BFA', border: '1px solid rgba(155,81,224,0.3)', fontWeight: '700',
                }}>
                  GEMINI POWERED
                </span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ width: 7, height: 7, background: 'var(--status-positive)', borderRadius: '50%', display: 'inline-block' }} className="animate-pulse-dot" />
                Google Gemini AI · Yahoo Finance · NSE/BSE Data
              </div>
            </div>
          </div>
          <button className="btn-ghost" onClick={clearChat} id="clear-chat-btn"
            style={{ padding: '6px 12px', fontSize: '12px' }}>
            <RotateCcw size={13} /> Clear
          </button>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <AnimatePresence initial={false}>
            {messages.map(msg => <Message key={msg.id} msg={msg} />)}
          </AnimatePresence>

          {/* Typing indicator */}
          {isTyping && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              style={{ display: 'flex', gap: '10px', alignSelf: 'flex-start' }}>
              <div style={{
                width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
                background: 'linear-gradient(135deg, #4285F4, #9B51E0)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Sparkles size={16} color="#fff" />
              </div>
              <div style={{
                padding: '12px 18px', borderRadius: '4px 18px 18px 18px',
                background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)',
                display: 'flex', gap: '6px', alignItems: 'center',
              }}>
                {[0, 0.15, 0.3].map((d, i) => (
                  <motion.div key={i}
                    animate={{ y: [0, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 0.6, delay: d }}
                    style={{ width: 6, height: 6, background: '#A78BFA', borderRadius: '50%' }}
                  />
                ))}
                <span style={{ fontSize: '12px', color: '#A78BFA', marginLeft: '6px' }}>{typingMsg}</span>
              </div>
            </motion.div>
          )}
          <div ref={endRef} />
        </div>

        {/* Quick suggestions */}
        <div style={{ padding: '10px 20px 0', display: 'flex', gap: '6px', overflowX: 'auto', flexShrink: 0 }}>
          {QUICK_QUERIES.map((q, i) => (
            <button key={i} onClick={() => handleSend(q)} disabled={isTyping} style={{
              whiteSpace: 'nowrap', padding: '5px 12px', cursor: 'pointer',
              background: 'rgba(139,92,246,0.06)', border: '1px solid rgba(139,92,246,0.2)',
              borderRadius: '20px', color: '#A78BFA', fontSize: '11px', transition: 'all 0.2s',
              opacity: isTyping ? 0.5 : 1,
            }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(139,92,246,0.15)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(139,92,246,0.06)'}
            >{q}</button>
          ))}
        </div>

        {/* Input bar */}
        <div style={{ padding: '12px 20px 16px', display: 'flex', gap: '10px', alignItems: 'center' }}>
          <input
            id="ai-chat-input"
            type="text" value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Ask about RELIANCE, TCS, NIFTY, portfolio advice…"
            disabled={isTyping}
            className="form-input"
            style={{ flex: 1, borderRadius: '24px', padding: '14px 20px', fontSize: '14px' }}
          />
          <button
            id="send-btn"
            onClick={() => handleSend()}
            disabled={isTyping || !input.trim()}
            style={{
              width: 48, height: 48, borderRadius: '50%', flexShrink: 0,
              background: isTyping
                ? 'rgba(139,92,246,0.3)'
                : 'linear-gradient(135deg, #4285F4, #9B51E0)',
              border: 'none', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: isTyping ? 'not-allowed' : 'pointer',
              boxShadow: '0 0 16px rgba(139,92,246,0.4)',
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => !isTyping && (e.currentTarget.style.transform = 'scale(1.08)')}
            onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <Send size={18} style={{ marginLeft: 2 }} />
          </button>
        </div>
      </div>

      {/* ── Right Sidebar ───────────────────────────────────────────────── */}
      <div style={{ width: '260px', display: 'flex', flexDirection: 'column', gap: '14px', flexShrink: 0 }}>
        <AgentStatusPanel />
        <ApiFlowPanel />

        {/* Quick actions panel */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }} className="glass-panel" style={{ padding: '18px' }}>
          <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Bookmark size={12} /> Analysis Topics
          </div>
          {[
            '📊 Price & Volume',
            '📈 Fundamentals (P/E, EPS)',
            '📰 News Sentiment (VADER)',
            '🏦 Debt/Equity Analysis',
            '💰 Dividend & Yield',
            '🔀 Stock Comparison',
          ].map((topic, i) => (
            <div key={i} style={{
              padding: '6px 4px', fontSize: '12px', color: 'var(--text-secondary)',
              borderBottom: i < 5 ? '1px solid rgba(255,255,255,0.04)' : 'none',
            }}>{topic}</div>
          ))}
        </motion.div>
      </div>

    </motion.div>
  );
}

export default Assistant;
