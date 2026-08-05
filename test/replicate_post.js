const fetch = require('node-fetch');
const FormData = require('form-data');

async function main() {
  try {
    const url = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTNicx9CvEpDaykcWlh2RpDGSHlCxwimazQoA1gFVEdag&s=10';
    console.log('Fetching remote image...');
    const resp = await fetch(url);
    console.log('Remote response status', resp.status);
    const ab = await resp.arrayBuffer();
    const buf = Buffer.from(ab);

    const form = new FormData();
    form.append('icon', buf, 'remote.png');
    form.append('filename', 'remote.png');

    console.log('Posting to local upload endpoint...');
    const res = await fetch('http://127.0.0.1:3000/upload-icon', { method: 'POST', body: form, headers: form.getHeaders() });
    console.log('Status:', res.status);
    const body = await res.json().catch(() => null);
    console.log('Body:', body);
  } catch (err) {
    console.error('Replication error:', err && err.stack ? err.stack : err);
  }
}

main();
