import bcrypt from 'bcryptjs';
import { createId, ensureStorage, readDb, writeDb } from './storage.js';

export const initializeDefaultUser = async () => {
  try {
    await ensureStorage();
    const db = await readDb();

    if (db.users.length > 0) {
      return;
    }

    const username = process.env.ADMIN_USERNAME || 'admin';
    const password = process.env.ADMIN_PASSWORD || 'changeme123';

    db.users.push({
      id: createId('user'),
      username,
      passwordHash: await bcrypt.hash(password, 10),
      createdAt: new Date().toISOString()
    });

    await writeDb(db);
    console.log(`Default admin created: ${username}`);
  } catch (error) {
    console.error('Error initializing default user:', error);
  }
};
