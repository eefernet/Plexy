import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMetadata, getChildren, getImageUrl, type PlexMediaItem } from '../api/plex';
import { useWatchParty } from '../watchparty/WatchPartyContext';
import type { QueueItem } from '../watchparty/protocol';

export default function DetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { createParty, room } = useWatchParty();
  const [item, setItem] = useState<PlexMediaItem | null>(null);
  const [seasons, setSeasons] = useState<PlexMediaItem[]>([]);
  const [episodes, setEpisodes] = useState<PlexMediaItem[]>([]);
  const [activeSeason, setActiveSeason] = useState<string>('');
  const [partyMode, setPartyMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!id) return;
    getMetadata(id).then((data) => {
      setItem(data);
      if (data.type === 'show') {
        getChildren(id).then((s) => {
          setSeasons(s);
          if (s.length > 0) setActiveSeason(s[0].ratingKey);
        });
      }
    });
  }, [id]);

  useEffect(() => {
    if (!activeSeason) return;
    getChildren(activeSeason).then(setEpisodes);
  }, [activeSeason]);

  if (!item) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  function handlePlay(ratingKey: string) {
    navigate(`/play/${ratingKey}`);
  }

  function formatDuration(ms?: number) {
    if (!ms) return '';
    const minutes = Math.round(ms / 60000);
    if (minutes < 60) return `${minutes}m`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }

  function toggleSelect(ratingKey: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(ratingKey)) next.delete(ratingKey);
      else next.add(ratingKey);
      return next;
    });
  }

  function startMovieParty() {
    if (!item) return;
    createParty([{ ratingKey: item.ratingKey, title: item.title }]);
  }

  function startEpisodeParty() {
    const queue: QueueItem[] = episodes
      .filter((ep) => selected.has(ep.ratingKey))
      .map((ep) => ({
        ratingKey: ep.ratingKey,
        title: `${item?.title ?? ''} · ${ep.title}`,
      }));
    if (queue.length === 0) return;
    createParty(queue);
    setPartyMode(false);
    setSelected(new Set());
  }

  const inParty = !!room;

  return (
    <div className="detail-page">
      <div className="detail-hero">
        <div
          className="detail-backdrop"
          style={{ backgroundImage: `url(${getImageUrl(item.art)})` }}
        />
        <div className="detail-backdrop-fade" />

        <button className="detail-back" onClick={() => navigate(-1)}>
          ← Back
        </button>

        <div className="detail-hero-content">
          <div className="detail-poster">
            <img src={getImageUrl(item.thumb)} alt={item.title} />
          </div>

          <div className="detail-info">
            {item.type === 'episode' && item.grandparentTitle && (
              <div className="detail-eyebrow">{item.grandparentTitle}</div>
            )}
            <h1 className="detail-title">{item.title}</h1>
            <div className="detail-meta">
              {item.year && <span>{item.year}</span>}
              {item.contentRating && <span className="detail-pill">{item.contentRating}</span>}
              {item.duration && <span>{formatDuration(item.duration)}</span>}
              {item.rating && <span className="detail-rating">★ {item.rating.toFixed(1)}</span>}
              {item.type === 'show' && item.childCount && (
                <span>
                  {item.childCount} Season{item.childCount > 1 ? 's' : ''}
                </span>
              )}
            </div>

            {item.summary && <p className="detail-summary">{item.summary}</p>}

            <div className="detail-actions">
              {item.type === 'movie' && (
                <button className="btn-primary btn-lg" onClick={() => handlePlay(item.ratingKey)}>
                  ▶ Play
                </button>
              )}
              {item.type === 'movie' && !inParty && (
                <button className="btn-secondary btn-lg" onClick={startMovieParty}>
                  Start Watch Party
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {item.type === 'show' && (
        <section className="detail-section">
          <div className="season-strip">
            {seasons.map((s) => (
              <button
                key={s.ratingKey}
                className={`chip ${s.ratingKey === activeSeason ? 'chip-active' : ''}`}
                onClick={() => setActiveSeason(s.ratingKey)}
              >
                {s.title}
              </button>
            ))}
            <div className="season-strip-spacer" />
            {!inParty && (
              <div className="season-strip-actions">
                {!partyMode ? (
                  <button className="btn-secondary" onClick={() => setPartyMode(true)}>
                    Start Watch Party
                  </button>
                ) : (
                  <>
                    <span className="select-count">{selected.size} selected</span>
                    <button
                      className="btn-primary"
                      disabled={selected.size === 0}
                      onClick={startEpisodeParty}
                    >
                      Start Party ({selected.size})
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={() => {
                        setPartyMode(false);
                        setSelected(new Set());
                      }}
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="episode-list">
            {episodes.map((ep) => {
              const isSelected = selected.has(ep.ratingKey);
              return (
                <div
                  key={ep.ratingKey}
                  className={`episode-card ${partyMode ? 'selectable' : ''} ${isSelected ? 'selected' : ''}`}
                  onClick={() =>
                    partyMode ? toggleSelect(ep.ratingKey) : handlePlay(ep.ratingKey)
                  }
                >
                  {partyMode && <div className="ep-checkbox">{isSelected ? '✓' : ''}</div>}
                  <div className="ep-thumb">
                    <img src={getImageUrl(ep.thumb)} alt={ep.title} />
                    {!partyMode && <div className="ep-play-overlay">▶</div>}
                  </div>
                  <div className="ep-info">
                    <div className="ep-number">Episode {ep.index}</div>
                    <div className="ep-title">{ep.title}</div>
                    {ep.duration && (
                      <div className="ep-duration">{formatDuration(ep.duration)}</div>
                    )}
                    <div className="ep-summary">{ep.summary}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
