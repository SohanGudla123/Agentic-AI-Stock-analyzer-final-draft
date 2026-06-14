import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  ArcElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Calculator, PieChart, CreditCard, FileText, TrendingUp } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler);

const CHART_OPTS = {
  responsive: true, maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: { backgroundColor: 'rgba(11,15,26,0.97)', titleColor: '#fff', bodyColor: '#9CA3AF', borderColor: 'rgba(255,255,255,0.12)', borderWidth: 1 },
  },
  scales: {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#6B7280', font: { size: 11, family: 'JetBrains Mono' }, callback: v => '₹' + (v >= 1e6 ? (v/1e5).toFixed(0)+'L' : (v/1000).toFixed(0)+'K') } },
  },
};

// ─── SIP Calculator ───────────────────────────────────────────────────────────
function SIPCalc() {
  const [monthly, setMonthly] = useState(10000);
  const [rate, setRate] = useState(12);
  const [years, setYears] = useState(15);

  const { maturity, invested, gain, chartData } = useMemo(() => {
    const r = rate / 100 / 12;
    const n = years * 12;
    const mat = monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
    const inv = monthly * n;
    const labels = [], investedLine = [], valueLine = [];
    for (let y = 1; y <= years; y++) {
      const nt = y * 12;
      labels.push(`${y}Y`);
      investedLine.push(monthly * nt);
      valueLine.push(monthly * ((Math.pow(1 + r, nt) - 1) / r) * (1 + r));
    }
    return {
      maturity: mat, invested: inv, gain: mat - inv,
      chartData: {
        labels,
        datasets: [
          { label: 'Portfolio Value', data: valueLine, borderColor: '#3B82F6', backgroundColor: 'rgba(59,130,246,0.12)', fill: true, tension: 0.4, borderWidth: 2, pointRadius: 0 },
          { label: 'Invested Amount', data: investedLine, borderColor: 'rgba(45,212,191,0.6)', borderDash: [4,4], borderWidth: 1.5, fill: false, tension: 0, pointRadius: 0 },
        ],
      },
    };
  }, [monthly, rate, years]);

  const donut = {
    labels: ['Invested', 'Gains'],
    datasets: [{ data: [invested, gain], backgroundColor: ['rgba(45,212,191,0.8)', 'rgba(59,130,246,0.8)'], borderWidth: 0, hoverOffset: 4 }],
  };

  const fmt = v => '₹' + v.toLocaleString('en-IN', { maximumFractionDigits: 0 });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Inputs */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
          {[
            { label: `Monthly SIP (₹${monthly.toLocaleString('en-IN')})`, min: 500, max: 100000, step: 500, value: monthly, set: setMonthly },
            { label: `Expected Return (${rate}% p.a.)`, min: 4, max: 30, step: 0.5, value: rate, set: setRate },
            { label: `Time Period (${years} Years)`, min: 1, max: 40, step: 1, value: years, set: setYears },
          ].map(({ label, min, max, step, value, set }) => (
            <div key={label} style={{ flex: '1 1 200px' }}>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>{label}</div>
              <input type="range" min={min} max={max} step={step} value={value}
                onChange={e => set(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-neon-blue)', cursor: 'pointer' }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Results */}
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        {[
          { label: 'Invested Amount', val: fmt(invested), color: 'var(--accent-electric-teal)' },
          { label: 'Est. Returns',    val: fmt(gain),     color: 'var(--accent-neon-blue)' },
          { label: 'Maturity Value',  val: fmt(maturity), color: 'var(--status-positive)' },
        ].map(c => (
          <div key={c.label} className="glass-panel" style={{ flex: 1, minWidth: '160px', padding: '18px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{c.label}</div>
            <div className="financial-number" style={{ fontSize: '22px', fontWeight: '800', color: c.color }}>{c.val}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <div className="glass-panel" style={{ flex: 2, minWidth: '280px', padding: '24px' }}>
          <h4 style={{ fontSize: '14px', marginBottom: '16px' }}>SIP Growth Over Time</h4>
          <div style={{ height: '200px' }}>
            <Line data={chartData} options={{ ...CHART_OPTS, plugins: { ...CHART_OPTS.plugins, legend: { display: true, position: 'top', labels: { color: '#9CA3AF', font: { size: 11 }, boxWidth: 10 } } } }} />
          </div>
        </div>
        <div className="glass-panel" style={{ flex: 1, minWidth: '200px', padding: '24px', display: 'flex', flexDirection: 'column' }}>
          <h4 style={{ fontSize: '14px', marginBottom: '16px' }}>Breakdown</h4>
          <div style={{ flex: 1, minHeight: '160px' }}>
            <Doughnut data={donut} options={{ responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { position: 'bottom', labels: { color: '#9CA3AF', font: { size: 12 }, boxWidth: 10 } } } }} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── EMI Calculator ───────────────────────────────────────────────────────────
function EMICalc() {
  const [loan, setLoan] = useState(1000000);
  const [rate, setRate] = useState(8.5);
  const [tenure, setTenure] = useState(20);

  const { emi, totalPayment, totalInterest, chartData } = useMemo(() => {
    const r = rate / 100 / 12;
    const n = tenure * 12;
    const e = loan * r * Math.pow(1+r, n) / (Math.pow(1+r, n) - 1);
    const tp = e * n;
    const ti = tp - loan;
    const labels = [], principal = [], interest = [];
    let balance = loan;
    for (let y = 1; y <= tenure; y++) {
      let yrPrincipal = 0, yrInterest = 0;
      for (let m = 0; m < 12; m++) {
        const imt = balance * r;
        const pmt = e - imt;
        yrInterest += imt; yrPrincipal += pmt; balance -= pmt;
      }
      labels.push(`${y}Y`);
      principal.push(yrPrincipal);
      interest.push(yrInterest);
    }
    return { emi: e, totalPayment: tp, totalInterest: ti, chartData: {
      labels,
      datasets: [
        { label: 'Principal', data: principal, borderColor: '#2DD4BF', backgroundColor: 'rgba(45,212,191,0.15)', fill: true, tension: 0.3, borderWidth: 1.5, pointRadius: 0 },
        { label: 'Interest',  data: interest,  borderColor: '#EF4444', backgroundColor: 'rgba(239,68,68,0.1)',  fill: true, tension: 0.3, borderWidth: 1.5, pointRadius: 0 },
      ],
    } };
  }, [loan, rate, tenure]);

  const fmt = v => '₹' + v.toLocaleString('en-IN', { maximumFractionDigits: 0 });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
          {[
            { label: `Loan Amount (${fmt(loan)})`, min: 100000, max: 10000000, step: 100000, value: loan, set: setLoan },
            { label: `Interest Rate (${rate}% p.a.)`, min: 4, max: 20, step: 0.25, value: rate, set: setRate },
            { label: `Tenure (${tenure} Years)`, min: 1, max: 30, step: 1, value: tenure, set: setTenure },
          ].map(({ label, min, max, step, value, set }) => (
            <div key={label} style={{ flex: '1 1 200px' }}>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>{label}</div>
              <input type="range" min={min} max={max} step={step} value={value} onChange={e => set(Number(e.target.value))} style={{ width: '100%', accentColor: 'var(--accent-neon-blue)', cursor: 'pointer' }} />
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        {[
          { label: 'Monthly EMI', val: fmt(emi), color: 'var(--accent-neon-blue)' },
          { label: 'Total Interest', val: fmt(totalInterest), color: 'var(--status-negative)' },
          { label: 'Total Payment', val: fmt(totalPayment), color: 'var(--accent-gold)' },
        ].map(c => (
          <div key={c.label} className="glass-panel" style={{ flex: 1, minWidth: '160px', padding: '18px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{c.label}</div>
            <div className="financial-number" style={{ fontSize: '22px', fontWeight: '800', color: c.color }}>{c.val}</div>
          </div>
        ))}
      </div>
      <div className="glass-panel" style={{ padding: '24px' }}>
        <h4 style={{ fontSize: '14px', marginBottom: '16px' }}>Amortization Overview</h4>
        <div style={{ height: '220px' }}>
          <Line data={chartData} options={{ ...CHART_OPTS, plugins: { ...CHART_OPTS.plugins, legend: { display: true, position: 'top', labels: { color: '#9CA3AF', font: { size: 11 }, boxWidth: 10 } } } }} />
        </div>
      </div>
    </div>
  );
}

// ─── Expense Tracker ──────────────────────────────────────────────────────────
function ExpenseTracker() {
  const [expenses, setExpenses] = useState([
    { id: 1, category: 'Housing', amount: 15000 },
    { id: 2, category: 'Food', amount: 6000 },
    { id: 3, category: 'Transport', amount: 3500 },
    { id: 4, category: 'Health', amount: 2000 },
    { id: 5, category: 'Entertainment', amount: 2500 },
    { id: 6, category: 'Savings', amount: 20000 },
  ]);
  const [form, setForm] = useState({ category: '', amount: '' });
  const COLORS = ['#3B82F6','#2DD4BF','#8B5CF6','#F59E0B','#EF4444','#22C55E','#EC4899'];
  const total = expenses.reduce((a, e) => a + e.amount, 0);

  const donut = {
    labels: expenses.map(e => e.category),
    datasets: [{ data: expenses.map(e => e.amount), backgroundColor: COLORS.slice(0, expenses.length), borderWidth: 0, hoverOffset: 4 }],
  };

  const addExpense = () => {
    if (!form.category || !form.amount) return;
    setExpenses(prev => [...prev, { id: Date.now(), category: form.category, amount: Number(form.amount) }]);
    setForm({ category: '', amount: '' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <div className="glass-panel" style={{ flex: 1, minWidth: '220px', padding: '24px', display: 'flex', flexDirection: 'column' }}>
          <h4 style={{ fontSize: '14px', marginBottom: '16px' }}>Monthly Breakdown</h4>
          <div style={{ flex: 1, minHeight: '200px' }}>
            <Doughnut data={donut} options={{ responsive: true, maintainAspectRatio: false, cutout: '60%', plugins: { legend: { position: 'bottom', labels: { color: '#9CA3AF', font: { size: 11 }, boxWidth: 10, padding: 10 } } } }} />
          </div>
        </div>
        <div className="glass-panel" style={{ flex: 2, minWidth: '280px', padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <h4 style={{ fontSize: '14px' }}>Categories</h4>
            <span className="financial-number" style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Total: ₹{total.toLocaleString('en-IN')}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {expenses.map((e, i) => (
              <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[i % COLORS.length] }} />
                  <span style={{ fontSize: '13px' }}>{e.category}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="financial-number" style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>₹{e.amount.toLocaleString('en-IN')}</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{((e.amount/total)*100).toFixed(0)}%</span>
                  <button onClick={() => setExpenses(p => p.filter(x => x.id !== e.id))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>×</button>
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: '16px', display: 'flex', gap: '8px', borderTop: '1px solid var(--glass-border)', paddingTop: '16px' }}>
            <input className="form-input" value={form.category} onChange={e => setForm(p => ({...p, category: e.target.value}))} placeholder="Category" style={{ flex: 1, fontSize: '13px' }} />
            <input className="form-input" type="number" value={form.amount} onChange={e => setForm(p => ({...p, amount: e.target.value}))} placeholder="₹ Amount" style={{ width: '110px', fontSize: '13px' }} />
            <button className="btn-primary" onClick={addExpense} style={{ padding: '8px 16px', fontSize: '13px' }}>Add</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
function PersonalFinance() {
  const [tab, setTab] = useState('sip');
  const tabs = [
    { id: 'sip',     label: 'SIP Calculator', icon: <TrendingUp size={15} /> },
    { id: 'emi',     label: 'EMI Calculator', icon: <CreditCard size={15} /> },
    { id: 'expense', label: 'Expense Tracker', icon: <PieChart size={15} /> },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h2 style={{ fontSize: '26px', fontWeight: '700', marginBottom: '4px' }}>Personal Finance</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>Smart tools to plan your financial future</p>
      </div>

      <div className="tab-bar" style={{ alignSelf: 'flex-start' }}>
        {tabs.map(t => (
          <button key={t.id} className={`tab-btn ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === 'sip'     && <motion.div key="sip"     initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><SIPCalc /></motion.div>}
      {tab === 'emi'     && <motion.div key="emi"     initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><EMICalc /></motion.div>}
      {tab === 'expense' && <motion.div key="expense" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}><ExpenseTracker /></motion.div>}
    </motion.div>
  );
}

export default PersonalFinance;
