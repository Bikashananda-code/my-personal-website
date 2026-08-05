const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const fetch = require('node-fetch');
const cors = require('cors');
const FormData = require('form-data');
const Database = require('better-sqlite3');
const pdfParse = require('pdf-parse');

const app = express();
const PORT = process.env.PORT || 3000;
const siteRoot = path.join(__dirname, 'public_html');
const uploadsDir = path.join(siteRoot, 'uploads');
const contentDir = path.join(siteRoot, 'content');
const iconsDir = path.join(siteRoot, 'images', 'icons');
const dbPath = path.join(__dirname, 'chat.db');
const contentDbPath = path.join(__dirname, 'portfolio.db');

const WHATSAPP_HANDOFF_URL = process.env.WHATSAPP_HANDOFF_URL || 'https://wa.me/977XXXXXXXXXX?text=Hi%20Bikash%2C%20I%20need%20help';
const DAILY_TOKEN_CAP = Number(process.env.DAILY_TOKEN_CAP || 12000);
const DAILY_SPEND_CAP = Number(process.env.DAILY_SPEND_CAP || 8.0);
const TOKEN_COST_USD = Number(process.env.TOKEN_COST_USD || 0.000002);

const SYSTEM_PROMPT = `You are Bikash Bhattarai's official assistant. Use only the facts provided in session context and do not invent information.
Detect the user's language automatically and answer in the same language, including romanized Nepali. If the user asks about something outside the provided facts, say "I'm not sure, let me connect you with Bikash directly" and provide the WhatsApp handoff link for contacting him. Keep responses polite, concise, grounded, and in first person as Bikash.`;

fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(contentDir, { recursive: true });
fs.mkdirSync(iconsDir, { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

const contentDb = new Database(contentDbPath);
contentDb.pragma('journal_mode = WAL');

db.prepare(`
  CREATE TABLE IF NOT EXISTS sessions (
    session_id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    metadata TEXT
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('system','user','assistant','tool')),
    content TEXT NOT NULL,
    metadata TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS attachments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    filename TEXT NOT NULL,
    stored_path TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    description TEXT,
    analysis TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS daily_usage (
    date TEXT PRIMARY KEY,
    tokens_used INTEGER NOT NULL DEFAULT 0,
    cost_usd REAL NOT NULL DEFAULT 0.0
  )
`).run();

db.prepare('CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id)').run();
db.prepare('CREATE INDEX IF NOT EXISTS idx_attachments_session ON attachments(session_id)').run();

contentDb.prepare(`
  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    tags TEXT,
    cover_image TEXT,
    file_links TEXT,
    status TEXT DEFAULT 'in-progress',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`).run();

contentDb.prepare(`
  CREATE TABLE IF NOT EXISTS blog_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    summary TEXT,
    content TEXT,
    cover_image TEXT,
    published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`).run();

contentDb.prepare(`
  CREATE TABLE IF NOT EXISTS gallery_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    caption TEXT NOT NULL,
    category TEXT NOT NULL,
    file_url TEXT NOT NULL,
    uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`).run();

contentDb.prepare(`
  CREATE TABLE IF NOT EXISTS innovations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    stage TEXT DEFAULT 'concept',
    content TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`).run();

contentDb.prepare(`
  CREATE TABLE IF NOT EXISTS articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    summary TEXT,
    content TEXT,
    source_links TEXT,
    published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`).run();

contentDb.prepare('CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status)').run();
contentDb.prepare('CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(slug)').run();
contentDb.prepare('CREATE INDEX IF NOT EXISTS idx_gallery_category ON gallery_items(category)').run();
contentDb.prepare('CREATE INDEX IF NOT EXISTS idx_innovations_stage ON innovations(stage)').run();

const getSession = db.prepare('SELECT * FROM sessions WHERE session_id = ?');
const createSession = db.prepare('INSERT OR IGNORE INTO sessions(session_id, metadata) VALUES (?, ?)');
const touchSession = db.prepare('UPDATE sessions SET updated_at = CURRENT_TIMESTAMP WHERE session_id = ?');
const insertMessage = db.prepare('INSERT INTO messages(session_id, role, content, metadata) VALUES (?, ?, ?, ?)');
const getSessionMessages = db.prepare('SELECT role, content, metadata FROM messages WHERE session_id = ? ORDER BY id ASC');
const insertAttachment = db.prepare('INSERT INTO attachments(session_id, filename, stored_path, mime_type, description, analysis) VALUES (?, ?, ?, ?, ?, ?)');
const getAttachments = db.prepare('SELECT filename, stored_path, mime_type, description, analysis FROM attachments WHERE session_id = ?');
const getDailyUsage = db.prepare('SELECT * FROM daily_usage WHERE date = ?');
const upsertDailyUsage = db.prepare(`
  INSERT INTO daily_usage(date, tokens_used, cost_usd)
  VALUES (?, ?, ?)
  ON CONFLICT(date) DO UPDATE SET
    tokens_used = daily_usage.tokens_used + excluded.tokens_used,
    cost_usd = daily_usage.cost_usd + excluded.cost_usd
`);

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function capReached() {
  const row = getDailyUsage.get(getTodayKey());
  return !!row && (row.tokens_used >= DAILY_TOKEN_CAP || row.cost_usd >= DAILY_SPEND_CAP);
}

function recordDailyUsage(tokens, costUsd) {
  if (!tokens && !costUsd) return;
  upsertDailyUsage.run(getTodayKey(), Number(tokens || 0), Number(costUsd || 0));
}

function approximateTokens(text) {
  return Math.max(1, Math.ceil((text || '').length / 4));
}

function buildChatMessages(history, userMessage, attachmentSummaries = []) {
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];
  if (attachmentSummaries.length) {
    messages.push({
      role: 'system',
      content: `The user has uploaded attachments. Summaries:\n${attachmentSummaries.join('\n')}`
    });
  }

  for (const msg of history) {
    if (msg.role && msg.content) {
      messages.push({ role: msg.role, content: msg.content });
    }
  }

  messages.push({ role: 'user', content: userMessage });
  return messages;
}

function shouldEscalate(content) {
  if (!content) return false;
  return /\b(I['’]?m not sure|I do not know|I cannot answer|I cannot help|outside my knowledge|not enough information|let me connect you with Bikash)\b/i.test(content);
}

async function extractTextFromPdf(filePath) {
  const data = fs.readFileSync(filePath);
  const parsed = await pdfParse(data);
  return (parsed.text || '').trim();
}

async function analyzeImageAttachment(filePath) {
  const imageData = fs.readFileSync(filePath);
  const form = new FormData();
  form.append('model', 'gpt-4.1-mini');
  form.append('image', imageData, path.basename(filePath));
  form.append('input', 'Please describe the visual content of this image and summarize the important details.');

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: form
  });

  if (!response.ok) {
    const body = await response.text();
    console.warn('Image analysis failed:', response.status, body);
    return 'Image received, but analysis failed.';
  }

  const data = await response.json();
  return data.output?.[0]?.content?.[0]?.text || 'Image received and analyzed.';
}

app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(siteRoot));

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const safe = file.originalname.replace(/\s+/g, '_');
    cb(null, Date.now() + '-' + safe);
  }
});
const upload = multer({ storage });

app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const url = '/uploads/' + req.file.filename;
  res.json({ url, filename: req.file.filename });
});

app.post('/upload-icon', upload.single('icon'), (req, res) => {
  console.log('Received upload-icon request. file=', !!req.file, 'body keys=', Object.keys(req.body || {}));
  if (!req.file) return res.status(400).json({ error: 'No icon uploaded' });

  const requestedName = `${req.body.filename || req.file.originalname || 'icon'}`.trim();
  const safeName = path.basename(requestedName).replace(/\s+/g, '_');
  const extension = path.extname(safeName).toLowerCase();
  const allowedExtensions = ['.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif'];

  if (!allowedExtensions.includes(extension)) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'Unsupported icon format' });
  }

  const targetPath = path.join(iconsDir, safeName);
  fs.copyFileSync(req.file.path, targetPath);
  fs.unlinkSync(req.file.path);

  res.json({ ok: true, url: `/images/icons/${safeName}`, filename: safeName });
});

app.post('/post', (req, res) => {
  const { title, content, type } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Missing title or content' });
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const fname = `${slug}-${Date.now()}.md`;
  const md = `---\ntitle: ${title}\ndate: ${new Date().toISOString()}\ntype: ${type || 'post'}\n---\n\n${content}\n`;
  fs.writeFileSync(path.join(contentDir, fname), md, 'utf8');
  res.json({ ok: true, path: '/content/' + fname });
});

