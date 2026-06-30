import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiEdit3, FiFolder, FiImage } from 'react-icons/fi';
import { AdminLayout } from '../components/AdminLayout';
import { blogsAPI, filesAPI, imagesAPI } from '../api';
import { createExcerpt, formatBytes, formatDate } from '../utils/format';

export const DashboardPage = () => {
  const [stats, setStats] = useState({ images: 0, files: 0, blogs: 0, publishedBlogs: 0 });
  const [recentImages, setRecentImages] = useState([]);
  const [recentFiles, setRecentFiles] = useState([]);
  const [recentBlogs, setRecentBlogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [imageStats, fileStats, blogStats, imageList, fileList, blogList] = await Promise.all([
          imagesAPI.getStats(),
          filesAPI.getStats(),
          blogsAPI.getStats(),
          imagesAPI.getAll({ limit: 4 }),
          filesAPI.getAll({ limit: 4 }),
          blogsAPI.getAll({ limit: 4 })
        ]);

        setStats({
          images: imageStats.data.total,
          files: fileStats.data.total,
          blogs: blogStats.data.total,
          publishedBlogs: blogStats.data.published
        });
        setRecentImages(imageList.data);
        setRecentFiles(fileList.data);
        setRecentBlogs(blogList.data);
      } catch (error) {
        console.error('Error loading dashboard', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const cards = [
    {
      label: 'Total Images',
      value: stats.images,
      icon: FiImage,
      accent: 'from-cyan-400 to-sky-500'
    },
    {
      label: 'Research Files',
      value: stats.files,
      icon: FiFolder,
      accent: 'from-emerald-400 to-teal-500'
    },
    {
      label: 'Published Blogs',
      value: stats.publishedBlogs,
      icon: FiEdit3,
      accent: 'from-amber-300 to-orange-500'
    }
  ];

  return (
    <AdminLayout
      title="Dashboard"
      description="A single place to monitor uploads, publishing activity, and recent website content."
      actions={
        <>
          <Link to="/admin/images" className="btn-secondary">
            Add image
          </Link>
          <Link to="/admin/blogs" className="btn-primary">
            New blog post
          </Link>
        </>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {cards.map((card) => {
              const Icon = card.icon;

              return (
                <div key={card.label} className="section-shell">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{card.label}</p>
                      <p className="mt-4 text-4xl font-bold">{loading ? '...' : card.value}</p>
                    </div>
                    <div className={`rounded-3xl bg-gradient-to-br ${card.accent} p-3 text-slate-950`}>
                      <Icon className="text-xl" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="section-shell">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Recent writing</p>
                <h2 className="mt-2 text-2xl font-bold">Latest blog activity</h2>
              </div>
              <Link to="/admin/blogs" className="text-sm font-semibold text-cyan-600 dark:text-cyan-300">
                Manage blogs
              </Link>
            </div>

            <div className="space-y-4">
              {recentBlogs.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No blog posts yet. Create your first post from the Blogs section.
                </p>
              ) : (
                recentBlogs.map((blog) => (
                  <div
                    key={blog.id}
                    className="rounded-[24px] border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold">{blog.title}</h3>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          {formatDate(blog.createdAt)} • {blog.views} views
                        </p>
                      </div>
                      <span className="tag-pill">{blog.published ? 'Published' : 'Draft'}</span>
                    </div>
                    <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                      {blog.description || createExcerpt(blog.content, 120)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="section-shell">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Quick actions</p>
            <div className="mt-4 space-y-3">
              {[
                { label: 'Upload new gallery image', href: '/admin/images' },
                { label: 'Add research file', href: '/admin/files' },
                { label: 'Update public settings', href: '/admin/settings' }
              ].map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-white/60 px-4 py-3 text-sm font-medium hover:border-cyan-300 dark:border-white/10 dark:bg-white/5"
                >
                  <span>{item.label}</span>
                  <FiArrowRight />
                </Link>
              ))}
            </div>
          </div>

          <div className="section-shell">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Latest files</h2>
              <Link to="/admin/files" className="text-sm font-semibold text-cyan-600 dark:text-cyan-300">
                Open library
              </Link>
            </div>
            <div className="space-y-3">
              {recentFiles.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No research files uploaded yet.</p>
              ) : (
                recentFiles.map((file) => (
                  <div
                    key={file.id}
                    className="rounded-2xl border border-slate-200/70 bg-white/70 p-4 dark:border-white/10 dark:bg-white/5"
                  >
                    <p className="font-semibold">{file.fileName}</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {file.fileType.toUpperCase()} • {formatBytes(file.size)} • {formatDate(file.uploadedAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="section-shell">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Latest gallery items</h2>
              <Link to="/admin/images" className="text-sm font-semibold text-cyan-600 dark:text-cyan-300">
                Manage images
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {recentImages.length === 0 ? (
                <p className="col-span-2 text-sm text-slate-500 dark:text-slate-400">
                  Upload a few visuals to populate your gallery.
                </p>
              ) : (
                recentImages.map((image) => (
                  <div key={image.id} className="overflow-hidden rounded-[24px] border border-white/10">
                    <img src={image.url} alt={image.title} className="h-32 w-full object-cover" />
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};
