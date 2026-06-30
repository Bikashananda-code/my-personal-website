import { useState } from 'react';
import { FiChevronLeft, FiChevronRight, FiX } from 'react-icons/fi';

export const Lightbox = ({ images, initialIndex = 0, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      goToPrevious();
    } else if (event.key === 'ArrowRight') {
      goToNext();
    } else if (event.key === 'Escape') {
      onClose();
    }
  };

  useState(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const currentImage = images[currentIndex];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 backdrop-blur-sm">
      <div className="relative flex w-full flex-col items-center gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
        >
          <FiX className="text-xl" />
        </button>

        <div className="relative w-full max-w-4xl">
          <img
            src={currentImage?.url}
            alt={currentImage?.title}
            className="max-h-[70vh] w-full rounded-[28px] object-contain"
          />

          {images.length > 1 ? (
            <>
              <button
                type="button"
                onClick={goToPrevious}
                className="absolute left-4 top-1/2 -translate-y-1/2 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <FiChevronLeft className="text-xl" />
              </button>
              <button
                type="button"
                onClick={goToNext}
                className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <FiChevronRight className="text-xl" />
              </button>
            </>
          ) : null}
        </div>

        {currentImage ? (
          <div className="w-full max-w-4xl space-y-3 text-center">
            <h2 className="text-2xl font-bold text-white">{currentImage.title}</h2>
            {currentImage.description ? (
              <p className="text-sm text-slate-300">{currentImage.description}</p>
            ) : null}
            <p className="text-xs text-slate-400">
              {currentIndex + 1} of {images.length}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
};
