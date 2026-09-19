import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useNavigate } from 'react-router-dom';

const Topbar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between px-6 transition-colors">
      <div>
        <h2 className="text-lg font-semibold text-gray-800 dark:text-white">Dashboard</h2>
      </div>

      <div className="flex items-center gap-4">
        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition"
          title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
        >
          {isDark ? (
            <span className="text-yellow-400 text-xl">☀️</span>
          ) : (
            <span className="text-slate-600 text-xl">🌙</span>
          )}
        </button>

        <div className="text-right">
          <p className="text-sm font-medium text-gray-800 dark:text-white">{user?.email}</p>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            {user?.role?.replace('_', ' ')}
          </p>
        </div>

        <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-medium">
          {user?.email?.charAt(0).toUpperCase() || 'U'}
        </div>

        <button
          onClick={handleLogout}
          className="text-sm text-red-600 hover:text-red-700 font-medium"
        >
          Logout
        </button>
      </div>
    </header>
  );
};

export default Topbar;