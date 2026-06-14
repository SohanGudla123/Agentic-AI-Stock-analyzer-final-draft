import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Newspaper, RefreshCw, Filter } from 'lucide-react';
import { fetchNews } from '../services/stockApi';
import NewsCard from '../components/NewsCard';
import { SkeletonCard } from '../components/LoadingSkeleton';

const TOPICS = ['All', 'NIFTY50', 'RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS', 'BAJFINANCE.NS'];

function NewsFeed() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState('All');

  const load = async () => {
    setLoading(true);
    const data = await fetchNews(topic === 'All' ? 'Indian stock market' : topic);
    setArticles(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [topic]);

  const sentimentCounts = articles.reduce((acc, a) => {
    acc[a.sentiment] = (acc[a.sentiment] || 0) + 1;
    return acc;
  }, {});

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '900px', margin: '0 auto', width: '100%' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: 48, height: 48, borderRadius: '12px', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Newspaper size={24} className="text-gradient" />
          </div>
          <div>
            <h2 style={{ fontSize: '26px', fontWeight: '700', margin: 0 }}>Market News Feed</h2>
            <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '13px' }}>Latest financial news with AI sentiment analysis</p>
          </div>
        </div>
        <button className="btn-ghost" onClick={load}>
          <RefreshCw size={14} style={{ animation: loading ? 'spin 0.8s linear infinite' : 'none' }} /> Refresh
        </button>
      </div>

      {/* Sentiment Summary */}
      {articles.length > 0 && (
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {[
            { key: 'positive', label: 'Bullish', color: 'var(--status-positive)', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.25)' },
            { key: 'negative', label: 'Bearish', color: 'var(--status-negative)', bg: 'rgba(239,68,68,0.1)',  border: 'rgba(239,68,68,0.25)' },
            { key: 'neutral',  label: 'Neutral',  color: 'var(--text-muted)',        bg: 'rgba(255,255,255,0.04)', border: 'var(--glass-border)' },
          ].map(s => (
            <div key={s.key} style={{ flex: 1, minWidth: '120px', padding: '14px 18px', borderRadius: '12px', background: s.bg, border: `1px solid ${s.border}` }}>
              <div style={{ fontSize: '11px', color: s.color, fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '4px' }}>{s.label}</div>
              <div className="financial-number" style={{ fontSize: '28px', fontWeight: '800', color: s.color }}>{sentimentCounts[s.key] || 0}</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>articles</div>
            </div>
          ))}
        </div>
      )}

      {/* Topic Filter */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <Filter size={14} style={{ color: 'var(--text-muted)' }} />
        {TOPICS.map(t => (
          <button
            key={t}
            onClick={() => setTopic(t)}
            style={{
              padding: '6px 14px', borderRadius: '20px', border: 'none', cursor: 'pointer',
              background: topic === t ? 'linear-gradient(135deg, var(--accent-neon-blue), var(--accent-electric-teal))' : 'rgba(255,255,255,0.05)',
              color: topic === t ? '#0B0F1A' : 'var(--text-secondary)',
              fontWeight: topic === t ? '700' : '400',
              fontSize: '13px', transition: 'all 0.2s',
            }}
          >
            {t.replace('.NS', '')}
          </button>
        ))}
      </div>

      {/* Articles */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {[0,1,2,3].map(i => <SkeletonCard key={i} />)}
        </div>
      ) : articles.length === 0 ? (
        <div className="glass-panel" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
          No news found for this topic.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {articles.map((article, i) => (
            <motion.div
              key={article.id}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            >
              <NewsCard article={article} />
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default NewsFeed;
