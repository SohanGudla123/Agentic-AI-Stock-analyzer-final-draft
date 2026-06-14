import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, TrendingUp, X } from 'lucide-react';
import { POPULAR_STOCKS, getMockQuote } from '../services/stockApi';

const STOCK_META = {
  'RELIANCE.NS':  'Reliance Industries',
  'TCS.NS':       'Tata Consultancy Services',
  'INFY.NS':      'Infosys Ltd.',
  'HDFCBANK.NS':  'HDFC Bank',
  'WIPRO.NS':     'Wipro Ltd.',
  'TATASTEEL.NS': 'Tata Steel',
  'ITC.NS':       'ITC Ltd.',
  'BAJFINANCE.NS':'Bajaj Finance',
  'SBIN.NS':      'State Bank of India',
  'MARUTI.NS':    'Maruti Suzuki',
  'ASIANPAINT.NS':'Asian Paints',
  'HCLTECH.NS':   'HCL Technologies',
};

function StockSearch({ onNavigate }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!query.trim()) {
      setSuggestions(focused ? POPULAR_STOCKS.slice(0, 6) : []);
      return;
    }
    const q = query.toUpperCase();
    const matches = Object.entries(STOCK_META)
      .filter(([sym, name]) => sym.includes(q) || name.toUpperCase().includes(q))
      .map(([sym]) => sym)
      .slice(0, 6);
    setSuggestions(matches);
  }, [query, focused]);

  useEffect(() => {
    const handler = (e) => {
      if (!dropdownRef.current?.contains(e.target) && !inputRef.current?.contains(e.target)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSelect = (symbol) => {
    setQuery('');
    setFocused(false);
    if (onNavigate) onNavigate(symbol);
    else navigate(`/analyzer/${encodeURIComponent(symbol)}`);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && suggestions.length > 0) handleSelect(suggestions[0]);
    if (e.key === 'Escape') { setFocused(false); setQuery(''); }
  };

  const showDropdown = focused && suggestions.length > 0;

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: '8px',
          background: 'rgba(255,255,255,0.05)',
          border: `1px solid ${focused ? 'var(--accent-neon-blue)' : 'var(--glass-border)'}`,
          borderRadius: '20px',
          padding: '8px 16px 8px 14px',
          transition: 'all 0.2s',
          boxShadow: focused ? '0 0 0 3px rgba(59,130,246,0.15)' : 'none',
          width: '260px',
        }}
      >
        <Search size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search stocks..."
          style={{
            background: 'transparent', border: 'none', outline: 'none',
            color: 'var(--text-primary)', fontFamily: 'var(--font-sans)',
            fontSize: '14px', flex: 1, minWidth: 0,
          }}
        />
        {query && (
          <button
            onClick={() => { setQuery(''); inputRef.current?.focus(); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, display: 'flex' }}
          >
            <X size={14} />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          className="glass-panel"
          style={{
            position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0,
            zIndex: 100, padding: '8px', display: 'flex', flexDirection: 'column', gap: '2px',
            animation: 'slide-in-up 0.15s ease',
          }}
        >
          {!query && (
            <div style={{ padding: '4px 10px 8px', fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Popular
            </div>
          )}
          {suggestions.map((sym) => {
            const quote = getMockQuote(sym);
            const change = ((quote.price - quote.previousClose) / quote.previousClose * 100).toFixed(2);
            const isPos = change >= 0;
            return (
              <button
                key={sym}
                onClick={() => handleSelect(sym)}
                style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '10px 12px', borderRadius: '10px', border: 'none',
                  background: 'transparent', cursor: 'pointer', textAlign: 'left',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.1)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: 8,
                    background: 'rgba(59,130,246,0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <TrendingUp size={14} color="var(--accent-neon-blue)" />
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-primary)' }}>
                      {sym.replace('.NS', '')}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {STOCK_META[sym] || sym}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="financial-number" style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)' }}>
                    ₹{quote.price.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '11px', color: isPos ? 'var(--status-positive)' : 'var(--status-negative)' }}>
                    {isPos ? '+' : ''}{change}%
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default StockSearch;
