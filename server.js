const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;
const siteRoot = path.join(__dirname, 'public_html');
const uploadsDir = path.join(siteRoot, 'uploads');
const contentDir = path.join(siteRoot, 'content');
const iconsDir = path.join(siteRoot, 'images', 'icons');

fs.mkdirSync(uploadsDir, { recursive: true });
fs.mkdirSync(contentDir, { recursive: true });
fs.mkdirSync(iconsDir, { recursive: true });

app.use(cors());
app.use(express.json({ limit: '10mb' }));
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

app.post('/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    const apiKeyFromHeader = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const apiKey = apiKeyFromHeader || process.env.OPENAI_API_KEY;
    if (!apiKey) return res.status(400).json({ error: 'Missing OpenAI API key. Set OPENAI_API_KEY or send Authorization header.' });

    // Build messages: allow client to send history; ensure a system prompt for Bikash persona
    const sys = { role: 'system', content: 'You are Bikash Bhattarai, an AI assistant representing Bikash. Answer politely in first person, briefly, and helpfully.' };
    const messages = Array.isArray(history) && history.length ? [sys, ...history, { role: 'user', content: message }] : [sys, { role: 'user', content: message }];

    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({ model: 'gpt-3.5-turbo', messages })
    });
    const data = await resp.json();
    const reply = data?.choices?.[0]?.message?.content || JSON.stringify(data);
    res.json({ reply, raw: data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`Server listening on http://localhost:${PORT}`));
