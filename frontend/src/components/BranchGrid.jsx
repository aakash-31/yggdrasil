import React from 'react';

export default function BranchGrid({ categories, onNavigate }) {
  
  const handleBranchClick = (slug) => {
    onNavigate('branch', slug);
  };

  return (
    <section className="branch-section">
      <h2 className="section-label" style={{ textAlign: 'center', marginBottom: '40px', fontSize: '13px' }}>
        The Branches of Knowledge
      </h2>
      <div className="branch-grid">
        {categories.map((branch) => (
          <div 
            key={branch._id} 
            className="branch-card"
            onClick={() => handleBranchClick(branch.slug)}
            style={{ cursor: 'pointer' }}
          >
            <div>
              <h3 className="branch-name">{branch.name}</h3>
              <p className="branch-desc">{branch.description}</p>
            </div>
            <span className="branch-count">
              {branch.articleCount !== undefined ? `${branch.articleCount} Leaves` : 'Explore'}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
