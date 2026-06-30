import { useEffect, useState } from 'react';
import { FiDownload, FiSearch } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { PublicLayout } from '../components/PublicLayout';
import { filesAPI } from '../api';
import { formatBytes, formatDate } from '../utils/format';

export const ResearchLibraryPage = () => {
  const [files, setFiles] = useState([]);
  const [search, setSearch] = useState('');
  const [fileType, setFileType] = useState('');

  const loadFiles = async () => {
    try {
      const { data } = await filesAPI.getAll({ search, fileType });
      setFiles(data);
    } catch (error) {
      console.error('Unable to load files', error);
    }
  };

  useEffect(() => {
    loadFiles();
  }, [search, fileType]);

  const handleDownload = async (file) => {
    try {
      await filesAPI.trackDownload(file.id);
      window.open(file.url, '_blank', 'noopener');
      await loadFiles();
    } catch (error) {
      toast.error('Unable to open file.');
    }
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="section-shell">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-600 dark:text-cyan-300">Research Library</p>
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-4xl font-bold sm:text-5xl">Downloadable files and notes</h1>
              <p className="mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                Browse PDFs, documents, and notes uploaded from the admin dashboard.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="input-shell pl-11"
                  placeholder="Search files"
                />
              </div>

              <select value={fileType} onChange={(event) => setFileType(event.target.value)} className="input-shell">
                <option value="">All types</option>
                <option value="pdf">PDF</option>
                <option value="doc">DOC</option>
                <option value="docx">DOCX</option>
                <option value="txt">TXT</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          {files.length === 0 ? (
            <div className="section-shell lg:col-span-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">No files available yet.</p>
            </div>
          ) : (
            files.map((file) => (
              <article key={file.id} className="section-shell">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-3">
                    <div>
                      <h2 className="text-2xl font-bold">{file.fileName}</h2>
                      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                        {file.fileType.toUpperCase()} • {formatBytes(file.size)} • {formatDate(file.uploadedAt)}
                      </p>
                    </div>

                    {file.description ? (
                      <p className="text-sm leading-7 text-slate-600 dark:text-slate-400">{file.description}</p>
                    ) : null}

                    <div className="flex flex-wrap gap-2">
                      {file.category ? <span className="tag-pill">{file.category}</span> : null}
                      {(file.tags || []).map((tag) => (
                        <span key={tag} className="tag-pill">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                      Downloads: {file.downloads}
                    </p>
                  </div>

                  <button type="button" onClick={() => handleDownload(file)} className="btn-primary">
                    <FiDownload />
                    <span className="ml-2">Download</span>
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </PublicLayout>
  );
};
