require('dotenv').config();
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const fetch = require('node-fetch');
const cors = require('cors');
const FormData = require('form-data');
const mysql = require('mysql2/promise');
const pdfParse = require('pdf-parse');

const app = express();
const PORT = process.env.PORT || 3000;
const siteRoot = path.join(__dirname, 'public_html');
const uploadsDir = path.join(siteRoot, 'uploads');
const contentDir = path.join(siteRoot, 'content');
const iconsDir = path.join(siteRoot, 'images', 'icons');

const WHATSAPP_HANDOFF_URL = process.env.WHATSAPP_HANDOFF_URL || 'https://wa.me/977XXXXXXXXXX?text=Hi%20Bikash%2C%20I%20need%20help';
const DAILY_TOKEN_CAP = Number(process.env.DAILY_TOKEN_CAP || 12000);
const DAILY_SPEND_CAP = Number(process.env.DAILY_SPEND_CAP || 8.0);
const TOKEN_COST_USD = Number(process.env.TOKEN_COST_USD || 0.000002);

const SYSTEM_PROMPT = `You are Bikash Bhattarai's official assistant. Use only the facts provided in session context and do not invent information.
Detect the user's language automatically and answer in the same language, including romanized Nepali. If the user asks about something outside the provided facts, say "I'm not sure, let me connect you with Bikash directly" and provide the WhatsApp handoff link for contacting him. Keep responses polite, concise, grounded, and in first person as Bikash.`;

fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(contentDir, { recursive: true });
fs.mkdirSync(iconsDir, { recursive: true });

