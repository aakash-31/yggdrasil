import React, { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import AuthModal from './components/AuthModal.jsx';
import AdminPanel from './components/AdminPanel.jsx';
import Home from './pages/Home.jsx';
import BranchView from './pages/BranchView.jsx';
import Search from './pages/Search.jsx';
import Bookmarks from './pages/Bookmarks.jsx';
import { apiUrl } from './lib/api.js';

export default function App() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [theme, setTheme] = useState(() => localStorage.getItem('yggdrasil-theme') || 'light');
  const [token, setToken] = useState(() => localStorage.getItem('yggdrasil-token') || '');
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('yggdrasil-user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [bookmarks, setBookmarks] = useState([]);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Sync theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('yggdrasil-theme', theme);
  }, [theme]);

  // Load Categories on startup
  useEffect(() => {
    let active = true;
    const loadCategories = async () => {
      try {
        const res = await fetch(apiUrl('/api/categories'));
        const data = await res.json();
        if (active && res.ok) {
          setCategories(data);
        }
      } catch (err) {
        console.error('Failed to fetch categories:', err.message);
      }
    };
    loadCategories();
    return () => {
      active = false;
    };
  }, []);

  // Validate token and restore user + bookmarks on startup / token change
  useEffect(() => {
    if (!token) return;
    let active = true;

    const loadCurrentUser = async () => {
      try {
        const res = await fetch(apiUrl('/api/auth/me'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!active) return;

        if (!res.ok) {
          localStorage.removeItem('yggdrasil-token');
          localStorage.removeItem('yggdrasil-user');
          setToken('');
          setUser(null);
          setBookmarks([]);
          return;
        }

        const data = await res.json();
        const normalizedUser = {
          id: data._id,
          username: data.username,
          email: data.email,
          role: data.role,
        };
        setUser(normalizedUser);
        setBookmarks((data.bookmarks || []).map((id) => String(id)));
        localStorage.setItem('yggdrasil-user', JSON.stringify(normalizedUser));
      } catch (err) {
        console.error('Failed to restore session:', err.message);
      }
    };

    loadCurrentUser();
    return () => {
      active = false;
    };
  }, [token]);

  const handleNavigate = useCallback((page, details = '') => {
    switch (page) {
      case 'home':
        navigate('/');
        break;
      case 'branch':
        navigate(`/branch/${encodeURIComponent(details)}`);
        break;
      case 'search':
        navigate('/search');
        break;
      case 'bookmarks':
        navigate('/bookmarks');
        break;
      case 'admin':
        navigate('/admin');
        break;
      default:
        navigate('/');
    }
    window.scrollTo(0, 0);
  }, [navigate]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleAuthSuccess = (data) => {
    setToken(data.token);
    setUser({
      id: data._id,
      username: data.username,
      email: data.email,
      role: data.role,
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('yggdrasil-token');
    localStorage.removeItem('yggdrasil-user');
    setToken('');
    setUser(null);
    setBookmarks([]);
    navigate('/');
  };

  const handleToggleBookmark = async (articleId) => {
    if (!token || !user) {
      setIsAuthOpen(true);
      return;
    }

    try {
      const res = await fetch(apiUrl(`/api/articles/${encodeURIComponent(articleId)}/bookmark`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (res.status === 401) {
          handleLogout();
          setIsAuthOpen(true);
        }
        return;
      }
      const data = await res.json();
      setBookmarks((data.bookmarks || []).map((id) => String(id)));
    } catch (err) {
      console.error('Failed to toggle bookmark:', err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar
        onNavigate={handleNavigate}
        theme={theme}
        toggleTheme={toggleTheme}
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main style={{ flexGrow: 1 }}>
        <Routes>
          <Route
            path="/"
            element={
              <Home
                onNavigate={handleNavigate}
                categories={categories}
                user={user}
                bookmarks={bookmarks}
                onToggleBookmark={handleToggleBookmark}
              />
            }
          />
          <Route
            path="/branch/:slug"
            element={
              <BranchView
                onNavigate={handleNavigate}
                categories={categories}
                user={user}
                bookmarks={bookmarks}
                onToggleBookmark={handleToggleBookmark}
              />
            }
          />
          <Route
            path="/search"
            element={
              <Search
                onNavigate={handleNavigate}
                user={user}
                bookmarks={bookmarks}
                onToggleBookmark={handleToggleBookmark}
              />
            }
          />
          <Route
            path="/bookmarks"
            element={
              user && token ? (
                <Bookmarks
                  onNavigate={handleNavigate}
                  user={user}
                  token={token}
                  bookmarks={bookmarks}
                  onToggleBookmark={handleToggleBookmark}
                />
              ) : (
                <div className="container" style={{ padding: '80px 24px', textAlign: 'center' }}>
                  <h1 className="branch-view-title" style={{ marginBottom: '12px' }}>Your Saved Leaves</h1>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                    Sign in to view and manage your saved articles.
                  </p>
                  <button className="hero-btn" onClick={() => setIsAuthOpen(true)}>
                    Sign In
                  </button>
                </div>
              )
            }
          />
          <Route
            path="/admin"
            element={
              user?.role === 'admin' && token ? (
                <AdminPanel token={token} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-container">
          <ul className="footer-links">
            <li><a href="/branch/history" onClick={(e) => { e.preventDefault(); handleNavigate('branch', 'history'); }}>Archives</a></li>
            <li><a href="/search" onClick={(e) => { e.preventDefault(); handleNavigate('search'); }}>Search</a></li>
            <li><a href="/branch/current-affairs" onClick={(e) => { e.preventDefault(); handleNavigate('branch', 'current-affairs'); }}>Dispatches</a></li>
          </ul>
          <span>© {new Date().getFullYear()} Yggdrasil. The digital explorer's journal.</span>
        </div>
      </footer>
    </div>
  );
}
