import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import {
  User, Edit3, TrendingUp, TrendingDown, Star, Briefcase, Bell,
  Shield, Award, Target, Clock, Activity, CheckCircle, Zap,
  BarChart2, BookOpen, Settings, Camera, Save, X, Eye,
  LogOut, ChevronRight
} from 'lucide-react';
import { getMockQuote, getGainersLosers } from '../services/stockApi';
import { useNavigate } from 'react-router-dom';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler);

// ─── Static profile data (would come from auth in production) ─────────────────
const DEFAULT_PROFILE = {
  name: 'Sohan Gudla',
  username: '@sohan.investor',
  email: 'sohan@tradepedictor.in',
  bio: 'Equity investor | NIFTY 50 enthusiast | Long-term value investing believer. 3+ years in Indian markets.',
  location: 'Hyderabad, India',
  joinedDate: 'January 2023',
  avatar: null,
  riskProfile: 'Moderate',
  preferredSectors: ['Technology', 'Financial Services', 'Energy'],
};

const ACHIEVEMENTS = [
  { id: 1, icon: '🚀', label: 'First Trade',     desc: 'Executed your first trade',          unlocked: true  },
  { id: 2, icon: '📊', label: 'Chart Master',    desc: 'Used all 3 chart indicators',         unlocked: true  },
  { id: 3, icon: '🎯', label: 'Target Achieved', desc: 'Portfolio hit 15% return',            unlocked: true  },
  { id: 4, icon: '🦁', label: 'Bull Rider',      desc: 'Held through 10% drawdown',           unlocked: true  },
  { id: 5, icon: '📰', label: 'News Hound',      desc: 'Read 50+ market articles',            unlocked: false },
  { id: 6, icon: '💎', label: 'Diamond Hands',   desc: 'Hold a stock for 1 year',             unlocked: false },
];

const ACTIVITY = [
  { id: 1, type: 'buy',     stock: 'RELIANCE.NS', price: 2750,   qty: 10, time: '2 days ago',    change: +200.45 },
  { id: 2, type: 'analyze', stock: 'TCS.NS',      price: 4120.80,qty: 0,  time: '3 days ago',    change: 0 },
  { id: 3, type: 'sell',    stock: 'WIPRO.NS',    price: 482,    qty: 25, time: '1 week ago',    change: +1450 },
  { id: 4, type: 'buy',     stock: 'INFY.NS',     price: 1640,   qty: 20, time: '2 weeks ago',   change: +801 },
  { id: 5, type: 'analyze', stock: 'HDFCBANK.NS', price: 1750.25,qty: 0,  time: '2 weeks ago',   change: 0 },
];

const WATCHLIST = ['RELIANCE.NS', 'TCS.NS', 'BAJFINANCE.NS', 'SBIN.NS'];

// ─── Performance chart (mock monthly portfolio) ───────────────────────────────
const PERF_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const PERF_VALUES = [195000, 208000, 218000, 212000, 228000, 241680];
const BENCH_VALUES = [195000, 200000, 207000, 203000, 215000, 221000];

const perfChartData = {
  labels: PERF_LABELS,
  datasets: [
    {
      label: 'My Portfolio',
      data: PERF_VALUES,
      borderColor: '#3B82F6',
      backgroundColor: 'rgba(59,130,246,0.12)',
      fill: true, tension: 0.4, borderWidth: 2.5, pointRadius: 4,
      pointBackgroundColor: '#3B82F6',
    },
    {
      label: 'NIFTY 50 (Benchmark)',
      data: BENCH_VALUES,
      borderColor: 'rgba(45,212,191,0.7)',
      borderDash: [5, 4],
      fill: false, tension: 0.4, borderWidth: 1.5, pointRadius: 0,
    },
  ],
};

const perfChartOpts = {
  responsive: true, maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { position: 'top', labels: { color: '#9CA3AF', font: { size: 12 }, boxWidth: 12 } },
    tooltip: {
      backgroundColor: 'rgba(11,15,26,0.97)',
      titleColor: '#fff', bodyColor: '#9CA3AF',
      borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 10,
      callbacks: { label: ctx => ` ₹${ctx.parsed.y.toLocaleString('en-IN')}` },
    },
  },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11 } } },
    y: {
      grid: { color: 'rgba(255,255,255,0.04)' },
      ticks: { color: '#6B7280', font: { size: 11, family: 'JetBrains Mono' }, callback: v => '₹' + (v / 1000).toFixed(0) + 'K' },
    },
  },
};

