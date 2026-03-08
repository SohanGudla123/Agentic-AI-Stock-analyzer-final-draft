import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import Analyzer from './pages/Analyzer';
import Assistant from './pages/Assistant';
import HistoryPage from './pages/HistoryPage';

// Placeholder Pages
const Trends = () => <div className="glass-panel animate-float-delay-1" style={{ padding: '24px' }}><h2>Market Trends</h2></div>;

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/analyzer" element={<Analyzer />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/trends" element={<Trends />} />
          <Route path="/history" element={<HistoryPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
