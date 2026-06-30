import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
function argVal(name) { const i = args.indexOf(name); return (i>=0 && i+1<args.length) ? args[i+1] : null; }
const sessionId = argVal('--sessionId') || (globalThis.crypto?.randomUUID?.() ?? ('sess-' + Date.now()));
const message = argVal('--message') || 'Hello from node test';
const filesArg = argVal('--files') || '';
const files = filesArg ? filesArg.split(',').map(s=>s.trim()).filter(Boolean) : [];
const apiBase = argVal('--apiBase') || 'http://127.0.0.1:5000/api/chat';
const cleanupFlag = args.includes('--cleanup');

async function uploadFiles() {
  if (!files.length) return null;
  const FormData = (await import('form-data')).default;
  const form = new FormData();
  form.append('sessionId', sessionId);
  for (const f of files) {
    const p = path.isAbsolute(f) ? f : path.join(__dirname, '..', f);
    if (!fs.existsSync(p)) {
      console.warn('Skipping missing file', p);
      continue;
    }
    form.append('files', fs.createReadStream(p), { filename: path.basename(p) });
  }

  // Use native http/https request and pipe the form stream (reliable for multipart)
  const url = new URL(`${apiBase}/upload`);
  const isHttps = url.protocol === 'https:';
  const headers = form.getHeaders();

  const length = await new Promise((resolve, reject) => {
    form.getLength((err, len) => err ? reject(err) : resolve(len));
  }).catch(() => null);
  if (length) headers['Content-Length'] = length;

  const options = {
    method: 'POST',
    hostname: url.hostname,
    port: url.port || (isHttps ? 443 : 80),
    path: url.pathname + url.search,
    headers
  };

  const client = isHttps ? (await import('https')).default : (await import('http')).default;

  return await new Promise((resolve, reject) => {
    const req = client.request(options, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); } catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', (err) => reject(err));
    form.pipe(req);
  });
}

async function postMessage() {
  const body = { sessionId, message };
  const res = await fetch(`${apiBase}/message`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const txt = await res.text();
  try { return JSON.parse(txt); } catch { return { status: res.status, body: txt }; }
}

async function getHistory() {
  const res = await fetch(`${apiBase}/history/${sessionId}`);
  const txt = await res.text();
  try { return JSON.parse(txt); } catch { return { status: res.status, body: txt }; }
}

(async ()=>{
  try {
    console.log('SessionId:', sessionId);
    const up = await uploadFiles();
    console.log('Upload response:', up);
    const msg = await postMessage();
    console.log('Message response:', msg);
    const hist = await getHistory();
    console.log('History:', JSON.stringify(hist, null, 2));
      // optional cleanup: delete uploaded attachments
      if (cleanupFlag && up && up.saved && Array.isArray(up.saved)) {
        for (const s of up.saved) {
          try {
            const id = s.id;
            const res = await fetch(`${apiBase}/attachment/${id}`, { method: 'DELETE' });
            // consume body
            await res.text();
            console.log('Deleted attachment', id, 'status', res.status);
          } catch (e) {
            console.warn('Failed to delete attachment', s.id, e.message || e);
          }
        }
      }
  } catch (err) {
    console.error('Test runner error:', err);
    process.exit(1);
  }
})();
