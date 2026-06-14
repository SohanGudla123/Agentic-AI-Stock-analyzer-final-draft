import React, { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, ArcElement, CategoryScale, LinearScale,
  PointElement, LineElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { PlusCircle, Trash2, Download, TrendingUp, TrendingDown, Briefcase, Target, FileText } from 'lucide-react';
import { getMockQuote } from '../services/stockApi';

ChartJS.register(ArcElement, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const STOCK_OPTIONS = ['RELIANCE.NS','TCS.NS','INFY.NS','HDFCBANK.NS','WIPRO.NS','TATASTEEL.NS','ITC.NS','BAJFINANCE.NS'];
const COLORS = ['#3B82F6','#2DD4BF','#8B5CF6','#F59E0B','#EF4444','#22C55E','#EC4899','#06B6D4'];

const CHART_OPTS = {
  responsive: true, maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: { backgroundColor: 'rgba(11,15,26,0.97)', titleColor: '#fff', bodyColor: '#9CA3AF', borderColor: 'rgba(255,255,255,0.12)', borderWidth: 1 },
  },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11, family: 'JetBrains Mono' } } },
  },
};

function calcCAGR(invested, current, years) {
  if (invested <= 0 || years <= 0) return 0;
  return ((Math.pow(current / invested, 1 / years) - 1) * 100).toFixed(2);
}

