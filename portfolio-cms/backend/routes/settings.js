import express from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { defaultSettings, readDb, updateDb } from '../utils/storage.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const db = await readDb();
    res.json({ ...defaultSettings, ...db.settings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.patch('/', authMiddleware, async (req, res) => {
  try {
    const allowedFields = Object.keys(defaultSettings);

    const settings = await updateDb(async (db) => {
      for (const field of allowedFields) {
        if (field in req.body) {
          db.settings[field] = `${req.body[field] ?? ''}`.trim();
        }
      }

      return db.settings;
    });

    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
