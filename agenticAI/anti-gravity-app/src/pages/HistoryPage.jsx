import React from 'react';
import { motion } from 'framer-motion';
import { History, Search, ArrowRight } from 'lucide-react';

const queries = [
  { id: 1, stock: 'RELIANCE.NS', time: '10 mins ago', summary: 'Reliance Industries showing positive momentum with a 1.25% gain today. Volume is higher than average.' },
  { id: 2, stock: 'TCS.NS', time: '1 hour ago', summary: 'TCS is currently down by 0.45%. Technical indicators suggest sideways movement in the short term.' },
  { id: 3, stock: 'INFY.NS', time: '3 hours ago', summary: 'Infosys experienced a 2.10% bounce from support. Next resistance is around 1720.' },
  { id: 4, stock: 'NIFTY 50', time: 'Yesterday', summary: 'NIFTY 50 closed at a new high, driven by banking and IT sectors.' }
];

function HistoryPage() {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '800px', margin: '0 auto' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <History size={24} className="text-gradient" />
        </div>
        <div>
          <h2 style={{ fontSize: '28px', fontWeight: '700', margin: 0 }}>Query History</h2>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>Review your previous analyses and AI insights.</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {queries.map((q, i) => (
          <motion.div 
            key={q.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1, duration: 0.5 }}
            className="glass-panel"
            style={{ padding: '20px', display: 'flex', gap: '20px', position: 'relative', overflow: 'hidden', cursor: 'pointer' }}
          >
            <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: '4px', background: 'var(--accent-electric-teal)' }}></div>
            <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
              <div style={{ background: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '50%' }}>
                <Search size={20} color="var(--accent-neon-blue)" />
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <h4 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>{q.stock}</h4>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{q.time}</span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.5', margin: 0 }}>
                {q.summary}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', color: 'var(--text-muted)' }}>
               <ArrowRight size={20} />
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

export default HistoryPage;
