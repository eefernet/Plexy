import { useState } from 'react';
import { useWatchParty } from './WatchPartyContext';

export default function JoinPartyModal({ onClose }: { onClose: () => void }) {
  const { joinParty } = useWatchParty();
  const [code, setCode] = useState('');

  function submit() {
    if (!code.trim()) return;
    joinParty(code);
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Join Watch Party</h2>
        <p>Enter the 6-character room code from the host.</p>
        <input
          autoFocus
          className="code-input"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="ABC123"
        />
        <div className="modal-actions">
          <button onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={submit} disabled={code.length !== 6}>
            Join
          </button>
        </div>
      </div>
    </div>
  );
}
