const path = require('path');
const fetch = require('node-fetch');

// Ensure FormData constructor is available in Node
try {
  global.FormData = global.FormData || require('form-data');
} catch (e) {
  // form-data may not be installed yet; caller should install it
}

const IconUpload = require(path.join(__dirname, '..', 'public_html', 'icon-upload.js'));

(async () => {
  try {
    const url = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTNicx9CvEpDaykcWlh2RpDGSHlCxwimazQoA1gFVEdag&s=10';
    console.log('Fetching and uploading from URL:', url);
    const result = await IconUpload.uploadIconFromUrl(url, 'instagram-test.png', fetch);
    console.log('Upload result:', result);
  } catch (err) {
    console.error('Upload test failed:', err && err.stack ? err.stack : err);
    process.exitCode = 2;
  }
})();
