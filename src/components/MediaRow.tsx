import { useRef } from 'react';
import type { PlexMediaItem } from '../api/plex';
import MediaCard from './MediaCard';

interface Props {
  title: string;
  items: PlexMediaItem[];
  variant?: 'poster' | 'wide';
  showProgress?: boolean;
  loading?: boolean;
  onSeeAll?: () => void;
}

export default function MediaRow({
  title,
  items,
  variant = 'poster',
  showProgress = false,
  loading = false,
  onSeeAll,
}: Props) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  function scrollBy(delta: number) {
    scrollerRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  }

  if (!loading && items.length === 0) return null;

  return (
    <section className="media-row">
      <div className="media-row-header">
        <h2 className="media-row-title">{title}</h2>
        <div className="media-row-controls">
          {onSeeAll && (
            <button className="media-row-see-all" onClick={onSeeAll}>
              See all
            </button>
          )}
          <button
            className="media-row-arrow"
            onClick={() => scrollBy(-720)}
            aria-label="Scroll left"
          >
            ‹
          </button>
          <button
            className="media-row-arrow"
            onClick={() => scrollBy(720)}
            aria-label="Scroll right"
          >
            ›
          </button>
        </div>
      </div>
      <div className="media-row-scroller" ref={scrollerRef}>
        {loading
          ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={`media-card-skeleton media-card-${variant}`} />
            ))
          : items.map((item) => (
              <MediaCard
                key={item.ratingKey}
                item={item}
                variant={variant}
                showProgress={showProgress}
              />
            ))}
      </div>
    </section>
  );
}
