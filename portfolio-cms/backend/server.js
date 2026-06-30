import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import imageRoutes from './routes/images.js';
import fileRoutes from './routes/files.js';
import blogRoutes from './routes/blogs.js';
import settingsRoutes from './routes/settings.js';
import projectRoutes from './routes/projects.js';
import chatRoutes from './routes/chat.js';
import { ensureStorage, paths } from './utils/storage.js';
import { initializeDefaultUser } from './utils/init.js';
import { startCleanupScheduler } from './utils/cleanup.js';

// Import enhanced middleware and error handling
import { 
  rateLimiter, 
  requestLogger, 
  securityHeaders, 
  corsConfig, 
  healthCheck, 
  requestTimeout 
} from './middleware/security.js';
import { errorHandler, asyncHandler } from './utils/errors.js';

dotenv.config();

const app = express();
app.set('trust proxy', 1);

// ===== MIDDLEWARE STACK (Order Matters!) =====

// 1. Security headers (first, applies to all responses)
app.use(securityHeaders);

// 2. CORS configuration
app.use(cors(corsConfig()));

// 3. Request timeout
app.use(requestTimeout(parseInt(process.env.REQUEST_TIMEOUT_MS) || 30000));

// 4. Request logging (before rate limiting to log all requests)
app.use(requestLogger);

// 5. Rate limiting (before body parsing to reject early)
app.use(rateLimiter({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100
}));

// 6. Body parsing
app.use(express.json({ 
  limit: process.env.MAX_FILE_SIZE || '50mb' 
}));
app.use(express.urlencoded({ 
  limit: process.env.MAX_FILE_SIZE || '50mb', 
  extended: true 
}));

// 7. Static file serving
app.use('/uploads', express.static(paths.uploadsDir));

// ===== API ROUTES =====

app.use('/api/auth', authRoutes);
app.use('/api/images', imageRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/blogs', blogRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/chat', chatRoutes);

// ===== HEALTH CHECK =====
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'portfolio-cms-api',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    storage: process.env.STORAGE_TYPE || 'json',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// ===== 404 HANDLER =====
app.use((req, res) => {
  res.status(404).json({
    error: {
      message: 'Endpoint not found',
      code: 'NOT_FOUND',
      path: req.path,
      method: req.method
    }
  });
});

// ===== ERROR HANDLER (Must be last!) =====
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

const startServer = async () => {
  try {
    // Ensure storage directories exist
    await ensureStorage();
    
    // Initialize default user
    await initializeDefaultUser();
    // Start scheduled cleanup job
    startCleanupScheduler();

    app.listen(PORT, () => {
      console.log(`
╔════════════════════════════════════════╗
║   Portfolio CMS API Server Started     ║
╠════════════════════════════════════════╣
║ Environment: ${NODE_ENV.padEnd(30)} ║
║ Port:        ${String(PORT).padEnd(30)} ║
║ Storage:     ${(process.env.STORAGE_TYPE || 'json').padEnd(30)} ║
║ Health:      http://localhost:${String(PORT).padEnd(5)}/api/health ║
╚════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

// ===== GRACEFUL SHUTDOWN =====
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  process.exit(0);
});
