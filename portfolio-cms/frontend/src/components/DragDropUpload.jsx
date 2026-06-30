import { useRef, useState } from 'react';
import { FiUploadCloud, FiFile } from 'react-icons/fi';
import { formatBytes } from '../utils/format';

export const DragDropUpload = ({
  onFilesSelected,
  accept,
  multiple = false,
  title = 'Drop files here',
  description = 'Click to browse from your computer.',
  selectedFiles = []
}) => {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const passFiles = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) {
      return;
    }

    onFilesSelected(files);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleDrag = (event) => {
    event.preventDefault();
    setIsDragging(event.type === 'dragenter' || event.type === 'dragover');
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    passFiles(event.dataTransfer.files);
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`w-full rounded-[28px] border-2 border-dashed p-8 text-left ${
          isDragging
            ? 'border-cyan-400 bg-cyan-500/10'
            : 'border-slate-300/60 bg-white/60 hover:border-cyan-300 dark:border-white/10 dark:bg-white/5'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          hidden
          accept={accept}
          multiple={multiple}
          onChange={(event) => passFiles(event.target.files)}
        />

        <div className="flex items-start gap-4">
          <div className="rounded-2xl bg-cyan-500/15 p-3 text-cyan-300">
            <FiUploadCloud className="text-2xl" />
          </div>

          <div className="space-y-2">
            <p className="text-lg font-semibold">{title}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">{accept}</p>
          </div>
        </div>
      </button>

      {selectedFiles.length > 0 && (
        <div className="space-y-3 rounded-[24px] border border-slate-200/60 bg-white/70 p-4 dark:border-white/10 dark:bg-white/5">
          {selectedFiles.map((file) => (
            <div key={`${file.name}-${file.size}`} className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-2xl bg-slate-900/5 p-3 dark:bg-white/10">
                  <FiFile />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{file.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{formatBytes(file.size)}</p>
                </div>
              </div>

              <span className="rounded-full bg-slate-900/5 px-3 py-1 text-xs dark:bg-white/10">
                Ready
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
