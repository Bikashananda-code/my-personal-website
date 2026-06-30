import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { FiMenu, FiX, FiArrowUpRight, FiSun, FiMoon } from 'react-icons/fi';
import { useAuthStore } from '../store';
import { settingsAPI } from '../api';

const publicLinks = [
  { label: 'Home', href: '/' },
  { label: 'Projects', href: '/projects' },
  { label: 'Blogs', href: '/blog' },
  { label: 'Research', href: '/research' },
  { label: 'Gallery', href: '/gallery' }
];

export const PublicLayout = ({ children }) => {
  const [settings, setSettings] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const isDark = useAuthStore((state) => state.isDark);
  const toggleDarkMode = useAuthStore((state) => state.toggleDarkMode);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data } = await settingsAPI.get();
        setSettings(data);
      } catch (error) {
        console.error('Unable to load site settings', error);
      }
    };

    fetchSettings();
  }, []);

  return (
    <div className="relative z-10 min-h-screen">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-white/55 backdrop-blur-2xl dark:bg-slate-950/45">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <Link to="/" className="min-w-0">
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-600 dark:text-cyan-300">Portfolio</p>
            <h1 className="truncate text-lg font-bold sm:text-xl">{settings?.siteName || 'Portfolio CMS'}</h1>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {publicLinks.map((link) => (
              <NavLink
                key={link.href}
                to={link.href}
                className={({ isActive }) =>
                  `text-sm font-medium ${isActive ? 'text-cyan-600 dark:text-cyan-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200/70 bg-white/70 text-slate-700 hover:bg-slate-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            >
              {isDark ? <FiSun /> : <FiMoon />}
            </button>
            <Link to="/login" className="btn-secondary">
              Admin Login
            </Link>
            <Link to="/admin" className="btn-primary">
              Dashboard
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((current) => !current)}
            className="glass-panel inline-flex h-11 w-11 items-center justify-center rounded-2xl md:hidden"
          >
            {menuOpen ? <FiX /> : <FiMenu />}
          </button>
        </div>

        {menuOpen ? (
          <div className="border-t border-white/10 px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3">
              {publicLinks.map((link) => (
                <NavLink
                  key={link.href}
                  to={link.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-2xl px-4 py-3 text-sm font-medium hover:bg-white/10"
                >
                  {link.label}
                </NavLink>
              ))}

              <button
                type="button"
                onClick={() => {
                  toggleDarkMode();
                  setMenuOpen(false);
                }}
                className="btn-secondary"
              >
                {isDark ? 'Light mode' : 'Dark mode'}
              </button>
              <Link to="/admin" onClick={() => setMenuOpen(false)} className="btn-primary">
                Open Dashboard
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      {children}

      <footer className="border-t border-white/10 bg-white/50 py-10 backdrop-blur-2xl dark:bg-slate-950/40">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-600 dark:text-cyan-300">Contact</p>
            <h2 className="text-2xl font-bold">{settings?.siteName || 'Portfolio CMS'}</h2>
            <p className="max-w-xl text-sm text-slate-600 dark:text-slate-400">
              {settings?.heroDescription ||
                'A content-managed personal website for blogs, research files, and galleries.'}
            </p>
          </div>

          <div className="grid gap-2 text-sm text-slate-600 dark:text-slate-400">
            <a href={`mailto:${settings?.email || 'hello@example.com'}`} className="hover:text-cyan-500">
              {settings?.email || 'hello@example.com'}
            </a>
            <p>{settings?.location || 'Pokhara, Nepal'}</p>
            <Link to="/admin" className="inline-flex items-center gap-2 text-cyan-600 dark:text-cyan-300">
              Manage content <FiArrowUpRight />
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
