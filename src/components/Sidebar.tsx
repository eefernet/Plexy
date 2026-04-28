import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { getPrimarySections, type PlexLibrary } from '../api/plex';
import { clearToken } from '../auth/plexAuth';

interface Props {
  onSwitchServer: () => void;
  onSignOut: () => void;
  onJoinParty: () => void;
}

export default function Sidebar({ onSwitchServer, onSignOut, onJoinParty }: Props) {
  const navigate = useNavigate();
  const [movies, setMovies] = useState<PlexLibrary | null>(null);
  const [shows, setShows] = useState<PlexLibrary | null>(null);

  useEffect(() => {
    getPrimarySections()
      .then((s) => {
        setMovies(s.movies ?? null);
        setShows(s.shows ?? null);
      })
      .catch(() => {});
  }, []);

  function handleSignOut() {
    clearToken();
    onSignOut();
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand" onClick={() => navigate('/')}>
        Plexy
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/" end className="sidebar-link">
          <span className="sidebar-icon">⌂</span>
          <span>Home</span>
        </NavLink>
        {movies && (
          <NavLink to={`/browse/${movies.key}`} className="sidebar-link">
            <span className="sidebar-icon">▶</span>
            <span>Movies</span>
          </NavLink>
        )}
        {shows && (
          <NavLink to={`/browse/${shows.key}`} className="sidebar-link">
            <span className="sidebar-icon">▤</span>
            <span>TV Shows</span>
          </NavLink>
        )}
        <button className="sidebar-link sidebar-button" onClick={onJoinParty}>
          <span className="sidebar-icon">◉</span>
          <span>Join Watch Party</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        <button className="sidebar-footer-btn" onClick={onSwitchServer}>
          Switch Server
        </button>
        <button className="sidebar-footer-btn" onClick={handleSignOut}>
          Sign Out
        </button>
      </div>
    </aside>
  );
}
