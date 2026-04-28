import { useNavigate } from 'react-router-dom';
import { getImageUrl, type PlexMediaItem } from '../api/plex';

interface Props {
  item: PlexMediaItem;
}

export default function Hero({ item }: Props) {
  const navigate = useNavigate();

  function formatDuration(ms?: number) {
    if (!ms) return '';
    const minutes = Math.round(ms / 60000);
    if (minutes < 60) return `${minutes}m`;
    return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  }

  const isEpisode = item.type === 'episode';
  const targetId = isEpisode && item.grandparentRatingKey ? item.grandparentRatingKey : item.ratingKey;
  const playId = item.type === 'movie' || isEpisode ? item.ratingKey : null;
  const heroArt = item.art || (isEpisode ? item.grandparentThumb : item.thumb);
  const displayTitle = isEpisode ? item.grandparentTitle ?? item.title : item.title;

  return (
    <section className="hero">
      <div
        className="hero-backdrop"
        style={{ backgroundImage: heroArt ? `url(${getImageUrl(heroArt)})` : undefined }}
      />
      <div className="hero-content">
        <div className="hero-eyebrow">Featured</div>
        <h1 className="hero-title">{displayTitle}</h1>
        <div className="hero-meta">
          {item.year && <span>{item.year}</span>}
          {item.contentRating && <span className="hero-pill">{item.contentRating}</span>}
          {item.duration && <span>{formatDuration(item.duration)}</span>}
          {item.rating && <span>★ {item.rating.toFixed(1)}</span>}
        </div>
        {item.summary && <p className="hero-summary">{item.summary}</p>}
        <div className="hero-actions">
          {playId && (
            <button className="btn-primary btn-lg" onClick={() => navigate(`/play/${playId}`)}>
              ▶ Play
            </button>
          )}
          <button className="btn-secondary btn-lg" onClick={() => navigate(`/detail/${targetId}`)}>
            More Info
          </button>
        </div>
      </div>
    </section>
  );
}
