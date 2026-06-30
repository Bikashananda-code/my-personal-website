import express from 'express';
import multer from 'multer';
import path from 'path';
import { authMiddleware } from '../middleware/auth.js';
import {
  createId,
  parseTags,
  makeUniqueSlug,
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
    callback(null, `${Date.now()}-${createId('project')}${extension}`);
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

    callback(new Error('Only image files are allowed for project covers'));
  }
});

const serializeProject = (project, req) => ({
  ...project,
  coverImage: project.coverImagePath ? toPublicUrl(req, project.coverImagePath) : ''
});

router.get('/stats', async (_req, res) => {
  try {
    const db = await readDb();
    res.json({ total: db.projects.length, published: db.projects.filter((project) => project.published).length });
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
    const tech = `${req.query.tech || ''}`.trim().toLowerCase();
    const publishedFilter = req.query.published;
    const limit = Number(req.query.limit || 0);

    let projects = [...db.projects].sort(
      (first, second) => new Date(second.updatedAt || second.createdAt) - new Date(first.updatedAt || first.createdAt)
    );

    if (publishedFilter !== undefined && publishedFilter !== '') {
      const expected = publishedFilter === 'true';
      projects = projects.filter((project) => Boolean(project.published) === expected);
    }

    if (search) {
      projects = projects.filter((project) =>
        [project.title, project.description, project.category, project.techStack, ...(project.tags || [])]
          .filter(Boolean)
          .some((value) => `${value}`.toLowerCase().includes(search))
      );
    }

    if (category) {
      projects = projects.filter((project) => `${project.category || ''}`.toLowerCase() === category);
    }

    if (tag) {
      projects = projects.filter((project) =>
        (project.tags || []).some((entry) => `${entry}`.toLowerCase() === tag)
      );
    }

    if (tech) {
      projects = projects.filter((project) =>
        `${project.techStack || ''}`.toLowerCase().includes(tech)
      );
    }

    if (limit > 0) {
      projects = projects.slice(0, limit);
    }

    res.json(projects.map((project) => serializeProject(project, req)));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/', authMiddleware, upload.single('coverImage'), async (req, res) => {
  try {
    const project = await updateDb(async (db) => {
      const record = {
        id: createId('project'),
        title: `${req.body.title || ''}`.trim(),
        description: `${req.body.description || ''}`.trim(),
        techStack: `${req.body.techStack || ''}`.trim(),
        githubLink: `${req.body.githubLink || ''}`.trim(),
        liveDemoLink: `${req.body.liveDemoLink || ''}`.trim(),
        category: `${req.body.category || ''}`.trim(),
        tags: parseTags(req.body.tags),
        published: `${req.body.published}` === 'true',
        coverImagePath: req.file ? `/uploads/images/${req.file.filename}` : '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      db.projects.unshift(record);
      return record;
    });

    res.status(201).json(serializeProject(project, req));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/:id', authMiddleware, upload.single('coverImage'), async (req, res) => {
  try {
    let previousCoverImage = '';

    const updated = await updateDb(async (db) => {
      const record = db.projects.find((entry) => entry.id === req.params.id);
      if (!record) {
        return null;
      }

      record.title = `${req.body.title || record.title}`.trim();
      record.description = `${req.body.description ?? record.description}`.trim();
      record.techStack = `${req.body.techStack ?? record.techStack}`.trim();
      record.githubLink = `${req.body.githubLink ?? record.githubLink}`.trim();
      record.liveDemoLink = `${req.body.liveDemoLink ?? record.liveDemoLink}`.trim();
      record.category = `${req.body.category ?? record.category}`.trim();
      record.tags = parseTags(req.body.tags ?? record.tags);
      record.published = req.body.published === undefined ? Boolean(record.published) : req.body.published === 'true';
      record.updatedAt = new Date().toISOString();

      if (req.file) {
        previousCoverImage = record.coverImagePath;
        record.coverImagePath = `/uploads/images/${req.file.filename}`;
      }

      return record;
    });

    if (!updated) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (previousCoverImage) {
      await removeStoredAsset(previousCoverImage);
    }

    res.json(serializeProject(updated, req));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const deleted = await updateDb(async (db) => {
      const index = db.projects.findIndex((project) => project.id === req.params.id);
      if (index === -1) {
        return null;
      }

      const [record] = db.projects.splice(index, 1);
      return record;
    });

    if (!deleted) {
      return res.status(404).json({ message: 'Project not found' });
    }

    await removeStoredAsset(deleted.coverImagePath);
    res.json({ message: 'Project deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
