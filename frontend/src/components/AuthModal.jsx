import React, { useState } from 'react';
import { X } from 'lucide-react';
import { apiUrl } from '../lib/api.js';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
    const body = isRegister 
      ? { username, email, password }
      : { email, password };

    try {
      const res = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || 'Something went wrong');
      }

      // Success
      localStorage.setItem('yggdrasil-token', data.token);
      localStorage.setItem('yggdrasil-user', JSON.stringify({
        id: data._id,
        username: data.username,
        email: data.email,
        role: data.role
      }));

      onAuthSuccess(data);
      onClose();
      
      // Reset form
      setUsername('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close modal">
          <X size={20} />
        </button>
        <h2 className="modal-title">{isRegister ? 'Begin Your Journey' : 'Step Inside'}</h2>
        <p className="modal-subtitle">
          {isRegister ? 'Create an account to save your branches' : 'Enter your credentials to browse your saved articles'}
        </p>

        {error && (
          <div style={{ color: '#C5221F', backgroundColor: '#FCE8E6', padding: '10px', borderRadius: '4px', fontSize: '13px', marginBottom: '16px', textAlign: 'center' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-group">
              <label className="form-label" htmlFor="username-input">Username</label>
              <input
                id="username-input"
                type="text"
                className="form-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="e.g. wanderer"
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="email-input">Email</label>
            <input
              id="email-input"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="e.g. explore@yggdrasil.org"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password-input">Password</label>
            <input
              id="password-input"
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="form-submit">
            {isRegister ? 'Create Account' : 'Log In'}
          </button>
        </form>

        <div className="modal-switch">
          {isRegister ? 'Already registered? ' : 'New to the branches? '}
          <button
            className="modal-switch-btn"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
            }}
          >
            {isRegister ? 'Sign In' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
}
