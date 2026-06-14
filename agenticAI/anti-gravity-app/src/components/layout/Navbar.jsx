import React, { useMemo, useState, useEffect } from 'react';
import { Activity, UserCircle, Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import StockSearch from '../StockSearch';
import { getIndices, fetchLiveIndices } from '../../services/stockApi';

function isMarketOpen() {
  const now = new Date();
  // Convert to IST (UTC+5:30)
  const ist = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
  const day = ist.getUTCDay(); // 0=Sun, 6=Sat
  const hour = ist.getUTCHours();
  const min = ist.getUTCMinutes();
  const totalMin = hour * 60 + min;
  if (day === 0 || day === 6) return false;
  return totalMin >= 555 && totalMin <= 930; // 9:15 AM – 3:30 PM IST
}

function TickerItem({ label, value, change }) {
  const isPos = change >= 0;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontSize: '13px' }}>
      <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{label}</span>
      <span className="financial-number" style={{ color: 'var(--text-primary)' }}>
        {value.toLocaleString('en-IN')}
      </span>
      <span style={{ color: isPos ? 'var(--status-positive)' : 'var(--status-negative)', fontFamily: 'var(--font-mono)' }}>
        {isPos ? '+' : ''}{change.toFixed(2)}%
      </span>
      <span style={{ color: 'var(--glass-border)', margin: '0 8px' }}>|</span>
    </span>
  );
}

function Navbar() {
  const navigate = useNavigate();
  const [liveIndices, setLiveIndices] = useState(getIndices());
  const open = useMemo(() => isMarketOpen(), []);

  const profileName = (() => {
    try { return JSON.parse(localStorage.getItem('tp_profile') || '{}').name || 'Investor'; }
    catch { return 'Investor'; }
  })();
  const initials = profileName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  useEffect(() => {
    fetchLiveIndices()
      .then(data => setLiveIndices(data))
      .catch(() => {});
  }, []);

  // Duplicate for seamless scroll
  const tickerItems = [...liveIndices, ...liveIndices];

  return (
    <div>
      <header
        className="glass-panel"
        style={{
          margin: '16px 24px 0 24px',
          padding: '14px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 20,
          borderBottomLeftRadius: 0,
          borderBottomRightRadius: 0,
          borderBottom: 'none',
        }}
      >
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '38px', height: '38px', borderRadius: '10px',
            background: 'linear-gradient(135deg, var(--accent-neon-blue), var(--accent-electric-teal))',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            boxShadow: '0 0 12px rgba(59,130,246,0.4)',
          }}>
            <span style={{ fontWeight: '800', color: '#fff', fontSize: '16px', fontFamily: 'var(--font-heading)' }}>TP</span>
          </div>
          <h1 className="text-gradient" style={{ fontSize: '20px', margin: 0 }}>Trade Predictor</h1>
        </div>

        {/* Center — Market Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }} className="hide-mobile">
          <span
            className="animate-pulse-dot"
            style={{
              width: 8, height: 8, borderRadius: '50%',
              background: open ? 'var(--status-positive)' : 'var(--status-negative)',
              display: 'inline-block',
            }}
          />
          <Activity size={16} style={{ color: open ? 'var(--status-positive)' : 'var(--status-negative)' }} />
          <span style={{ fontSize: '13px', fontWeight: '600', color: open ? 'var(--status-positive)' : 'var(--status-negative)' }}>
            NSE {open ? 'Market Open' : 'Market Closed'}
          </span>
        </div>

        {/* Right */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <StockSearch />
          <button
            style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', position: 'relative' }}
            title="Alerts"
          >
            <Bell size={22} />
            <span style={{
              position: 'absolute', top: 0, right: 0,
              width: 8, height: 8, borderRadius: '50%',
              background: 'var(--status-positive)',
              border: '2px solid var(--bg-space-black)',
            }} />
          </button>
          <button
            onClick={() => navigate('/profile')}
            title="My Profile"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <div style={{
              width: 34, height: 34, borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--accent-neon-blue), var(--accent-electric-teal))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '13px', fontWeight: '800', color: '#fff',
              fontFamily: 'var(--font-heading)',
              boxShadow: '0 0 10px rgba(59,130,246,0.3)',
            }}>
              {initials}
            </div>
            <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-secondary)' }} className="hide-mobile">
              {profileName.split(' ')[0]}
            </span>
          </button>
        </div>
      </header>

      {/* Ticker Bar */}
      <div
        className="ticker-bar"
        style={{
          margin: '0 24px',
          background: 'rgba(5,7,13,0.8)',
          borderLeft: '1px solid var(--glass-border)',
          borderRight: '1px solid var(--glass-border)',
          borderBottom: '1px solid var(--glass-border)',
          borderBottomLeftRadius: 0,
          borderBottomRightRadius: 0,
        }}
      >
        <div className="ticker-track" style={{ paddingLeft: '24px' }}>
          {tickerItems.map((idx, i) => (
            <TickerItem key={i} label={idx.label} value={idx.value} change={idx.change} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default Navbar;
