import React, { useState, useEffect } from 'react';
import Hero from '../components/Hero.jsx';
import ArticleCard from '../components/ArticleCard.jsx';
import BranchGrid from '../components/BranchGrid.jsx';
import { apiUrl } from '../lib/api.js';

export default function Home({ onNavigate, categories, user, bookmarks = [], onToggleBookmark }) {
  const [topPicks, setTopPicks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTopPicks = async () => {
      try {
        const res = await fetch(apiUrl('/api/articles?limit=2'));
        const data = await res.json();
        if (res.ok) {
          setTopPicks(data);
        }
      } catch (err) {
        console.error('Error fetching top picks:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTopPicks();
  }, []);

  return (
    <div className="container">
      {/* Hero section with Tree */}
      <Hero onNavigate={onNavigate} />

      {/* Top Picks Strip */}
      <section className="recent-dispatches">
        <h2 className="section-label">Top Picks</h2>
        
        {loading ? (
          <p style={{ textAlign: 'center', fontFamily: 'var(--font-serif)', fontStyle: 'italic', padding: '40px' }}>
            Reading the latest dispatches...
          </p>
        ) : topPicks.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px' }}>
            No dispatches are available right now. Check back soon.
          </p>
        ) : (
          <div className="dispatch-list">
            {topPicks.map((article) => (
              <ArticleCard
                key={article._id}
                article={article}
                onNavigate={onNavigate}
                isBookmarked={bookmarks.includes(String(article._id))}
                onToggleBookmark={onToggleBookmark}
                user={user}
              />
            ))}
          </div>
        )}
      </section>

      {/* Branches of Knowledge Grid */}
      <BranchGrid categories={categories} onNavigate={onNavigate} />
    </div>
  );
}
