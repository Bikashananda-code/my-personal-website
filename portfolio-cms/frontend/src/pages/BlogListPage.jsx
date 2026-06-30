import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiSearch } from 'react-icons/fi';
import { PublicLayout } from '../components/PublicLayout';
import { blogsAPI } from '../api';
import { createExcerpt, formatDate } from '../utils/format';

export const BlogListPage = () => {
  const [blogs, setBlogs] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    const fetchBlogs = async () => {
      try {
        const { data } = await blogsAPI.getAll({ published: true, search, category });
        setBlogs(data);
      } catch (error) {
        console.error('Unable to load blogs', error);
      }
    };

    fetchBlogs();
  }, [search, category]);

  return (
    <PublicLayout>
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="section-shell">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-600 dark:text-cyan-300">Blog</p>
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-4xl font-bold sm:text-5xl">Writing and field notes</h1>
              <p className="mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                Every published post has its own dynamic page and is managed from the admin dashboard.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="input-shell pl-11"
                  placeholder="Search blog posts"
                />
              </div>

              <input
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="input-shell"
                placeholder="Filter by category"
              />
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-2">
          {blogs.length === 0 ? (
            <div className="section-shell xl:col-span-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">No published blog posts yet.</p>
            </div>
          ) : (
            blogs.map((blog) => (
              <article
                key={blog.id}
                className="overflow-hidden rounded-[32px] border border-slate-200/70 bg-white/70 shadow-xl dark:border-white/10 dark:bg-white/5"
              >
                {blog.featuredImage ? (
                  <img src={blog.featuredImage} alt={blog.title} className="h-64 w-full object-cover" />
                ) : null}

                <div className="space-y-4 p-6">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                      {blog.category || 'General'} • {formatDate(blog.createdAt)}
                    </p>
                    <h2 className="mt-3 text-2xl font-bold">{blog.title}</h2>
                  </div>

                  <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">
                    {blog.description || createExcerpt(blog.content, 180)}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {(blog.tags || []).map((tag) => (
                      <span key={tag} className="tag-pill">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <Link to={`/blog/${blog.slug}`} className="btn-secondary">
                    Read article
                    <FiArrowRight className="ml-2" />
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </PublicLayout>
  );
};
