# 🚀 Production Deployment Guide

## Overview

This guide walks you through preparing your Portfolio CMS application for production deployment with security, performance, and reliability best practices.

---

## Phase 1: Pre-Deployment Checklist

### 1.1 Environment Variables
- [ ] Create `.env` file from `.env.example`
- [ ] Generate strong `JWT_SECRET` (use: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)
- [ ] Set `NODE_ENV=production`
- [ ] Update `CORS_ORIGINS` to your production domain
- [ ] Change default `ADMIN_USERNAME` and `ADMIN_PASSWORD`
- [ ] Configure email settings (SMTP) for notifications
- [ ] Set `RATE_LIMIT_MAX_REQUESTS` appropriately for expected load

### 1.2 Security Hardening
- [ ] Enable HTTPS/SSL certificate
- [ ] Set strong security headers (implemented in `middleware/security.js`)
- [ ] Enable rate limiting
- [ ] Configure CORS whitelist (not `*`)
- [ ] Add request validation middleware
- [ ] Enable request logging

### 1.3 Database Setup
**Option A: Local JSON Storage** (small sites)
- Use default JSON-based storage
- Implement regular backups

**Option B: MongoDB Atlas** (recommended)
1. Create account at mongodb.com/cloud/atlas
2. Create free M0 cluster
3. Add IP whitelist for your server
4. Get connection string
5. Set `MONGODB_URI` in `.env`
6. Update server.js to use Mongoose instead of JSON

**Option C: Self-hosted MongoDB**
- Requires more management
- Not recommended for beginners

### 1.4 File Storage
- [ ] Ensure `/uploads` directory exists with proper permissions
- [ ] Set up backup strategy for uploaded files
- [ ] Consider CDN for static files (Optional: Cloudinary)
- [ ] Monitor disk space

---

## Phase 2: Deployment Platforms

### Option A: Heroku (Easiest)

```bash
# 1. Install Heroku CLI
npm i -g heroku
heroku login

# 2. Create new app
heroku create your-app-name

# 3. Set environment variables
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your-secret-here
heroku config:set CORS_ORIGINS=https://your-frontend.com

# 4. Deploy
git push heroku main

# 5. View logs
heroku logs --tail
```

### Option B: Railway.app (Modern Alternative)

```bash
# 1. Connect GitHub repo to railway.app
# 2. Configure environment variables in dashboard
# 3. Auto-deploys on push to main
```

### Option C: AWS EC2 (Full Control)

```bash
# 1. Create EC2 instance (Ubuntu 20.04+)
# 2. SSH into instance
ssh -i key.pem ubuntu@your-instance-ip

# 3. Setup Node environment
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 4. Clone repository
git clone https://github.com/your-repo.git
cd portfolio-cms/backend

# 5. Install dependencies and run
npm install
npm start

# 6. Use PM2 for process management
npm install -g pm2
pm2 start server.js --name "portfolio-cms"
pm2 startup
pm2 save
```

### Option D: DigitalOcean / Linode (VPS)
Similar to AWS EC2, follow their guides for Node.js deployment.

---

## Phase 3: Frontend Deployment

### Option A: Vercel (Recommended for React)

```bash
# 1. Install Vercel CLI
npm i -g vercel

# 2. Deploy
cd frontend
vercel

# 3. Add environment variable
# In Vercel dashboard:
# VITE_API_URL = https://your-backend.herokuapp.com/api
```

### Option B: Netlify

```bash
# 1. Connect GitHub repo
# 2. Build command: npm run build
# 3. Publish directory: dist
# 4. Add environment variable: VITE_API_URL
```

### Option C: AWS S3 + CloudFront

```bash
# 1. Build React app
npm run build

# 2. Create S3 bucket
aws s3 mb s3://your-portfolio-bucket

# 3. Upload files
aws s3 sync dist/ s3://your-portfolio-bucket

# 4. Create CloudFront distribution pointing to S3
```

