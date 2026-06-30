import path from 'path';
import { fileURLToPath } from 'url';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { paths, createId } from './storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbFile = path.join(paths.dataDir, 'chat.db');

let db = null;

// Schema (SQLite)
// sessions: id TEXT PRIMARY KEY, created_at TEXT, last_active TEXT, user_agent TEXT, ip TEXT, metadata TEXT
// messages: id TEXT PRIMARY KEY, session_id TEXT, role TEXT, content TEXT, metadata TEXT, created_at TEXT
// attachments: id TEXT PRIMARY KEY, session_id TEXT, message_id TEXT, filename TEXT, stored_path TEXT, mime TEXT, size INTEGER, uploaded_at TEXT

export const initDb = async () => {
  if (db) return db;

  const sqlite3Verbose = sqlite3.verbose();
  db = await open({ filename: dbFile, driver: sqlite3Verbose.Database });

  await db.exec('PRAGMA journal_mode = WAL;');
  await db.exec('PRAGMA foreign_keys = ON;');

  await db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      last_active TEXT NOT NULL,
      user_agent TEXT,
      ip TEXT,
      metadata TEXT
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT,
      metadata TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS attachments (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      message_id TEXT,
      filename TEXT NOT NULL,
      stored_path TEXT NOT NULL,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      uploaded_at TEXT NOT NULL,
      FOREIGN KEY(session_id) REFERENCES sessions(id) ON DELETE CASCADE,
      FOREIGN KEY(message_id) REFERENCES messages(id) ON DELETE SET NULL
    );
  `);

  await db.exec(`CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id);`);
  await db.exec(`CREATE INDEX IF NOT EXISTS idx_attachments_session ON attachments(session_id);`);

  return db;
};

export const createSession = async (sessionId, { userAgent, ip, metadata } = {}) => {
  await initDb();
  const now = new Date().toISOString();
  const id = sessionId || createId('sess');

  await db.run(
    `INSERT OR IGNORE INTO sessions (id, created_at, last_active, user_agent, ip, metadata) VALUES (?, ?, ?, ?, ?, ?);`,
    id,
    now,
    now,
    userAgent || null,
    ip || null,
    metadata ? JSON.stringify(metadata) : null
  );

  return id;
};

export const touchSession = async (sessionId) => {
  await initDb();
  const now = new Date().toISOString();
  await db.run(`UPDATE sessions SET last_active = ? WHERE id = ?;`, now, sessionId);
};

export const getSession = async (sessionId) => {
  await initDb();
  const row = await db.get(`SELECT * FROM sessions WHERE id = ?;`, sessionId);
  if (!row) return null;
  return {
    ...row,
    metadata: row.metadata ? JSON.parse(row.metadata) : null
  };
};

export const saveMessage = async (sessionId, role, content, metadata = {}) => {
  await initDb();
  const id = createId('msg');
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO messages (id, session_id, role, content, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?);`,
    id,
    sessionId,
    role,
    content || null,
    Object.keys(metadata || {}).length ? JSON.stringify(metadata) : null,
    now
  );
  return { id, sessionId, role, content, metadata, created_at: now };
};

export const saveAttachment = async ({ sessionId, messageId = null, filename, storedPath, mime, size }) => {
  await initDb();
  const id = createId('att');
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO attachments (id, session_id, message_id, filename, stored_path, mime, size, uploaded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
    id,
    sessionId,
    messageId,
    filename,
    storedPath,
    mime,
    size,
    now
  );
  return { id, sessionId, messageId, filename, stored_path: storedPath, mime, size, uploaded_at: now };
};

export const linkAttachmentToMessage = async (attachmentId, messageId) => {
  await initDb();
  await db.run(`UPDATE attachments SET message_id = ? WHERE id = ?;`, messageId, attachmentId);
};

export const getMessages = async (sessionId, limit = 100) => {
  await initDb();
  const rows = await db.all(`SELECT * FROM messages WHERE session_id = ? ORDER BY created_at ASC LIMIT ?;`, sessionId, limit);
  return rows.map(r => ({
    ...r,
    metadata: r.metadata ? JSON.parse(r.metadata) : null
  }));
};

export const getAttachmentsForSession = async (sessionId) => {
  await initDb();
  const rows = await db.all(`SELECT * FROM attachments WHERE session_id = ? ORDER BY uploaded_at ASC;`, sessionId);
  return rows;
};

export const getAttachmentById = async (id) => {
  await initDb();
  const row = await db.get(`SELECT * FROM attachments WHERE id = ?;`, id);
  return row || null;
};

export const getAttachmentsOlderThan = async (cutoffIso) => {
  await initDb();
  const rows = await db.all(`SELECT * FROM attachments WHERE uploaded_at < ? ORDER BY uploaded_at ASC;`, cutoffIso);
  return rows;
};

export const getOrphanedAttachmentsOlderThan = async (cutoffIso) => {
  await initDb();
  const rows = await db.all(`SELECT * FROM attachments WHERE message_id IS NULL AND uploaded_at < ? ORDER BY uploaded_at ASC;`, cutoffIso);
  return rows;
};

export const deleteAttachmentById = async (id) => {
  await initDb();
  await db.run(`DELETE FROM attachments WHERE id = ?;`, id);
};

export const deleteEntriesOlderThan = async (cutoffIso) => {
  await initDb();
  // Delete attachments and messages older than cutoff
  await db.run(`DELETE FROM attachments WHERE uploaded_at < ?;`, cutoffIso);
  await db.run(`DELETE FROM messages WHERE created_at < ?;`, cutoffIso);
  // Optionally delete sessions that have no messages
  await db.run(`DELETE FROM sessions WHERE last_active < ?;`, cutoffIso);
};

export default {
  initDb,
  createSession,
  touchSession,
  getSession,
  saveMessage,
  saveAttachment,
  linkAttachmentToMessage,
  getMessages,
  getAttachmentsForSession,
  getAttachmentById,
  deleteAttachmentById,
  deleteEntriesOlderThan
};
