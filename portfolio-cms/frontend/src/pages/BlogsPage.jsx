import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiExternalLink, FiSearch, FiTrash2 } from 'react-icons/fi';
import { AdminLayout } from '../components/AdminLayout';
import { DragDropUpload } from '../components/DragDropUpload';
import { RichTextEditor } from '../components/RichTextEditor';
import { blogsAPI } from '../api';
import { createExcerpt, formatDate, toTagString } from '../utils/format';

export const BlogsPage = () => {
  const [blogs, setBlogs] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [published, setPublished] = useState(true);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [editingId, setEditingId] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [saving, setSaving] = useState(false);

  const loadBlogs = async () => {
    try {
      const { data } = await blogsAPI.getAll({ search, category: categoryFilter });
      setBlogs(data);
    } catch (error) {
      console.error('Unable to load blogs', error);
    }
  };

  useEffect(() => {
    loadBlogs();
  }, [search, categoryFilter]);

  const resetForm = () => {
    setEditingId('');
    setTitle('');
    setDescription('');
    setContent('');
    setCategory('');
    setTags('');
    setPublished(true);
    setCoverFile(null);
    setCoverPreview('');
  };

  const handleCoverSelected = (files) => {
    const file = files[0];
    if (!file) {
      return;
    }

    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!title.trim() || !content.trim()) {
      toast.error('Add a title and blog content first.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('content', content);
    formData.append('category', category.trim());
    formData.append('tags', tags);
    formData.append('published', String(published));
    if (coverFile) {
      formData.append('coverImage', coverFile);
    }

    setSaving(true);
    try {
      if (editingId) {
        await blogsAPI.update(editingId, formData);
        toast.success('Blog updated.');
      } else {
        await blogsAPI.create(formData);
        toast.success('Blog saved.');
      }

      resetForm();
      await loadBlogs();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save blog.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (blog) => {
    setEditingId(blog.id);
    setTitle(blog.title);
    setDescription(blog.description || '');
    setContent(blog.content);
    setCategory(blog.category || '');
    setTags(toTagString(blog.tags));
    setPublished(Boolean(blog.published));
    setCoverFile(null);
    setCoverPreview(blog.featuredImage || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this blog post?')) {
      return;
    }

    try {
      await blogsAPI.delete(id);
      toast.success('Blog deleted.');
      if (editingId === id) {
        resetForm();
      }
      await loadBlogs();
    } catch (error) {
      toast.error('Unable to delete blog.');
    }
  };

  return (
    <AdminLayout
      title={editingId ? 'Edit Blog Post' : 'Blogs'}
      description="Write, revise, and publish long-form posts with cover images, tags, and a rich text editor."
    >
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <form onSubmit={handleSubmit} className="section-shell space-y-6">
          <div className="grid gap-4">
            <div>
              <label className="field-label">Blog title</label>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="input-shell"
                placeholder="How I prototype smart farming systems"
              />
            </div>

            <div>
              <label className="field-label">Description</label>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="textarea-shell"
                placeholder="Short intro for cards, previews, and SEO snippets."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label">Category</label>
                <input
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="input-shell"
                  placeholder="AI Research"
                />
              </div>

              <div>
                <label className="field-label">Tags</label>
                <input
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  className="input-shell"
                  placeholder="ai, iot, agriculture"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="field-label">Cover image</label>
            <DragDropUpload
              onFilesSelected={handleCoverSelected}
              accept="image/*"
              title="Add a featured image"
              description="Optional, but useful for cards and blog detail pages."
              selectedFiles={coverFile ? [coverFile] : []}
            />
            {coverPreview ? (
              <img src={coverPreview} alt="Cover preview" className="mt-4 h-56 w-full rounded-[24px] object-cover" />
            ) : null}
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-4">
              <label className="field-label !mb-0">Rich text content</label>
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(event) => setPublished(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-cyan-500 focus:ring-cyan-400"
                />
                Publish immediately
              </label>
            </div>
            <RichTextEditor value={content} onChange={setContent} />
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Update Blog' : 'Save Blog'}
            </button>
            <button type="button" onClick={resetForm} className="btn-secondary">
              Clear form
            </button>
          </div>
        </form>

        <section className="section-shell">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Content</p>
              <h2 className="mt-2 text-2xl font-bold">Blog library</h2>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="input-shell pl-11"
                  placeholder="Search blogs"
                />
              </div>

              <input
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="input-shell"
                placeholder="Filter by category"
              />
            </div>
          </div>

          <div className="space-y-4">
            {blogs.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No blog posts yet.</p>
            ) : (
              blogs.map((blog) => (
                <article
                  key={blog.id}
                  className="rounded-[26px] border border-slate-200/70 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-lg font-semibold">{blog.title}</h3>
                        <span className="tag-pill">{blog.published ? 'Published' : 'Draft'}</span>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(blog.createdAt)} • {blog.views} views • {blog.category || 'No category'}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {blog.description || createExcerpt(blog.content, 140)}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {(blog.tags || []).map((tag) => (
                          <span key={tag} className="tag-pill">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {blog.published ? (
                        <a href={`/blog/${blog.slug}`} target="_blank" rel="noreferrer" className="btn-secondary">
                          <FiExternalLink />
                          <span className="ml-2">View</span>
                        </a>
                      ) : null}
                      <button type="button" onClick={() => handleEdit(blog)} className="btn-secondary">
                        <FiEdit2 />
                        <span className="ml-2">Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(blog.id)}
                        className="inline-flex items-center justify-center rounded-full bg-rose-500 px-4 py-3 text-sm font-semibold text-white hover:bg-rose-400"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
};
