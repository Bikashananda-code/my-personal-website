import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../api';
import { useAuthStore } from '../store';

export const LoginPage = () => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('changeme123');
  const [loading, setLoading] = useState(false);
  const token = useAuthStore((state) => state.token);
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  useEffect(() => {
    if (token) {
      navigate('/admin', { replace: true });
    }
  }, [navigate, token]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const { data } = await authAPI.login(username.trim(), password);
      login(data.token, data.user);
      toast.success('Welcome back.');
      navigate('/admin', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="glass-panel grid w-full max-w-5xl overflow-hidden rounded-[40px] lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-8 border-b border-white/10 p-8 sm:p-12 lg:border-b-0 lg:border-r">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-300">Portfolio CMS</p>
            <h1 className="max-w-xl text-4xl font-bold sm:text-5xl">
              Manage your personal website without touching code again.
            </h1>
            <p className="max-w-xl text-sm leading-7 text-slate-600 dark:text-slate-300">
              Publish blogs, upload research files, organize gallery images, and refresh your public
              website from one responsive admin workspace.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              'Drag-and-drop uploads',
              'Dynamic blog pages',
              'Public portfolio + admin dashboard'
            ].map((item) => (
              <div key={item} className="rounded-[26px] border border-white/10 bg-white/10 p-4 text-sm">
                {item}
              </div>
            ))}
          </div>

          <Link to="/" className="btn-secondary">
            Back to website
          </Link>
        </section>

        <section className="bg-slate-950/70 p-8 text-slate-100 sm:p-12">
          <div className="mb-8">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-300">Admin Login</p>
            <h2 className="mt-3 text-3xl font-bold">Sign in to the dashboard</h2>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="field-label">Username</label>
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="input-shell"
                placeholder="admin"
              />
            </div>

            <div>
              <label className="field-label">Password</label>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="input-shell"
                placeholder="changeme123"
              />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in...' : 'Open Dashboard'}
            </button>
          </form>

          <div className="mt-6 rounded-[24px] border border-cyan-400/20 bg-cyan-500/10 p-4 text-sm text-cyan-100">
            Default credentials: <strong>admin</strong> / <strong>changeme123</strong>
          </div>
        </section>
      </div>
    </div>
  );
};
