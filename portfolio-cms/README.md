# Portfolio CMS - Full Stack Application

A complete content management system for managing your portfolio, blog posts, research files, and image gallery with a modern admin dashboard.

## Features

✨ **Admin Dashboard**
- Login with JWT authentication
- Protected routes
- Real-time statistics (images, files, blogs)
- Dark mode toggle

📸 **Image Gallery**
- Drag & drop image upload
- Image preview before save
- Image categorization & tagging
- Search functionality
- Delete with confirmation

📁 **Research Library**
- Upload PDF, DOCX, TXT files
- File metadata (size, type, upload date)
- Download tracking
- Search & filter
- Category management

📝 **Blog System**
- Rich text editor (bold, italic, headings, links, lists)
- Featured image support
- Auto-generated slugs
- View tracking
- Category & tag support
- Draft/publish options

🎨 **Modern UI/UX**
- Glassmorphism design
- Responsive sidebar navigation
- Mobile-friendly interface
- Smooth animations
- Dark/Light mode

## Tech Stack

### Backend
- **Framework**: Node.js + Express.js
- **Database**: MongoDB
- **Authentication**: JWT (JSON Web Tokens)
- **File Upload**: Cloudinary (optional) or local storage

### Frontend
- **Framework**: React 18
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **Router**: React Router v6
- **State Management**: Zustand
- **HTTP Client**: Axios
- **Editor**: React Quill (Rich Text)

## Project Structure

```
portfolio-cms/
├── backend/
│   ├── models/          # MongoDB schemas
│   ├── routes/          # API endpoints
│   ├── controllers/      # Route handlers
│   ├── middleware/       # Auth & utilities
│   ├── server.js        # Express server
│   ├── package.json     # Dependencies
│   └── .env.example     # Environment template
│
└── frontend/
    ├── src/
    │   ├── components/   # Reusable components
    │   ├── pages/        # Page components
    │   ├── App.jsx       # Main app
    │   ├── main.jsx      # Entry point
    │   ├── api.js        # API client
    │   ├── store.js      # Zustand store
    │   └── index.css     # Tailwind setup
    ├── index.html        # HTML template
    ├── vite.config.js    # Vite config
    ├── tailwind.config.js
    └── package.json
```

## Setup Instructions

### Prerequisites
- Node.js 16+ installed
- MongoDB (local or cloud: MongoDB Atlas)
- npm or yarn

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create `.env` file:**
   ```bash
   cp .env.example .env
   ```

4. **Configure MongoDB:**
   - For local MongoDB: `mongodb://localhost:27017/portfolio-cms`
   - For MongoDB Atlas: `mongodb+srv://username:password@cluster.mongodb.net/portfolio-cms`

5. **Set JWT Secret:**
   ```
   JWT_SECRET=your_super_secret_key_here_change_this
   ```

6. **Start the server:**
   ```bash
   npm run dev
   ```
   Server runs on `http://localhost:5000`

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd ../frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```
   App runs on `http://localhost:3000`

4. **Build for production:**
   ```bash
   npm run build
   ```

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login with username/password
- `POST /api/auth/verify` - Verify JWT token

### Images
- `GET /api/images` - Get all images
- `POST /api/images/upload` - Upload image (protected)
- `DELETE /api/images/:id` - Delete image (protected)
- `GET /api/images/stats` - Get image count

### Research Files
- `GET /api/files` - Get all files
- `POST /api/files/upload` - Upload file (protected)
- `DELETE /api/files/:id` - Delete file (protected)
- `PATCH /api/files/:id/download` - Track downloads

### Blogs
- `GET /api/blogs` - Get all blogs
- `GET /api/blogs/:slug` - Get single blog
- `POST /api/blogs` - Create blog (protected)
- `PATCH /api/blogs/:id` - Update blog (protected)
- `DELETE /api/blogs/:id` - Delete blog (protected)

## Default Login

When you first start the app, use any username/password combo:
- Username: `admin` (or any text)
- Password: `changeme123` (or any text)

