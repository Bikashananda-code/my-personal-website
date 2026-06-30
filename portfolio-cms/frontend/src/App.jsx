import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store';
import { authAPI } from './api';
import { ProtectedRoute } from './components/ProtectedRoute';

const HomePage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })));
const GalleryPage = lazy(() =>
  import('./pages/GalleryPage').then((module) => ({ default: module.GalleryPage }))
);
const ResearchLibraryPage = lazy(() =>
  import('./pages/ResearchLibraryPage').then((module) => ({ default: module.ResearchLibraryPage }))
);
const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((module) => ({ default: module.ProjectsPage }))
);
const BlogListPage = lazy(() =>
  import('./pages/BlogListPage').then((module) => ({ default: module.BlogListPage }))
);
const BlogPostPage = lazy(() =>
  import('./pages/BlogPostPage').then((module) => ({ default: module.BlogPostPage }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((module) => ({ default: module.LoginPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage }))
);
const ProjectsAdminPage = lazy(() =>
  import('./pages/ProjectsAdminPage').then((module) => ({ default: module.ProjectsAdminPage }))
);
const ImageUploadPage = lazy(() =>
  import('./pages/ImageUploadPage').then((module) => ({ default: module.ImageUploadPage }))
);
const ResearchFilesPage = lazy(() =>
  import('./pages/ResearchFilesPage').then((module) => ({ default: module.ResearchFilesPage }))
);
const BlogsPage = lazy(() =>
  import('./pages/BlogsPage').then((module) => ({ default: module.BlogsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage }))
);

const RouteLoader = () => (
  <div className="flex min-h-screen items-center justify-center px-4">
    <div className="glass-panel rounded-3xl px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
      Loading page...
    </div>
  </div>
);

function App() {
  const isDark = useAuthStore((state) => state.isDark);
  const token = useAuthStore((state) => state.token);
  const setVerifiedUser = useAuthStore((state) => state.setVerifiedUser);
  const logout = useAuthStore((state) => state.logout);
  const setAuthReady = useAuthStore((state) => state.setAuthReady);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  useEffect(() => {
    let isMounted = true;

    const verifySession = async () => {
      if (!token) {
        setAuthReady(true);
        return;
      }

      setAuthReady(false);

      try {
        const { data } = await authAPI.verify();
        if (isMounted) {
          setVerifiedUser(data.user);
        }
      } catch {
        if (isMounted) {
          logout();
        }
      } finally {
        if (isMounted) {
          setAuthReady(true);
        }
      }
    };

    verifySession();

    return () => {
      isMounted = false;
    };
  }, [logout, setAuthReady, setVerifiedUser, token]);

  return (
    <BrowserRouter>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/research" element={<ResearchLibraryPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/blog" element={<BlogListPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/images"
            element={
              <ProtectedRoute>
                <ImageUploadPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/files"
            element={
              <ProtectedRoute>
                <ResearchFilesPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/blogs"
            element={
              <ProtectedRoute>
                <BlogsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/projects"
            element={
              <ProtectedRoute>
                <ProjectsAdminPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'rgba(15, 23, 42, 0.92)',
            color: '#e2e8f0',
            border: '1px solid rgba(148, 163, 184, 0.18)'
          }
        }}
      />
    </BrowserRouter>
  );
}

export default App;
