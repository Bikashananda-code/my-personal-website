import express from 'express';
import multer from 'multer';
import path from 'path';
import { authMiddleware } from '../middleware/auth.js';
import {
  createId,
  parseTags,
  paths,
  readDb,
  removeStoredAsset,
  toPublicUrl,
  updateDb
} from '../utils/storage.js';

const router = express.Router();

const allowedExtensions = new Set(['pdf', 'docx', 'txt', 'doc']);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, paths.filesDir);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname || '.txt');
    callback(null, `${Date.now()}-${createId('file')}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).replace('.', '').toLowerCase();
    if (allowedExtensions.has(extension)) {
      callback(null, true);
      return;
    }

    callback(new Error('Only PDF, DOC, DOCX, and TXT files are allowed'));
  }
});

const serializeFile = (file, req) => ({
  ...file,
  url: toPublicUrl(req, file.urlPath)
});

router.get('/stats', async (_req, res) => {
  try {
    const db = await readDb();
    res.json({ total: db.files.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const db = await readDb();
    const search = `${req.query.search || ''}`.trim().toLowerCase();
    const category = `${req.query.category || ''}`.trim().toLowerCase();
    const fileType = `${req.query.fileType || ''}`.trim().toLowerCase();
    const limit = Number(req.query.limit || 0);

    let files = [...db.files].sort(
      (first, second) => new Date(second.uploadedAt) - new Date(first.uploadedAt)
    );

    if (search) {
      files = files.filter((file) =>
        [file.fileName, file.description, file.category, ...(file.tags || [])]
          .filter(Boolean)
          .some((value) => `${value}`.toLowerCase().includes(search))
      );
    }

    if (category) {
      files = files.filter((file) => `${file.category || ''}`.toLowerCase() === category);
    }

    if (fileType) {
      files = files.filter((file) => `${file.fileType || ''}`.toLowerCase() === fileType);
    }

    if (limit > 0) {
      files = files.slice(0, limit);
    }

    res.json(files.map((file) => serializeFile(file, req)));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Research file is required' });
    }

    const fileType = path.extname(req.file.originalname).replace('.', '').toLowerCase();
    const record = await updateDb(async (db) => {
      const nextFile = {
        id: createId('research'),
        fileName: `${req.body.fileName || req.file.originalname}`.trim(),
        description: `${req.body.description || ''}`.trim(),
        category: `${req.body.category || ''}`.trim(),
        tags: parseTags(req.body.tags),
        fileType,
        size: req.file.size,
        mimeType: req.file.mimetype,
        originalName: req.file.originalname,
        downloads: 0,
        urlPath: `/uploads/files/${req.file.filename}`,
        uploadedAt: new Date().toISOString()
      };

      db.files.unshift(nextFile);
      return nextFile;
    });

    res.status(201).json(serializeFile(record, req));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const deleted = await updateDb(async (db) => {
      const index = db.files.findIndex((file) => file.id === req.params.id);
      if (index === -1) {
        return null;
      }

      const [record] = db.files.splice(index, 1);
      return record;
    });

    if (!deleted) {
      return res.status(404).json({ message: 'File not found' });
    }

    await removeStoredAsset(deleted.urlPath);
    res.json({ message: 'File deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/:id/download', async (req, res) => {
  try {
    const file = await updateDb(async (db) => {
      const record = db.files.find((entry) => entry.id === req.params.id);
      if (!record) {
        return null;
      }

      record.downloads += 1;
      return record;
    });

    if (!file) {
      return res.status(404).json({ message: 'File not found' });
    }

    res.json(serializeFile(file, req));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