A user will be created if it doesn't exist.

## Configuration

### Cloudinary Setup (Optional for Image Upload)

1. Create account at [cloudinary.com](https://cloudinary.com)
2. Add to backend `.env`:
   ```
   CLOUDINARY_NAME=your_name
   CLOUDINARY_API_KEY=your_key
   CLOUDINARY_API_SECRET=your_secret
   ```

### Environment Variables

**Backend (.env)**
```
MONGODB_URI=mongodb://localhost:27017/portfolio-cms
JWT_SECRET=your_secret_key
CLOUDINARY_NAME=your_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret
PORT=5000
NODE_ENV=development
```

**Frontend (.env.local)**
```
VITE_API_URL=http://localhost:5000/api
```

## Usage Guide

### 1. Login
- Navigate to `http://localhost:3000/login`
- Enter any username/password
- Get redirected to dashboard

### 2. Upload Images
- Click "Upload Images" in sidebar
- Drag & drop or click to select
- Preview appears automatically
- Add title, category, tags
- Click "Upload Image"

### 3. Manage Research Files
- Click "Research Files"
- Upload PDF, DOCX, or TXT files
- Organize by category
- Track downloads

### 4. Write Blogs
- Click "Blogs"
- Enter title and content
- Use rich text editor for formatting
- Add featured image
- Publish or save as draft

### 5. View Gallery
- Click "Gallery"
- Search by keyword or category
- Delete unwanted images
- Responsive grid display

## Features Implementation

### Authentication
- JWT tokens stored in localStorage
- Auto-verification on app load
- Protected routes with ProtectedRoute component
- Logout clears token & user data

### File Upload
- Drag & drop support
- File preview
- Base64 encoding (for demo)
- Production: integrate Cloudinary for cloud storage

### Rich Text Editor
- Bold, italic formatting
- Heading support (H2)
- Link insertion
- Unordered list
- Extensible for more features

### Dark Mode
- Toggle in sidebar
- Persists in localStorage
- Applied to all components
- TailwindCSS dark mode

### Search & Filter
- Search images by title/description
- Filter by category
- Real-time filtering
- Search files & blogs

### Responsive Design
- Mobile-first approach
- Tailwind CSS breakpoints
- Sidebar collapses on mobile
- Touch-friendly controls

## Advanced Features

### Implement Later
- [ ] Image compression before upload
- [ ] Cloudinary integration
- [ ] Comment system on blogs
- [ ] User profiles & roles
- [ ] Blog scheduling
- [ ] Analytics dashboard
- [ ] SEO optimization
- [ ] Social sharing

### Performance Optimizations
- Lazy loading images
- Pagination for large datasets
- Caching strategies
- Code splitting
- Image optimization

## Troubleshooting

### Port Already in Use
```bash
# Kill process on port 5000 (backend)
lsof -ti:5000 | xargs kill -9

# Or change PORT in .env
PORT=5001
```

### CORS Errors
Ensure backend `.env` has correct MongoDB URI and server is running

### Files Not Uploading
- Check MongoDB connection
- Verify JWT token in headers
- Check file size limits (50MB max)

### Dark Mode Not Working
- Clear localStorage
- Hard refresh browser (Ctrl+Shift+R)

## Deployment

### Backend Deployment (Heroku, Railway, Render)

1. **Push to GitHub**
2. **Connect to deployment platform**
3. **Set environment variables**
4. **Deploy**

### Frontend Deployment (Vercel, Netlify)

1. **Build**: `npm run build`
2. **Deploy dist/ folder**
3. **Update API URL in config**

## Support

For issues or questions, refer to:
- [Express.js Docs](https://expressjs.com)
- [React Docs](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [MongoDB Docs](https://docs.mongodb.com)

## License

MIT - Feel free to use this project for personal or commercial use.

## Future Enhancements

- Multi-user support
- Comment system
- Email notifications
- Advanced analytics
- AI-powered image optimization
- Automated backups
- API documentation (Swagger)

---

**Happy Building! 🚀**
