import React from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import Decorations from './pages/Decorations';
import MyTrees, { GoogleIcon } from './pages/MyTrees';
import Viewer from './pages/Viewer';
import { useTreeStore } from './store';
import { AuthProvider, useAuth } from './lib/auth';

const NavLink: React.FC<{ to: string; children: React.ReactNode }> = ({ to, children }) => {
  const location = useLocation();
  const active = location.pathname === to;
  return (
    <Link to={to} className={`text-sm font-medium transition-colors whitespace-nowrap ${active ? 'text-yellow-400' : 'text-white hover:text-yellow-200'}`}>
      {children}
    </Link>
  );
};

const AuthButton: React.FC = () => {
  const { user, loading, signIn, signOut } = useAuth();
  if (loading) return null;
  if (!user) {
    return (
      <button onClick={() => signIn()} className="bg-white text-slate-900 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-2 whitespace-nowrap">
        <GoogleIcon /> Sign in
      </button>
    );
  }
  const name = (user.user_metadata?.full_name as string) || user.email || 'Account';
  const avatar = user.user_metadata?.avatar_url as string | undefined;
  return (
    <div className="flex items-center gap-2">
      {avatar ? <img src={avatar} alt="" className="w-6 h-6 rounded-full" referrerPolicy="no-referrer" /> : null}
      <span className="text-white/70 text-xs hidden sm:inline max-w-[120px] truncate">{name}</span>
      <button onClick={() => signOut()} className="text-white/50 hover:text-white text-xs underline">Sign out</button>
    </div>
  );
};

const Nav: React.FC = () => (
  <nav className="fixed top-0 left-0 right-0 z-50 flex justify-center p-4">
    <div className="bg-white/10 backdrop-blur-md rounded-full px-6 py-2 border border-white/20 flex items-center gap-6">
      <NavLink to="/">View Tree</NavLink>
      <NavLink to="/decorations">Add Photos</NavLink>
      <NavLink to="/my-trees">My Trees</NavLink>
      <span className="w-px h-5 bg-white/20" />
      <AuthButton />
    </div>
  </nav>
);

/** The builder (everything except the public viewer). Keeps a local draft so work survives refresh / sign-in. */
const Builder: React.FC = () => {
  const store = useTreeStore(true);
  if (!store.hydrated) {
    return <div className="h-full flex items-center justify-center text-yellow-400 font-bold">Loading your tree…</div>;
  }
  return (
    <>
      <Nav />
      <Routes>
        <Route path="/" element={<Home store={store} />} />
        <Route path="/decorations" element={<Decorations store={store} />} />
        <Route path="/my-trees" element={<MyTrees store={store} />} />
      </Routes>
    </>
  );
};

const App: React.FC = () => (
  <AuthProvider>
    <Router>
      <div className="h-screen w-screen bg-gray-900 relative">
        <Routes>
          <Route path="/view/:shareId" element={<Viewer />} />
          <Route path="/*" element={<Builder />} />
        </Routes>
      </div>
    </Router>
  </AuthProvider>
);

export default App;
