import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, LineChart, Bot, TrendingUp, History, Briefcase, Calculator, Newspaper, UserCircle, ArrowLeftRight } from 'lucide-react';
import { motion } from 'framer-motion';

const navItems = [
  { id: 'profile',       label: 'My Profile',      icon: UserCircle,     path: '/profile' },
  { id: 'dashboard',     label: 'Dashboard',       icon: LayoutDashboard, path: '/dashboard' },
  { id: 'analyzer',      label: 'Stock Analyzer',  icon: LineChart,       path: '/analyzer/TCS.NS' },
  { id: 'ai-assistant',  label: 'AI Assistant',    icon: Bot,             path: '/assistant' },
  { id: 'compare',       label: 'Compare Stocks',  icon: ArrowLeftRight,  path: '/compare' },
  { id: 'trends',        label: 'Market Trends',   icon: TrendingUp,      path: '/trends' },
  { id: 'portfolio',     label: 'Portfolio',        icon: Briefcase,       path: '/portfolio' },
  { id: 'news',          label: 'News Feed',        icon: Newspaper,       path: '/news' },
  { id: 'finance',       label: 'Personal Finance', icon: Calculator,      path: '/finance' },
  { id: 'history',       label: 'Query History',    icon: History,         path: '/history' },
];

function Sidebar() {
  return (
    <aside
      className="glass-panel"
      style={{
        width: '220px',
        margin: '0 0 24px 24px',
        padding: '20px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        zIndex: 10,
        overflowY: 'auto',
        flexShrink: 0,
      }}
    >
      <div style={{ padding: '0 4px 12px', marginBottom: '4px', borderBottom: '1px solid var(--glass-border)' }}>
        <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
          Navigation
        </span>
      </div>

      {navItems.map((item) => (
        <NavLink
          key={item.id}
          to={item.path}
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 14px',
            borderRadius: '10px',
            textDecoration: 'none',
            color: isActive ? '#fff' : 'var(--text-secondary)',
            background: isActive
              ? 'linear-gradient(90deg, rgba(59,130,246,0.18), rgba(45,212,191,0.06))'
              : 'transparent',
            borderLeft: isActive ? '3px solid var(--accent-electric-teal)' : '3px solid transparent',
            transition: 'all 0.2s ease',
            fontSize: '14px',
          })}
        >
          {({ isActive }) => (
            <>
              <motion.div
                animate={isActive ? { scale: [1, 1.15, 1] } : {}}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <item.icon
                  size={18}
                  color={isActive ? 'var(--accent-electric-teal)' : 'currentColor'}
                />
              </motion.div>
              <span style={{ fontWeight: isActive ? '600' : '400' }}>{item.label}</span>
            </>
          )}
        </NavLink>
      ))}

      {/* Portfolio summary at bottom */}
      <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--glass-border)' }}>
        <div style={{
          padding: '12px', borderRadius: '10px',
          background: 'linear-gradient(135deg, rgba(59,130,246,0.1), rgba(45,212,191,0.06))',
          border: '1px solid rgba(59,130,246,0.2)',
        }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Portfolio Value</div>
          <div className="financial-number" style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>₹2,41,680</div>
          <div style={{ fontSize: '12px', color: 'var(--status-positive)', marginTop: '2px' }}>+₹8,340 today</div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
