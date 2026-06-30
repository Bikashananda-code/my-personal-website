import cron from 'node-cron';
import path from 'path';
import fs from 'fs/promises';
import { paths, getUploadsTotalBytes } from './storage.js';
import chatDb from './chatDb.js';

const DEFAULT_RETENTION_DAYS = parseInt(process.env.RETENTION_DAYS || '30', 10);
const DEFAULT_CRON_SCHEDULE = process.env.CLEANUP_CRON || '0 2 * * *'; // daily at 02:00
const MAX_TOTAL_BYTES = parseInt(process.env.MAX_UPLOAD_TOTAL_BYTES || String(500 * 1024 * 1024), 10); // default 500MB

const logger = (msg) => console.log(`[cleanup] ${new Date().toISOString()} - ${msg}`);

export const performCleanup = async (options = {}) => {
  const retentionDays = options.retentionDays || DEFAULT_RETENTION_DAYS;
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();

  logger(`Starting cleanup. RetentionDays=${retentionDays}, cutoff=${cutoff}`);

  // 1) Delete attachments older than cutoff (remove files first)
  try {
    const oldAttachments = await chatDb.getAttachmentsOlderThan(cutoff);
    for (const att of oldAttachments) {
      try {
        // stored_path like '/uploads/files/filename'
        if (att.stored_path && att.stored_path.startsWith('/uploads/')) {
          const rel = att.stored_path.replace(/^\//, '');
          const full = path.join(paths.backendRoot, rel.split('/').join(path.sep));
          await fs.unlink(full).catch((e) => {
            if (e.code !== 'ENOENT') logger(`Failed to remove file ${full}: ${e.message}`);
          });
        }

        // Delete DB row
        await chatDb.deleteAttachmentById(att.id);
        logger(`Deleted attachment ${att.id} (${att.filename})`);
      } catch (e) {
        logger(`Error deleting attachment ${att.id}: ${e.message}`);
      }
    }
  } catch (e) {
    logger(`Failed scanning old attachments: ${e.message}`);
  }

  // 2) Delete messages and sessions older than cutoff
  try {
    await chatDb.deleteEntriesOlderThan(cutoff);
    logger(`Deleted DB entries older than ${cutoff}`);
  } catch (e) {
    logger(`Failed deleting old DB entries: ${e.message}`);
  }

  // 3) Delete orphaned files in uploads folders that aren't referenced in DB (safety pass)
  try {
    const scanDirs = [paths.filesDir, paths.imagesDir];
    for (const dir of scanDirs) {
      const entries = await fs.readdir(dir).catch(() => []);
      for (const name of entries) {
        const full = path.join(dir, name);
        // Check DB to see if this file exists in attachments table
        const relPath = `/uploads/${path.relative(paths.backendRoot, full).split(path.sep).join('/')}`;
        const matching = await chatDb.initDb().then(async () => {
          const rows = await chatDb.getAttachmentsOlderThan(new Date().toISOString());
          return rows.some(r => r.stored_path === relPath);
        }).catch(() => false);

        if (!matching) {
          // If file older than retention days, delete
          const st = await fs.stat(full).catch(() => null);
          if (st) {
            const ageMs = Date.now() - st.mtime.getTime();
            if (ageMs > retentionDays * 24 * 60 * 60 * 1000) {
              await fs.unlink(full).catch(() => {});
              logger(`Removed orphaned file ${full}`);
            }
          }
        }
      }
    }
  } catch (e) {
    logger(`Orphan cleanup failed: ${e.message}`);
  }

  // 4) Storage quota check and logging
  try {
    const total = await getUploadsTotalBytes();
    logger(`Total uploads size: ${total} bytes (quota ${MAX_TOTAL_BYTES})`);
    if (total > MAX_TOTAL_BYTES) {
      logger(`WARNING: Upload storage exceeds configured quota (${MAX_TOTAL_BYTES}). Consider increasing quota or cleaning old data.`);
    }
  } catch (e) {
    logger(`Failed computing uploads size: ${e.message}`);
  }

  logger('Cleanup run complete');
};

export const startCleanupScheduler = () => {
  logger(`Scheduling cleanup job: '${DEFAULT_CRON_SCHEDULE}'`);
  try {
    cron.schedule(DEFAULT_CRON_SCHEDULE, () => {
      performCleanup().catch(err => logger(`Cleanup job error: ${err.message}`));
    }, { timezone: process.env.CRON_TIMEZONE || 'UTC' });
  } catch (e) {
    logger(`Failed to schedule cleanup: ${e.message}`);
  }
};

export default { performCleanup, startCleanupScheduler };
