import { useNavigate } from 'react-router-dom';
import { getImageUrl, type PlexMediaItem } from '../api/plex';

interface Props {
  item: PlexMediaItem;
  variant?: 'poster' | 'wide';
  showProgress?: boolean;
}

export default function MediaCard({ item, variant = 'poster', showProgress = false }: Props) {
  const navigate = useNavigate();

  const isEpisode = item.type === 'episode';
  const targetId = isEpisode && item.grandparentRatingKey ? item.grandparentRatingKey : item.ratingKey;
  const thumb = variant === 'wide' && item.art ? item.art : item.thumb;

  const progressPct =
    showProgress && item.viewOffset && item.duration
      ? Math.min(100, (item.viewOffset / item.duration) * 100)
      : 0;

  const subtitle = isEpisode
    ? `${item.grandparentTitle ?? ''}${item.parentIndex && item.index ? ` · S${item.parentIndex}E${item.index}` : ''}`
    : item.year
    ? String(item.year)
    : '';

  return (
    <button
      className={`media-card media-card-${variant}`}
      onClick={() => navigate(`/detail/${targetId}`)}
      type="button"
    >
      <div className="media-card-art">
        {thumb ? (
          <img src={getImageUrl(thumb)} alt={item.title} loading="lazy" />
        ) : (
          <div className="media-card-placeholder">{item.title}</div>
        )}
        {progressPct > 0 && (
          <div className="media-card-progress">
            <div className="media-card-progress-bar" style={{ width: `${progressPct}%` }} />
          </div>
        )}
        {item.rating && variant === 'poster' && (
          <span className="media-card-rating">★ {item.rating.toFixed(1)}</span>
        )}
      </div>
      <div className="media-card-info">
        <div className="media-card-title">{isEpisode ? item.grandparentTitle ?? item.title : item.title}</div>
        {subtitle && <div className="media-card-subtitle">{subtitle}</div>}
      </div>
    </button>
  );
}
