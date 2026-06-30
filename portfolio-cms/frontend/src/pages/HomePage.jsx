import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiBookOpen, FiCpu, FiFolder, FiImage, FiExternalLink } from 'react-icons/fi';
import { PublicLayout } from '../components/PublicLayout';
import { blogsAPI, filesAPI, imagesAPI, projectsAPI, settingsAPI } from '../api';
import { createExcerpt, formatDate } from '../utils/format';

const focusAreas = [
  {
    title: 'Research-driven systems',
    description: 'Projects grounded in real experimentation, documentation, and iterative improvement.',
    icon: FiBookOpen
  },
  {
    title: 'AI and IoT prototypes',
    description: 'Connected products, smart sensors, and automation ideas translated into practical builds.',
    icon: FiCpu
  },
  {
    title: 'Open knowledge sharing',
    description: 'Writing, files, and visual documentation that make progress visible and reusable.',
    icon: FiFolder
  }
];

export const HomePage = () => {
  const [settings, setSettings] = useState(null);
  const [blogs, setBlogs] = useState([]);
  const [files, setFiles] = useState([]);
  const [images, setImages] = useState([]);
  const [projects, setProjects] = useState([]);
  const [stats, setStats] = useState({ images: 0, files: 0, blogs: 0, projects: 0 });

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [settingsRes, blogsRes, filesRes, imagesRes, projectsRes, imageStatsRes, fileStatsRes, blogStatsRes, projectStatsRes] =
          await Promise.all([
            settingsAPI.get(),
            blogsAPI.getAll({ published: true, limit: 3 }),
            filesAPI.getAll({ limit: 3 }),
            imagesAPI.getAll({ limit: 4 }),
            projectsAPI.getAll({ published: true, limit: 3 }),
            imagesAPI.getStats(),
            filesAPI.getStats(),
            blogsAPI.getStats(),
            projectsAPI.getStats()
          ]);

        setSettings(settingsRes.data);
        setBlogs(blogsRes.data);
        setFiles(filesRes.data);
        setImages(imagesRes.data);
        setProjects(projectsRes.data);
        setStats({
          images: imageStatsRes.data.total,
          files: fileStatsRes.data.total,
          blogs: blogStatsRes.data.published,
          projects: projectStatsRes.data.published
        });
      } catch (error) {
        console.error('Unable to load home page data', error);
      }
    };

    fetchHomeData();
  }, []);

  return (
    <PublicLayout>
      <section className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="section-shell overflow-hidden">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-600 dark:text-cyan-300">
              {settings?.role || 'AI & IoT Engineer'}
            </p>
            <h1 className="mt-5 max-w-3xl text-5xl font-bold leading-tight sm:text-6xl">
              {settings?.siteName || 'Portfolio CMS'}
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 dark:text-slate-300">
              {settings?.heroDescription ||
                'A modern personal website for publishing research, showcasing visuals, and sharing long-form ideas.'}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/projects" className="btn-primary">
                View projects
              </Link>
              <Link to="/blog" className="btn-secondary">
                Read latest posts
              </Link>
              <Link to="/research" className="btn-secondary">
                Open research library
              </Link>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-4">
              {[
                { label: 'Published projects', value: stats.projects },
                { label: 'Published blogs', value: stats.blogs },
                { label: 'Research files', value: stats.files },
                { label: 'Gallery images', value: stats.images }
              ].map((item) => (
                <div key={item.label} className="rounded-[24px] border border-white/10 bg-white/50 p-4 dark:bg-white/5">
                  <p className="text-sm text-slate-500 dark:text-slate-400">{item.label}</p>
                  <p className="mt-3 text-3xl font-bold">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6">
            <div className="section-shell">
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">About</p>
              <h2 className="mt-3 text-3xl font-bold">{settings?.aboutTitle || 'About this work'}</h2>
              <p className="mt-4 text-sm leading-8 text-slate-600 dark:text-slate-300">
                {settings?.aboutDescription ||
                  'This site combines portfolio updates, a searchable file library, and a blog system so new work can be managed without editing source code.'}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {(images.length ? images : Array.from({ length: 2 })).slice(0, 2).map((image, index) => (
                <div
                  key={image?.id || index}
                  className="overflow-hidden rounded-[28px] border border-white/10 bg-white/60 dark:bg-white/5"
                >
                  {image?.url ? (
                    <img src={image.url} alt={image.title} className="h-48 w-full object-cover" />
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-gradient-to-br from-cyan-400/20 to-emerald-400/20">
                      <FiImage className="text-3xl text-cyan-600 dark:text-cyan-300" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          {focusAreas.map((area) => {
            const Icon = area.icon;

            return (
              <article key={area.title} className="section-shell">
                <div className="inline-flex rounded-3xl bg-cyan-500/15 p-3 text-cyan-600 dark:text-cyan-300">
                  <Icon className="text-2xl" />
                </div>
                <h2 className="mt-5 text-2xl font-bold">{area.title}</h2>
                <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-400">{area.description}</p>
              </article>
            );
          })}
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="section-shell">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Featured</p>
                <h2 className="mt-2 text-3xl font-bold">Recent projects</h2>
              </div>
              <Link to="/projects" className="btn-secondary">
                View all
              </Link>
            </div>

            <div className="space-y-4">
              {projects.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No published projects yet.</p>
              ) : (
                projects.map((project) => (
                  <article
                    key={project.id}
                    className="rounded-[26px] border border-slate-200/70 bg-white/70 p-5 hover:border-cyan-300 dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-lg font-bold">{project.title}</h3>
                      <FiArrowRight className="shrink-0" />
                    </div>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      {project.techStack || 'Multi-tech'} • {formatDate(project.createdAt || project.updatedAt)}
                    </p>
                    <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-400">
                      {project.description || 'No description yet.'}
                    </p>
                  </article>
                ))
              )}
            </div>
          </section>

          <section className="section-shell">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Latest writing</p>
                <h2 className="mt-2 text-2xl font-bold">Recent blog posts</h2>
              </div>
              <Link to="/blog" className="btn-secondary">
                View all
              </Link>
            </div>

            <div className="space-y-4">
              {blogs.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No published posts yet.</p>
              ) : (
                blogs.map((blog) => (
                  <Link
                    key={blog.id}
                    to={`/blog/${blog.slug}`}
                    className="block rounded-[26px] border border-slate-200/70 bg-white/70 p-5 hover:border-cyan-300 dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="text-lg font-bold">{blog.title}</h3>
                      <FiArrowRight className="shrink-0" />
                    </div>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      {formatDate(blog.createdAt)} • {blog.category || 'General'}
                    </p>
                    <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-400">
                      {blog.description || createExcerpt(blog.content, 120)}
                    </p>
                  </Link>
                ))
              )}
            </div>
          </section>
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <section className="section-shell">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Research library</p>
                <h2 className="mt-2 text-2xl font-bold">Latest uploads</h2>
              </div>
              <Link to="/research" className="btn-secondary">
                Browse files
              </Link>
            </div>

            <div className="space-y-4">
              {files.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No research files available yet.</p>
              ) : (
                files.map((file) => (
                  <div
                    key={file.id}
                    className="rounded-[26px] border border-slate-200/70 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5"
                  >
                    <h3 className="text-lg font-bold">{file.fileName}</h3>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      {file.fileType.toUpperCase()} • {formatDate(file.uploadedAt)}
                    </p>
                    {file.description ? (
                      <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-400">{file.description}</p>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </section>
    </PublicLayout>
  );
};
