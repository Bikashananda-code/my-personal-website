import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiDownload, FiSearch, FiTrash2 } from 'react-icons/fi';
import { AdminLayout } from '../components/AdminLayout';
import { DragDropUpload } from '../components/DragDropUpload';
import { filesAPI } from '../api';
import { formatBytes, formatDate } from '../utils/format';

export const ResearchFilesPage = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [search, setSearch] = useState('');
  const [fileTypeFilter, setFileTypeFilter] = useState('');
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);

  const loadFiles = async () => {
    try {
      const { data } = await filesAPI.getAll({ search, fileType: fileTypeFilter });
      setFiles(data);
    } catch (error) {
      console.error('Unable to load research files', error);
    }
  };

  useEffect(() => {
    loadFiles();
  }, [search, fileTypeFilter]);

  const handleFilesSelected = (selectedFiles) => {
    const file = selectedFiles[0];
    if (!file) {
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);
  };

  const resetForm = () => {
    setSelectedFile(null);
    setFileName('');
    setDescription('');
    setCategory('');
    setTags('');
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!selectedFile) {
      toast.error('Choose a research file to upload.');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('fileName', fileName.trim() || selectedFile.name);
    formData.append('description', description.trim());
    formData.append('category', category.trim());
    formData.append('tags', tags);

    setUploading(true);
    try {
      await filesAPI.upload(formData);
      toast.success('Research file uploaded.');
      resetForm();
      await loadFiles();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this research file?')) {
      return;
    }

    try {
      await filesAPI.delete(id);
      toast.success('File removed.');
      await loadFiles();
    } catch (error) {
      toast.error('Unable to delete file.');
    }
  };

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
    <AdminLayout
      title="Research Files"
      description="Upload PDFs, DOCX, DOC, and TXT files for your public research library with download tracking."
    >
      <div className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        <form onSubmit={handleUpload} className="section-shell space-y-6">
          <DragDropUpload
            onFilesSelected={handleFilesSelected}
            accept=".pdf,.doc,.docx,.txt"
            title="Add to research library"
            description="Accepted formats: PDF, DOC, DOCX, and TXT."
            selectedFiles={selectedFile ? [selectedFile] : []}
          />

          <div className="grid gap-4">
            <div>
              <label className="field-label">Display name</label>
              <input
                value={fileName}
                onChange={(event) => setFileName(event.target.value)}
                className="input-shell"
                placeholder="AI irrigation concept paper"
              />
            </div>

            <div>
              <label className="field-label">Description</label>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="textarea-shell"
                placeholder="What this document is about and why it matters."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label">Category</label>
                <input
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="input-shell"
                  placeholder="Research"
                />
              </div>

              <div>
                <label className="field-label">Tags</label>
                <input
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  className="input-shell"
                  placeholder="ai, agriculture, notes"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={uploading} className="btn-primary">
              {uploading ? 'Uploading...' : 'Save File'}
            </button>
            <button type="button" onClick={resetForm} className="btn-secondary">
              Reset
            </button>
          </div>
        </form>

        <section className="section-shell">
          <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Library</p>
              <h2 className="mt-2 text-2xl font-bold">Uploaded research files</h2>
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

              <select
                value={fileTypeFilter}
                onChange={(event) => setFileTypeFilter(event.target.value)}
                className="input-shell"
              >
                <option value="">All file types</option>
                <option value="pdf">PDF</option>
                <option value="doc">DOC</option>
                <option value="docx">DOCX</option>
                <option value="txt">TXT</option>
              </select>
            </div>
          </div>

          {files.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No research files uploaded yet.</p>
          ) : (
            <div className="space-y-4">
              {files.map((file) => (
                <article
                  key={file.id}
                  className="rounded-[26px] border border-slate-200/70 bg-white/70 p-5 dark:border-white/10 dark:bg-white/5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2">
                      <h3 className="text-lg font-semibold">{file.fileName}</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {file.fileType.toUpperCase()} • {formatBytes(file.size)} • {formatDate(file.uploadedAt)}
                      </p>
                      {file.description ? (
                        <p className="text-sm text-slate-600 dark:text-slate-400">{file.description}</p>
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

                    <div className="flex gap-3">
                      <button type="button" onClick={() => handleDownload(file)} className="btn-secondary">
                        <FiDownload />
                        <span className="ml-2">Download</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(file.id)}
                        className="inline-flex items-center justify-center rounded-full bg-rose-500 px-4 py-3 text-sm font-semibold text-white hover:bg-rose-400"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
};
