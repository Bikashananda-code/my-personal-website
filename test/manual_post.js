const fetch = require('node-fetch');
const FormData = require('form-data');

async function main() {
  const form = new FormData();
  form.append('icon', Buffer.from('abc'), 'test.png');
  form.append('filename', 'test.png');

  try {
    const res = await fetch('http://127.0.0.1:3000/upload-icon', { method: 'POST', body: form, headers: form.getHeaders() });
    console.log('Status:', res.status);
    const body = await res.json().catch(() => null);
    console.log('Body:', body);
  } catch (err) {
    console.error('Manual POST error:', err && err.stack ? err.stack : err);
  }
}

main();
