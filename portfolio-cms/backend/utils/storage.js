import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');

export const paths = {
  backendRoot,
  dataDir: path.join(backendRoot, 'data'),
  uploadsDir: path.join(backendRoot, 'uploads'),
  imagesDir: path.join(backendRoot, 'uploads', 'images'),
  filesDir: path.join(backendRoot, 'uploads', 'files'),
  dbFile: path.join(backendRoot, 'data', 'content.json')
};

export const defaultSettings = {
  siteName: 'Bikash Bhattarai',
  role: 'AI & IoT Engineer',
  tagline: 'Building AI and IoT solutions for Nepal',
  heroDescription:
    'Engineering smart digital systems for sustainable growth, practical research, and equal access to technology.',
  aboutTitle: 'From farming to future tech',
  aboutDescription:
    'I build practical systems that connect AI, embedded hardware, research, and modern web experiences for real communities.',
  email: 'bikashananda40@mail.com',
  phone: '+977-9805808089',
  location: 'Pokhara, Nepal',
  githubUrl: 'https://github.com/bikash-ananda',
  linkedinUrl: 'https://www.linkedin.com/in/bikash-ananda',
  facebookUrl: 'https://www.facebook.com/bikash.bhattarai.33053',
  instagramUrl: 'https://www.instagram.com/bikash_ananda',
  youtubeUrl: 'https://youtube.com/@bikashananda292'
};

const defaultDb = () => ({
  users: [],
  images: [],
  files: [],
  blogs: [],
  projects: [],
  settings: { ...defaultSettings }
});

export const createId = (prefix = 'item') => `${prefix}_${crypto.randomUUID()}`;

export const slugify = (value = '') =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'untitled-post';

export const parseTags = (input) => {
  if (Array.isArray(input)) {
    return input.map((tag) => `${tag}`.trim()).filter(Boolean);
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return [];
    }

    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((tag) => `${tag}`.trim()).filter(Boolean);
      }
    } catch {
      return trimmed
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);
    }
  }

  return [];
};

export const toPublicUrl = (req, assetPath) => {
  if (!assetPath) {
    return '';
  }

  if (
    assetPath.startsWith('http://') ||
    assetPath.startsWith('https://') ||
    assetPath.startsWith('data:')
  ) {
    return assetPath;
  }

  return `${req.protocol}://${req.get('host')}${assetPath}`;
};

export const ensureStorage = async () => {
  await fs.mkdir(paths.dataDir, { recursive: true });
  await fs.mkdir(paths.imagesDir, { recursive: true });
  await fs.mkdir(paths.filesDir, { recursive: true });

  try {
    await fs.access(paths.dbFile);
  } catch {
    await fs.writeFile(paths.dbFile, JSON.stringify(defaultDb(), null, 2), 'utf8');
  }
};

const normalizeDb = (data) => ({
  users: Array.isArray(data?.users) ? data.users : [],
  images: Array.isArray(data?.images) ? data.images : [],
  files: Array.isArray(data?.files) ? data.files : [],
  blogs: Array.isArray(data?.blogs) ? data.blogs : [],
  projects: Array.isArray(data?.projects) ? data.projects : [],
  settings: {
    ...defaultSettings,
    ...(data?.settings || {})
  }
});

export const readDb = async () => {
  await ensureStorage();
  const raw = await fs.readFile(paths.dbFile, 'utf8');
  return normalizeDb(JSON.parse(raw || '{}'));
};

export const writeDb = async (data) => {
  const normalized = normalizeDb(data);
  await fs.writeFile(paths.dbFile, JSON.stringify(normalized, null, 2), 'utf8');
  return normalized;
};

export const updateDb = async (updater) => {
  const current = await readDb();
  const result = await updater(current);
  await writeDb(current);
  return result;
};

export const makeUniqueSlug = (blogs, title, excludeId = null) => {
  const baseSlug = slugify(title);
  let candidate = baseSlug;
  let suffix = 2;

  while (blogs.some((blog) => blog.slug === candidate && blog.id !== excludeId)) {
    candidate = `${baseSlug}-${suffix}`;
    suffix += 1;
  }

  return candidate;
};

export const removeStoredAsset = async (assetPath) => {
  if (!assetPath || !assetPath.startsWith('/uploads/')) {
    return;
  }

  const relativePath = assetPath.replace(/^\//, '').replace(/\//g, path.sep);
  const fullPath = path.join(paths.backendRoot, relativePath);

  try {
    await fs.unlink(fullPath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
};

export const getDirectorySize = async (dirPath) => {
  let total = 0;
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        total += await getDirectorySize(full);
      } else if (entry.isFile()) {
        try {
          const st = await fs.stat(full);
          total += st.size || 0;
        } catch (e) {
          // ignore
        }
      }
    }
  } catch (e) {
    return 0;
  }
  return total;
};

export const getUploadsTotalBytes = async () => {
  const images = await getDirectorySize(paths.imagesDir);
  const files = await getDirectorySize(paths.filesDir);
  return images + files;
};
