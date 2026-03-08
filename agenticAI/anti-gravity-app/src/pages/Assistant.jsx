import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Send, Bot, User, Sparkles } from 'lucide-react';

const InsightCard = () => (
  <motion.div
    initial={{ opacity: 0, x: 20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.6 }}
    className="glass-panel glow-on-hover"
    style={{ padding: '24px', flex: '0 0 300px', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative', overflow: 'hidden' }}
  >
    <div style={{ position: 'absolute', top: -50, right: -50, width: '100px', height: '100px', background: 'var(--accent-electric-teal)', filter: 'blur(50px)', opacity: 0.2, borderRadius: '50%' }}></div>
    <h3 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-electric-teal)' }}>
      <Sparkles size={20} /> AI Market Insight
    </h3>
    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '1.6' }}>
      "TCS demonstrates steady growth with moderate volatility over the past month. The 20-day moving average suggests a stable upward trend. Watch out for upcoming quarterly results."
    </p>
  </motion.div>
);

function Assistant() {
  const [messages, setMessages] = useState([
    { id: 1, sender: 'ai', text: 'Hello! I am your Anti-Gravity AI financial assistant. Ask me about Indian stocks, market trends, or company performance.' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const endOfMessagesRef = useRef(null);

  const handleSend = () => {
    if (!input.trim()) return;
    
    const newMsg = { id: Date.now(), sender: 'user', text: input };
    setMessages(prev => [...prev, newMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'ai', text: `Analyzing "${newMsg.text}"... Based on current technical indicators, the stock shows strong momentum.` }]);
      setIsTyping(false);
    }, 2000);
  };

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const suggestions = [
    "What is the price of RELIANCE?",
    "Show TCS stock trend",
    "Analyze INFY performance"
  ];

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{ display: 'flex', gap: '24px', height: 'calc(100vh - 120px)' }}
    >
      <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ padding: '20px', borderBottom: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bot size={24} className="text-gradient" />
          </div>
          <div>
            <h2 style={{ fontSize: '18px', margin: 0 }}>Financial AI Assistant</h2>
            <span style={{ fontSize: '12px', color: 'var(--status-positive)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: 8, height: 8, background: 'var(--status-positive)', borderRadius: '50%', display: 'inline-block' }}></span> Online
            </span>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {messages.map((msg) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={msg.id} 
              style={{ display: 'flex', gap: '12px', alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start', maxWidth: '80%' }}
            >
              {msg.sender === 'ai' && (
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-neon-blue)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Bot size={16} />
                </div>
              )}
              <div style={{ 
                padding: '12px 16px', borderRadius: '16px', 
                background: msg.sender === 'user' ? 'var(--accent-neon-blue)' : 'rgba(255,255,255,0.05)',
                color: msg.sender === 'user' ? '#fff' : 'var(--text-primary)',
                border: msg.sender === 'ai' ? '1px solid var(--glass-border)' : 'none',
                borderBottomRightRadius: msg.sender === 'user' ? 0 : '16px',
                borderBottomLeftRadius: msg.sender === 'ai' ? 0 : '16px',
                lineHeight: '1.5'
              }}>
                {msg.text}
              </div>
            </motion.div>
          ))}
          
          {isTyping && (
             <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ display: 'flex', gap: '12px', alignSelf: 'flex-start' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--accent-neon-blue)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Bot size={16} />
                </div>
                <div style={{ padding: '12px 16px', borderRadius: '16px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', display: 'flex', gap: '4px', alignItems: 'center' }}>
                  <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} style={{ width: 6, height: 6, background: 'var(--text-secondary)', borderRadius: '50%' }} />
                  <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} style={{ width: 6, height: 6, background: 'var(--text-secondary)', borderRadius: '50%' }} />
                  <motion.div animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} style={{ width: 6, height: 6, background: 'var(--text-secondary)', borderRadius: '50%' }} />
                </div>
             </motion.div>
          )}
          <div ref={endOfMessagesRef} />
        </div>

        <div style={{ padding: '20px', borderTop: '1px solid var(--glass-border)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
            {suggestions.map((sug, i) => (
              <button 
                key={i} 
                onClick={() => setInput(sug)}
                style={{ 
                  whiteSpace: 'nowrap', padding: '6px 12px', background: 'rgba(59, 130, 246, 0.1)', 
                  border: '1px solid rgba(59, 130, 246, 0.3)', borderRadius: '16px', color: 'var(--accent-neon-blue)',
                  cursor: 'pointer', transition: 'all 0.2s' 
                }}
                className="hover:bg-opacity-20 hover:text-white"
              >
                {sug}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
             <input 
               type="text" value={input} onChange={e => setInput(e.target.value)}
               onKeyDown={e => e.key === 'Enter' && handleSend()}
               placeholder="Ask about Indian stocks..."
               style={{
                 flex: 1, background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)',
                 padding: '16px 20px', borderRadius: '24px', color: '#fff', outline: 'none',
                 fontFamily: 'var(--font-sans)', fontSize: '16px'
               }}
               onFocus={(e) => { e.target.style.borderColor = 'var(--accent-neon-blue)'; }}
               onBlur={(e) => { e.target.style.borderColor = 'var(--glass-border)'; }}
             />
             <button 
               onClick={handleSend}
               style={{
                 width: '50px', height: '50px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-neon-blue), var(--accent-electric-teal))',
                 border: 'none', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                 boxShadow: '0 0 15px rgba(59, 130, 246, 0.4)'
               }}
               className="glow-on-hover animate-float"
             >
               <Send size={20} style={{ marginLeft: '4px' }} />
             </button>
          </div>
        </div>
      </div>
      
      <InsightCard />
    </motion.div>
  );
}

export default Assistant;