function Portfolio() {
  const [holdings, setHoldings] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('tp_portfolio') || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {}
    return [
      { id: 1, symbol: 'RELIANCE.NS', qty: 10,  buyPrice: 2750 },
      { id: 2, symbol: 'TCS.NS',      qty: 5,   buyPrice: 3900 },
      { id: 3, symbol: 'INFY.NS',     qty: 20,  buyPrice: 1550 },
    ];
  });
  const [form, setForm] = useState({ symbol: 'HDFCBANK.NS', qty: '', buyPrice: '' });
  const [showAdd, setShowAdd] = useState(false);

  // Persist to localStorage whenever holdings change
  useEffect(() => {
    try { localStorage.setItem('tp_portfolio', JSON.stringify(holdings)); } catch {}
  }, [holdings]);

  const addHolding = () => {
    if (!form.qty || !form.buyPrice) return;
    setHoldings(prev => [...prev, { id: Date.now(), symbol: form.symbol, qty: Number(form.qty), buyPrice: Number(form.buyPrice) }]);
    setForm({ symbol: 'HDFCBANK.NS', qty: '', buyPrice: '' });
    setShowAdd(false);
  };

  const removeHolding = (id) => setHoldings(prev => prev.filter(h => h.id !== id));

  const enriched = holdings.map((h, i) => {
    const quote = getMockQuote(h.symbol);
    const currentPrice = quote.price;
    const invested = h.buyPrice * h.qty;
    const currentValue = currentPrice * h.qty;
    const pnl = currentValue - invested;
    const pnlPct = ((pnl / invested) * 100).toFixed(2);
    return { ...h, currentPrice, invested, currentValue, pnl, pnlPct, color: COLORS[i % COLORS.length], name: quote.longName };
  });

  const totalInvested = enriched.reduce((a, h) => a + h.invested, 0);
  const totalValue    = enriched.reduce((a, h) => a + h.currentValue, 0);
  const totalPnl      = totalValue - totalInvested;
  const totalPnlPct   = totalInvested > 0 ? ((totalPnl / totalInvested) * 100).toFixed(2) : '0.00';
  const isPortfolioPos = totalPnl >= 0;

  // Portfolio history (mock)
  const months = ['Jan','Feb','Mar','Apr','May','Jun'];
  const portHistory = {
    labels: months,
    datasets: [{
      label: 'Portfolio Value (₹)',
      data: months.map((_, i) => totalValue * (0.85 + i * 0.03 + Math.random() * 0.01)),
      borderColor: '#3B82F6', backgroundColor: 'rgba(59,130,246,0.08)',
      fill: true, tension: 0.4, borderWidth: 2, pointRadius: 3,
    }],
  };

  const donutData = {
    labels: enriched.map(h => h.symbol.replace('.NS', '')),
    datasets: [{ data: enriched.map(h => h.currentValue), backgroundColor: enriched.map(h => h.color), borderWidth: 0, hoverOffset: 6 }],
  };

  const donutOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { color: '#9CA3AF', font: { size: 12 }, boxWidth: 10, padding: 12 } },
      tooltip: { backgroundColor: 'rgba(11,15,26,0.97)', titleColor: '#fff', bodyColor: '#9CA3AF', borderColor: 'rgba(255,255,255,0.12)', borderWidth: 1 },
    },
    cutout: '68%',
  };

  const [isOptimizing, setIsOptimizing] = useState(false);

  const optimizePortfolio = async () => {
    setIsOptimizing(true);
    const symbols = holdings.map(h => h.symbol);
    try {
      const res = await fetch('http://localhost:8000/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symbols }),
        signal: AbortSignal.timeout(5000)
      });
      if (res.ok) {
        const { weights } = await res.json();
        // Recalculate quantities based on current total value and new weights
        const totalValue = holdings.reduce((a, h) => a + (getMockQuote(h.symbol).price * h.qty), 0);
        const newHoldings = holdings.map(h => {
          const w = weights[h.symbol] || 0;
          const targetValue = totalValue * w;
          const currentPrice = getMockQuote(h.symbol).price;
          const newQty = Math.round(targetValue / currentPrice);
          return { ...h, qty: newQty || 1 }; // keep at least 1 if they own it
        });
        setHoldings(newHoldings);
        alert("Portfolio optimized for Maximum Sharpe Ratio using Modern Portfolio Theory!");
      } else {
        alert("Optimization failed or backend not running.");
      }
    } catch (e) {
      alert("Backend not reachable. Ensure FastAPI is running on port 8000.");
    }
    setIsOptimizing(false);
  };

  const exportCSV = () => {
    const rows = [['Symbol','Qty','Buy Price','Current Price','Invested','Current Value','P&L','P&L%']];
    enriched.forEach(h => rows.push([h.symbol, h.qty, h.buyPrice, h.currentPrice.toFixed(2), h.invested.toFixed(2), h.currentValue.toFixed(2), h.pnl.toFixed(2), h.pnlPct]));
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'portfolio.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = async () => {
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF('landscape', 'mm', 'a4');

      // Header
      doc.setFillColor(11, 15, 26);
      doc.rect(0, 0, 297, 210, 'F');
      doc.setTextColor(59, 130, 246);
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text('Trade Predictor — Portfolio Report', 14, 18);
      doc.setTextColor(156, 163, 175);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}`, 14, 26);

      // Summary metrics
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(11);
      doc.text(`Total Invested: \u20B9${totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, 14, 38);
      doc.text(`Current Value: \u20B9${totalValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, 80, 38);
      doc.text(`P&L: ${isPortfolioPos ? '+' : ''}\u20B9${totalPnl.toLocaleString('en-IN', { maximumFractionDigits: 0 })} (${totalPnlPct}%)`, 170, 38);

      // Table header
      const cols = ['Symbol', 'Qty', 'Buy Price', 'LTP', 'Invested', 'Curr Value', 'P&L', 'Return %'];
      const colWidths = [30, 15, 28, 28, 32, 32, 30, 26];
      let x = 14, y = 50;
      doc.setFillColor(17, 24, 39);
      doc.rect(14, y - 5, 269, 8, 'F');
      doc.setTextColor(59, 130, 246);
      doc.setFontSize(9);
      cols.forEach((col, i) => { doc.text(col, x, y); x += colWidths[i]; });
      y += 6;

      // Table rows
      enriched.forEach((h, idx) => {
        if (idx % 2 === 0) { doc.setFillColor(17, 24, 39); doc.rect(14, y - 4, 269, 7, 'F'); }
        doc.setTextColor(255, 255, 255);
        x = 14;
        const row = [
          h.symbol.replace('.NS', ''), String(h.qty),
          `\u20B9${h.buyPrice.toLocaleString('en-IN')}`,
          `\u20B9${h.currentPrice.toFixed(2)}`,
          `\u20B9${h.invested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
          `\u20B9${h.currentValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
          `${h.pnl >= 0 ? '+' : ''}\u20B9${h.pnl.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
          `${h.pnlPct >= 0 ? '+' : ''}${h.pnlPct}%`,
        ];
        row.forEach((cell, i) => {
          if (i === 6) doc.setTextColor(h.pnl >= 0 ? 34 : 239, h.pnl >= 0 ? 197 : 68, h.pnl >= 0 ? 94 : 68);
          else if (i === 7) doc.setTextColor(h.pnlPct >= 0 ? 34 : 239, h.pnlPct >= 0 ? 197 : 68, h.pnlPct >= 0 ? 94 : 68);
          else doc.setTextColor(255, 255, 255);
          doc.text(cell, x, y);
          x += colWidths[i];
        });
        y += 8;
      });

      doc.setTextColor(107, 114, 128);
      doc.setFontSize(8);
      doc.text('Data sourced from Finnhub & Yahoo Finance. For informational purposes only. Not investment advice.', 14, 200);

      doc.save(`portfolio_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (err) {
      console.error('PDF export failed:', err);
      // Fallback to CSV
      exportCSV();
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '26px', fontWeight: '700', marginBottom: '4px' }}>My Portfolio</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Track investments, P&L, and asset allocation</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-ghost" onClick={optimizePortfolio} disabled={isOptimizing} style={{ color: 'var(--accent-electric-teal)', borderColor: 'rgba(45,212,191,0.3)' }}>
            {isOptimizing ? 'Optimizing...' : '✨ Optimize (MPT)'}
          </button>
          <button className="btn-ghost" onClick={exportPDF} id="export-pdf-btn"><FileText size={14} /> Export PDF</button>
          <button className="btn-primary" onClick={() => setShowAdd(v => !v)}>
            <PlusCircle size={16} /> Add Stock
          </button>
        </div>
      </div>

      {/* Add Form */}
      {showAdd && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="glass-panel" style={{ padding: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Stock</label>
            <select value={form.symbol} onChange={e => setForm(p => ({ ...p, symbol: e.target.value }))} className="form-input" style={{ width: '180px' }}>
              {STOCK_OPTIONS.map(s => <option key={s} value={s}>{s.replace('.NS', '')}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Quantity</label>
            <input type="number" placeholder="e.g. 10" value={form.qty} onChange={e => setForm(p => ({ ...p, qty: e.target.value }))} className="form-input" style={{ width: '120px' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Buy Price (₹)</label>
            <input type="number" placeholder="e.g. 2800" value={form.buyPrice} onChange={e => setForm(p => ({ ...p, buyPrice: e.target.value }))} className="form-input" style={{ width: '140px' }} />
          </div>
          <button className="btn-primary" onClick={addHolding}>Add</button>
          <button className="btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
        </motion.div>
      )}

      {/* Summary Cards */}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        {[
          { label: 'Total Invested', value: `₹${totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, icon: <Briefcase size={18} />, color: 'var(--accent-neon-blue)' },
          { label: 'Current Value', value: `₹${totalValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, icon: <Target size={18} />, color: 'var(--accent-electric-teal)' },
          { label: 'Total P&L', value: `${isPortfolioPos ? '+' : ''}₹${totalPnl.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, sub: `${totalPnlPct}%`, icon: isPortfolioPos ? <TrendingUp size={18} /> : <TrendingDown size={18} />, color: isPortfolioPos ? 'var(--status-positive)' : 'var(--status-negative)' },
        ].map(c => (
          <div key={c.label} className="glass-panel" style={{ flex: 1, minWidth: '180px', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: c.color, marginBottom: '10px' }}>
              {c.icon}
              <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{c.label}</span>
            </div>
            <div className="financial-number" style={{ fontSize: '26px', fontWeight: '800', color: c.color }}>{c.value}</div>
            {c.sub && <div style={{ fontSize: '13px', color: c.color, marginTop: '4px' }}>{c.sub} return</div>}
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <div className="glass-panel" style={{ flex: 2, minWidth: '300px', padding: '24px' }}>
          <h3 style={{ fontSize: '15px', marginBottom: '16px' }}>Portfolio Performance</h3>
          <div style={{ height: '220px' }}>
            <Line data={portHistory} options={CHART_OPTS} />
          </div>
        </div>
        <div className="glass-panel" style={{ flex: 1, minWidth: '220px', padding: '24px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '15px', marginBottom: '16px' }}>Asset Allocation</h3>
          <div style={{ flex: 1, minHeight: '200px' }}>
            <Doughnut data={donutData} options={donutOpts} />
          </div>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '15px', marginBottom: '16px' }}>Holdings</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 8px', fontSize: '14px' }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {['Stock', 'Qty', 'Buy Price', 'LTP', 'Invested', 'Current Value', 'P&L', 'Return'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '0 12px 8px', fontWeight: '600' }}>{h}</th>
                ))}
                <th style={{ width: 40 }} />
              </tr>
            </thead>
            <tbody>
              {enriched.map((h, i) => (
                <motion.tr
                  key={h.id}
                  initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                  style={{ background: 'rgba(255,255,255,0.02)', cursor: 'pointer' }}
                >
                  {[
                    <td key="sym" style={{ padding: '14px 12px', borderRadius: '10px 0 0 10px', borderLeft: `3px solid ${h.color}` }}>
                      <div style={{ fontWeight: '700' }}>{h.symbol.replace('.NS','')}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{h.name?.substring(0,24)}</div>
                    </td>,
                    <td key="qty" style={{ padding: '14px 12px' }} className="financial-number">{h.qty}</td>,
                    <td key="buy" style={{ padding: '14px 12px' }} className="financial-number">₹{h.buyPrice.toLocaleString('en-IN')}</td>,
                    <td key="ltp" style={{ padding: '14px 12px' }} className="financial-number">₹{h.currentPrice.toLocaleString('en-IN')}</td>,
                    <td key="inv" style={{ padding: '14px 12px' }} className="financial-number">₹{h.invested.toLocaleString('en-IN', {maximumFractionDigits:0})}</td>,
                    <td key="cur" style={{ padding: '14px 12px' }} className="financial-number">₹{h.currentValue.toLocaleString('en-IN', {maximumFractionDigits:0})}</td>,
                    <td key="pnl" style={{ padding: '14px 12px', color: h.pnl >= 0 ? 'var(--status-positive)' : 'var(--status-negative)' }} className="financial-number">
                      {h.pnl >= 0 ? '+' : ''}₹{h.pnl.toLocaleString('en-IN', {maximumFractionDigits:0})}
                    </td>,
                    <td key="ret" style={{ padding: '14px 12px', color: h.pnlPct >= 0 ? 'var(--status-positive)' : 'var(--status-negative)' }} className="financial-number">
                      {h.pnlPct >= 0 ? '+' : ''}{h.pnlPct}%
                    </td>,
                    <td key="del" style={{ padding: '14px 12px', borderRadius: '0 10px 10px 0', textAlign: 'center' }}>
                      <button onClick={() => removeHolding(h.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', transition: 'color 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.color = 'var(--status-negative)'}
                        onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>,
                  ]}
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}

export default Portfolio;