// ---------------------------------------------------------------------------
// DATABASE CONNECTION (MySQL, replacing the old SQLite file-based database)
// ---------------------------------------------------------------------------
// A "pool" keeps several ready-to-use connections open and reuses them,
// instead of opening/closing a new connection per query. This is the
// standard approach for a web server talking to MySQL.
//
// We use ONE database (not two separate files like before) with all tables
// inside it, since MySQL organizes everything under one database name.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS sessions (
      session_id VARCHAR(255) PRIMARY KEY,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      metadata TEXT
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      session_id VARCHAR(255) NOT NULL,
      role ENUM('system','user','assistant','tool') NOT NULL,
      content TEXT NOT NULL,
      metadata TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS attachments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      session_id VARCHAR(255) NOT NULL,
      filename VARCHAR(500) NOT NULL,
      stored_path VARCHAR(500) NOT NULL,
      mime_type VARCHAR(255) NOT NULL,
      description TEXT,
      analysis TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS daily_usage (
      date DATE PRIMARY KEY,
      tokens_used INT NOT NULL DEFAULT 0,
      cost_usd DOUBLE NOT NULL DEFAULT 0.0
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS projects (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(500) NOT NULL,
      description TEXT,
      tags TEXT,
      cover_image VARCHAR(500),
      file_links TEXT,
      status VARCHAR(50) DEFAULT 'in-progress',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS blog_posts (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(500) NOT NULL,
      slug VARCHAR(500) NOT NULL UNIQUE,
      summary TEXT,
      content TEXT,
      cover_image VARCHAR(500),
      published_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS gallery_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      caption VARCHAR(500) NOT NULL,
      category VARCHAR(255) NOT NULL,
      file_url VARCHAR(500) NOT NULL,
      uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS innovations (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(500) NOT NULL,
      description TEXT,
      stage VARCHAR(50) DEFAULT 'concept',
      content TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS articles (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(500) NOT NULL,
      summary TEXT,
      content TEXT,
      source_links TEXT,
      published_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // MySQL: an index can't be created "IF NOT EXISTS" the same way in older
  // versions, so we try/catch and ignore the "duplicate key name" error if
  // the index already exists from a previous run.
  const safeIndex = async (sql) => {
    try {
      await pool.query(sql);
    } catch (err) {
      if (err.code !== 'ER_DUP_KEYNAME') throw err;
    }
  };

  await safeIndex('CREATE INDEX idx_messages_session ON messages(session_id)');
  await safeIndex('CREATE INDEX idx_attachments_session ON attachments(session_id)');
  await safeIndex('CREATE INDEX idx_projects_status ON projects(status)');
  await safeIndex('CREATE INDEX idx_blog_posts_slug ON blog_posts(slug)');
  await safeIndex('CREATE INDEX idx_gallery_category ON gallery_items(category)');
  await safeIndex('CREATE INDEX idx_innovations_stage ON innovations(stage)');
}

// ---------------------------------------------------------------------------
// DATABASE HELPER FUNCTIONS
// ---------------------------------------------------------------------------
// Each of these replaces one of the old db.prepare(...).run()/.get()/.all()
// statements. They are now async functions that must be awaited by callers.

async function getSession(sessionId) {
  const [rows] = await pool.query('SELECT * FROM sessions WHERE session_id = ?', [sessionId]);
  return rows[0] || null;
}

async function createSession(sessionId, metadata) {
  // INSERT IGNORE = MySQL's equivalent of SQLite's INSERT OR IGNORE.
  // If a row with this session_id already exists, do nothing instead of erroring.
  await pool.query('INSERT IGNORE INTO sessions(session_id, metadata) VALUES (?, ?)', [sessionId, metadata]);
}

async function touchSession(sessionId) {
  await pool.query('UPDATE sessions SET updated_at = CURRENT_TIMESTAMP WHERE session_id = ?', [sessionId]);
}

async function insertMessage(sessionId, role, content, metadata) {
  const [result] = await pool.query(
    'INSERT INTO messages(session_id, role, content, metadata) VALUES (?, ?, ?, ?)',
    [sessionId, role, content, metadata]
  );
  return result.insertId;
}

async function getSessionMessages(sessionId) {
  const [rows] = await pool.query(
    'SELECT role, content, metadata FROM messages WHERE session_id = ? ORDER BY id ASC',
    [sessionId]
  );
  return rows;
}

async function insertAttachment(sessionId, filename, storedPath, mimeType, description, analysis) {
  const [result] = await pool.query(
    'INSERT INTO attachments(session_id, filename, stored_path, mime_type, description, analysis) VALUES (?, ?, ?, ?, ?, ?)',
    [sessionId, filename, storedPath, mimeType, description, analysis]
  );
  return result.insertId;
}

async function updateAttachmentAnalysis(id, analysis) {
  await pool.query('UPDATE attachments SET analysis = ? WHERE id = ?', [analysis, id]);
}

async function getAttachments(sessionId) {
  const [rows] = await pool.query(
    'SELECT filename, stored_path, mime_type, description, analysis FROM attachments WHERE session_id = ?',
    [sessionId]
  );
  return rows;
}

async function getDailyUsage(dateKey) {
  const [rows] = await pool.query('SELECT * FROM daily_usage WHERE date = ?', [dateKey]);
  return rows[0] || null;
}

async function upsertDailyUsage(dateKey, tokens, costUsd) {
  // ON DUPLICATE KEY UPDATE = MySQL's equivalent of SQLite's
  // "ON CONFLICT ... DO UPDATE SET".
  await pool.query(
    `INSERT INTO daily_usage(date, tokens_used, cost_usd)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE
       tokens_used = tokens_used + VALUES(tokens_used),
       cost_usd = cost_usd + VALUES(cost_usd)`,
    [dateKey, tokens, costUsd]
  );
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

async function capReached() {
  const row = await getDailyUsage(getTodayKey());
  return !!row && (row.tokens_used >= DAILY_TOKEN_CAP || row.cost_usd >= DAILY_SPEND_CAP);
}

async function recordDailyUsage(tokens, costUsd) {
  if (!tokens && !costUsd) return;
  await upsertDailyUsage(getTodayKey(), Number(tokens || 0), Number(costUsd || 0));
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

async function createProjectRecord(data) {
  const tags = Array.isArray(data.tags) ? data.tags.join(',') : (data.tags || '');
  const fileLinks = data.file_links ? JSON.stringify(data.file_links) : '[]';
  const [result] = await pool.query(
    `INSERT INTO projects(title, description, tags, cover_image, file_links, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [data.title, data.description || '', tags, data.cover_image || '', fileLinks, data.status || 'in-progress']
  );
  const [rows] = await pool.query('SELECT * FROM projects WHERE id = ?', [result.insertId]);
  return rows[0];
}

async function updateProjectRecord(id, data) {
  const tags = Array.isArray(data.tags) ? data.tags.join(',') : (data.tags || '');
  const fileLinks = data.file_links ? JSON.stringify(data.file_links) : '[]';
  await pool.query(
    `UPDATE projects
     SET title = ?, description = ?, tags = ?, cover_image = ?, file_links = ?, status = ?
     WHERE id = ?`,
    [data.title, data.description || '', tags, data.cover_image || '', fileLinks, data.status || 'in-progress', id]
  );
  const [rows] = await pool.query('SELECT * FROM projects WHERE id = ?', [id]);
  return rows[0];
}

app.get('/api/projects', async (req, res) => {
  try {
    const { tag, status } = req.query;
    let rows;
    if (tag) {
      // MySQL uses LIKE for substring search instead of SQLite's instr().
      [rows] = await pool.query(
        'SELECT * FROM projects WHERE tags LIKE ? ORDER BY created_at DESC',
        [`%${tag}%`]
      );
    } else if (status) {
      [rows] = await pool.query('SELECT * FROM projects WHERE status = ? ORDER BY created_at DESC', [status]);
    } else {
      [rows] = await pool.query('SELECT * FROM projects ORDER BY created_at DESC');
    }
    res.json(rows.map(serializeProject));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/projects/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Project not found' });
    res.json(serializeProject(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    const { title, description, tags, cover_image, file_links, status } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });
    const row = await createProjectRecord({ title, description, tags, cover_image, file_links, status });
    res.status(201).json(serializeProject(row));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/projects/:id', async (req, res) => {
  try {
    const [existingRows] = await pool.query('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (!existingRows[0]) return res.status(404).json({ error: 'Project not found' });
    const row = await updateProjectRecord(req.params.id, req.body);
    res.json(serializeProject(row));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/projects/:id', async (req, res) => {
  try {
    const [existingRows] = await pool.query('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (!existingRows[0]) return res.status(404).json({ error: 'Project not found' });
    await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
    res.json({ success: true, id: Number(req.params.id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/chat/upload', upload.array('files'), async (req, res) => {
  if (!req.files || !req.files.length) return res.status(400).json({ error: 'No files uploaded' });
  const sessionId = req.body.sessionId || `session-${Date.now()}`;
  await createSession(sessionId, null);
  await touchSession(sessionId);

  const saved = [];
  for (const file of req.files) {
    const storedPath = '/uploads/' + file.filename;
    const metadata = {
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size
    };

    const attachmentId = await insertAttachment(
      sessionId, file.originalname, storedPath, file.mimetype, JSON.stringify(metadata), null
    );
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
      await updateAttachmentAnalysis(attachmentId, analysis);
    }

    saved.push({ filename: file.originalname, url: storedPath, mimeType: file.mimetype, analysis });
  }

  res.json({ saved, sessionId });
});

app.get('/api/chat/history/:sessionId', async (req, res) => {
  try {
    const sessionId = req.params.sessionId;
    if (!sessionId) return res.status(400).json({ error: 'Missing sessionId' });

    const messages = await getSessionMessages(sessionId);
    const attachments = await getAttachments(sessionId);
    res.json({ sessionId, messages, attachments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function handleChatMessage(req, res) {
  try {
    const { sessionId: incomingSessionId, message, metadata } = req.body;
    const apiKeyFromHeader = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const apiKey = process.env.OPENAI_API_KEY || apiKeyFromHeader;
    if (!apiKey) return res.status(500).json({ error: 'OpenAI API key is not configured on the server.' });
    if (!message || typeof message !== 'string') return res.status(400).json({ error: 'Missing chat message.' });
    if (await capReached()) {
      console.warn('Daily usage cap reached:', await getDailyUsage(getTodayKey()));
      return res.status(429).json({ error: 'Chat usage cap has been reached for today. Please try again tomorrow.' });
    }

    const sessionId = incomingSessionId || `session-${Date.now()}`;
    await createSession(sessionId, null);
    await touchSession(sessionId);

    const history = await getSessionMessages(sessionId);
    const attachments = await getAttachments(sessionId);
    const attachmentSummaries = attachments.map(a => `${a.filename}: ${a.analysis || JSON.parse(a.description || '{}').originalName || 'uploaded file'}`);

    await insertMessage(sessionId, 'user', message, JSON.stringify(metadata || {}));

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

      openAiResponse.body.on('end', async () => {
        const estimatedTokens = approximateTokens(message) + approximateTokens(assistantText);
        await recordDailyUsage(estimatedTokens, estimatedTokens * TOKEN_COST_USD);
        await insertMessage(sessionId, 'assistant', assistantText, null);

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

    await recordDailyUsage(usageTokens, usageCost);
    await insertMessage(sessionId, 'assistant', reply, null);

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

// initDb() must finish creating all tables BEFORE the server starts
// accepting requests, otherwise the very first request could hit a
// "table doesn't exist" error in a race condition.
initDb()
  .then(() => {
    app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });