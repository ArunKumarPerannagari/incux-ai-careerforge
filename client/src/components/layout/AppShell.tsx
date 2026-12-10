import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  Mic,
  FileText,
  Map,
  Code2,
  Building2,
  Briefcase,
  Sparkles,
  Award,
  UserCircle,
  Users,
  FolderKanban,
  BarChart3,
  ShieldCheck,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  Bell,
  ChevronDown,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { IncuXLogo } from '../brand/IncuXLogo';
import { cn } from '../../lib/cn';

interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

const STUDENT_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'Prep Hub', to: '/prep', icon: <BookOpen className="h-4 w-4" /> },
  { label: 'AI Assessments', to: '/assessments', icon: <ClipboardCheck className="h-4 w-4" /> },
  { label: 'Mock Interviews', to: '/interviews', icon: <Mic className="h-4 w-4" /> },
  { label: 'Resume Studio', to: '/resume', icon: <FileText className="h-4 w-4" /> },
  { label: 'Career Roadmap', to: '/roadmap', icon: <Map className="h-4 w-4" /> },
  { label: 'Coding Arena', to: '/coding', icon: <Code2 className="h-4 w-4" /> },
  { label: 'Company Prep', to: '/companies', icon: <Building2 className="h-4 w-4" /> },
  { label: 'Job Discovery', to: '/jobs', icon: <Briefcase className="h-4 w-4" /> },
  { label: 'AI Career Mentor', to: '/mentor', icon: <Sparkles className="h-4 w-4" /> },
  { label: 'Readiness Score', to: '/readiness', icon: <Award className="h-4 w-4" /> },
  { label: 'Profile', to: '/profile', icon: <UserCircle className="h-4 w-4" /> },
];

const ADMIN_NAV: NavItem[] = [
  { label: 'Overview Analytics', to: '/admin', icon: <BarChart3 className="h-4 w-4" /> },
  { label: 'Students', to: '/admin/students', icon: <Users className="h-4 w-4" /> },
  { label: 'Content Bank', to: '/admin/content', icon: <FolderKanban className="h-4 w-4" /> },
  { label: 'Job Listings', to: '/admin/jobs', icon: <Briefcase className="h-4 w-4" /> },
  { label: 'Reports & Audit', to: '/admin/reports', icon: <ShieldCheck className="h-4 w-4" /> },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{ _id: string; title: string; message: string; read: boolean }>
  >([]);

  useEffect(() => {
    setNotifOpen(false);
    setProfileOpen(false);
    if (user?.role === 'student') {
      apiRequest<{ notifications: typeof notifications }>('/student/notifications')
        .then((r) => setNotifications(r.notifications))
        .catch(() => {});
    }
  }, [user?.role, location.pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markRead = async (id: string) => {
    await apiRequest(`/student/notifications/${id}/read`, { method: 'PATCH' });
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
  };

  const navItems = user?.role === 'admin' ? ADMIN_NAV : STUDENT_NAV;

  const handleLogout = async () => {
    await logout();
    navigate(user?.role === 'admin' ? '/admin/login' : '/login');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800/80">
        <NavLink to={user?.role === 'admin' ? '/admin' : '/dashboard'} onClick={() => setMobileOpen(false)}>
          <IncuXLogo size={32} />
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 min-h-0 space-y-1 overflow-y-auto p-3" aria-label="Primary navigation">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/admin' || item.to === '/dashboard'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                isActive
                  ? 'bg-gradient-to-r from-indigo-600/15 to-violet-600/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
              )
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="shrink-0 border-t border-slate-200 p-4 dark:border-slate-800/80">
        <div className="mb-3 rounded-xl bg-slate-100/80 p-3 dark:bg-slate-900/80">
          <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{user?.fullName}</p>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{user?.email}</p>
          <span className="mt-1.5 inline-block rounded-md bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-500">
            {user?.role}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-[#050814] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white dark:border-slate-800/80 dark:bg-[#090E1E] lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="fixed inset-y-0 left-0 w-72 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#090E1E]">
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#050814]/85 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              <span>{user?.role === 'admin' ? 'Administration Console' : 'Career Readiness Workspace'}</span>
            </div>
          </div>

          <div className="relative flex items-center gap-2.5">
            {user?.role === 'student' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((o) => !o)}
                  aria-label="Notifications"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-[#0B1120]">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Notifications</p>
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500">All caught up.</p>
                    ) : (
                      <div className="max-h-60 space-y-2 overflow-y-auto">
                        {notifications.slice(0, 5).map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={() => markRead(n._id)}
                            className={`w-full rounded-xl p-2.5 text-left text-xs transition ${
                              n.read
                                ? 'bg-slate-50 text-slate-500 dark:bg-slate-900/50'
                                : 'bg-indigo-500/10 text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            <div className="font-semibold">{n.title}</div>
                            <div className="mt-0.5 text-[11px] opacity-80">{n.message}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-600" />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="Account menu"
                className="flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <UserCircle className="h-4 w-4 text-indigo-500" />
                <span className="hidden max-w-[110px] truncate sm:inline">{user?.fullName?.split(' ')[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-[#0B1120]">
                  <div className="border-b border-slate-200 px-3 py-2 dark:border-slate-800">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">{user?.fullName}</p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{user?.email}</p>
                  </div>
                  <div className="mt-1 space-y-1">
                    {user?.role === 'student' && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/profile');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <UserCircle className="h-3.5 w-3.5 text-indigo-500" />
                        Profile
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
