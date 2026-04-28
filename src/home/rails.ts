export interface Rail {
  id: string;
  title: string;
  sectionType: 'movie' | 'show';
  genre?: string;
  sort?: string;
  unwatched?: boolean;
  limit?: number;
  variant?: 'poster' | 'wide';
}

export const RAILS: Rail[] = [
  { id: 'recent-movies', title: 'Recently Added Movies', sectionType: 'movie', sort: 'addedAt:desc', limit: 20 },
  { id: 'recent-shows', title: 'Recently Added Shows', sectionType: 'show', sort: 'addedAt:desc', limit: 20 },
  { id: 'top-action', title: 'Top Rated Action', sectionType: 'movie', genre: 'Action', sort: 'rating:desc', limit: 20 },
  { id: 'top-horror', title: 'Top Rated Horror', sectionType: 'movie', genre: 'Horror', sort: 'rating:desc', limit: 20 },
  { id: 'top-scifi', title: 'Top Rated Sci-Fi', sectionType: 'movie', genre: 'Science Fiction', sort: 'rating:desc', limit: 20 },
  { id: 'top-thriller', title: 'Top Rated Thrillers', sectionType: 'movie', genre: 'Thriller', sort: 'rating:desc', limit: 20 },
  { id: 'top-comedy', title: 'Top Rated Comedy', sectionType: 'movie', genre: 'Comedy', sort: 'rating:desc', limit: 20 },
  { id: 'top-drama', title: 'Critically Acclaimed Drama', sectionType: 'movie', genre: 'Drama', sort: 'rating:desc', limit: 20 },
  { id: 'top-animation', title: 'Top Rated Animation', sectionType: 'movie', genre: 'Animation', sort: 'rating:desc', limit: 20 },
  { id: 'top-doc', title: 'Top Rated Documentaries', sectionType: 'movie', genre: 'Documentary', sort: 'rating:desc', limit: 20 },
  { id: 'top-mystery', title: 'Top Rated Mystery', sectionType: 'movie', genre: 'Mystery', sort: 'rating:desc', limit: 20 },
  { id: 'top-war', title: 'War Films', sectionType: 'movie', genre: 'War', sort: 'rating:desc', limit: 20 },
  { id: 'tv-drama', title: 'Top Rated TV Drama', sectionType: 'show', genre: 'Drama', sort: 'rating:desc', limit: 20 },
  { id: 'tv-comedy', title: 'Top Rated TV Comedies', sectionType: 'show', genre: 'Comedy', sort: 'rating:desc', limit: 20 },
];
