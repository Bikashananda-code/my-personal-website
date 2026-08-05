(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.IconUpload = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  function buildUploadCandidates(location) {
    const candidates = [];
    const add = (value) => {
      if (value && !candidates.includes(value)) {
        candidates.push(value);
      }
    };

    const origin = location && typeof location.origin === 'string' && location.origin ? location.origin : '';
    if (origin) {
      add(new URL('/upload-icon', location.href).toString());
    }

    add('http://127.0.0.1:3000/upload-icon');
    add('http://localhost:3000/upload-icon');
    add('http://127.0.0.1:3001/upload-icon');
    add('http://localhost:3001/upload-icon');

    return candidates;
  }

  async function uploadIcon(file, filename, fetchImpl = fetch) {
    if (!file) {
      throw new Error('Please choose a file first.');
    }

    const location = typeof window !== 'undefined' && window.location
      ? window.location
      : { href: 'http://localhost/', origin: 'http://localhost', protocol: 'http:' };

    const candidates = buildUploadCandidates(location);
    let lastError = null;

    for (const endpoint of candidates) {
      try {
        console.log('Attempting icon upload to', endpoint);
        const formData = new FormData();
        // Append the file in a way that works in both browser and Node environments.
        try {
          if (typeof File !== 'undefined' && file instanceof File) {
            formData.append('icon', file);
          } else if (typeof Blob !== 'undefined' && file instanceof Blob) {
            formData.append('icon', file);
          } else {
            // For Node (Buffer / ArrayBuffer) or other environments, include filename when appending
            formData.append('icon', file, filename || (file && file.name) || 'icon');
          }
        } catch (e) {
          // Fallback: conservative append without filename
          formData.append('icon', file);
        }
        formData.append('filename', filename || (file && file.name) || 'icon');

        const opts = { method: 'POST', body: formData };
        // If using Node's form-data, ensure headers (Content-Type / boundary) are provided
        if (formData && typeof formData.getHeaders === 'function') {
          opts.headers = formData.getHeaders();
        }
        console.log('Request headers for', endpoint, opts.headers ? Object.keys(opts.headers) : '(none)');

        const response = await fetchImpl(endpoint, opts);

        if (response && response.ok) {
          return { response, endpoint };
        }

        // Non-2xx HTTP response - record as lastError and try next candidate
        lastError = new Error(`Icon upload to ${endpoint} failed: HTTP ${response.status} ${response.statusText}`);
        console.log('Upload to', endpoint, 'returned', response.status);
      } catch (error) {
        console.log('Error contacting', endpoint, error && error.message ? error.message : error);
        // fetch throws a TypeError on network errors or CORS failures in browsers
        if (error instanceof TypeError && /failed to fetch/i.test(String(error.message))) {
          lastError = new Error(`Network error when contacting ${endpoint}: ${error.message}. Is the server running and CORS allowed?`);
        } else {
          lastError = error;
        }
      }
    }

    // Provide a helpful aggregated error message
    const suggestion = 'Start the site server with "node server.js" and ensure CORS allows requests from this page.';
    if (lastError) {
      throw new Error(`${lastError.message} ${suggestion}`);
    }

    throw new Error('Unable to reach the icon upload server. ' + suggestion);
  }

  // Fetch an image from a remote URL and upload it using the same uploadIcon flow.
  async function uploadIconFromUrl(url, filename, fetchImpl = fetch) {
    if (!url) {
      throw new Error('Please provide a URL to upload from.');
    }

    const response = await fetchImpl(url);
    if (!response || !response.ok) {
      throw new Error(`Failed to fetch image from ${url}: ${response && response.status}`);
    }

    // Try to create a File/Blob in browser, otherwise use Buffer/ArrayBuffer for Node
    let fileCandidate;
    const urlName = filename || (url.split('/').pop() || 'icon');

    if (typeof File !== 'undefined' && typeof response.blob === 'function') {
      const blob = await response.blob();
      try {
        fileCandidate = new File([blob], urlName, { type: response.headers && response.headers.get ? response.headers.get('content-type') : undefined });
      } catch (e) {
        // Some environments disallow constructing File; fall back to blob
        fileCandidate = blob;
      }
    } else {
      // Node or other environment: get ArrayBuffer and convert to Buffer if available
      const arrayBuffer = await response.arrayBuffer();
      if (typeof Buffer !== 'undefined') {
        fileCandidate = Buffer.from(arrayBuffer);
      } else {
        fileCandidate = arrayBuffer;
      }
    }

    return uploadIcon(fileCandidate, urlName, fetchImpl);
  }

  return {
    buildUploadCandidates,
    uploadIcon,
    uploadIconFromUrl
  };
});
