
import React, { useState, useMemo } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import Decorations from './pages/Decorations';
import { useTreeStore } from './store';

const Nav: React.FC = () => {
  const location = useLocation();
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex justify-center p-4">
      <div className="bg-white/10 backdrop-blur-md rounded-full px-6 py-2 border border-white/20 flex gap-8">
        <Link 
          to="/" 
          className={`text-sm font-medium transition-colors ${location.pathname === '/' ? 'text-yellow-400' : 'text-white hover:text-yellow-200'}`}
        >
          View Tree
        </Link>
        <Link 
          to="/decorations" 
          className={`text-sm font-medium transition-colors ${location.pathname === '/decorations' ? 'text-yellow-400' : 'text-white hover:text-yellow-200'}`}
        >
          Add Photos
        </Link>
      </div>
    </nav>
  );
};

const App: React.FC = () => {
  const store = useTreeStore();

  return (
    <Router>
      <div className="h-screen w-screen bg-gray-900 relative">
        <Nav />
        <Routes>
          <Route path="/" element={<Home store={store} />} />
          <Route path="/decorations" element={<Decorations store={store} />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
