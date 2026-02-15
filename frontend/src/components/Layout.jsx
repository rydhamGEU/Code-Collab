import { Outlet, Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navLinkClass = ({ isActive }) =>
  `rounded-xl px-4 py-2.5 text-sm font-medium transition-all flex items-center gap-3 ${isActive ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/25' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`;

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-950 bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950">
      <header className="border-b border-gray-800/80 bg-gray-900/80 backdrop-blur-md flex items-center justify-between px-6 py-3.5 shadow-lg shadow-black/30">
        <Link to="/dashboard" className="text-xl font-bold bg-gradient-to-r from-brand-400 to-cyan-400 bg-clip-text text-transparent">CodeCollab</Link>
        <nav className="flex items-center gap-6">
          <Link to="/dashboard" className="text-gray-300 hover:text-white transition">Dashboard</Link>
          <Link to="/dashboard/analytics" className="text-gray-300 hover:text-white transition">Analytics</Link>
          <Link to="/dashboard/profile" className="text-gray-300 hover:text-white transition">Profile</Link>
          <div className="flex items-center gap-3 pl-4 border-l border-gray-700">
            <span className="text-sm text-gray-400">{user?.displayName || user?.username}</span>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center text-sm font-semibold text-white shadow-md">
              {(user?.displayName || user?.username || 'U').charAt(0).toUpperCase()}
            </div>
            <button onClick={handleLogout} className="text-sm text-gray-400 hover:text-red-400 transition">
              Logout
            </button>
          </div>
        </nav>
      </header>
      <main className="flex-1 flex min-h-0">
        <aside className="w-60 border-r border-gray-800/80 bg-gray-900/40 p-4 flex flex-col gap-1.5 shrink-0">
          <NavLink to="/dashboard" end className={navLinkClass}>
            <span className="w-8 h-8 rounded-lg bg-gray-800 flex items-center justify-center text-center text-lg">📋</span>
            Dashboard
          </NavLink>
          <NavLink to="/dashboard/analytics" className={navLinkClass}>
            <span className="w-8 h-8 rounded-lg bg-gray-800 flex items-center justify-center text-center text-lg">📊</span>
            Analytics
          </NavLink>
          <NavLink to="/dashboard/profile" className={navLinkClass}>
            <span className="w-8 h-8 rounded-lg bg-gray-800 flex items-center justify-center text-center text-lg">👤</span>
            Profile
          </NavLink>
        </aside>
        <div className="flex-1 flex flex-col min-h-0 min-w-0 p-6">
          <div className="flex-1 min-h-[70vh] w-full overflow-auto rounded-2xl bg-gray-900/60 border border-gray-800/80 shadow-inner">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
