import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import ArticleCard from '../components/ArticleCard.jsx';
import { apiUrl } from '../lib/api.js';

export default function BranchView({ branchSlug: branchSlugProp, onNavigate, categories, user, bookmarks = [], onToggleBookmark }) {
  const { slug } = useParams();
  const branchSlug = slug || branchSlugProp || '';
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('');
  
  const currentBranch = categories.find(c => c.slug === branchSlug) || {
    name: branchSlug.charAt(0).toUpperCase() + branchSlug.slice(1).replace('-', ' '),
    description: 'Explore curated dispatches in this branch.'
  };

  useEffect(() => {
    const fetchArticles = async () => {
      setLoading(true);
      setActiveTab('');
      try {
        const res = await fetch(apiUrl(`/api/articles?category=${encodeURIComponent(branchSlug)}`));
        const data = await res.json();
        if (res.ok) {
          setArticles(data);
          
          // Determine unique subcategories for reference branches
          if (branchSlug !== 'current-affairs' && data.length > 0) {
            const subcats = [...new Set(data.map(art => art.subCategory))];
            if (subcats.length > 0) {
              setActiveTab(subcats[0]); // Set first subcategory as active tab
            }
          }
        }
      } catch (err) {
        console.error('Error fetching articles:', err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchArticles();
  }, [branchSlug]);

  // Group reference articles by active subcategory
  const filteredArticles = branchSlug === 'current-affairs'
    ? articles
    : articles.filter(art => art.subCategory === activeTab);

  // Get list of unique subcategories for tabs
  const subCategories = branchSlug === 'current-affairs'
    ? []
    : [...new Set(articles.map(art => art.subCategory))];

  return (
    <div className="container">
      {/* Category Header */}
      <header className="branch-view-header">
        <h1 className="branch-view-title">{currentBranch.name}</h1>
        <p className="branch-view-desc">{currentBranch.description}</p>
      </header>

      {/* Subcategory Tabs (Omit for Current Affairs) */}
      {branchSlug !== 'current-affairs' && subCategories.length > 0 && (
        <div style={{ display: 'flex', gap: '12px', borderBottom: '1px solid var(--border-color)', marginBottom: '32px', overflowX: 'auto', paddingBottom: '8px' }}>
          {subCategories.map((subcat) => (
            <button
              key={subcat}
              onClick={() => setActiveTab(subcat)}
              style={{
                background: 'none',
                border: 'none',
                padding: '8px 16px',
                fontFamily: 'var(--font-sans)',
                fontSize: '13px',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                fontWeight: activeTab === subcat ? '600' : '400',
                color: activeTab === subcat ? 'var(--accent-color)' : 'var(--text-secondary)',
                borderBottom: activeTab === subcat ? '2px solid var(--accent-color)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {subcat}
            </button>
          ))}
        </div>
      )}

      {/* Dispatches Feed */}
      <section className="recent-dispatches">
        {loading ? (
          <p style={{ textAlign: 'center', fontFamily: 'var(--font-serif)', fontStyle: 'italic', padding: '40px' }}>
            Tracing branch paths...
          </p>
        ) : filteredArticles.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px' }}>
            No articles found on this branch yet. Check back soon.
          </p>
        ) : (
          <div className="dispatch-list">
            {filteredArticles.map((article) => (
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
    </div>
  );
}
