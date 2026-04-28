import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getOnDeck,
  getGenres,
  getPrimarySections,
  queryLibrary,
  type PlexMediaItem,
  type PlexFacet,
  type PlexLibrary,
} from '../api/plex';
import MediaRow from '../components/MediaRow';
import Hero from '../components/Hero';
import { RAILS, type Rail } from '../home/rails';

interface RailResult {
  rail: Rail;
  items: PlexMediaItem[];
  loading: boolean;
  sectionKey?: string;
}

export default function HomePage() {
  const navigate = useNavigate();
  const [hero, setHero] = useState<PlexMediaItem | null>(null);
  const [onDeck, setOnDeck] = useState<PlexMediaItem[]>([]);
  const [onDeckLoading, setOnDeckLoading] = useState(true);
  const [rails, setRails] = useState<RailResult[]>(
    RAILS.map((rail) => ({ rail, items: [], loading: true }))
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getOnDeck()
      .then((items) => {
        setOnDeck(items);
        setOnDeckLoading(false);
      })
      .catch(() => setOnDeckLoading(false));

    loadRails().catch((err) => {
      console.error(err);
      setError(err.message ?? 'Failed to load home');
    });
  }, []);

  async function loadRails() {
    const sections = await getPrimarySections();
    const movies = sections.movies;
    const shows = sections.shows;

    const [movieGenres, showGenres] = await Promise.all([
      movies ? getGenres(movies.key).catch(() => [] as PlexFacet[]) : Promise.resolve([] as PlexFacet[]),
      shows ? getGenres(shows.key).catch(() => [] as PlexFacet[]) : Promise.resolve([] as PlexFacet[]),
    ]);

    const movieGenreMap = buildGenreMap(movieGenres);
    const showGenreMap = buildGenreMap(showGenres);

    const fetches = RAILS.map(async (rail) => {
      const lib: PlexLibrary | undefined = rail.sectionType === 'movie' ? movies : shows;
      if (!lib) return { rail, items: [], loading: false };
      const genreId = rail.genre
        ? (rail.sectionType === 'movie' ? movieGenreMap : showGenreMap).get(rail.genre.toLowerCase())
        : undefined;
      if (rail.genre && !genreId) {
        return { rail, items: [], loading: false, sectionKey: lib.key };
      }
      try {
        const items = await queryLibrary(lib.key, {
          genre: genreId,
          sort: rail.sort,
          limit: rail.limit,
        });
        return { rail, items, loading: false, sectionKey: lib.key };
      } catch {
        return { rail, items: [], loading: false, sectionKey: lib.key };
      }
    });

    const results = await Promise.all(fetches);
    setRails(results);

    const featured = results.find((r) => r.rail.id === 'recent-movies' && r.items.length > 0);
    if (featured) setHero(featured.items[0]);
  }

  if (error) {
    return (
      <div className="page-error">
        <h2>Could not load home</h2>
        <p>{error}</p>
        <button className="btn-primary" onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="home-page">
      {hero ? (
        <Hero item={hero} />
      ) : (
        <div className="hero-skeleton" />
      )}

      <div className="home-rails">
        <MediaRow
          title="Continue Watching"
          items={onDeck}
          variant="wide"
          showProgress
          loading={onDeckLoading}
        />

        {rails.map(({ rail, items, loading, sectionKey }) => (
          <MediaRow
            key={rail.id}
            title={rail.title}
            items={items}
            variant={rail.variant ?? 'poster'}
            loading={loading}
            onSeeAll={
              sectionKey
                ? () => {
                    const params = new URLSearchParams();
                    if (rail.genre) params.set('genre', rail.genre);
                    if (rail.sort) params.set('sort', rail.sort);
                    navigate(`/browse/${sectionKey}?${params.toString()}`);
                  }
                : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}

function buildGenreMap(facets: PlexFacet[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const f of facets) map.set(f.title.toLowerCase(), f.key);
  return map;
}
