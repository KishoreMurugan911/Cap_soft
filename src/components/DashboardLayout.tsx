import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  LayoutDashboard, FileText, Users, BarChart3, Settings, LogOut, 
  Sun, Moon, Search, Bell, Menu, X, User as UserIcon, ShieldAlert, Trash2
} from 'lucide-react';
import BackgroundBlobs from './BackgroundBlobs';
import CapAiLogo from './CapAiLogo';

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout, addToast } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Sample real-time-like notifications
  const [notifications, setNotifications] = useState([
    { id: 1, text: 'Submission SUB-92041 status updated to Under Review', unread: true },
    { id: 2, text: 'Sarah Jenkins requested corrections on SUB-91998', unread: true },
    { id: 3, text: 'New comment added on Cloud Migration Plan', unread: false }
  ]);

  const unreadCount = notifications.filter(n => n.unread).length;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/submissions?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['user', 'reviewer', 'admin'] },
    { name: 'Submissions', path: '/submissions', icon: FileText, roles: ['user', 'reviewer', 'admin'] },
    { name: 'Users', path: '/users', icon: Users, roles: ['admin'] },
    { name: 'Analytics & Reports', path: '/reports', icon: BarChart3, roles: ['reviewer', 'admin'] },
    { name: 'Settings', path: '/settings', icon: Settings, roles: ['user', 'reviewer', 'admin'] }
  ];

  const allowedMenuItems = menuItems.filter(item => user && item.roles.includes(user.role));

  return (
    <div className="relative min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans overflow-x-hidden transition-colors duration-300">
      <BackgroundBlobs />

      {/* Top Header */}
      <header className="relative z-30 h-16 border-b border-slate-200/50 dark:border-white/10 bg-white/70 dark:bg-white/5 backdrop-blur-xl flex items-center justify-between px-6 md:px-8">
        <div className="flex items-center gap-3">
          <button 
            className="md:hidden p-1.5 hover:bg-slate-200/50 dark:hover:bg-white/5 rounded-lg text-slate-500 dark:text-slate-400"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          
          <Link to="/dashboard" className="flex items-center gap-2">
            <CapAiLogo showText={true} size="md" />
          </Link>
        </div>

        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex relative items-center">
          <input 
            type="text" 
            placeholder="Search submissions..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-full py-1.5 px-4 pl-10 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 text-slate-800 dark:text-slate-200 placeholder-slate-400 transition-all focus:w-80"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
        </form>

        {/* Right Nav Options */}
        <div className="flex items-center gap-4">
          {/* Theme Toggle */}
          <button 
            onClick={toggleTheme} 
            className="p-2 hover:bg-slate-200/50 dark:hover:bg-white/5 rounded-full text-slate-500 dark:text-slate-400 transition-colors"
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button 
              onClick={() => { setNotifOpen(!notifOpen); setProfileOpen(false); }}
              className="p-2 hover:bg-slate-200/50 dark:hover:bg-white/5 rounded-full text-slate-500 dark:text-slate-400 transition-colors relative"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-indigo-500 rounded-full border-2 border-white dark:border-slate-950"></span>
              )}
            </button>

            {notifOpen && (
              <div className="fixed top-16 left-4 right-4 sm:absolute sm:top-auto sm:left-auto sm:right-0 sm:w-80 sm:mt-2 bg-white dark:bg-slate-900/95 border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl backdrop-blur-xl p-4 z-50 text-slate-800 dark:text-slate-100">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-white/5">
                  <h4 className="font-semibold text-sm">Notifications</h4>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button 
                        onClick={() => {
                          setNotifications(notifications.map(n => ({ ...n, unread: false })));
                          addToast('Marked all as read', 'info');
                        }}
                        className="text-[11px] text-indigo-500 hover:underline font-medium"
                      >
                        Mark read
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button 
                        onClick={() => {
                          setNotifications([]);
                          addToast('Cleared all notifications', 'success');
                        }}
                        className="text-[11px] text-red-500 hover:underline font-medium"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 dark:text-slate-500 text-xs">
                      No notifications available
                    </div>
                  ) : (
                    notifications.map(n => (
                      <div 
                        key={n.id} 
                        className={`p-2.5 rounded-xl text-xs flex justify-between items-start gap-2 transition-all ${
                          n.unread 
                            ? 'bg-indigo-500/5 dark:bg-indigo-500/10 border-l-2 border-indigo-500' 
                            : 'hover:bg-slate-50 dark:hover:bg-white/5'
                        }`}
                      >
                        <div 
                          className="flex-1 cursor-pointer"
                          onClick={() => {
                            if (n.unread) {
                              setNotifications(notifications.map(item => item.id === n.id ? { ...item, unread: false } : item));
                            }
                          }}
                        >
                          <p className={n.unread ? 'font-medium text-slate-900 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'}>
                            {n.text}
                          </p>
                        </div>
                        <button 
                          onClick={() => {
                            setNotifications(notifications.filter(item => item.id !== n.id));
                            addToast('Notification deleted', 'info');
                          }}
                          className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1 rounded hover:bg-slate-100 dark:hover:bg-white/5 shrink-0"
                          title="Delete notification"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Menu */}
          <div className="relative" ref={profileRef}>
            <button 
              onClick={() => { setProfileOpen(!profileOpen); setNotifOpen(false); }}
              className="flex items-center gap-2 pl-3 border-l border-slate-200 dark:border-white/10"
            >
              <div className="text-right hidden md:block">
                <p className="text-xs font-semibold">{user?.first_name} {user?.last_name}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">{user?.role === 'admin' ? 'Super Admin' : user?.role}</p>
              </div>
              <img 
                src={`https://ui-avatars.com/api/?name=${user?.first_name}+${user?.last_name}&background=6366f1&color=fff`} 
                alt="Avatar" 
                className="w-8 h-8 rounded-full border border-slate-200 dark:border-white/20 hover:scale-105 transition-transform" 
              />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900/95 border border-slate-200 dark:border-white/10 rounded-2xl shadow-2xl backdrop-blur-xl p-2 z-50 text-slate-800 dark:text-slate-100">
                <div className="px-3 py-2 border-b border-slate-100 dark:border-white/5">
                  <p className="text-sm font-semibold truncate">{user?.first_name} {user?.last_name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 text-[9px] font-bold tracking-widest uppercase bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 rounded">
                    {user?.role}
                  </span>
                </div>
                <div className="p-1 flex flex-col gap-1">
                  <Link 
                    to="/settings" 
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-slate-50 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 transition-colors"
                  >
                    <UserIcon className="w-4 h-4" />
                    My Profile
                  </Link>
                  {user?.role === 'admin' && (
                    <Link 
                      to="/users" 
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm hover:bg-slate-50 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 transition-colors"
                    >
                      <ShieldAlert className="w-4 h-4" />
                      User Administration
                    </Link>
                  )}
                  <button 
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 w-full text-left px-3 py-2 rounded-lg text-sm hover:bg-red-500/10 text-red-500 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout Session
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Layout with Sidebar */}
      <div className="flex flex-1 relative z-10 overflow-hidden">
        {/* Sidebar Desktop */}
        <aside className="hidden md:flex w-64 border-r border-slate-200/50 dark:border-white/10 bg-white/40 dark:bg-white/5 backdrop-blur-md p-4 flex-col justify-between gap-2">
          <div className="flex flex-col gap-1">
            <div className="px-3 py-2 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
              Main Navigation
            </div>
            {allowedMenuItems.map(item => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 border
                    ${isActive 
                      ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-600 dark:text-indigo-400 shadow-sm' 
                      : 'border-transparent hover:bg-slate-100 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : ''}`} />
                  {item.name}
                </Link>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200/50 dark:border-white/5 flex flex-col gap-1.5">
            <button 
              onClick={handleLogout}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium hover:bg-red-500/10 text-red-500 transition-all border border-transparent"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Mobile Sidebar */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 z-40 flex">
            <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}></div>
            <aside className="relative w-64 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-white/10 p-4 flex flex-col justify-between gap-4 z-50">
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between pb-4 mb-2 border-b border-slate-100 dark:border-white/5">
                  <span className="font-bold text-base tracking-tight text-indigo-500">Navigation</span>
                  <button onClick={() => setMobileMenuOpen(false)} className="p-1 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>
                {allowedMenuItems.map(item => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path || (item.path !== '/dashboard' && location.pathname.startsWith(item.path));
                  return (
                    <Link
                      key={item.name}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium border transition-all
                        ${isActive 
                          ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-600 dark:text-indigo-400' 
                          : 'border-transparent text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
                        }`}
                    >
                      <Icon className="w-4 h-4" />
                      {item.name}
                    </Link>
                  );
                })}
              </div>
              <button 
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium bg-red-500/10 text-red-500 w-full text-left"
              >
                <LogOut className="w-4 h-4" />
                Logout Session
              </button>
            </aside>
          </div>
        )}

        {/* Workspace panel */}
        <main className="flex-1 overflow-y-auto px-4 md:px-8 py-6 flex flex-col gap-6 relative z-10">
          {children}
        </main>
      </div>

      {/* Footer bar */}
      <footer className="relative z-20 h-8 bg-slate-100/80 dark:bg-slate-900/80 backdrop-blur-md border-t border-slate-200/50 dark:border-white/5 px-6 flex items-center justify-between text-[10px] text-slate-500 font-mono">
        <div className="flex gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
            System: Connected
          </span>
          <span className="hidden sm:inline">Load: 8.4%</span>
        </div>
        <div className="flex gap-4 uppercase tracking-widest">
          <span>Enterprise Secure</span>
          <span>v1.0.4</span>
        </div>
      </footer>
    </div>
  );
};
export default DashboardLayout;
