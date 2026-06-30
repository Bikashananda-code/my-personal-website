import { useEffect, useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import { PublicLayout } from '../components/PublicLayout';
import { Lightbox } from '../components/Lightbox';
import { imagesAPI } from '../api';
import { formatDate } from '../utils/format';

export const GalleryPage = () => {
  const [images, setImages] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const { data } = await imagesAPI.getAll({ search, category });
        setImages(data);
      } catch (error) {
        console.error('Unable to load gallery', error);
      }
    };

    fetchImages();
  }, [search, category]);

  const openLightbox = (index) => {
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  return (
    <PublicLayout>
      <section className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="section-shell">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-600 dark:text-cyan-300">Gallery</p>
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-4xl font-bold sm:text-5xl">Visual portfolio</h1>
              <p className="mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                Explore uploaded visuals, prototypes, sketches, and project imagery from the admin-managed gallery.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="input-shell pl-11"
                  placeholder="Search images"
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

        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {images.length === 0 ? (
            <div className="section-shell sm:col-span-2 xl:col-span-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">No gallery items yet.</p>
            </div>
          ) : (
            images.map((image, index) => (
              <article
                key={image.id}
                className="overflow-hidden rounded-[30px] border border-slate-200/70 bg-white/70 shadow-xl dark:border-white/10 dark:bg-white/5"
              >
                <button
                  type="button"
                  onClick={() => openLightbox(index)}
                  className="group relative block w-full overflow-hidden"
                >
                  <img
                    src={image.url}
                    alt={image.title}
                    className="h-72 w-full object-cover transition group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/0 transition group-hover:bg-slate-950/40">
                    <p className="text-white opacity-0 transition group-hover:opacity-100">View full size</p>
                  </div>
                </button>
                <div className="space-y-3 p-5">
                  <div>
                    <h2 className="text-xl font-bold">{image.title}</h2>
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
                </div>
              </article>
            ))
          )}
        </div>

        {lightboxOpen && <Lightbox images={images} initialIndex={lightboxIndex} onClose={() => setLightboxOpen(false)} />}
      </section>
    </PublicLayout>
  );
};
