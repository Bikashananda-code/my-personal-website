import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { AdminLayout } from '../components/AdminLayout';
import { settingsAPI } from '../api';

const initialSettings = {
  siteName: '',
  role: '',
  tagline: '',
  heroDescription: '',
  aboutTitle: '',
  aboutDescription: '',
  email: '',
  phone: '',
  location: '',
  githubUrl: '',
  linkedinUrl: '',
  facebookUrl: '',
  instagramUrl: '',
  youtubeUrl: ''
};

export const SettingsPage = () => {
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await settingsAPI.get();
        setSettings({ ...initialSettings, ...data });
      } catch (error) {
        toast.error('Unable to load site settings.');
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setSettings((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      await settingsAPI.update(settings);
      toast.success('Public site settings saved.');
    } catch (error) {
      toast.error('Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Settings"
      description="Control the public-facing identity, biography, and contact information shown across your website."
    >
      <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-2">
        <section className="section-shell space-y-5">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Identity</p>
            <h2 className="mt-2 text-2xl font-bold">Brand and hero copy</h2>
          </div>

          {[
            ['siteName', 'Site name', 'Bikash Bhattarai'],
            ['role', 'Role', 'AI & IoT Engineer'],
            ['tagline', 'Tagline', 'Building AI and IoT solutions for Nepal'],
            ['aboutTitle', 'About title', 'From farming to future tech']
          ].map(([name, label, placeholder]) => (
            <div key={name}>
              <label className="field-label">{label}</label>
              <input
                name={name}
                value={settings[name]}
                onChange={handleChange}
                className="input-shell"
                placeholder={placeholder}
                disabled={loading}
              />
            </div>
          ))}

          <div>
            <label className="field-label">Hero description</label>
            <textarea
              name="heroDescription"
              value={settings.heroDescription}
              onChange={handleChange}
              className="textarea-shell"
              placeholder="What visitors should understand about your work right away."
              disabled={loading}
            />
          </div>

          <div>
            <label className="field-label">About description</label>
            <textarea
              name="aboutDescription"
              value={settings.aboutDescription}
              onChange={handleChange}
              className="textarea-shell"
              placeholder="Longer introduction shown on the public home page."
              disabled={loading}
            />
          </div>
        </section>

        <section className="section-shell space-y-5">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Contact</p>
            <h2 className="mt-2 text-2xl font-bold">Contact and social links</h2>
          </div>

          {[
            ['email', 'Email', 'hello@example.com'],
            ['phone', 'Phone', '+977-9805808089'],
            ['location', 'Location', 'Pokhara, Nepal'],
            ['githubUrl', 'GitHub URL', 'https://github.com/username'],
            ['linkedinUrl', 'LinkedIn URL', 'https://linkedin.com/in/username'],
            ['facebookUrl', 'Facebook URL', 'https://facebook.com/username'],
            ['instagramUrl', 'Instagram URL', 'https://instagram.com/username'],
            ['youtubeUrl', 'YouTube URL', 'https://youtube.com/@username']
          ].map(([name, label, placeholder]) => (
            <div key={name}>
              <label className="field-label">{label}</label>
              <input
                name={name}
                value={settings[name]}
                onChange={handleChange}
                className="input-shell"
                placeholder={placeholder}
                disabled={loading}
              />
            </div>
          ))}
        </section>

        <div className="xl:col-span-2">
          <button type="submit" disabled={saving || loading} className="btn-primary">
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </AdminLayout>
  );
};
