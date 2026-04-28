import { useWatchParty } from './WatchPartyContext';

export default function PartyBanner() {
  const { room, error, leaveParty } = useWatchParty();

  if (!room && !error) return null;

  if (!room && error) {
    return (
      <div className="party-banner party-banner-error">
        <span>{error}</span>
      </div>
    );
  }

  if (!room) return null;

  const current = room.queue[room.currentIndex];
  const upNext = room.queue[room.currentIndex + 1];

  return (
    <div className="party-banner">
      <span className="party-badge">{room.isHost ? 'Host' : 'Guest'}</span>
      <span className="party-code">Code: {room.code}</span>
      <span className="party-watchers">
        {room.members} watching
      </span>
      <span className="party-now">
        {current?.title ?? 'Episode'}
        {upNext && room.isHost ? ` · up next: ${upNext.title}` : ''}
      </span>
      <button className="party-leave" onClick={leaveParty}>
        Leave
      </button>
    </div>
  );
}
