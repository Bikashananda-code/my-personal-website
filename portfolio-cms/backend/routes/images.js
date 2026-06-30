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

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, paths.imagesDir);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname || '.jpg') || '.jpg';
    callback(null, `${Date.now()}-${createId('img')}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype.startsWith('image/')) {
      callback(null, true);
      return;
    }

    callback(new Error('Only image uploads are allowed'));
  }
});

const serializeImage = (image, req) => ({
  ...image,
  url: toPublicUrl(req, image.urlPath)
});

router.get('/stats', async (_req, res) => {
  try {
    const db = await readDb();
    res.json({ total: db.images.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const db = await readDb();
    const search = `${req.query.search || ''}`.trim().toLowerCase();
    const category = `${req.query.category || ''}`.trim().toLowerCase();
    const limit = Number(req.query.limit || 0);

    let images = [...db.images].sort(
      (first, second) => new Date(second.uploadedAt) - new Date(first.uploadedAt)
    );

    if (search) {
      images = images.filter((image) =>
        [image.title, image.description, image.category, ...(image.tags || [])]
          .filter(Boolean)
          .some((value) => `${value}`.toLowerCase().includes(search))
      );
    }

    if (category) {
      images = images.filter((image) => `${image.category || ''}`.toLowerCase() === category);
    }

    if (limit > 0) {
      images = images.slice(0, limit);
    }

    res.json(images.map((image) => serializeImage(image, req)));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/upload', authMiddleware, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Image file is required' });
    }

    const title = `${req.body.title || req.file.originalname}`.trim();
    const image = await updateDb(async (db) => {
      const record = {
        id: createId('image'),
        title,
        description: `${req.body.description || ''}`.trim(),
        category: `${req.body.category || ''}`.trim(),
        tags: parseTags(req.body.tags),
        size: req.file.size,
        mimeType: req.file.mimetype,
        originalName: req.file.originalname,
        urlPath: `/uploads/images/${req.file.filename}`,
        uploadedAt: new Date().toISOString()
      };

      db.images.unshift(record);
      return record;
    });

    res.status(201).json(serializeImage(image, req));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/:id', authMiddleware, upload.single('image'), async (req, res) => {
  try {
    let previousImagePath = '';

    const updated = await updateDb(async (db) => {
      const record = db.images.find((image) => image.id === req.params.id);
      if (!record) {
        return null;
      }

      record.title = req.body.title === undefined ? record.title : `${req.body.title}`.trim();
      record.description = req.body.description === undefined ? record.description : `${req.body.description}`.trim();
      record.category = req.body.category === undefined ? record.category : `${req.body.category}`.trim();
      record.tags = req.body.tags === undefined ? record.tags : parseTags(req.body.tags);

      if (req.file) {
        previousImagePath = record.urlPath;
        record.size = req.file.size;
        record.mimeType = req.file.mimetype;
        record.originalName = req.file.originalname;
        record.urlPath = `/uploads/images/${req.file.filename}`;
      }

      return record;
    });

    if (!updated) {
      return res.status(404).json({ message: 'Image not found' });
    }

    if (previousImagePath) {
      await removeStoredAsset(previousImagePath);
    }

    res.json(serializeImage(updated, req));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const deleted = await updateDb(async (db) => {
      const index = db.images.findIndex((image) => image.id === req.params.id);
      if (index === -1) {
        return null;
      }

      const [record] = db.images.splice(index, 1);
      return record;
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Image not found' });
    }

    await removeStoredAsset(deleted.urlPath);
    res.json({ message: 'Image deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