function parseJsonField(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

function serializeProject(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    tags: row.tags ? row.tags.split(',').map(tag => tag.trim()).filter(Boolean) : [],
    cover_image: row.cover_image,
    file_links: parseJsonField(row.file_links),
    status: row.status,
    created_at: row.created_at
  };
}

function createProjectRecord(data) {
  const tags = Array.isArray(data.tags) ? data.tags.join(',') : (data.tags || '');
  const fileLinks = data.file_links ? JSON.stringify(data.file_links) : '[]';
  const result = contentDb.prepare(`
    INSERT INTO projects(title, description, tags, cover_image, file_links, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(data.title, data.description || '', tags, data.cover_image || '', fileLinks, data.status || 'in-progress');
  return contentDb.prepare('SELECT * FROM projects WHERE id = ?').get(result.lastInsertRowid);
}

function updateProjectRecord(id, data) {
  const tags = Array.isArray(data.tags) ? data.tags.join(',') : (data.tags || '');
  const fileLinks = data.file_links ? JSON.stringify(data.file_links) : '[]';
  contentDb.prepare(`
    UPDATE projects
    SET title = ?, description = ?, tags = ?, cover_image = ?, file_links = ?, status = ?
    WHERE id = ?
  `).run(data.title, data.description || '', tags, data.cover_image || '', fileLinks, data.status || 'in-progress', id);
  return contentDb.prepare('SELECT * FROM projects WHERE id = ?').get(id);
}

app.get('/api/projects', (req, res) => {
  const { tag, status } = req.query;
  let rows;
  if (tag) {
    rows = contentDb.prepare('SELECT * FROM projects WHERE instr(tags, ?) > 0 ORDER BY created_at DESC').all(tag);
  } else if (status) {
    rows = contentDb.prepare('SELECT * FROM projects WHERE status = ? ORDER BY created_at DESC').all(status);
  } else {
    rows = contentDb.prepare('SELECT * FROM projects ORDER BY created_at DESC').all();
  }
  res.json(rows.map(serializeProject));
});

app.get('/api/projects/:id', (req, res) => {
  const row = contentDb.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Project not found' });
  res.json(serializeProject(row));
});

app.post('/api/projects', (req, res) => {
  const { title, description, tags, cover_image, file_links, status } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });
  const row = createProjectRecord({ title, description, tags, cover_image, file_links, status });
  res.status(201).json(serializeProject(row));
});

app.put('/api/projects/:id', (req, res) => {
  const existing = contentDb.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Project not found' });
  const row = updateProjectRecord(req.params.id, req.body);
  res.json(serializeProject(row));
});

app.delete('/api/projects/:id', (req, res) => {
  const existing = contentDb.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Project not found' });
  contentDb.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ success: true, id: Number(req.params.id) });
});

app.post('/api/chat/upload', upload.array('files'), async (req, res) => {
  if (!req.files || !req.files.length) return res.status(400).json({ error: 'No files uploaded' });
  const sessionId = req.body.sessionId || `session-${Date.now()}`;
  createSession.run(sessionId, null);
  touchSession.run(sessionId);

  const saved = [];
  for (const file of req.files) {
    const storedPath = '/uploads/' + file.filename;
    const metadata = {
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size
    };

    const result = insertAttachment.run(sessionId, file.originalname, storedPath, file.mimetype, JSON.stringify(metadata), null);
    let analysis = null;

    try {
      if (file.mimetype === 'application/pdf') {
        analysis = await extractTextFromPdf(path.join(uploadsDir, file.filename));
      } else if (file.mimetype.startsWith('image/')) {
        analysis = await analyzeImageAttachment(path.join(uploadsDir, file.filename));
      }
    } catch (err) {
      console.warn('Attachment analysis failed:', err?.message || err);
      analysis = 'Attachment saved, analysis unavailable.';
    }

    if (analysis) {
      db.prepare('UPDATE attachments SET analysis = ? WHERE id = ?').run(analysis, result.lastInsertRowid);
    }

    saved.push({ filename: file.originalname, url: storedPath, mimeType: file.mimetype, analysis });
  }

  res.json({ saved, sessionId });
});

app.get('/api/chat/history/:sessionId', (req, res) => {
  const sessionId = req.params.sessionId;
  if (!sessionId) return res.status(400).json({ error: 'Missing sessionId' });

  const messages = getSessionMessages.all(sessionId);
  const attachments = getAttachments.all(sessionId);
  res.json({ sessionId, messages, attachments });
});

async function handleChatMessage(req, res) {
  try {
    const { sessionId: incomingSessionId, message, metadata } = req.body;
    const apiKeyFromHeader = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const apiKey = process.env.OPENAI_API_KEY || apiKeyFromHeader;
    if (!apiKey) return res.status(500).json({ error: 'OpenAI API key is not configured on the server.' });
    if (!message || typeof message !== 'string') return res.status(400).json({ error: 'Missing chat message.' });
    if (capReached()) {
      console.warn('Daily usage cap reached:', getDailyUsage.get(getTodayKey()));
      return res.status(429).json({ error: 'Chat usage cap has been reached for today. Please try again tomorrow.' });
    }

    const sessionId = incomingSessionId || `session-${Date.now()}`;
    createSession.run(sessionId, null);
    touchSession.run(sessionId);

    const history = getSessionMessages.all(sessionId);
    const attachments = getAttachments.all(sessionId);
    const attachmentSummaries = attachments.map(a => `${a.filename}: ${a.analysis || JSON.parse(a.description || '{}').originalName || 'uploaded file'}`);

    insertMessage.run(sessionId, 'user', message, JSON.stringify(metadata || {}));

    const messages = buildChatMessages(history, message, attachmentSummaries);
    const streamEnabled = req.body.stream === true;

    const openAiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({ model: 'gpt-3.5-turbo', messages, stream: streamEnabled })
    });

    if (!openAiResponse.ok) {
      const bodyText = await openAiResponse.text();
      return res.status(openAiResponse.status).json({ error: 'OpenAI request failed', details: bodyText });
    }

    if (streamEnabled) {
      res.writeHead(200, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive'
      });

      let assistantText = '';
      let buffer = '';
      const sentinel = '\n__CHAT_META__';

      const flushDelta = delta => {
        if (!delta) return;
        assistantText += delta;
        res.write(delta);
      };

      openAiResponse.body.on('data', chunk => {
        buffer += chunk.toString('utf8');
        const parts = buffer.split('\n\n');
        buffer = parts.pop();

        for (const part of parts) {
          const line = part.trim();
          if (!line) continue;
          if (line === 'data: [DONE]' || line === '[DONE]') continue;
          const payload = line.startsWith('data: ') ? line.slice(6) : line;
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) flushDelta(delta);
          } catch (err) {
            console.warn('Failed to parse stream payload:', err);
          }
        }
      });

      openAiResponse.body.on('end', () => {
        const estimatedTokens = approximateTokens(message) + approximateTokens(assistantText);
        recordDailyUsage(estimatedTokens, estimatedTokens * TOKEN_COST_USD);
        insertMessage.run(sessionId, 'assistant', assistantText, null);

        const showEscalate = shouldEscalate(assistantText);
        const meta = JSON.stringify({ sessionId, escalate: showEscalate, waLink: showEscalate ? WHATSAPP_HANDOFF_URL : null });
        res.write(sentinel + meta);
        res.end();
      });

      openAiResponse.body.on('error', err => {
        console.error('Streaming error:', err);
        res.end();
      });
      return;
    }

    const data = await openAiResponse.json();
    const reply = data?.choices?.[0]?.message?.content || '';
    const usageTokens = data?.usage?.total_tokens || approximateTokens(message + reply);
    const usageCost = usageTokens * TOKEN_COST_USD;

    recordDailyUsage(usageTokens, usageCost);
    insertMessage.run(sessionId, 'assistant', reply, null);

    const escalate = shouldEscalate(reply);
    res.json({ sessionId, assistant: reply, escalate, waLink: escalate ? WHATSAPP_HANDOFF_URL : undefined, raw: data });
  } catch (err) {
    console.error('Chat handler error:', err);
    res.status(500).json({ error: err.message });
  }
}

app.post('/api/chat', handleChatMessage);
app.post('/chat', handleChatMessage);
app.post('/api/chat/message', handleChatMessage);

app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
