# Deployment Guide

## Deploy to Production

### Backend Deployment (Heroku Example)

1. **Create Heroku Account**
   - Visit heroku.com and sign up

2. **Install Heroku CLI**
   ```bash
   npm install -g heroku
   heroku login
   ```

3. **Create Heroku App**
   ```bash
   cd backend
   heroku create portfolio-cms-backend
   ```

4. **Set Environment Variables**
   ```bash
   heroku config:set MONGODB_URI=your_mongodb_url
   heroku config:set JWT_SECRET=your_secret_key
   heroku config:set NODE_ENV=production
   ```

5. **Deploy**
   ```bash
   git push heroku main
   ```

### Frontend Deployment (Vercel Example)

1. **Install Vercel CLI**
   ```bash
   npm i -g vercel
   ```

2. **Deploy**
   ```bash
   cd frontend
   vercel
   ```

3. **Update API URL**
   - In `frontend/src/api.js`, change:
   ```javascript
   const API_BASE = process.env.VITE_API_URL || 'http://localhost:5000/api';
   ```

4. **Add Environment Variable in Vercel Dashboard**
   - `VITE_API_URL=https://your-backend.herokuapp.com/api`

### Database Deployment (MongoDB Atlas)

1. **Create MongoDB Atlas Account**
   - Visit mongodb.com/cloud/atlas

2. **Create Cluster**
   - Choose free tier
   - Select region closest to you

3. **Get Connection String**
   - Copy connection string
   - Add to backend `.env`:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/portfolio-cms
   ```

## Alternative Deployment Options

### Backend
- **Railway**: railway.app (free tier available)
- **Render**: render.com (easy deployment)
- **Fly.io**: fly.io (good free tier)
- **AWS EC2**: aws.amazon.com (more control)

### Frontend
- **Netlify**: netlify.com (drag & drop or Git)
- **GitHub Pages**: github.com (static sites)
- **AWS S3 + CloudFront**: aws.amazon.com

## Production Checklist

- [ ] Set strong JWT_SECRET
- [ ] Configure MongoDB Atlas with IP whitelist
- [ ] Use environment variables for all secrets
- [ ] Enable HTTPS
- [ ] Set up CORS for production domain
- [ ] Enable rate limiting on API
- [ ] Set up error logging (Sentry, DataDog)
- [ ] Test all upload features
- [ ] Configure CDN for image delivery
- [ ] Set up automated backups

## Environment Configuration

### Production `.env`
```
MONGODB_URI=mongodb+srv://prod_user:secure_password@prod-cluster.mongodb.net/portfolio-cms
JWT_SECRET=long_random_string_at_least_32_chars
CLOUDINARY_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret
PORT=5000
NODE_ENV=production
```

### CORS Configuration
```javascript
app.use(cors({
  origin: ['https://yourdomain.com', 'https://www.yourdomain.com'],
  credentials: true
}));
```

## Performance Optimization

1. **Image Optimization**
   - Use Cloudinary for automatic compression
   - Implement WebP format support
   - Add image lazy loading

2. **Caching**
   - Set cache headers for static assets
   - Use CDN for image delivery
   - Implement Redis for API caching

3. **Database**
   - Create MongoDB indexes
   - Optimize queries with projections
   - Set up connection pooling

4. **Frontend**
   - Enable gzip compression
   - Minimize CSS/JS
   - Lazy load components

## Monitoring & Maintenance

### Set Up Alerts
- Server uptime monitoring (UptimeRobot)
- Error tracking (Sentry)
- Performance monitoring (New Relic)
- Database backups

### Regular Maintenance
- Update dependencies monthly
- Review security patches
- Clean up old files
- Optimize database

## Scaling for Growth

As your site grows:
- Enable image CDN (Cloudflare, AWS CloudFront)
- Add read replicas for database
- Implement API caching
- Use load balancer for multiple servers
- Consider serverless functions for upload processing

---

Need help? Check the README.md or QUICKSTART.md!
