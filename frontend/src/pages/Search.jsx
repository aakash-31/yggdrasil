import React, { useState } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import ArticleCard from '../components/ArticleCard.jsx';
import { apiUrl } from '../lib/api.js';

export default function Search({ onNavigate, user, onToggleBookmark, bookmarks = [] }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearchSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(apiUrl(`/api/articles/search?q=${encodeURIComponent(query)}`));
      const data = await res.json();
      if (res.ok) {
        setResults(data);
      } else {
        setResults([]);
      }
    } catch (err) {
      console.error('Search error:', err.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '40px 24px' }}>
      <header style={{ marginBottom: '40px' }}>
        <h1 className="branch-view-title" style={{ marginBottom: '12px' }}>Search the Branches</h1>
        <p className="hero-subtitle" style={{ marginLeft: 0, textAlign: 'left', marginBottom: '24px' }}>
          Explore the interconnected web of knowledge. Type terms to scan titles and summaries.
        </p>

        {/* Search form */}
        <form onSubmit={handleSearchSubmit} className="search-bar-container">
          <div className="search-input-wrapper">
            <SearchIcon className="search-icon-inside" size={20} />
            <input
              type="text"
              className="search-field"
              placeholder="Search for cinema, Medici, quantum, space..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
          </div>
          <button type="submit" className="hero-btn" style={{ padding: '12px 28px', marginTop: 0 }}>
            Search
          </button>
        </form>
      </header>

      {/* Results Section */}
      <section className="recent-dispatches">
        {searched && <h2 className="section-label">Matched Leaves ({results.length})</h2>}

        {loading ? (
          <p style={{ textAlign: 'center', fontFamily: 'var(--font-serif)', fontStyle: 'italic', padding: '40px' }}>
            Searching leaf nodes...
          </p>
        ) : searched && results.length === 0 ? (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px' }}>
            No matching dispatches found. Try searching for other topics or trigger Ingestion.
          </p>
        ) : (
          <div className="dispatch-list">
            {results.map((article) => (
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
