import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import { PublicLayout } from '../components/PublicLayout';
import { blogsAPI } from '../api';
import { formatDate } from '../utils/format';

export const BlogPostPage = () => {
  const { slug } = useParams();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchBlog = async () => {
      try {
        const { data } = await blogsAPI.getOne(slug);
        setBlog(data);
      } catch (err) {
        setError('Blog post not found.');
      } finally {
        setLoading(false);
      }
    };

    fetchBlog();
  }, [slug]);

  return (
    <PublicLayout>
      <section className="mx-auto max-w-[980px] px-4 py-12 sm:px-6 lg:px-8">
        <Link to="/blog" className="btn-secondary">
          <FiArrowLeft />
          <span className="ml-2">Back to blog</span>
        </Link>

        {loading ? (
          <div className="section-shell mt-6">
            <p className="text-sm text-slate-500 dark:text-slate-400">Loading article...</p>
          </div>
        ) : error || !blog ? (
          <div className="section-shell mt-6">
            <p className="text-sm text-slate-500 dark:text-slate-400">{error || 'Unable to load blog post.'}</p>
          </div>
        ) : (
          <article className="section-shell mt-6 overflow-hidden">
            {blog.featuredImage ? (
              <img src={blog.featuredImage} alt={blog.title} className="mb-8 h-[420px] w-full rounded-[30px] object-cover" />
            ) : null}

            <div className="space-y-5">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-cyan-600 dark:text-cyan-300">
                  {blog.category || 'General'}
                </p>
                <h1 className="mt-4 text-4xl font-bold sm:text-5xl">{blog.title}</h1>
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  {formatDate(blog.createdAt)} • {blog.views} views • by {blog.author || 'Admin'}
                </p>
              </div>

              {blog.description ? (
                <p className="text-lg leading-8 text-slate-600 dark:text-slate-300">{blog.description}</p>
              ) : null}

              <div className="flex flex-wrap gap-2">
                {(blog.tags || []).map((tag) => (
                  <span key={tag} className="tag-pill">
                    {tag}
                  </span>
                ))}
              </div>

              <div className="content-prose" dangerouslySetInnerHTML={{ __html: blog.content }} />
            </div>
          </article>
        )}
      </section>
    </PublicLayout>
  );
};
