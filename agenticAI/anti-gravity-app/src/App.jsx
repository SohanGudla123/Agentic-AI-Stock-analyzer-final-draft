import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import LandingPage     from './pages/LandingPage';
import Dashboard       from './pages/Dashboard';
import Analyzer        from './pages/Analyzer';
import Assistant       from './pages/Assistant';
import HistoryPage     from './pages/HistoryPage';
import MarketTrends    from './pages/MarketTrends';
import Portfolio       from './pages/Portfolio';
import PersonalFinance from './pages/PersonalFinance';
import NewsFeed        from './pages/NewsFeed';
import Profile         from './pages/Profile';
import Compare        from './pages/Compare';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route element={<AppLayout />}>
          <Route path="/dashboard"          element={<Dashboard />} />
          {/* :symbol param makes analyzer work for any NSE stock */}
          <Route path="/analyzer"           element={<Analyzer />} />
          <Route path="/analyzer/:symbol"   element={<Analyzer />} />
          <Route path="/assistant"          element={<Assistant />} />
          <Route path="/trends"             element={<MarketTrends />} />
          <Route path="/portfolio"          element={<Portfolio />} />
          <Route path="/news"               element={<NewsFeed />} />
          <Route path="/finance"            element={<PersonalFinance />} />
          <Route path="/history"            element={<HistoryPage />} />
          <Route path="/profile"            element={<Profile />} />
          <Route path="/compare"            element={<Compare />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
