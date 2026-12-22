import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Play, AlertCircle } from 'lucide-react';
import { apiUrl } from '../lib/api.js';

export default function AdminPanel({ token }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(apiUrl('/api/ingest/logs'), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to fetch logs');
      setLogs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let active = true;

    const loadInitialLogs = async () => {
      try {
        const res = await fetch(apiUrl('/api/ingest/logs'), {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) throw new Error(data.message || 'Failed to fetch logs');
        setLogs(data);
      } catch (err) {
        if (active) setError(err.message);
      }
    };

    loadInitialLogs();
    return () => {
      active = false;
    };
  }, [token]);

  const handleTriggerIngest = async () => {
    setTriggering(true);
    setResult(null);
    setError('');
    try {
      const res = await fetch(apiUrl('/api/ingest/trigger'), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Ingestion script failed');
      setResult(data);
      // Refresh logs after trigger
      fetchLogs();
    } catch (err) {
      setError(err.message);
    } finally {
      setTriggering(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="container" style={{ padding: '40px 24px' }}>
      <h1 className="branch-view-title" style={{ marginBottom: '8px' }}>Aggregator Controls</h1>
      <p className="hero-subtitle" style={{ marginLeft: 0, textAlign: 'left', marginBottom: '40px' }}>
        Monitor ingestion histories, check crawler health, and manually scrape Wikipedia or RSS dispatches.
      </p>

      <div className="admin-grid">
        {/* Scraper Control Card */}
        <div>
          <div className="admin-card">
            <h3 className="admin-card-title">Manual Ingestion</h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: '1.5' }}>
              Initiate a content update sweep. The engine queries Wikipedia search branches and RSS feeds, run tags through classification rules, and builds distilled summaries.
            </p>

            <button 
              className="admin-action-btn"
              onClick={handleTriggerIngest}
              disabled={triggering}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: triggering ? 0.7 : 1 }}
            >
              {triggering ? (
                <>
                  <RefreshCw size={16} className="spin-animation" style={{ animation: 'spin 1.5s linear infinite' }} />
                  Crawling Web...
                </>
              ) : (
                <>
                  <Play size={16} />
                  Trigger Ingestion
                </>
              )}
            </button>
          </div>

          {result && (
            <div style={{ padding: '16px', backgroundColor: 'var(--accent-light)', border: '1px solid var(--accent-color)', borderRadius: '4px', marginBottom: '24px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--accent-color)', marginBottom: '4px' }}>Ingestion Result</h4>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{result.message}</p>
              <p style={{ fontSize: '12px', fontWeight: '500', marginTop: '6px' }}>Added: {result.articlesAdded} articles</p>
            </div>
          )}

          {error && (
            <div style={{ padding: '16px', backgroundColor: '#FCE8E6', border: '1px solid #C5221F', borderRadius: '4px', color: '#C5221F', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '24px' }}>
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Logs Card */}
        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
            <h3 style={{ fontSize: '20px', margin: 0, border: 'none' }}>Scraper Run History</h3>
            <button 
              className="nav-icon-btn" 
              onClick={fetchLogs} 
              disabled={loading}
              title="Refresh logs"
            >
              <RefreshCw size={16} className={loading ? 'spin-animation' : ''} style={{ animation: loading ? 'spin 1.5s linear infinite' : 'none' }} />
            </button>
          </div>

          {loading && logs.length === 0 ? (
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', padding: '30px' }}>Loading logs...</p>
          ) : logs.length === 0 ? (
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', textAlign: 'center', padding: '30px' }}>No ingestion logs found.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="log-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Status</th>
                    <th>Added</th>
                    <th>Message / Error</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log._id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDate(log.timestamp)}</td>
                      <td>
                        <span className={`status-badge ${log.status}`}>
                          {log.status}
                        </span>
                      </td>
                      <td style={{ fontWeight: '600' }}>{log.articlesAdded}</td>
                      <td style={{ color: log.status === 'failure' ? '#C5221F' : 'var(--text-secondary)', lineHeight: '1.4' }}>
                        {log.message || log.error}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
