import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiSearch, FiTrash2 } from 'react-icons/fi';
import { AdminLayout } from '../components/AdminLayout';
import { DragDropUpload } from '../components/DragDropUpload';
import { imagesAPI } from '../api';
import { formatBytes, formatDate } from '../utils/format';

const compressImage = (file) =>
  new Promise((resolve) => {
    if (!file?.type?.startsWith('image/')) {
      resolve(file);
      return;
    }

    const sourceUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      const maxDimension = 1600;
      const ratio = Math.min(1, maxDimension / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * ratio);
      canvas.height = Math.round(image.height * ratio);
      const context = canvas.getContext('2d');
      context?.drawImage(image, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(sourceUrl);
          if (!blob) {
            resolve(file);
            return;
          }

          resolve(
            new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
              type: 'image/jpeg'
            })
          );
        },
        'image/jpeg',
        0.82
      );
    };

    image.onerror = () => {
      URL.revokeObjectURL(sourceUrl);
      resolve(file);
    };

    image.src = sourceUrl;
  });

export const ImageUploadPage = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [tags, setTags] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [images, setImages] = useState([]);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [replacingId, setReplacingId] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const { data } = await imagesAPI.getAll({ search });
        setImages(data);
      } catch (error) {
        console.error('Unable to load images', error);
      }
    };

    fetchImages();
  }, [search]);

  useEffect(
    () => () => {
      if (previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    },
    [previewUrl]
  );

  const handleFilesSelected = async (files) => {
    const file = files[0];
    if (!file) {
      return;
    }

    const compressed = await compressImage(file);
    if (previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(compressed);
    setPreviewUrl(URL.createObjectURL(compressed));
    if (!title) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '));
    }
  };

  const resetForm = () => {
    if (previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setTitle('');
    setDescription('');
    setCategory('');
    setTags('');
    setSelectedFile(null);
    setPreviewUrl('');
  };

  const refreshImages = async () => {
    const { data } = await imagesAPI.getAll({ search });
    setImages(data);
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!selectedFile || !title.trim()) {
      toast.error('Choose an image and add a title first.');
      return;
    }

    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('category', category.trim());
    formData.append('tags', tags);

    setUploading(true);
    try {
      await imagesAPI.upload(formData);
      toast.success('Image uploaded to your gallery.');
      resetForm();
      await refreshImages();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this image from the gallery?')) {
      return;
    }

    try {
      await imagesAPI.delete(id);
      toast.success('Image removed.');
      await refreshImages();
    } catch (error) {
      toast.error('Unable to delete image.');
    }
  };

  const openReplacePicker = (id) => {
    setReplacingId(id);
    fileInputRef.current?.click();
  };

  const handleReplaceSelection = async (event) => {
    const file = event.target.files?.[0];
    const imageId = replacingId;

    if (!file || !imageId) {
      event.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const compressed = await compressImage(file);
      const formData = new FormData();
      formData.append('image', compressed);

      await imagesAPI.replace(imageId, formData);
      toast.success('Image replaced.');
      setReplacingId(null);
      await refreshImages();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Image replacement failed.');
    } finally {
      event.target.value = '';
      setUploading(false);
    }
  };

  return (
    <AdminLayout
      title="Upload Images"
      description="Drag, preview, compress, and organize visuals that appear in your public gallery."
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleReplaceSelection}
      />

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form onSubmit={handleUpload} className="section-shell space-y-6">
          <DragDropUpload
            onFilesSelected={handleFilesSelected}
            accept="image/*"
            title="Upload a new gallery image"
            description="Large images are compressed automatically before upload."
            selectedFiles={selectedFile ? [selectedFile] : []}
          />

          {previewUrl ? (
            <div className="overflow-hidden rounded-[28px] border border-white/10">
              <img src={previewUrl} alt="Preview" className="h-64 w-full object-cover" />
            </div>
          ) : null}

          <div className="grid gap-4">
            <div>
              <label className="field-label">Title</label>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="input-shell"
                placeholder="Smart farming sensor rack"
              />
            </div>

            <div>
              <label className="field-label">Description</label>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="textarea-shell"
                placeholder="Short context for where this image should appear."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label">Category</label>
                <input
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="input-shell"
                  placeholder="Projects"
                />
              </div>

              <div>
                <label className="field-label">Tags</label>
                <input
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  className="input-shell"
                  placeholder="iot, portfolio, prototype"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={uploading} className="btn-primary">
              {uploading ? 'Uploading...' : 'Save Image'}
            </button>
            <button type="button" onClick={resetForm} className="btn-secondary">
              Reset
            </button>
          </div>
        </form>

        <section className="section-shell">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Gallery</p>
              <h2 className="mt-2 text-2xl font-bold">Saved images</h2>
            </div>

            <div className="relative w-full max-w-sm">
              <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="input-shell pl-11"
                placeholder="Search by title or tag"
              />
            </div>
          </div>

          {images.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No images uploaded yet.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {images.map((image) => (
                <article
                  key={image.id}
                  className="overflow-hidden rounded-[28px] border border-slate-200/70 bg-white/70 dark:border-white/10 dark:bg-white/5"
                >
                  <div className="relative">
                    <img src={image.url} alt={image.title} className="h-52 w-full object-cover" />
                    <div className="absolute right-3 top-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => openReplacePicker(image.id)}
                        className="rounded-2xl bg-slate-950/80 px-3 py-2 text-sm font-semibold text-white hover:bg-cyan-500"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(image.id)}
                        className="rounded-2xl bg-slate-950/80 p-2 text-white hover:bg-rose-500"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 p-4">
                    <div>
                      <h3 className="text-lg font-semibold">{image.title}</h3>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {image.category || 'Uncategorized'} • {formatDate(image.uploadedAt)}
                      </p>
                    </div>

                    {image.description ? (
                      <p className="text-sm text-slate-600 dark:text-slate-400">{image.description}</p>
                    ) : null}

                    <div className="flex flex-wrap gap-2">
                      {(image.tags || []).map((tag) => (
                        <span key={tag} className="tag-pill">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                      {formatBytes(image.size)}
                    </p>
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
