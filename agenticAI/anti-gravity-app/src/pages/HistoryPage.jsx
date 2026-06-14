import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { History, Search, ArrowRight, Trash2, Filter, Clock } from 'lucide-react';

const DEFAULT_QUERIES = [
  { id: 1, stock: 'RELIANCE.NS', time: '10 mins ago', summary: 'Reliance Industries showing positive momentum with a 1.25% gain today. Volume is higher than average suggesting institutional interest.' },
  { id: 2, stock: 'TCS.NS',      time: '1 hour ago',  summary: 'TCS is currently down 0.45%. Technical indicators suggest sideways movement. RSI at 48, Bollinger Bands are narrowing.' },
  { id: 3, stock: 'INFY.NS',     time: '3 hours ago', summary: 'Infosys bounced 2.10% from support at ₹1,645. Next resistance at ₹1,720. Bullish MACD crossover forming.' },
  { id: 4, stock: 'NIFTY 50',    time: 'Yesterday',   summary: 'NIFTY 50 closed at 22,450 (+0.85%), driven by banking and IT sectors. FII bought ₹2,340 Cr net.' },
];

const HISTORY_KEY = 'tp_query_history';

function HistoryPage() {
  const [queries, setQueries] = useState([]);
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      setQueries(saved.length > 0 ? saved : DEFAULT_QUERIES);
    } catch {
      setQueries(DEFAULT_QUERIES);
    }
  }, []);

  const clearHistory = () => {
    localStorage.removeItem(HISTORY_KEY);
    setQueries([]);
  };

  const filtered = queries.filter(q =>
    !filterText ||
    q.stock?.toLowerCase().includes(filterText.toLowerCase()) ||
    q.summary?.toLowerCase().includes(filterText.toLowerCase())
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '860px', margin: '0 auto' }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: 48, height: 48, borderRadius: '12px', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <History size={24} className="text-gradient" />
          </div>
          <div>
            <h2 style={{ fontSize: '26px', fontWeight: '700', margin: 0 }}>Query History</h2>
            <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '13px' }}>{filtered.length} entries found</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div style={{ position: 'relative' }}>
            <Filter size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              value={filterText}
              onChange={e => setFilterText(e.target.value)}
              placeholder="Filter by stock..."
              className="form-input"
              style={{ paddingLeft: '34px', width: '180px', borderRadius: '20px', fontSize: '13px' }}
            />
          </div>
          {queries.length > 0 && (
            <button className="btn-ghost" onClick={clearHistory} style={{ color: 'var(--status-negative)', borderColor: 'rgba(239,68,68,0.3)' }}>
              <Trash2 size={14} /> Clear All
            </button>
          )}
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: 72, height: 72, borderRadius: '50%', background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Search size={32} style={{ color: 'var(--text-muted)' }} />
          </div>
          <p style={{ color: 'var(--text-muted)' }}>
            {filterText ? 'No results match your filter.' : 'No history yet. Start analyzing stocks!'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filtered.map((q, i) => (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06, duration: 0.4 }}
              className="glass-panel"
              style={{ padding: '20px', display: 'flex', gap: '16px', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(59,130,246,0.3)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--glass-border)'; }}
            >
              {/* Left accent */}
              <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: 3, background: 'linear-gradient(180deg, var(--accent-neon-blue), var(--accent-electric-teal))' }} />
              <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', paddingLeft: '4px' }}>
                <div style={{ background: 'rgba(59,130,246,0.1)', padding: '12px', borderRadius: '50%', border: '1px solid rgba(59,130,246,0.2)' }}>
                  <Search size={18} color="var(--accent-neon-blue)" />
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                  <h4 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>
                    {q.stock}
                    {q.stock?.endsWith('.NS') && <span className="badge badge-blue" style={{ marginLeft: '8px', fontSize: '10px' }}>NSE</span>}
                  </h4>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} /> {q.time}
                  </span>
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: '1.6', margin: 0 }}>{q.summary}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)', flexShrink: 0 }}>
                <ArrowRight size={18} />
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default HistoryPage;