const allocData = {
  labels: ['Technology', 'Financial Services', 'Energy', 'Materials'],
  datasets: [{
    data: [40, 30, 20, 10],
    backgroundColor: ['#3B82F6', '#2DD4BF', '#8B5CF6', '#F59E0B'],
    borderWidth: 0, hoverOffset: 6,
  }],
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, color = 'var(--accent-neon-blue)', delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="glass-panel"
      style={{ padding: '20px', flex: 1, minWidth: '160px' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
        <div style={{ width: 36, height: 36, borderRadius: '10px', background: `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {React.cloneElement(icon, { size: 18, color })}
        </div>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
      </div>
      <div className="financial-number" style={{ fontSize: '24px', fontWeight: '800', color }}>{value}</div>
      {sub && <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{sub}</div>}
    </motion.div>
  );
}

// ─── Activity Row ─────────────────────────────────────────────────────────────
function ActivityRow({ item }) {
  const isBuy  = item.type === 'buy';
  const isSell = item.type === 'sell';
  const typeColor = isBuy ? 'var(--status-positive)' : isSell ? 'var(--status-negative)' : 'var(--accent-neon-blue)';
  const typeLabel = isBuy ? 'BUY' : isSell ? 'SELL' : 'ANALYZED';
  const typeBg    = isBuy ? 'rgba(34,197,94,0.12)' : isSell ? 'rgba(239,68,68,0.12)' : 'rgba(59,130,246,0.12)';
  const icon      = isBuy ? <TrendingUp size={14} /> : isSell ? <TrendingDown size={14} /> : <Eye size={14} />;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '14px',
      padding: '12px 0', borderBottom: '1px solid var(--glass-border)',
    }}>
      <div style={{ width: 36, height: 36, borderRadius: '10px', background: typeBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: typeColor }}>
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '3px' }}>
          <span style={{ fontWeight: '700', fontSize: '14px' }}>{item.stock.replace('.NS', '')}</span>
          <span style={{ background: typeBg, color: typeColor, borderRadius: '6px', padding: '2px 7px', fontSize: '10px', fontWeight: '800', letterSpacing: '0.06em' }}>{typeLabel}</span>
          {item.qty > 0 && <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.qty} shares</span>}
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
          <Clock size={11} /> {item.time}
          {item.price > 0 && <span style={{ marginLeft: '6px' }}>@ ₹{item.price.toLocaleString('en-IN')}</span>}
        </div>
      </div>
      {item.change !== 0 && (
        <div style={{ textAlign: 'right', flexShrink: 0 }}>
          <div className="financial-number" style={{ fontSize: '14px', fontWeight: '700', color: item.change >= 0 ? 'var(--status-positive)' : 'var(--status-negative)' }}>
            {item.change >= 0 ? '+' : ''}₹{Math.abs(item.change).toFixed(0)}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>P&L</div>
        </div>
      )}
    </div>
  );
}

// ─── Watchlist Preview ────────────────────────────────────────────────────────
function WatchlistPreview({ stocks, navigate }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
      {stocks.map((sym, i) => {
        const q = getMockQuote(sym);
        const chg = ((q.price - q.previousClose) / q.previousClose * 100).toFixed(2);
        const isPos = chg >= 0;
        return (
          <div
            key={sym}
            onClick={() => navigate(`/analyzer/${sym}`)}
            style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '12px 0', borderBottom: i < stocks.length - 1 ? '1px solid var(--glass-border)' : 'none',
              cursor: 'pointer', transition: 'opacity 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.opacity = '0.75'}
            onMouseLeave={e => e.currentTarget.style.opacity = '1'}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: 32, height: 32, borderRadius: '8px', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Star size={14} color="var(--accent-gold)" fill="var(--accent-gold)" />
              </div>
              <div>
                <div style={{ fontWeight: '700', fontSize: '14px' }}>{sym.replace('.NS', '')}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{q.sector}</div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="financial-number" style={{ fontSize: '14px', fontWeight: '700' }}>₹{q.price.toLocaleString('en-IN')}</div>
              <div style={{ fontSize: '12px', color: isPos ? 'var(--status-positive)' : 'var(--status-negative)' }}>
                {isPos ? '+' : ''}{chg}%
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────
function EditModal({ profile, onSave, onClose }) {
  const [form, setForm] = useState({ ...profile });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1000,
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
        backdropFilter: 'blur(6px)',
      }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.92, opacity: 0 }}
        className="glass-panel"
        style={{ width: '100%', maxWidth: '500px', padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: '20px', fontWeight: '700' }}>Edit Profile</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
            <X size={20} />
          </button>
        </div>
        {[
          { key: 'name',     label: 'Full Name',  type: 'text' },
          { key: 'username', label: 'Username',   type: 'text' },
          { key: 'email',    label: 'Email',      type: 'email' },
          { key: 'location', label: 'Location',   type: 'text' },
        ].map(f => (
          <div key={f.key} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{f.label}</label>
            <input
              className="form-input" type={f.type} value={form[f.key] || ''}
              onChange={e => set(f.key, e.target.value)}
            />
          </div>
        ))}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Bio</label>
          <textarea
            className="form-input" value={form.bio || ''} onChange={e => set('bio', e.target.value)}
            rows={3} style={{ resize: 'vertical', fontFamily: 'var(--font-sans)' }}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Risk Profile</label>
          <select className="form-input" value={form.riskProfile || 'Moderate'} onChange={e => set('riskProfile', e.target.value)}>
            {['Conservative', 'Moderate', 'Aggressive', 'Very Aggressive'].map(r => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', paddingTop: '4px' }}>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={() => { onSave(form); onClose(); }}>
            <Save size={15} /> Save Changes
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Profile Page ────────────────────────────────────────────────────────
function Profile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tp_profile') || 'null') || DEFAULT_PROFILE; }
    catch { return DEFAULT_PROFILE; }
  });
  const [editing, setEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const saveProfile = (updated) => {
    setProfile(updated);
    localStorage.setItem('tp_profile', JSON.stringify(updated));
  };

  const initials = profile.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  const riskColor = {
    Conservative: '#2DD4BF', Moderate: '#3B82F6', Aggressive: '#F59E0B', 'Very Aggressive': '#EF4444',
  }[profile.riskProfile] || '#3B82F6';

  const TABS = [
    { id: 'overview',  label: '📊 Overview' },
    { id: 'activity',  label: '⚡ Activity' },
    { id: 'watchlist', label: '⭐ Watchlist' },
    { id: 'achievements', label: '🏆 Achievements' },
    { id: 'settings',  label: '⚙️ Settings' },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1100px', margin: '0 auto', width: '100%' }}>

      {/* ── Hero / Profile Card ──────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
        className="glass-panel"
        style={{ padding: '0', overflow: 'hidden' }}
      >
        {/* Banner */}
        <div style={{
          height: '120px',
          background: 'linear-gradient(135deg, rgba(59,130,246,0.4) 0%, rgba(139,92,246,0.4) 50%, rgba(45,212,191,0.3) 100%)',
          position: 'relative',
        }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(45deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 20px)' }} />
        </div>

        <div style={{ padding: '0 28px 28px' }}>
          {/* Avatar row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '-44px', marginBottom: '20px', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div style={{
                width: 88, height: 88, borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--accent-neon-blue), var(--accent-electric-teal))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '4px solid var(--bg-space-black)',
                fontSize: '32px', fontWeight: '800', color: '#fff',
                fontFamily: 'var(--font-heading)',
                boxShadow: '0 0 20px rgba(59,130,246,0.5)',
              }}>
                {initials}
              </div>
              <button
                onClick={() => setEditing(true)}
                style={{
                  position: 'absolute', bottom: 2, right: 2,
                  width: 26, height: 26, borderRadius: '50%',
                  background: 'var(--accent-neon-blue)', border: '2px solid var(--bg-space-black)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: '#fff',
                }}
              >
                <Camera size={12} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '48px' }}>
              <button className="btn-ghost" onClick={() => setEditing(true)}>
                <Edit3 size={14} /> Edit Profile
              </button>
              <button className="btn-primary" onClick={() => navigate('/portfolio')}>
                <Briefcase size={14} /> View Portfolio
              </button>
            </div>
          </div>

          {/* Info */}
          <div style={{ display: 'flex', gap: '32px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <h2 style={{ fontSize: '24px', fontWeight: '800', margin: '0 0 4px' }}>{profile.name}</h2>
              <div style={{ fontSize: '14px', color: 'var(--accent-electric-teal)', marginBottom: '8px' }}>{profile.username}</div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.6', marginBottom: '12px', maxWidth: '520px' }}>{profile.bio}</p>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  📍 {profile.location}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  📅 Joined {profile.joinedDate}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  ✉️ {profile.email}
                </span>
              </div>
            </div>

            {/* Risk profile + sectors */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: '200px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Risk Profile</div>
                <span style={{ background: `${riskColor}22`, color: riskColor, border: `1px solid ${riskColor}44`, borderRadius: '20px', padding: '5px 14px', fontSize: '13px', fontWeight: '700' }}>
                  <Shield size={12} style={{ display: 'inline', marginRight: 5 }} />{profile.riskProfile}
                </span>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Preferred Sectors</div>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {(profile.preferredSectors || []).map(s => (
                    <span key={s} className="badge badge-blue" style={{ fontSize: '11px' }}>{s}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* ── Quick Stats ──────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <StatCard icon={<Briefcase />} label="Portfolio Value"   value="₹2,41,680"  sub="+₹46,680 since start"     color="var(--accent-neon-blue)"     delay={0.05} />
        <StatCard icon={<TrendingUp />} label="Total Return"    value="+23.9%"      sub="vs NIFTY +13.4%"           color="var(--status-positive)"      delay={0.1} />
        <StatCard icon={<Target />}    label="Win Rate"         value="68%"         sub="17/25 positions profitable" color="var(--accent-electric-teal)"  delay={0.15} />
        <StatCard icon={<Zap />}       label="Streak"           value="8 days"      sub="Active trading streak"     color="var(--accent-gold)"          delay={0.2} />
        <StatCard icon={<BookOpen />}  label="Stocks Analyzed"  value="47"          sub="Using AI Analyzer"         color="var(--accent-purple)"        delay={0.25} />
      </div>

      {/* ── Tab Nav ──────────────────────────────────────────────────────── */}
      <div className="tab-bar" style={{ alignSelf: 'flex-start' }}>
        {TABS.map(t => (
          <button key={t.id} className={`tab-btn ${activeTab === t.id ? 'active' : ''}`} onClick={() => setActiveTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Overview Tab ─────────────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <motion.div key="overview" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
        >
          {/* Performance Chart */}
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <h3 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={18} className="text-gradient" /> Portfolio Performance
              </h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <span className="badge badge-positive">+23.9% YTD</span>
                <span className="badge badge-blue">vs NIFTY +13.4%</span>
              </div>
            </div>
            <div style={{ height: '260px' }}>
              <Line data={perfChartData} options={perfChartOpts} />
            </div>
          </div>

          {/* Allocation + Recent Activity */}
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            <div className="glass-panel" style={{ flex: 1, minWidth: '240px', padding: '24px' }}>
              <h3 style={{ fontSize: '15px', marginBottom: '16px' }}>Sector Allocation</h3>
              <div style={{ height: '200px' }}>
                <Doughnut data={allocData} options={{ responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom', labels: { color: '#9CA3AF', font: { size: 11 }, boxWidth: 10, padding: 10 } }, tooltip: { backgroundColor: 'rgba(11,15,26,0.97)', titleColor: '#fff', bodyColor: '#9CA3AF', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1 } } }} />
              </div>
            </div>

            <div className="glass-panel" style={{ flex: 2, minWidth: '280px', padding: '24px' }}>
              <h3 style={{ fontSize: '15px', marginBottom: '0' }}>Recent Activity</h3>
              {ACTIVITY.slice(0, 4).map(item => <ActivityRow key={item.id} item={item} />)}
            </div>
          </div>
        </motion.div>
      )}

      {/* ── Activity Tab ─────────────────────────────────────────────────── */}
      {activeTab === 'activity' && (
        <motion.div key="activity" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="glass-panel" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '4px' }}>Transaction History</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '16px' }}>All your trades and analyses</p>
            {ACTIVITY.map(item => <ActivityRow key={item.id} item={item} />)}
          </div>
        </motion.div>
      )}

      {/* ── Watchlist Tab ─────────────────────────────────────────────────── */}
      {activeTab === 'watchlist' && (
        <motion.div key="watchlist" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="glass-panel" style={{ padding: '24px', maxWidth: '600px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px' }}>My Watchlist</h3>
              <span className="badge badge-blue">{WATCHLIST.length} stocks</span>
            </div>
            <WatchlistPreview stocks={WATCHLIST} navigate={navigate} />
          </div>
        </motion.div>
      )}

      {/* ── Achievements Tab ──────────────────────────────────────────────── */}
      {activeTab === 'achievements' && (
        <motion.div key="achievements" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
            {ACHIEVEMENTS.map((ach, i) => (
              <motion.div
                key={ach.id}
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.06 }}
                className="glass-panel"
                style={{
                  padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px',
                  opacity: ach.unlocked ? 1 : 0.45,
                  border: ach.unlocked ? '1px solid rgba(59,130,246,0.25)' : '1px solid var(--glass-border)',
                  position: 'relative', overflow: 'hidden',
                }}
              >
                {ach.unlocked && (
                  <div style={{ position: 'absolute', top: 12, right: 12 }}>
                    <CheckCircle size={16} color="var(--status-positive)" />
                  </div>
                )}
                <div style={{ fontSize: '36px', lineHeight: 1 }}>{ach.icon}</div>
                <div>
                  <div style={{ fontWeight: '700', fontSize: '15px', marginBottom: '4px' }}>{ach.label}</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{ach.desc}</div>
                </div>
                {ach.unlocked
                  ? <span className="badge badge-positive" style={{ alignSelf: 'flex-start' }}>Unlocked</span>
                  : <span className="badge badge-neutral" style={{ alignSelf: 'flex-start' }}>Locked</span>
                }
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* ── Settings Tab ──────────────────────────────────────────────────── */}
      {activeTab === 'settings' && (
        <motion.div key="settings" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '640px' }}
        >
          {[
            { icon: <Bell size={18} />, label: 'Price Alerts', desc: 'Notify when stock crosses target price', badge: '3 active', color: 'var(--accent-gold)' },
            { icon: <Shield size={18} />, label: 'Privacy & Security', desc: 'Manage account security settings', color: 'var(--accent-electric-teal)' },
            { icon: <BarChart2 size={18} />, label: 'Default Chart View', desc: 'Set preferred chart type and indicators', color: 'var(--accent-neon-blue)' },
            { icon: <Award size={18} />, label: 'Notifications', desc: 'Configure push and email preferences', color: 'var(--accent-purple)' },
          ].map(item => (
            <div
              key={item.label}
              className="glass-panel"
              style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '16px', cursor: 'pointer', transition: 'border-color 0.2s' }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(59,130,246,0.3)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--glass-border)'}
            >
              <div style={{ width: 40, height: 40, borderRadius: '10px', background: `${item.color}1a`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: item.color, flexShrink: 0 }}>
                {item.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '600', fontSize: '14px', marginBottom: '3px' }}>{item.label}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{item.desc}</div>
              </div>
              {item.badge && <span className="badge badge-gold">{item.badge}</span>}
              <ChevronRight size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            </div>
          ))}

          {/* Danger Zone */}
          <div className="glass-panel" style={{ padding: '20px', borderColor: 'rgba(239,68,68,0.2)', marginTop: '8px' }}>
            <h4 style={{ fontSize: '14px', color: 'var(--status-negative)', marginBottom: '12px' }}>Danger Zone</h4>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button className="btn-ghost" style={{ color: 'var(--status-negative)', borderColor: 'rgba(239,68,68,0.3)' }}>
                <LogOut size={14} /> Sign Out
              </button>
              <button
                className="btn-ghost"
                style={{ color: 'var(--status-negative)', borderColor: 'rgba(239,68,68,0.3)' }}
                onClick={() => { localStorage.removeItem('tp_profile'); setProfile(DEFAULT_PROFILE); }}
              >
                <X size={14} /> Reset Profile
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* ── Edit Modal ────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {editing && <EditModal profile={profile} onSave={saveProfile} onClose={() => setEditing(false)} />}
      </AnimatePresence>

    </motion.div>
  );
}

export default Profile;
