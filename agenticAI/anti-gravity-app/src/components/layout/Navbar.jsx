import React from 'react';
import { Search, UserCircle, Activity } from 'lucide-react';

function Navbar() {
  return (
    <header className="glass-panel" style={{ 
      margin: '16px 24px', 
      padding: '16px 24px', 
      display: 'flex', 
      justifyContent: 'space-between', 
      alignItems: 'center',
      zIndex: 10
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ 
          width: '40px', 
          height: '40px', 
          borderRadius: '50%', 
          background: 'linear-gradient(135deg, var(--accent-neon-blue), var(--accent-electric-teal))',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <span style={{ fontWeight: 'bold', color: '#fff', fontSize: '18px' }}>AG</span>
        </div>
        <h1 className="text-gradient" style={{ fontSize: '20px', margin: 0 }}>Anti-Gravity AI</h1>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--status-positive)' }}>
          <Activity size={18} className="animate-pulse" />
          <span style={{ fontSize: '14px', fontWeight: '500' }}>Market Open</span>
        </div>
        
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Search stocks..." 
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--glass-border)',
              borderRadius: '20px',
              padding: '8px 16px 8px 40px',
              color: 'var(--text-primary)',
              outline: 'none',
              width: '250px',
              fontFamily: 'var(--font-sans)',
              transition: 'all 0.3s ease'
            }}
            onFocus={(e) => {
              e.target.style.borderColor = 'var(--accent-neon-blue)';
              e.target.style.boxShadow = '0 0 10px rgba(59, 130, 246, 0.3)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = 'var(--glass-border)';
              e.target.style.boxShadow = 'none';
            }}
          />
        </div>

        <button style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
          <UserCircle size={28} />
        </button>
      </div>
    </header>
  );
}

export default Navbar;
