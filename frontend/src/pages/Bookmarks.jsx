import React, { useState, useEffect } from 'react';
import ArticleCard from '../components/ArticleCard.jsx';
import { apiUrl } from '../lib/api.js';

export default function Bookmarks({ onNavigate, user, token, onToggleBookmark, bookmarks }) {
  const [savedArticles, setSavedArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    let active = true;

    const loadBookmarks = async () => {
      try {
        const res = await fetch(apiUrl('/api/articles/bookmarks'), {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await res.json();
        if (active && res.ok) {
          setSavedArticles(data);
        }
      } catch (err) {
        console.error('Failed to load bookmarks:', err.message);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadBookmarks();
    return () => {
      active = false;
    };
  }, [token, bookmarks]); // Refetch if token or user bookmarks change

  return (
    <div className="container" style={{ padding: '40px 24px' }}>
      <header style={{ marginBottom: '40px' }}>
        <h1 className="branch-view-title" style={{ marginBottom: '12px' }}>Your Saved Leaves</h1>
        <p className="hero-subtitle" style={{ marginLeft: 0, textAlign: 'left', marginBottom: '24px' }}>
          Your personal branch of interest. Revisit summaries and follow deep dives of saved items.
        </p>
      </header>

      {/* Bookmarked Feed */}
      <section className="recent-dispatches">
        <h2 className="section-label">Saved Articles ({savedArticles.length})</h2>

        {loading ? (
          <p style={{ textAlign: 'center', fontFamily: 'var(--font-serif)', fontStyle: 'italic', padding: '40px' }}>
            Retrieving saved leaves...
          </p>
        ) : savedArticles.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px' }}>
            You haven't saved any leaves yet. Click the bookmark icon on any dispatch to save it here.
          </p>
        ) : (
          <div className="dispatch-list">
            {savedArticles.map((article) => (
              <ArticleCard
                key={article._id}
                article={article}
                onNavigate={onNavigate}
                isBookmarked={true} // They are all bookmarked on this page
                onToggleBookmark={onToggleBookmark}
                user={user}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
