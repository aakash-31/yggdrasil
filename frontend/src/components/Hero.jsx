import React from 'react';

export default function Hero({ onNavigate }) {
  
  const handleCategoryClick = (categorySlug) => {
    onNavigate('branch', categorySlug);
  };

  return (
    <header className="hero">
      <h1 className="hero-title">The antidote to algorithmic noise.</h1>
      <p className="hero-subtitle">
        A space to explore the interconnected web of human knowledge across realms.
        No algorithms. Just curiosity.
      </p>

      {/* Interactive Yggdrasil Tree SVG */}
      <div className="tree-illustration">
        <svg 
          viewBox="0 0 500 450" 
          className="tree-svg"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Definitions for styles */}
          <defs>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Root system */}
          <g stroke="var(--text-primary)" strokeWidth="1.5" opacity="0.75" fill="none">
            <path d="M 235 340 C 235 370, 205 380, 175 390 C 145 400, 155 410, 135 425" />
            <path d="M 245 340 C 245 375, 225 390, 205 405 C 185 420, 195 425, 175 435" />
            <path d="M 255 340 C 255 375, 275 390, 295 405 C 315 420, 305 425, 325 435" />
            <path d="M 265 340 C 265 370, 295 380, 325 390 C 355 400, 345 410, 365 425" />
            
            {/* Fine root hairs */}
            <path d="M 175 390 C 160 395, 150 390, 140 395" strokeWidth="0.8" />
            <path d="M 295 405 C 305 412, 300 422, 310 425" strokeWidth="0.8" />
            <path d="M 205 405 C 195 410, 190 418, 180 420" strokeWidth="0.8" />
            <path d="M 325 390 C 340 395, 350 390, 360 395" strokeWidth="0.8" />
          </g>

          {/* Trunk */}
          <g stroke="var(--text-primary)" strokeWidth="2.5" fill="none">
            {/* Left Trunk Wall */}
            <path d="M 235 340 C 235 300, 240 240, 240 135" />
            {/* Right Trunk Wall */}
            <path d="M 265 340 C 265 300, 260 240, 260 135" />
            {/* Center line detail */}
            <path d="M 250 340 L 250 135" strokeWidth="0.75" strokeDasharray="3 3" opacity="0.5" />
          </g>

          {/* Branches (Left Side) */}
          <g stroke="var(--text-primary)" strokeWidth="1.5" fill="none" opacity="0.85">
            {/* Low Left */}
            <path d="M 238 290 C 200 280, 150 260, 140 230" />
            <path d="M 140 230 C 130 210, 115 190, 100 200" />
            <path d="M 150 245 C 120 250, 95 240, 85 260" />
            
            {/* Mid Left */}
            <path d="M 238 215 C 190 200, 145 170, 145 135" />
            <path d="M 145 135 C 145 110, 125 100, 110 115" />
            <path d="M 180 188 C 150 180, 130 190, 115 175" />

            {/* High Left */}
            <path d="M 240 150 C 210 120, 180 90, 185 70" />
          </g>

          {/* Branches (Right Side) */}
          <g stroke="var(--text-primary)" strokeWidth="1.5" fill="none" opacity="0.85">
            {/* Low Right */}
            <path d="M 262 290 C 300 280, 350 260, 360 230" />
            <path d="M 360 230 C 370 210, 385 190, 400 200" />
            <path d="M 350 245 C 380 250, 405 240, 415 260" />
            
            {/* Mid Right */}
            <path d="M 262 215 C 310 200, 355 170, 355 135" />
            <path d="M 355 135 C 355 110, 375 100, 390 115" />
            <path d="M 320 188 C 350 180, 370 190, 385 175" />

            {/* High Right */}
            <path d="M 260 150 C 290 120, 320 90, 315 70" />
          </g>

          {/* Vertical Trunk Label: CURIOSITY */}
          <g fontFamily="var(--font-sans)" fontSize="10" fontWeight="600" letterSpacing="0.1em" fill="var(--text-primary)" textAnchor="middle" opacity="0.9">
            <rect x="242" y="145" width="16" height="175" fill="var(--bg-primary)" rx="2" />
            <text x="250" y="160">C</text>
            <text x="250" y="180">U</text>
            <text x="250" y="200">R</text>
            <text x="250" y="220">I</text>
            <text x="250" y="240">O</text>
            <text x="250" y="260">S</text>
            <text x="250" y="280">I</text>
            <text x="250" y="300">T</text>
            <text x="250" y="320">Y</text>
          </g>

          {/* Interactive Leaf Nodes / Category Badges */}
          
          {/* History Leaves */}
          <g className="tree-leaf-node" onClick={() => handleCategoryClick('history')} style={{ cursor: 'pointer' }}>
            <circle cx="110" cy="115" r="32" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="110" y="118" className="tree-node-text" textAnchor="middle" fontSize="10">History</text>
          </g>
          
          <g className="tree-leaf-node" onClick={() => handleCategoryClick('history')} style={{ cursor: 'pointer' }}>
            <circle cx="185" cy="70" r="32" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="185" y="73" className="tree-node-text" textAnchor="middle" fontSize="10">History</text>
          </g>

          {/* Geography Leaf */}
          <g className="tree-leaf-node" onClick={() => handleCategoryClick('geography')} style={{ cursor: 'pointer' }}>
            <circle cx="315" cy="70" r="34" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="315" y="73" className="tree-node-text" textAnchor="middle" fontSize="10">Geography</text>
          </g>

          {/* Science Leaf */}
          <g className="tree-leaf-node" onClick={() => handleCategoryClick('science')} style={{ cursor: 'pointer' }}>
            <circle cx="250" cy="65" r="30" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="250" y="68" className="tree-node-text" textAnchor="middle" fontSize="10">Science</text>
          </g>

          {/* Cinema Leaf */}
          <g className="tree-leaf-node" onClick={() => handleCategoryClick('cinema')} style={{ cursor: 'pointer' }}>
            <circle cx="390" cy="115" r="32" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="390" y="118" className="tree-node-text" textAnchor="middle" fontSize="10">Cinema</text>
          </g>

          {/* Finance Leaves */}
          <g className="tree-leaf-node" onClick={() => handleCategoryClick('finance')} style={{ cursor: 'pointer' }}>
            <circle cx="100" cy="200" r="32" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="100" y="203" className="tree-node-text" textAnchor="middle" fontSize="10">Finance</text>
          </g>

          <g className="tree-leaf-node" onClick={() => handleCategoryClick('finance')} style={{ cursor: 'pointer' }}>
            <circle cx="385" cy="175" r="32" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="385" y="178" className="tree-node-text" textAnchor="middle" fontSize="10">Finance</text>
          </g>

          {/* Current Affairs Leaves */}
          <g className="tree-leaf-node" onClick={() => handleCategoryClick('current-affairs')} style={{ cursor: 'pointer' }}>
            <circle cx="130" cy="250" r="38" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="130" y="250" className="tree-node-text" textAnchor="middle" fontSize="10">Current</text>
            <text x="130" y="262" className="tree-node-text" textAnchor="middle" fontSize="10">Affairs</text>
          </g>

          <g className="tree-leaf-node" onClick={() => handleCategoryClick('current-affairs')} style={{ cursor: 'pointer' }}>
            <circle cx="370" cy="245" r="38" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="370" y="245" className="tree-node-text" textAnchor="middle" fontSize="10">Current</text>
            <text x="370" y="257" className="tree-node-text" textAnchor="middle" fontSize="10">Affairs</text>
          </g>

          {/* Additional decorative labels for interconnection */}
          <g className="tree-leaf-node" onClick={() => handleCategoryClick('science')} style={{ cursor: 'pointer' }}>
            <circle cx="150" cy="165" r="30" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="150" y="168" className="tree-node-text" textAnchor="middle" fontSize="10">Science</text>
          </g>
          
          <g className="tree-leaf-node" onClick={() => handleCategoryClick('cinema')} style={{ cursor: 'pointer' }}>
            <circle cx="300" cy="205" r="30" fill="var(--bg-secondary)" stroke="var(--border-color)" strokeWidth="1" />
            <text x="300" y="208" className="tree-node-text" textAnchor="middle" fontSize="10">Cinema</text>
          </g>

        </svg>
      </div>

      <button className="hero-btn" onClick={() => handleCategoryClick('history')}>
        Step into the Branches
      </button>
    </header>
  );
}
