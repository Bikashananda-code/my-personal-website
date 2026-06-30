# Quick Start Guide

## 5-Minute Setup

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env and add your MongoDB URL
npm run dev
```

### 2. Frontend Setup (New Terminal)
```bash
cd frontend
npm install
npm run dev
```

### 3. Open Browser
Visit `http://localhost:3000/login`

### 4. Login
- Username: `admin`
- Password: `changeme123`

## Common Commands

### Backend
```bash
npm run dev      # Start dev server
npm start        # Start production
npm install      # Install dependencies
```

### Frontend
```bash
npm run dev      # Start dev server
npm run build    # Build for production
npm run preview  # Preview build
```

## MongoDB Setup

### Option 1: Local MongoDB
```bash
# On Windows
mongod

# On Mac
brew services start mongodb-community
```

### Option 2: MongoDB Atlas (Cloud)
1. Create account at mongodb.com
2. Create cluster
3. Get connection string
4. Add to backend/.env:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/portfolio-cms
   ```

## Troubleshooting

**Port 3000/5000 already in use?**
- Kill process or change port in .env

**Can't connect to MongoDB?**
- Check connection string in .env
- Make sure MongoDB is running locally
- Check MongoDB Atlas credentials

**Page won't load?**
- Hard refresh: Ctrl+Shift+R
- Clear browser cache
- Check browser console for errors

## What to Do Next

1. ✅ Upload your portfolio images
2. ✅ Add research papers/files
3. ✅ Write your first blog post
4. ✅ Customize colors in tailwind.config.js
5. ✅ Connect to Cloudinary for image optimization

## Need Help?

Check the full README.md for detailed documentation!
