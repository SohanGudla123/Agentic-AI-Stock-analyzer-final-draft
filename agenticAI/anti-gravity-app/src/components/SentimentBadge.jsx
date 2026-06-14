import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

/**
 * SentimentBadge — shows Bullish / Bearish / Neutral with color coding
 * @param {string} sentiment - 'positive' | 'negative' | 'neutral'
 * @param {string} size - 'sm' | 'md'
 */
function SentimentBadge({ sentiment = 'neutral', size = 'md' }) {
  const map = {
    positive: { label: 'Bullish',  cls: 'badge badge-positive', Icon: TrendingUp },
    negative: { label: 'Bearish',  cls: 'badge badge-negative', Icon: TrendingDown },
    neutral:  { label: 'Neutral',  cls: 'badge badge-neutral',  Icon: Minus },
  };
  const { label, cls, Icon } = map[sentiment] || map.neutral;
  const iconSize = size === 'sm' ? 10 : 12;
  return (
    <span className={cls} style={{ fontSize: size === 'sm' ? '11px' : '12px' }}>
      <Icon size={iconSize} />
      {label}
    </span>
  );
}

export default SentimentBadge;
