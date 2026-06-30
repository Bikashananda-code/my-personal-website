import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiExternalLink, FiSearch, FiTrash2 } from 'react-icons/fi';
import { AdminLayout } from '../components/AdminLayout';
import { DragDropUpload } from '../components/DragDropUpload';
import { projectsAPI } from '../api';
import { formatDate, toTagString } from '../utils/format';

export const ProjectsAdminPage = () => {
  const [projects, setProjects] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [techStack, setTechStack] = useState('');
  const [githubLink, setGithubLink] = useState('');
  const [liveDemoLink, setLiveDemoLink] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [published, setPublished] = useState(true);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [editingId, setEditingId] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [saving, setSaving] = useState(false);

  const loadProjects = async () => {
    try {
      const { data } = await projectsAPI.getAll({ search, category: categoryFilter });
      setProjects(data);
    } catch (error) {
      console.error('Unable to load projects', error);
    }
  };

  useEffect(() => {
    loadProjects();
  }, [search, categoryFilter]);

  const resetForm = () => {
    setEditingId('');
    setTitle('');
    setDescription('');
    setTechStack('');
    setGithubLink('');
    setLiveDemoLink('');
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

    if (!title.trim()) {
      toast.error('Add a project title first.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('techStack', techStack.trim());
    formData.append('githubLink', githubLink.trim());
    formData.append('liveDemoLink', liveDemoLink.trim());
    formData.append('category', category.trim());
    formData.append('tags', tags);
    formData.append('published', String(published));
    if (coverFile) {
      formData.append('coverImage', coverFile);
    }

    setSaving(true);
    try {
      if (editingId) {
        await projectsAPI.update(editingId, formData);
        toast.success('Project updated.');
      } else {
        await projectsAPI.create(formData);
        toast.success('Project saved.');
      }

      resetForm();
      await loadProjects();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (project) => {
    setEditingId(project.id);
    setTitle(project.title);
    setDescription(project.description || '');
    setTechStack(project.techStack || '');
    setGithubLink(project.githubLink || '');
    setLiveDemoLink(project.liveDemoLink || '');
    setCategory(project.category || '');
    setTags(toTagString(project.tags));
    setPublished(Boolean(project.published));
    setCoverFile(null);
    setCoverPreview(project.coverImage || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project?')) {
      return;
    }

    try {
      await projectsAPI.delete(id);
      toast.success('Project deleted.');
      if (editingId === id) {
        resetForm();
      }
      await loadProjects();
    } catch (error) {
      toast.error('Unable to delete project.');
    }
  };

  return (
    <AdminLayout
      title={editingId ? 'Edit Project' : 'Projects'}
      description="Showcase your portfolio projects with cover images, links to code repos, and live demos."
    >
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <form onSubmit={handleSubmit} className="section-shell space-y-6">
          <div className="grid gap-4">
            <div>
              <label className="field-label">Project title</label>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="input-shell"
                placeholder="Smart agricultural monitoring system"
              />
            </div>

            <div>
              <label className="field-label">Description</label>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="textarea-shell"
                placeholder="Explain what this project does and why it matters."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label">Tech stack</label>
                <input
                  value={techStack}
                  onChange={(event) => setTechStack(event.target.value)}
                  className="input-shell"
                  placeholder="React, Node.js, Arduino, IoT"
                />
              </div>

              <div>
                <label className="field-label">Category</label>
                <input
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="input-shell"
                  placeholder="AI & ML"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label">GitHub link</label>
                <input
                  value={githubLink}
                  onChange={(event) => setGithubLink(event.target.value)}
                  className="input-shell"
                  placeholder="https://github.com/..."
                  type="url"
                />
              </div>

              <div>
                <label className="field-label">Live demo link</label>
                <input
                  value={liveDemoLink}
                  onChange={(event) => setLiveDemoLink(event.target.value)}
                  className="input-shell"
                  placeholder="https://example.com/demo"
                  type="url"
                />
              </div>
            </div>

            <div>
              <label className="field-label">Tags</label>
              <input
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                className="input-shell"
                placeholder="ai, iot, sustainability, prototype"
              />
            </div>
          </div>

          <div>
            <label className="field-label">Cover image</label>
            <DragDropUpload
              onFilesSelected={handleCoverSelected}
              accept="image/*"
              title="Add a project cover"
              description="Optional, but helpful for visual showcase."
              selectedFiles={coverFile ? [coverFile] : []}
            />
            {coverPreview ? (
              <img src={coverPreview} alt="Cover preview" className="mt-4 h-56 w-full rounded-[24px] object-cover" />
            ) : null}
          </div>

          <div className="flex items-center gap-4">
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

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Update Project' : 'Save Project'}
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
              <h2 className="mt-2 text-2xl font-bold">Projects</h2>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="input-shell pl-11"
                  placeholder="Search projects"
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
            {projects.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No projects yet.</p>
            ) : (
              projects.map((project) => (
                <article
                  key={project.id}
                  className="rounded-[26px] border border-slate-200/70 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="text-lg font-semibold">{project.title}</h3>
                        <span className="tag-pill">{project.published ? 'Published' : 'Draft'}</span>
                      </div>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {formatDate(project.updatedAt || project.createdAt)} • {project.category || 'No category'}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {project.description || 'No description'}
                      </p>
                      {project.techStack ? (
                        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                          Tech: {project.techStack}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap gap-2">
                        {(project.tags || []).map((tag) => (
                          <span key={tag} className="tag-pill">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {project.liveDemoLink ? (
                        <a
                          href={project.liveDemoLink}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-secondary"
                        >
                          <FiExternalLink />
                          <span className="ml-2">Demo</span>
                        </a>
                      ) : null}
                      <button type="button" onClick={() => handleEdit(project)} className="btn-secondary">
                        <FiEdit2 />
                        <span className="ml-2">Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(project.id)}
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