---

## Phase 4: Post-Deployment

### 4.1 Monitoring

**Option A: Sentry (Error Tracking)**
```javascript
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV
});
```

**Option B: DataDog (Full Monitoring)**
- Metrics, logs, traces in one platform
- Set `DATADOG_API_KEY` in `.env`

### 4.2 Database Backups
- MongoDB Atlas: Auto backups with M2+ tier
- Local JSON: Script for daily backups

```bash
# Backup script (backup.sh)
#!/bin/bash
BACKUP_DIR="/backups/portfolio-cms"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
cp -r ./data/content.json "$BACKUP_DIR/content_$TIMESTAMP.json"

# Schedule with cron
0 2 * * * /path/to/backup.sh  # Daily at 2 AM
```

### 4.3 SSL Certificate
**Let's Encrypt (Free)**
```bash
# Using Certbot
sudo apt-get install certbot python3-certbot-nginx
sudo certbot certonly --standalone -d yourdomain.com
```

### 4.4 Logging

All requests are logged to console. For production:
```bash
# Redirect to file
node server.js > app.log 2>&1 &
```

Or use PM2 with log rotation:
```bash
pm2 install pm2-logrotate
```

---

## Phase 5: Performance Optimization

### 5.1 Frontend Build Optimization
```bash
# In vite.config.js
export default defineConfig({
  build: {
    minify: 'terser',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          editor: ['react-quill']
        }
      }
    }
  }
});
```

### 5.2 Image Optimization
- Implement lazy loading
- Use Next-Gen formats (WebP)
- Compress images before upload
- Implement CDN caching

### 5.3 Backend Caching
- Redis for session storage
- HTTP caching headers
- Query result caching

---

## Phase 6: Scaling Checklist

- [ ] Implement database indexing
- [ ] Add caching layer (Redis)
- [ ] Use CDN for static assets
- [ ] Load balancer for multiple instances
- [ ] Database replication/backup
- [ ] Separate storage for media (S3, Cloudinary)
- [ ] API rate limiting per user
- [ ] Request pagination (avoid large responses)

---

## Troubleshooting

### Issue: "Cannot find module"
```bash
# Reinstall dependencies
rm -rf node_modules
npm install
```

### Issue: Port already in use
```bash
# Find and kill process
lsof -i :5000
kill -9 <PID>
```

### Issue: CORS errors
- Check `CORS_ORIGINS` in `.env`
- Ensure frontend URL is whitelisted
- Verify request headers

### Issue: File upload fails
- Check `/uploads` directory permissions
- Verify `MAX_FILE_SIZE` is set correctly
- Check disk space available

---

## Production Deployment Commands Reference

```bash
# Start backend
npm start

# Start with PM2
pm2 start server.js --name "portfolio-api"

# Start frontend build server
npm run preview

# Check environment
node -e "console.log(process.env.NODE_ENV)"

# Test API health
curl http://localhost:5000/api/health

# View logs
tail -f app.log
```

---

## Security Checklist for Production

- [ ] JWT_SECRET is strong (32+ characters)
- [ ] No hardcoded credentials in code
- [ ] HTTPS/SSL enabled
- [ ] Database credentials in environment variables
- [ ] Rate limiting enabled
- [ ] CORS properly configured
- [ ] Security headers set
- [ ] Input validation enabled
- [ ] Error messages don't leak sensitive info
- [ ] Regular security updates applied
- [ ] Backup and restore tested
- [ ] Monitoring/alerting configured

---

## Additional Resources

- [Express.js Best Practices](https://expressjs.com/en/advanced/best-practice-performance.html)
- [Node.js Security Checklist](https://nodejs.org/en/docs/guides/security/)
- [React Production Build](https://reactjs.org/docs/optimizing-performance.html)
- [MongoDB Best Practices](https://docs.mongodb.com/manual/administration/production-checklist/)
