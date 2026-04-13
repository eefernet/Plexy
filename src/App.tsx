import { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { getToken, clearToken } from './auth/plexAuth';
import LoginPage from './pages/LoginPage';
import ServerSelectPage from './pages/ServerSelectPage';
import LibraryPage from './pages/LibraryPage';
import DetailPage from './pages/DetailPage';
import PlayerPage from './pages/PlayerPage';

function AppShell() {
  const navigate = useNavigate();
  const [authed, setAuthed] = useState(!!getToken());
  const [serverSelected, setServerSelected] = useState(!!localStorage.getItem('plex_server'));

  if (!authed) {
    return (
      <LoginPage
        onLogin={() => {
          setAuthed(true);
        }}
      />
    );
  }

  if (!serverSelected) {
    return (
      <ServerSelectPage
        onSelect={() => {
          setServerSelected(true);
          navigate('/');
        }}
      />
    );
  }

  return (
    <>
      <nav className="navbar">
        <h1 onClick={() => navigate('/')} style={{ cursor: 'pointer' }}>
          Plexy
        </h1>
        <div>
          <button
            onClick={() => {
              setServerSelected(false);
            }}
          >
            Switch Server
          </button>
          <button
            onClick={() => {
              clearToken();
              setAuthed(false);
              setServerSelected(false);
            }}
          >
            Sign Out
          </button>
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<LibraryPage />} />
        <Route path="/detail/:id" element={<DetailPage />} />
        <Route path="/play/:id" element={<PlayerPage />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
