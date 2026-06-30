import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  FiGrid,
  FiImage,
  FiFolder,
  FiEdit3,
  FiSettings,
  FiMoon,
  FiSun,
  FiLogOut,
  FiMenu,
  FiX,
  FiArrowUpRight
} from 'react-icons/fi';
import { useAuthStore } from '../store';

const menuItems = [
  { label: 'Dashboard', href: '/admin', icon: FiGrid },
  { label: 'Upload Images', href: '/admin/images', icon: FiImage },
  { label: 'Research Files', href: '/admin/files', icon: FiFolder },
  { label: 'Projects', href: '/admin/projects', icon: FiEdit3 },
  { label: 'Blogs', href: '/admin/blogs', icon: FiEdit3 },
  { label: 'Settings', href: '/admin/settings', icon: FiSettings }
];

export const Sidebar = () => {
  const [open, setOpen] = useState(false);
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const isDark = useAuthStore((state) => state.isDark);
  const toggleDarkMode = useAuthStore((state) => state.toggleDarkMode);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeSidebar = () => {
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="glass-panel fixed left-4 top-4 z-50 inline-flex h-12 w-12 items-center justify-center rounded-2xl md:hidden"
      >
        <FiMenu className="text-lg" />
      </button>

      <div
        className={`fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition md:hidden ${
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={closeSidebar}
      />

      <aside
        className={`glass-panel fixed inset-y-4 left-4 z-50 flex w-[280px] flex-col rounded-[32px] p-5 transition md:sticky md:top-4 md:h-[calc(100vh-2rem)] md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-[120%]'
        }`}
      >
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-300/80">Admin Panel</p>
            <h1 className="mt-2 text-2xl font-bold">Portfolio CMS</h1>
          </div>

          <button
            type="button"
            onClick={closeSidebar}
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 md:hidden"
          >
            <FiX />
          </button>
        </div>

        <div className="mb-6 rounded-3xl border border-white/10 bg-white/10 p-4">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Signed in as</p>
          <p className="mt-2 text-lg font-semibold">{user?.username || 'Admin'}</p>
          <p className="mt-1 text-sm text-slate-400">Manage your website content in one place.</p>
        </div>

        <nav className="flex-1 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.href}
                to={item.href}
                onClick={closeSidebar}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-400/25 to-emerald-300/15 text-white shadow-lg'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="text-base" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <Link
          to="/"
          className="mt-6 flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-slate-200 hover:bg-white/10"
        >
          <span>View Website</span>
          <FiArrowUpRight />
        </Link>

        <div className="mt-4 space-y-3">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium hover:bg-white/10"
          >
            <span>{isDark ? 'Switch to light mode' : 'Switch to dark mode'}</span>
            {isDark ? <FiSun /> : <FiMoon />}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-between rounded-2xl bg-rose-500 px-4 py-3 text-sm font-semibold text-white hover:bg-rose-400"
          >
            <span>Logout</span>
            <FiLogOut />
          </button>
        </div>
      </aside>
    </>
  );
};
