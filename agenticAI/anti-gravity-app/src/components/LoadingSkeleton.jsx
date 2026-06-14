import React from 'react';

/**
 * LoadingSkeleton — animated shimmer placeholder
 * @param {number} height - height in px
 * @param {string} width - CSS width string (default '100%')
 * @param {number} borderRadius - border radius in px
 */
function LoadingSkeleton({ height = 20, width = '100%', borderRadius = 8, style = {} }) {
  return (
    <div
      className="skeleton"
      style={{ height: `${height}px`, width, borderRadius: `${borderRadius}px`, ...style }}
    />
  );
}

export function SkeletonCard({ lines = 3 }) {
  return (
    <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <LoadingSkeleton height={14} width="40%" borderRadius={6} />
      <LoadingSkeleton height={28} width="70%" borderRadius={6} />
      {lines > 2 && <LoadingSkeleton height={14} width="30%" borderRadius={6} />}
    </div>
  );
}

export function SkeletonChart() {
  return (
    <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <LoadingSkeleton height={16} width="30%" borderRadius={6} />
      <LoadingSkeleton height={300} width="100%" borderRadius={12} />
    </div>
  );
}

export default LoadingSkeleton;
