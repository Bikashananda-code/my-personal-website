import { useEffect, useState } from 'react';
import { FiSearch, FiGithub, FiExternalLink } from 'react-icons/fi';
import { PublicLayout } from '../components/PublicLayout';
import { projectsAPI } from '../api';
import { formatDate } from '../utils/format';

export const ProjectsPage = () => {
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState('');
  const [tech, setTech] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const { data } = await projectsAPI.getAll({ published: true, search, tech, category });
        setProjects(data);
      } catch (error) {
        console.error('Unable to load projects', error);
      }
    };

    fetchProjects();
  }, [search, tech, category]);

  return (
    <PublicLayout>
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="section-shell">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-600 dark:text-cyan-300">Portfolio</p>
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-4xl font-bold sm:text-5xl">Projects & prototypes</h1>
              <p className="mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                A showcase of completed projects, experiments, and proof-of-concept builds with links to code and live demos.
              </p>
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
                value={tech}
                onChange={(event) => setTech(event.target.value)}
                className="input-shell"
                placeholder="Filter by tech"
              />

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
          {projects.length === 0 ? (
            <div className="section-shell xl:col-span-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">No projects available yet.</p>
            </div>
          ) : (
            projects.map((project) => (
              <article
                key={project.id}
                className="overflow-hidden rounded-[32px] border border-slate-200/70 bg-white/70 shadow-xl dark:border-white/10 dark:bg-white/5"
              >
                {project.coverImage ? (
                  <img src={project.coverImage} alt={project.title} className="h-64 w-full object-cover" />
                ) : (
                  <div className="flex h-64 items-center justify-center bg-gradient-to-br from-cyan-400/20 to-emerald-400/20">
                    <p className="text-cyan-600 dark:text-cyan-300">No cover image</p>
                  </div>
                )}

                <div className="space-y-4 p-6">
                  <div>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                      {project.category || 'General'} • {formatDate(project.updatedAt || project.createdAt)}
                    </p>
                    <h2 className="mt-3 text-2xl font-bold">{project.title}</h2>
                  </div>

                  <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">
                    {project.description || 'No description available.'}
                  </p>

                  {project.techStack ? (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                        Tech stack
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">{project.techStack}</p>
                    </div>
                  ) : null}

                  <div className="flex flex-wrap gap-2">
                    {(project.tags || []).map((tag) => (
                      <span key={tag} className="tag-pill">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    {project.githubLink ? (
                      <a
                        href={project.githubLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary"
                      >
                        <FiGithub />
                        <span className="ml-2">View code</span>
                      </a>
                    ) : null}
                    {project.liveDemoLink ? (
                      <a
                        href={project.liveDemoLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary"
                      >
                        <FiExternalLink />
                        <span className="ml-2">Live demo</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </PublicLayout>
  );
};
