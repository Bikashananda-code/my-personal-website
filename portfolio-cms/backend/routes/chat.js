import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { paths, createId, getUploadsTotalBytes } from '../utils/storage.js';
import * as chatDb from '../utils/chatDb.js';
import { removeStoredAsset } from '../utils/storage.js';

const router = express.Router();

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, paths.filesDir);
  },
  filename: (req, file, cb) => {
    // sanitize filename and prefix with random id
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
    const name = `${createId('f')}_${safeName}`;
    cb(null, name);
  }
});

const upload = multer({ storage });

// Allowed MIME types (images, pdf, common docs)
const ALLOWED_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip'
];

// 25MB limit
const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const sanitizeFilename = (filename) => filename.replace(/[^a-zA-Z0-9.\-_]/g, '_');

// POST /api/chat/upload
// Accept multiple files; enforce combined size limit of 25MB and per-file limit as well
router.post('/upload', upload.array('files', 10), async (req, res) => {
  try {
    // Enforce total uploads quota before accepting upload
    const totalBytes = await getUploadsTotalBytes().catch(() => 0);
    const MAX_TOTAL = parseInt(process.env.MAX_UPLOAD_TOTAL_BYTES || String(500 * 1024 * 1024), 10);
    if (totalBytes >= MAX_TOTAL) {
      // remove any temporary files multer saved
      await Promise.all((req.files || []).map(f => fs.unlink(path.join(paths.filesDir, f.filename)).catch(() => {})));
      return res.status(507).json({ error: 'Server storage limit exceeded. Please try again later.' });
    }
    const sessionId = req.body.sessionId || req.query.sessionId;
    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId required' });
    }

    // Ensure session exists (create if missing) so attachments can reference it
    await chatDb.createSession(sessionId, { userAgent: req.get('user-agent'), ip: req.ip });

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files uploaded' });
    }

    // combined size check
    const total = req.files.reduce((s, f) => s + (f.size || 0), 0);
    if (total > MAX_UPLOAD_BYTES) {
      // remove uploaded files
      await Promise.all(req.files.map(f => fs.unlink(path.join(paths.filesDir, f.filename)).catch(() => {})));
      return res.status(413).json({ error: `Total upload size exceeds ${MAX_UPLOAD_BYTES} bytes` });
    }

    const saved = [];
    for (const f of req.files) {
      if (!ALLOWED_MIMES.includes(f.mimetype)) {
        // remove this file
        await fs.unlink(path.join(paths.filesDir, f.filename)).catch(() => {});
        continue;
      }

      const storedPath = `/uploads/files/${f.filename}`;
      const attachment = await chatDb.saveAttachment({
        sessionId,
        filename: sanitizeFilename(f.originalname),
        storedPath,
        mime: f.mimetype,
        size: f.size
      });

      saved.push({ id: attachment.id, filename: attachment.filename, url: storedPath, mime: attachment.mime, size: attachment.size });
    }

    return res.json({ saved });
  } catch (error) {
    console.error('Upload error', error);
    return res.status(500).json({ error: 'Upload failed' });
  }
});

// POST /api/chat/message
// body: { sessionId, message, metadata }
router.post('/message', async (req, res) => {
  try {
    let { sessionId, message, metadata } = req.body;
    if (!sessionId) {
      // create new session
      sessionId = await chatDb.createSession(null, {
        userAgent: req.get('user-agent'),
        ip: req.ip
      });
    } else {
      await chatDb.createSession(sessionId, { userAgent: req.get('user-agent'), ip: req.ip });
    }

    await chatDb.touchSession(sessionId);

    // Save user message
    const userMsg = await chatDb.saveMessage(sessionId, 'user', message, metadata || {});

    // Placeholder AI call - in production this should call your model provider securely using server-side API key
    // For now, we implement a simple heuristic mock that will instruct escalation for certain intents
    const mockAiResponse = (() => {
      const text = (message || '').toLowerCase();
      if (text.includes('quote') || text.includes('hire') || text.includes('urgent')) {
        // return structured JSON marker that backend will parse
        return `{"escalate": true, "summary": "${(message || '').replace(/\"/g, '\\"').slice(0,200)}"}`;
      }

      return JSON.stringify({ escalate: false, reply: `Thanks — you said: ${String(message).slice(0,300)}` });
    })();

    // Attempt to parse JSON response from AI (system prompt should instruct model to return JSON)
    let aiParsed = null;
    try {
      aiParsed = JSON.parse(mockAiResponse);
    } catch (e) {
      // If model returns text with an embedded JSON block, try to extract
      const m = mockAiResponse.match(/\{[\s\S]*\}/);
      if (m) {
        try { aiParsed = JSON.parse(m[0]); } catch (e2) { aiParsed = { escalate: false, reply: mockAiResponse }; }
      } else {
        aiParsed = { escalate: false, reply: mockAiResponse };
      }
    }

    // Save assistant reply
    const assistantContent = aiParsed.reply || (aiParsed.escalate ? `This requires escalation.` : String(mockAiResponse));
    const assistantMsg = await chatDb.saveMessage(sessionId, 'assistant', assistantContent, { ai: true, escalate: !!aiParsed.escalate });

    // If escalation requested, return a structured response including wa.me link
    if (aiParsed.escalate) {
      const summary = aiParsed.summary || (String(message).slice(0, 200));
      const phone = process.env.ESCALATION_PHONE || '+9779805808089';
      const rawNumber = phone.replace(/[^0-9]/g, '');
      const waLink = `https://wa.me/${rawNumber}?text=${encodeURIComponent(summary)}`;

      return res.json({ sessionId, assistant: assistantContent, escalate: true, summary, waLink });
    }

    return res.json({ sessionId, assistant: assistantContent, escalate: false });
  } catch (error) {
    console.error('Message error', error);
    return res.status(500).json({ error: 'Message processing failed' });
  }
});

// GET /api/chat/history/:sessionId
router.get('/history/:sessionId', async (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    if (!sessionId) return res.status(400).json({ error: 'sessionId required' });

    const messages = await chatDb.getMessages(sessionId, 1000);
    const attachments = await chatDb.getAttachmentsForSession(sessionId);

    return res.json({ sessionId, messages, attachments });
  } catch (error) {
    console.error('History error', error);
    return res.status(500).json({ error: 'Failed to load history' });
  }
});

// DELETE /api/chat/attachment/:id
router.delete('/attachment/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) return res.status(400).json({ error: 'id required' });

    const att = await chatDb.getAttachmentById(id);
    if (!att) return res.status(404).json({ error: 'attachment not found' });

    // remove stored file
    await removeStoredAsset(att.stored_path);
    // remove DB record
    await chatDb.deleteAttachmentById(id);

    return res.json({ deleted: id });
  } catch (error) {
    console.error('Delete attachment error', error);
    return res.status(500).json({ error: 'Failed to delete attachment' });
  }
});

export default router;
