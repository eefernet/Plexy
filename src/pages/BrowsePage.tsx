import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  getGenres,
  getLibraries,
  getResolutions,
  getYears,
  queryLibrary,
  type PlexFacet,
  type PlexLibrary,
  type PlexMediaItem,
} from '../api/plex';
import MediaCard from '../components/MediaCard';

const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: 'addedAt:desc', label: 'Recently Added' },
  { value: 'titleSort', label: 'Title (A–Z)' },
  { value: 'rating:desc', label: 'Top Rated' },
  { value: 'year:desc', label: 'Newest' },
  { value: 'year:asc', label: 'Oldest' },
];

export default function BrowsePage() {
  const { sectionKey } = useParams<{ sectionKey: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [section, setSection] = useState<PlexLibrary | null>(null);
  const [genres, setGenres] = useState<PlexFacet[]>([]);
  const [resolutions, setResolutions] = useState<PlexFacet[]>([]);
  const [years, setYears] = useState<PlexFacet[]>([]);
  const [items, setItems] = useState<PlexMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const genreParam = searchParams.get('genre') ?? '';
  const resolutionParam = searchParams.get('resolution') ?? '';
  const yearParam = searchParams.get('year') ?? '';
  const sortParam = searchParams.get('sort') ?? 'addedAt:desc';
  const unwatched = searchParams.get('unwatched') === '1';

  const genreMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const g of genres) m.set(g.title.toLowerCase(), g.key);
    return m;
  }, [genres]);

  useEffect(() => {
    if (!sectionKey) return;
    getLibraries()
      .then((libs) => {
        const found = libs.find((l) => l.key === sectionKey);
        setSection(found ?? null);
      })
      .catch(() => {});
    Promise.all([
      getGenres(sectionKey).catch(() => [] as PlexFacet[]),
      getResolutions(sectionKey).catch(() => [] as PlexFacet[]),
      getYears(sectionKey).catch(() => [] as PlexFacet[]),
    ]).then(([g, r, y]) => {
      setGenres(g);
      setResolutions(r);
      setYears(y);
    });
  }, [sectionKey]);

  useEffect(() => {
    if (!sectionKey) return;
    setLoading(true);
    setError(null);
    const genreId = genreParam ? genreMap.get(genreParam.toLowerCase()) : undefined;
    if (genreParam && genres.length > 0 && !genreId) {
      setItems([]);
      setLoading(false);
      return;
    }
    queryLibrary(sectionKey, {
      genre: genreId,
      resolution: resolutionParam || undefined,
      year: yearParam || undefined,
      sort: sortParam,
      unwatched: unwatched || undefined,
    })
      .then((data) => {
        setItems(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message ?? 'Failed to load');
        setLoading(false);
      });
  }, [sectionKey, genreParam, resolutionParam, yearParam, sortParam, unwatched, genreMap, genres.length]);

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams({ sort: 'addedAt:desc' }), { replace: true });
  }

  const hasFilters = !!(genreParam || resolutionParam || yearParam || unwatched);

  return (
    <div className="browse-page">
      <header className="browse-header">
        <h1>{section?.title ?? 'Browse'}</h1>
        <p className="browse-count">
          {loading ? 'Loading…' : `${items.length} ${items.length === 1 ? 'title' : 'titles'}`}
        </p>
      </header>

      <div className="browse-filters">
        <FilterSelect
          label="Genre"
          value={genreParam}
          options={genres.map((g) => ({ value: g.title, label: g.title }))}
          onChange={(v) => updateParam('genre', v)}
        />
        <FilterSelect
          label="Resolution"
          value={resolutionParam}
          options={resolutions.map((r) => ({ value: r.key, label: r.title }))}
          onChange={(v) => updateParam('resolution', v)}
        />
        <FilterSelect
          label="Year"
          value={yearParam}
          options={years.map((y) => ({ value: y.key, label: y.title }))}
          onChange={(v) => updateParam('year', v)}
        />
        <FilterSelect
          label="Sort"
          value={sortParam}
          options={SORT_OPTIONS}
          onChange={(v) => updateParam('sort', v)}
          allowEmpty={false}
        />
        <button
          className={`filter-toggle ${unwatched ? 'active' : ''}`}
          onClick={() => updateParam('unwatched', unwatched ? '' : '1')}
        >
          Unwatched
        </button>
        {hasFilters && (
          <button className="filter-clear" onClick={clearFilters}>
            Clear
          </button>
        )}
      </div>

      {error && <div className="page-error inline-error">{error}</div>}

      {loading ? (
        <div className="browse-grid">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="media-card-skeleton media-card-poster" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <p>No titles match these filters.</p>
          {hasFilters && (
            <button className="btn-secondary" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="browse-grid">
          {items.map((item) => (
            <MediaCard key={item.ratingKey} item={item} />
          ))}
        </div>
      )}

      {section && items.length === 0 && !loading && !hasFilters && (
        <div className="empty-state">
          <button className="btn-secondary" onClick={() => navigate('/')}>
            Back to Home
          </button>
        </div>
      )}
    </div>
  );
}

interface FilterSelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  allowEmpty?: boolean;
}

function FilterSelect({ label, value, options, onChange, allowEmpty = true }: FilterSelectProps) {
  return (
    <label className={`filter-select ${value ? 'has-value' : ''}`}>
      <span className="filter-select-label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {allowEmpty && <option value="">Any</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
