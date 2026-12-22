import React, { useState } from 'react';
import { ArrowUpRight, Bookmark } from 'lucide-react';

export default function ArticleCard({
  article,
  onNavigate,
  isBookmarked = false,
  onToggleBookmark,
}) {
  const { _id, title, summary, sourceUrl, sourceName, imageUrl, category, subCategory, fetchedAt } = article;
  const [imageFailed, setImageFailed] = useState(false);

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  const handleTagClick = (e, slug) => {
    e.preventDefault();
    onNavigate('branch', slug);
  };

  return (
    <article className="article-card" style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
      
      {/* Article Text Content */}
      <div style={{ flexGrow: 1 }}>
        <div className="article-header">
          {/* Category & Subcategory Tags */}
          <div className="article-tags">
            {category && (
              <a 
                href={`/branch/${category.slug}`} 
                className="article-tag"
                onClick={(e) => handleTagClick(e, category.slug)}
                style={{ backgroundColor: 'var(--accent-light)', color: 'var(--accent-color)' }}
              >
                {category.name}
              </a>
            )}
            {subCategory && (
              <span className="article-tag">
                {subCategory}
              </span>
            )}
          </div>

          {/* Date and Source Info */}
          <span className="article-date">
            {sourceName} • {formatDate(fetchedAt)}
          </span>
        </div>

        {/* Title */}
        <h2 className="article-title">
          <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
            {title}
          </a>
        </h2>

        {/* Summary (2-3 sentences) */}
        <p className="article-summary">{summary}</p>

        {/* Footer Actions */}
        <div className="article-footer">
          {/* Read Deep Dive link */}
          <a 
            href={sourceUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="read-deep-dive"
          >
            Read Deep Dive <ArrowUpRight size={14} />
          </a>

          {onToggleBookmark && (
            <button
              type="button"
              className={`bookmark-btn ${isBookmarked ? 'active' : ''}`}
              onClick={() => onToggleBookmark(_id)}
              title={isBookmarked ? 'Remove bookmark' : 'Save leaf'}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Save bookmark'}
            >
              <Bookmark size={16} fill={isBookmarked ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
      </div>

      {/* Wikipedia Image (if available) */}
      {imageUrl && !imageFailed && (
        <div className="article-image-container" style={{ width: '120px', height: '120px', flexShrink: 0, overflow: 'hidden', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
          <img 
            src={imageUrl} 
            alt={title} 
            style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        </div>
      )}
    </article>
  );
}
