import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, LineChart, Bot, TrendingUp, History } from 'lucide-react';
import { motion } from 'framer-motion';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { id: 'analyzer', label: 'Stock Analyzer', icon: LineChart, path: '/analyzer' },
  { id: 'ai-assistant', label: 'AI Assistant', icon: Bot, path: '/assistant' },
  { id: 'trends', label: 'Market Trends', icon: TrendingUp, path: '/trends' },
  { id: 'history', label: 'Query History', icon: History, path: '/history' },
];

function Sidebar() {
  return (
    <aside className="glass-panel" style={{ 
      width: '240px', 
      margin: '0 0 24px 24px', 
      padding: '24px 16px',
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      zIndex: 10
    }}>
      {navItems.map((item) => (
        <NavLink 
          key={item.id}
          to={item.path}
          style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px 16px',
            borderRadius: '12px',
            textDecoration: 'none',
            color: isActive ? '#fff' : 'var(--text-secondary)',
            background: isActive ? 'linear-gradient(90deg, rgba(59, 130, 246, 0.15), transparent)' : 'transparent',
            borderLeft: isActive ? '3px solid var(--accent-neon-blue)' : '3px solid transparent',
            transition: 'all 0.3s ease',
          })}
        >
          {({ isActive }) => (
            <>
              <motion.div
                animate={isActive ? { scale: [1, 1.1, 1], rotate: [0, -5, 5, 0] } : {}}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                <item.icon size={20} color={isActive ? 'var(--accent-electric-teal)' : 'currentColor'} />
              </motion.div>
              <span style={{ fontWeight: isActive ? '600' : '400' }}>{item.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </aside>
  );
}

export default Sidebar;
