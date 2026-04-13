import { useState } from 'react';
import { requestPin, getLoginUrl, checkPin, saveToken } from '../auth/plexAuth';

interface Props {
  onLogin: () => void;
}

export default function LoginPage({ onLogin }: Props) {
  const [loading, setLoading] = useState(false);
  const [waiting, setWaiting] = useState(false);

  async function handleLogin() {
    setLoading(true);
    try {
      const pin = await requestPin();
      const url = getLoginUrl(pin.code);
      window.open(url, '_blank', 'width=800,height=600');

      setWaiting(true);
      // Poll for token
      const interval = setInterval(async () => {
        const token = await checkPin(pin.id);
        if (token) {
          clearInterval(interval);
          saveToken(token);
          setWaiting(false);
          setLoading(false);
          onLogin();
        }
      }, 2000);

      // Stop polling after 5 minutes
      setTimeout(() => {
        clearInterval(interval);
        setWaiting(false);
        setLoading(false);
      }, 300000);
    } catch {
      setLoading(false);
      setWaiting(false);
    }
  }

  return (
    <div className="login-page">
      <h1>Plexy</h1>
      <p>A custom Plex frontend</p>
      {waiting ? (
        <>
          <div className="spinner" />
          <p>Complete login in the popup, then come back here...</p>
        </>
      ) : (
        <button className="btn-primary" onClick={handleLogin} disabled={loading}>
          Sign in with Plex
        </button>
      )}
    </div>
  );
}
