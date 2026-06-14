import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Rocket, Sparkles, TrendingUp, BarChart2, Bot } from 'lucide-react';

const FloatingWidget = ({ title, symbol, price, change, delay, x, y }) => {
  const isPositive = change >= 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ 
        opacity: 1, 
        y: [y, y - 20, y],
        x: [x, x + 10, x - 10, x]
      }}
      transition={{ 
        y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay },
        x: { duration: 8, repeat: Infinity, ease: "easeInOut", delay },
        opacity: { duration: 1, delay }
      }}
      className="glass-panel"
      style={{
        position: 'absolute',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        width: '160px',
        zIndex: 5
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{title}</span>
        <span style={{ fontSize: '12px', fontWeight: 'bold' }} className="text-gradient">{symbol}</span>
      </div>
      <div className="financial-number" style={{ fontSize: '20px', fontWeight: 'bold' }}>
        ₹{price.toFixed(2)}
      </div>
      <div style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }} className={isPositive ? 'text-positive' : 'text-negative'}>
        {isPositive ? <TrendingUp size={12} /> : <TrendingUp size={12} style={{ transform: 'rotate(180deg)' }} />}
        {Math.abs(change)}%
      </div>
    </motion.div>
  );
};

const FeatureCard = ({ icon: Icon, title, desc }) => (
  <div className="glass-panel" style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
    <div style={{
      width: '48px', height: '48px', borderRadius: '12px',
      background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <Icon size={24} className="text-gradient" />
    </div>
    <h3 style={{ fontSize: '18px', fontWeight: '600' }}>{title}</h3>
    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6' }}>{desc}</p>
  </div>
);

function LandingPage() {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', padding: '0 24px', position: 'relative', overflow: 'hidden' }}>
      
      {/* Background animated particles can go here */}
      
      <header style={{ padding: '24px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ 
            width: '40px', height: '40px', borderRadius: '50%', 
            background: 'linear-gradient(135deg, var(--accent-neon-blue), var(--accent-electric-teal))',
            display: 'flex', justifyContent: 'center', alignItems: 'center'
          }}>
            <span style={{ fontWeight: 'bold', color: '#fff', fontSize: '18px' }}>TP</span>
          </div>
          <h1 className="text-gradient" style={{ fontSize: '22px', margin: 0 }}>Trade Predictor</h1>
        </div>
        <button 
          onClick={() => navigate('/dashboard')}
          className="glow-on-hover"
          style={{
            background: 'var(--glass-bg)',
            border: '1px solid var(--accent-electric-teal)',
            color: 'var(--text-primary)',
            padding: '10px 24px',
            borderRadius: '24px',
            cursor: 'pointer',
            fontWeight: '600',
            fontFamily: 'var(--font-heading)'
          }}
        >
          Launch App
        </button>
      </header>

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '80px', zIndex: 10 }}>
        
        <div style={{ position: 'relative', width: '100%', maxWidth: '1000px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          
          {/* Orbiting Widgets */}
          <div style={{ position: 'absolute', top: '-60px', left: '10%', zIndex: 0 }}>
            <FloatingWidget title="Reliance Ind." symbol="RELIANCE.NS" price={2950.45} change={1.25} delay={0} x={0} y={0} />
          </div>
          <div style={{ position: 'absolute', top: '40px', right: '5%', zIndex: 0 }}>
            <FloatingWidget title="TCS Ltd." symbol="TCS.NS" price={4120.80} change={-0.45} delay={1.5} x={20} y={-30} />
          </div>
          <div style={{ position: 'absolute', bottom: '-40px', left: '20%', zIndex: 0 }}>
            <FloatingWidget title="Infosys" symbol="INFY.NS" price={1680.15} change={2.10} delay={0.8} x={-15} y={20} />
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            style={{ zIndex: 10, maxWidth: '800px' }}
          >
            <h2 style={{ fontSize: '64px', fontWeight: '800', lineHeight: '1.1', marginBottom: '24px', letterSpacing: '-0.02em' }}>
              <span className="text-gradient">AI-Powered</span> Financial <br />Research Assistant
            </h2>
            <p style={{ fontSize: '20px', color: 'var(--text-secondary)', marginBottom: '48px', maxWidth: '600px', margin: '0 auto 48px auto' }}>
              Explore Indian stock markets with intelligent analysis, real-time data, and a futuristic zero-gravity visualization experience.
            </p>
            
            <button 
              onClick={() => navigate('/dashboard')}
              className="glow-on-hover animate-float"
              style={{
                background: 'linear-gradient(135deg, var(--accent-neon-blue), var(--accent-electric-teal))',
                border: 'none',
                color: 'var(--bg-deep-navy)',
                padding: '16px 48px',
                borderRadius: '32px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '18px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                margin: '0 auto',
                boxShadow: '0 0 30px rgba(45, 212, 191, 0.4)'
              }}
            >
              <Rocket size={20} />
              Launch Dashboard
            </button>
          </motion.div>
        </div>

        <div style={{ display: 'flex', gap: '24px', marginTop: '120px', maxWidth: '1200px', width: '100%', paddingBottom: '80px' }}>
          <FeatureCard 
            icon={BarChart2}
            title="Real-time Data"
            desc="Live tracking of the NIFTY 50 and top Indian equities with highly readable, interactive visualizations."
          />
          <FeatureCard 
            icon={Sparkles}
            title="AI Market Insights"
            desc="Receive auto-generated, intelligent summaries on stock behavior, volatility, and trend indicators."
          />
          <FeatureCard 
            icon={Bot}
            title="Smart Chatbot"
            desc="Conversational AI interface to analyze performances, compare stocks, and ask complex financial queries."
          />
        </div>

      </main>
    </div>
  );
}

export default LandingPage;
