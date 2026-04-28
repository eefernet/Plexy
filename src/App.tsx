import { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate } from 'react-router-dom';
import { getToken, clearToken } from './auth/plexAuth';
import LoginPage from './pages/LoginPage';
import ServerSelectPage from './pages/ServerSelectPage';
import HomePage from './pages/HomePage';
import BrowsePage from './pages/BrowsePage';
import DetailPage from './pages/DetailPage';
import PlayerPage from './pages/PlayerPage';
import { WatchPartyProvider } from './watchparty/WatchPartyContext';
import PartyBanner from './watchparty/PartyBanner';
import JoinPartyModal from './watchparty/JoinPartyModal';
import Sidebar from './components/Sidebar';

function AppShell() {
  const navigate = useNavigate();
  const [authed, setAuthed] = useState(!!getToken());
  const [serverSelected, setServerSelected] = useState(!!localStorage.getItem('plex_server'));
  const [showJoinModal, setShowJoinModal] = useState(false);

  if (!authed) {
    return <LoginPage onLogin={() => setAuthed(true)} />;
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
    <WatchPartyProvider>
      <div className="app-shell">
        <Sidebar
          onSwitchServer={() => setServerSelected(false)}
          onSignOut={() => {
            clearToken();
            setAuthed(false);
            setServerSelected(false);
          }}
          onJoinParty={() => setShowJoinModal(true)}
        />
        <main className="app-main">
          <PartyBanner />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/browse/:sectionKey" element={<BrowsePage />} />
            <Route path="/detail/:id" element={<DetailPage />} />
            <Route path="/play/:id" element={<PlayerPage />} />
          </Routes>
        </main>
        {showJoinModal && <JoinPartyModal onClose={() => setShowJoinModal(false)} />}
      </div>
    </WatchPartyProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
