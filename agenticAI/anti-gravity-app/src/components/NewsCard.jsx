import React from 'react';
import { ExternalLink, Clock } from 'lucide-react';
import SentimentBadge from './SentimentBadge';

/**
 * NewsCard — displays a news article with sentiment badge
 */
function NewsCard({ article, compact = false }) {
  const { title, source, time, url = '#', sentiment = 'neutral' } = article;

  if (compact) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'flex', gap: '12px', alignItems: 'flex-start',
          padding: '12px', borderRadius: '12px',
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid var(--glass-border)',
          textDecoration: 'none', color: 'inherit',
          transition: 'background 0.2s, border-color 0.2s',
          cursor: 'pointer',
        }}
        onMouseEnter={e => {
          e.currentTarget.style.background = 'rgba(59,130,246,0.06)';
          e.currentTarget.style.borderColor = 'rgba(59,130,246,0.25)';
        }}
        onMouseLeave={e => {
          e.currentTarget.style.background = 'rgba(255,255,255,0.02)';
          e.currentTarget.style.borderColor = 'var(--glass-border)';
        }}
      >
        <div
          style={{
            width: 4, minHeight: 40, borderRadius: 2, flexShrink: 0,
            background: sentiment === 'positive'
              ? 'var(--status-positive)'
              : sentiment === 'negative'
                ? 'var(--status-negative)'
                : 'var(--text-muted)',
          }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: '13px', lineHeight: '1.5', color: 'var(--text-primary)', marginBottom: '6px' }}>
            {title}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{source}</span>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '3px' }}>
              <Clock size={10} /> {time}
            </span>
            <SentimentBadge sentiment={sentiment} size="sm" />
          </div>
        </div>
        <ExternalLink size={14} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: 2 }} />
      </a>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="glass-panel"
      style={{
        display: 'flex', gap: '16px', padding: '20px',
        textDecoration: 'none', color: 'inherit',
        transition: 'transform 0.2s, box-shadow 0.2s',
        cursor: 'pointer',
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; }}
    >
      <div
        style={{
          width: 4, minHeight: 60, borderRadius: 2, flexShrink: 0,
          background: sentiment === 'positive'
            ? 'linear-gradient(180deg, var(--status-positive), rgba(34,197,94,0.3))'
            : sentiment === 'negative'
              ? 'linear-gradient(180deg, var(--status-negative), rgba(239,68,68,0.3))'
              : 'linear-gradient(180deg, var(--text-muted), rgba(107,114,128,0.3))',
        }}
      />
      <div style={{ flex: 1 }}>
        <h4 style={{ fontSize: '15px', fontWeight: '600', lineHeight: '1.5', marginBottom: '8px', fontFamily: 'var(--font-sans)' }}>
          {title}
        </h4>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span className="badge badge-blue" style={{ fontSize: '11px' }}>{source}</span>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Clock size={12} /> {time}
          </span>
          <SentimentBadge sentiment={sentiment} />
        </div>
      </div>
      <ExternalLink size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
    </a>
  );
}

export default NewsCard;
