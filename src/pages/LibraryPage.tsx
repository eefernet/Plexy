import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLibraries, getLibraryItems, getImageUrl, type PlexLibrary, type PlexMediaItem } from '../api/plex';

export default function LibraryPage() {
  const [libraries, setLibraries] = useState<PlexLibrary[]>([]);
  const [activeLib, setActiveLib] = useState<string>('');
  const [items, setItems] = useState<PlexMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    getLibraries()
      .then((libs) => {
        setLibraries(libs);
        if (libs.length > 0) {
          setActiveLib(libs[0].key);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to fetch libraries:', err);
        setError(err.message || 'Failed to connect to Plex server');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!activeLib) return;
    setLoading(true);
    setError(null);
    getLibraryItems(activeLib)
      .then((data) => {
        setItems(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to fetch library items:', err);
        setError(err.message || 'Failed to load library');
        setLoading(false);
      });
  }, [activeLib]);

  if (error) {
    return (
      <div className="server-list">
        <h2>Connection Error</h2>
        <p style={{ color: 'var(--accent)' }}>{error}</p>
        <p style={{ color: 'var(--text-secondary)', marginTop: 8, fontSize: '0.9rem' }}>
          This usually means the server is unreachable from your browser, or CORS is blocking the request.
          Check the browser console (F12) for details.
        </p>
        <button className="btn-primary" style={{ marginTop: 16 }} onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="library-tabs">
        {libraries.map((lib) => (
          <button
            key={lib.key}
            className={`library-tab ${lib.key === activeLib ? 'active' : ''}`}
            onClick={() => setActiveLib(lib.key)}
          >
            {lib.title}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner" />
        </div>
      ) : (
        <div className="media-grid">
          {items.map((item) => (
            <div
              key={item.ratingKey}
              className="media-card"
              onClick={() => navigate(`/detail/${item.ratingKey}`)}
            >
              <img
                src={getImageUrl(item.thumb)}
                alt={item.title}
                loading="lazy"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '';
                  (e.target as HTMLImageElement).style.background = 'var(--bg-card)';
                }}
              />
              <div className="media-info">
                <div className="media-title">{item.title}</div>
                {item.year && <div className="media-year">{item.year}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
