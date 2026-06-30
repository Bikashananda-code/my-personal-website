import express from 'express';
import multer from 'multer';
import path from 'path';
import { authMiddleware } from '../middleware/auth.js';
import {
  createId,
  makeUniqueSlug,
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
    callback(null, `${Date.now()}-${createId('cover')}${extension}`);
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

    callback(new Error('Only image files are allowed for blog covers'));
  }
});

const serializeBlog = (blog, req) => ({
  ...blog,
  featuredImage: blog.featuredImagePath ? toPublicUrl(req, blog.featuredImagePath) : ''
});

router.get('/stats', async (_req, res) => {
  try {
    const db = await readDb();
    const published = db.blogs.filter((blog) => blog.published).length;
    res.json({ total: db.blogs.length, published });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const db = await readDb();
    const search = `${req.query.search || ''}`.trim().toLowerCase();
    const category = `${req.query.category || ''}`.trim().toLowerCase();
    const tag = `${req.query.tag || ''}`.trim().toLowerCase();
    const publishedFilter = req.query.published;
    const limit = Number(req.query.limit || 0);

    let blogs = [...db.blogs].sort(
      (first, second) => new Date(second.createdAt) - new Date(first.createdAt)
    );

    if (publishedFilter !== undefined && publishedFilter !== '') {
      const expected = publishedFilter === 'true';
      blogs = blogs.filter((blog) => Boolean(blog.published) === expected);
    }

    if (search) {
      blogs = blogs.filter((blog) =>
        [blog.title, blog.description, blog.content, blog.category, ...(blog.tags || [])]
          .filter(Boolean)
          .some((value) => `${value}`.toLowerCase().includes(search))
      );
    }

    if (category) {
      blogs = blogs.filter((blog) => `${blog.category || ''}`.toLowerCase() === category);
    }

    if (tag) {
      blogs = blogs.filter((blog) =>
        (blog.tags || []).some((entry) => `${entry}`.toLowerCase() === tag)
      );
    }

    if (limit > 0) {
      blogs = blogs.slice(0, limit);
    }

    res.json(blogs.map((blog) => serializeBlog(blog, req)));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/:slug', async (req, res) => {
  try {
    const blog = await updateDb(async (db) => {
      const record = db.blogs.find(
        (entry) => entry.slug === req.params.slug && entry.published !== false
      );

      if (!record) {
        return null;
      }

      record.views += 1;
      return record;
    });

    if (!blog) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    res.json(serializeBlog(blog, req));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/', authMiddleware, upload.single('coverImage'), async (req, res) => {
  try {
    if (!req.body.title || !req.body.content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const blog = await updateDb(async (db) => {
      const record = {
        id: createId('blog'),
        title: `${req.body.title}`.trim(),
        slug: makeUniqueSlug(db.blogs, `${req.body.title}`),
        description: `${req.body.description || ''}`.trim(),
        content: `${req.body.content || ''}`.trim(),
        featuredImagePath: req.file ? `/uploads/images/${req.file.filename}` : '',
        author: req.user.username,
        category: `${req.body.category || ''}`.trim(),
        tags: parseTags(req.body.tags),
        published: `${req.body.published}` === 'true',
        views: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      db.blogs.unshift(record);
      return record;
    });

    res.status(201).json(serializeBlog(blog, req));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/:id', authMiddleware, upload.single('coverImage'), async (req, res) => {
  try {
    let previousImagePath = '';

    const updated = await updateDb(async (db) => {
      const record = db.blogs.find((entry) => entry.id === req.params.id);
      if (!record) {
        return null;
      }

      record.title = `${req.body.title || record.title}`.trim();
      record.slug = makeUniqueSlug(db.blogs, record.title, record.id);
      record.description = `${req.body.description ?? record.description ?? ''}`.trim();
      record.content = `${req.body.content ?? record.content}`.trim();
      record.category = `${req.body.category ?? record.category ?? ''}`.trim();
      record.tags = parseTags(req.body.tags ?? record.tags);
      record.published =
        req.body.published === undefined ? Boolean(record.published) : req.body.published === 'true';
      record.updatedAt = new Date().toISOString();

      if (req.file) {
        previousImagePath = record.featuredImagePath;
        record.featuredImagePath = `/uploads/images/${req.file.filename}`;
      }

      return record;
    });

    if (!updated) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    if (previousImagePath) {
      await removeStoredAsset(previousImagePath);
    }

    res.json(serializeBlog(updated, req));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const deleted = await updateDb(async (db) => {
      const index = db.blogs.findIndex((blog) => blog.id === req.params.id);
      if (index === -1) {
        return null;
      }

      const [record] = db.blogs.splice(index, 1);
      return record;
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Blog not found' });
    }

    await removeStoredAsset(deleted.featuredImagePath);
    res.json({ message: 'Blog deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
