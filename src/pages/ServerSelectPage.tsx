import { useEffect, useState } from 'react';
import { getServers, setServerUrl, type PlexServer } from '../api/plex';

interface Props {
  onSelect: () => void;
}

export default function ServerSelectPage({ onSelect }: Props) {
  const [servers, setServers] = useState<PlexServer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getServers()
      .then((s) => {
        setServers(s);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to fetch servers:', err);
        setError(err.message || 'Failed to fetch servers');
        setLoading(false);
      });
  }, []);

  function handleSelect(server: PlexServer) {
    // Prefer the URI provided by plex.tv (includes correct scheme/host/port)
    const url = server.uri || `${server.scheme}://${server.address}:${server.port}`;
    setServerUrl(url);
    onSelect();
  }

  // Deduplicate by name, preferring the URI with plex.direct (remote-accessible)
  const unique = servers.reduce<PlexServer[]>((acc, s) => {
    const existing = acc.find((x) => x.name === s.name);
    if (!existing) {
      acc.push(s);
    } else if (s.uri?.includes('plex.direct') && !existing.uri?.includes('plex.direct')) {
      acc[acc.indexOf(existing)] = s;
    }
    return acc;
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="server-list">
        <h2>Error Loading Servers</h2>
        <p style={{ color: 'var(--accent)' }}>{error}</p>
        <button className="btn-primary" onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="server-list">
      <h2>Select a Server</h2>
      {unique.map((s, i) => (
        <button key={`${s.address}:${s.port}:${i}`} className="server-btn" onClick={() => handleSelect(s)}>
          <div>{s.name}</div>
          <div className="server-detail">
            {s.address}:{s.port} ({s.local ? 'local' : 'remote'})
          </div>
        </button>
      ))}
      {unique.length === 0 && <p>No servers found on your Plex account.</p>}
    </div>
  );
}
