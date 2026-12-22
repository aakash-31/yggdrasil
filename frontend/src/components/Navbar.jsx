import React from 'react';
import { Moon, Sun, Search, Bookmark, Shield, LogIn, LogOut } from 'lucide-react';

export default function Navbar({
  onNavigate,
  theme,
  toggleTheme,
  user,
  onOpenAuth,
  onLogout,
}) {
  const handleCategoryClick = (e, slug) => {
    e.preventDefault();
    onNavigate('branch', slug);
  };

  return (
    <nav className="navbar">
      <div className="container navbar-container">
        {/* Left Side Category Links */}
        <ul className="nav-links left">
          <li className="nav-item">
            <a href="/branch/history" onClick={(e) => handleCategoryClick(e, 'history')}>History</a>
          </li>
          <li className="nav-item">
            <a href="/branch/geography" onClick={(e) => handleCategoryClick(e, 'geography')}>Geography</a>
          </li>
          <li className="nav-item">
            <a href="/branch/current-affairs" onClick={(e) => handleCategoryClick(e, 'current-affairs')}>Current Affairs</a>
          </li>
        </ul>

        {/* Center Logo */}
        <div className="logo">
          <a href="/" onClick={(e) => { e.preventDefault(); onNavigate('home'); }}>
            Yggdrasil
          </a>
        </div>

        {/* Right Side Category Links */}
        <ul className="nav-links right">
          <li className="nav-item">
            <a href="/branch/science" onClick={(e) => handleCategoryClick(e, 'science')}>Science</a>
          </li>
          <li className="nav-item">
            <a href="/branch/cinema" onClick={(e) => handleCategoryClick(e, 'cinema')}>Cinema</a>
          </li>
          <li className="nav-item">
            <a href="/branch/finance" onClick={(e) => handleCategoryClick(e, 'finance')}>Finance</a>
          </li>
        </ul>

        {/* Action Controls */}
        <div className="nav-actions">
          <button
            className="nav-icon-btn"
            onClick={() => onNavigate('search')}
            title="Search"
            aria-label="Search articles"
          >
            <Search size={18} />
          </button>

          {user && (
            <button
              className="nav-icon-btn"
              onClick={() => onNavigate('bookmarks')}
              title="Saved Leaves"
              aria-label="Saved bookmarks"
            >
              <Bookmark size={18} />
            </button>
          )}

          {user?.role === 'admin' && (
            <button
              className="nav-icon-btn"
              onClick={() => onNavigate('admin')}
              title="Admin Controls"
              aria-label="Admin panel"
            >
              <Shield size={18} />
            </button>
          )}

          {user ? (
            <button
              className="nav-icon-btn"
              onClick={onLogout}
              title={`Sign out (${user.username})`}
              aria-label="Sign out"
            >
              <LogOut size={18} />
            </button>
          ) : (
            <button
              className="nav-icon-btn"
              onClick={onOpenAuth}
              title="Sign In"
              aria-label="Sign in"
            >
              <LogIn size={18} />
            </button>
          )}

          {/* Dark Mode toggle */}
          <button
            className="nav-icon-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </div>
      </div>
    </nav>
  );
}
