import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMetadata, getChildren, getImageUrl, type PlexMediaItem } from '../api/plex';

export default function DetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<PlexMediaItem | null>(null);
  const [seasons, setSeasons] = useState<PlexMediaItem[]>([]);
  const [episodes, setEpisodes] = useState<PlexMediaItem[]>([]);
  const [activeSeason, setActiveSeason] = useState<string>('');

  useEffect(() => {
    if (!id) return;
    getMetadata(id).then((data) => {
      setItem(data);
      if (data.type === 'show') {
        getChildren(id).then((s) => {
          setSeasons(s);
          if (s.length > 0) {
            setActiveSeason(s[0].ratingKey);
          }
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

  return (
    <div className="detail-page">
      <div
        className="detail-backdrop"
        style={{ backgroundImage: `url(${getImageUrl(item.art)})` }}
      />

      <div className="detail-content">
        <div className="detail-poster">
          <img src={getImageUrl(item.thumb)} alt={item.title} />
        </div>

        <div className="detail-meta">
          <h1>{item.title}</h1>
          <div className="meta-row">
            {item.year && <span>{item.year}</span>}
            {item.contentRating && <span>{item.contentRating}</span>}
            {item.duration && <span>{formatDuration(item.duration)}</span>}
            {item.rating && <span>{'★'} {item.rating.toFixed(1)}</span>}
          </div>
          <p className="summary">{item.summary}</p>

          {item.type === 'movie' && (
            <button className="btn-primary" onClick={() => handlePlay(item.ratingKey)}>
              Play
            </button>
          )}

          {item.type === 'show' && item.childCount && (
            <span style={{ color: 'var(--text-secondary)' }}>
              {item.childCount} Season{item.childCount > 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      {item.type === 'show' && (
        <>
          <div className="season-list">
            {seasons.map((s) => (
              <button
                key={s.ratingKey}
                className={`library-tab ${s.ratingKey === activeSeason ? 'active' : ''}`}
                onClick={() => setActiveSeason(s.ratingKey)}
              >
                {s.title}
              </button>
            ))}
          </div>

          <div className="episode-list">
            {episodes.map((ep) => (
              <div
                key={ep.ratingKey}
                className="episode-card"
                onClick={() => handlePlay(ep.ratingKey)}
              >
                <img src={getImageUrl(ep.thumb)} alt={ep.title} />
                <div className="ep-info">
                  <div className="ep-title">{ep.title}</div>
                  <div className="ep-number">
                    Episode {ep.index}
                    {ep.duration ? ` · ${formatDuration(ep.duration)}` : ''}
                  </div>
                  <div className="ep-summary">{ep.summary}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
