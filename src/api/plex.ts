import { getPlexHeaders, getToken } from '../auth/plexAuth';

export interface PlexServer {
  name: string;
  address: string;
  port: number;
  scheme: string;
  local: boolean;
  uri: string;
}

export interface PlexLibrary {
  key: string;
  title: string;
  type: string;
  art: string;
}

export interface PlexMediaItem {
  ratingKey: string;
  title: string;
  year?: number;
  summary?: string;
  thumb?: string;
  art?: string;
  type: string;
  duration?: number;
  rating?: number;
  contentRating?: string;
  addedAt?: number;
  leafCount?: number;
  viewedLeafCount?: number;
  childCount?: number;
  index?: number;
  viewOffset?: number;
  lastViewedAt?: number;
  grandparentTitle?: string;
  grandparentRatingKey?: string;
  grandparentThumb?: string;
  parentIndex?: number;
  Media?: Array<{
    Part: Array<{
      key: string;
      file: string;
      duration: number;
    }>;
    videoCodec: string;
    audioCodec: string;
    container: string;
    width: number;
    height: number;
    videoResolution?: string;
  }>;
}

export interface PlexFacet {
  key: string;
  title: string;
}

function getServerUrl(): string {
  const saved = localStorage.getItem('plex_server');
  if (saved) return saved;
  throw new Error('No server configured');
}

export function setServerUrl(url: string) {
  localStorage.setItem('plex_server', url);
}

async function plexFetch(url: string): Promise<Response> {
  const res = await fetch(url, { headers: getPlexHeaders() });
  if (!res.ok) {
    throw new Error(`Plex API error: ${res.status} ${res.statusText} for ${url}`);
  }
  return res;
}

function serverApi(path: string): string {
  const base = getServerUrl();
  return `${base}${path}`;
}

export async function getServers(): Promise<PlexServer[]> {
  const res = await plexFetch('/plex-api/api/v2/resources?includeHttps=1&includeRelay=0');
  const data = await res.json();

  return data
    .filter((r: { provides: string }) => r.provides.includes('server'))
    .flatMap((r: { name: string; connections: Array<{ address: string; port: number; protocol: string; local: boolean; uri: string }> }) =>
      r.connections.map((c) => ({
        name: r.name,
        address: c.address,
        port: c.port,
        scheme: c.protocol,
        local: c.local,
        uri: c.uri,
      }))
    );
}

export async function getLibraries(): Promise<PlexLibrary[]> {
  const res = await plexFetch(serverApi('/library/sections'));
  const data = await res.json();
  const dirs = data.MediaContainer?.Directory;
  if (!dirs) return [];
  return dirs.map((d: { key: string; title: string; type: string; art: string }) => ({
    key: d.key,
    title: d.title,
    type: d.type,
    art: d.art,
  }));
}

export async function getLibraryItems(sectionKey: string): Promise<PlexMediaItem[]> {
  const res = await plexFetch(serverApi(`/library/sections/${sectionKey}/all`));
  const data = await res.json();
  return data.MediaContainer?.Metadata || [];
}

export async function getMetadata(ratingKey: string): Promise<PlexMediaItem> {
  const res = await plexFetch(serverApi(`/library/metadata/${ratingKey}`));
  const data = await res.json();
  return data.MediaContainer.Metadata[0];
}

export async function getChildren(ratingKey: string): Promise<PlexMediaItem[]> {
  const res = await plexFetch(serverApi(`/library/metadata/${ratingKey}/children`));
  const data = await res.json();
  return data.MediaContainer?.Metadata || [];
}

export interface QueryLibraryParams {
  genre?: string;
  year?: string | number;
  resolution?: string;
  sort?: string;
  limit?: number;
  start?: number;
  unwatched?: boolean;
}

export async function queryLibrary(
  sectionKey: string,
  params: QueryLibraryParams = {}
): Promise<PlexMediaItem[]> {
  const qs = new URLSearchParams();
  if (params.genre) qs.set('genre', params.genre);
  if (params.year !== undefined) qs.set('year', String(params.year));
  if (params.resolution) qs.set('resolution', params.resolution);
  if (params.sort) qs.set('sort', params.sort);
  if (params.unwatched) qs.set('unwatched', '1');
  qs.set('X-Plex-Container-Start', String(params.start ?? 0));
  if (params.limit !== undefined) {
    qs.set('X-Plex-Container-Size', String(params.limit));
  }
  const query = qs.toString();
  const path = `/library/sections/${sectionKey}/all${query ? `?${query}` : ''}`;
  const res = await plexFetch(serverApi(path));
  const data = await res.json();
  return data.MediaContainer?.Metadata || [];
}

export async function getOnDeck(): Promise<PlexMediaItem[]> {
  const res = await plexFetch(serverApi('/library/onDeck'));
  const data = await res.json();
  return data.MediaContainer?.Metadata || [];
}

async function getFacet(sectionKey: string, facet: string): Promise<PlexFacet[]> {
  const res = await plexFetch(serverApi(`/library/sections/${sectionKey}/${facet}`));
  const data = await res.json();
  const dirs = data.MediaContainer?.Directory;
  if (!Array.isArray(dirs)) return [];
  return dirs.map((d: { key: string; title: string }) => ({ key: d.key, title: d.title }));
}

export function getGenres(sectionKey: string): Promise<PlexFacet[]> {
  return getFacet(sectionKey, 'genre');
}

export function getResolutions(sectionKey: string): Promise<PlexFacet[]> {
  return getFacet(sectionKey, 'resolution');
}

export function getYears(sectionKey: string): Promise<PlexFacet[]> {
  return getFacet(sectionKey, 'year');
}

export interface PrimarySections {
  movies?: PlexLibrary;
  shows?: PlexLibrary;
  all: PlexLibrary[];
}

export async function getPrimarySections(): Promise<PrimarySections> {
  const all = await getLibraries();
  return {
    movies: all.find((l) => l.type === 'movie'),
    shows: all.find((l) => l.type === 'show'),
    all,
  };
}

export function getStreamUrl(partKey: string): string {
  const url = getServerUrl();
  const token = getToken();
  return `${url}${partKey}?X-Plex-Token=${token}`;
}

export function getTranscodeUrl(ratingKey: string): string {
  const url = getServerUrl();
  const token = getToken();
  const params = new URLSearchParams({
    hasMDE: '1',
    path: `/library/metadata/${ratingKey}`,
    mediaIndex: '0',
    partIndex: '0',
    protocol: 'hls',
    fastSeek: '1',
    directPlay: '0',
    directStream: '1',
    subtitleSize: '100',
    audioBoost: '100',
    'X-Plex-Platform': 'Chrome',
    'X-Plex-Token': token || '',
    'X-Plex-Client-Identifier': 'plexy-custom-client',
    'X-Plex-Product': 'Plexy',
  });
  return `${url}/video/:/transcode/universal/start.m3u8?${params.toString()}`;
}

export function getImageUrl(path: string | undefined): string {
  if (!path) return '';
  const url = getServerUrl();
  const token = getToken();
  return `${url}${path}?X-Plex-Token=${token}`;
}
