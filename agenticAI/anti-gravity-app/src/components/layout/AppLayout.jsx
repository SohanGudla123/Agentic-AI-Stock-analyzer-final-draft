import React from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

function AppLayout() {
  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      <Navbar />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar />
        <main style={{ flex: 1, padding: '24px', overflowY: 'auto', position: 'relative' }}>
          {/* Animated background particles can be added here */}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
