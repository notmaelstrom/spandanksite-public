// Server-only Spotify Web API helpers. Credentials come from env vars (see scripts/spotify-auth.mjs);
// when they're missing every helper returns null so pages still build and show a fallback.

export type Track = {
  id: string;
  title: string;
  artists: string;
  album: string;
  image: string | null;
  url: string;
};

export type Artist = {
  id: string;
  name: string;
  image: string | null;
  url: string;
  followers: number | null;
};

export type NowPlaying = Track & { isPlaying: boolean };

export type TimeRange = 'short_term' | 'medium_term' | 'long_term';
const TIME_RANGES: TimeRange[] = ['short_term', 'medium_term', 'long_term'];

export type TopListsByRange = {
  tracks: Record<TimeRange, Track[] | null>;
  artists: Record<TimeRange, Artist[] | null>;
};

type SpotifyImage = { url: string; width: number | null };
type SpotifyTrack = {
  id: string;
  name: string;
  artists: { name: string }[];
  album: { name: string; images: SpotifyImage[] };
  external_urls: { spotify: string };
};
type SpotifyArtist = {
  id: string;
  name: string;
  images: SpotifyImage[];
  external_urls: { spotify: string };
  followers?: { total: number };
};

const API = 'https://api.spotify.com/v1';
// How long the top lists reuse an access token: under its one-hour lifetime.
const TOKEN_CACHE_SECONDS = 50 * 60;

// Waits before the second and third tries of a failed top-list request.
const RETRY_DELAYS_MS = [500, 1500];
const TIMEOUT_MS = 5000;

// Spotify now and then answers a request with a 503 that's gone a moment later. The top lists are
// saved into the page for an hour, so those are worth retrying, as are rate limits and timeouts.
// Two things here work around Next: a repeat of the same fetch within one render is answered with
// the first one's response, so each retry carries a header that makes it a different request; and
// Next drops a fetch's `signal` when it refreshes a saved page, so the timeout is a race instead.
async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const delay = RETRY_DELAYS_MS[attempt];
    const headers = { ...(init.headers as Record<string, string>), ...(attempt > 0 && { 'X-Retry': String(attempt) }) };
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const res = await Promise.race([
        fetch(url, { ...init, headers }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`Spotify didn't answer in ${TIMEOUT_MS} ms`)), TIMEOUT_MS);
        }),
      ]);
      const temporary = res.status === 429 || res.status >= 500;
      if (!temporary || delay === undefined) return res;
    } catch (error) {
      if (delay === undefined) throw error;
    } finally {
      clearTimeout(timer);
    }
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}

// Spotify lists images largest first; pick the smallest one that's still at least `min` px wide.
function pickImage(images: SpotifyImage[], min = 300) {
  const fit = [...images].reverse().find(image => (image.width ?? 0) >= min);
  return (fit ?? images[0])?.url ?? null;
}

function toTrack(track: SpotifyTrack): Track {
  return {
    id: track.id,
    title: track.name,
    artists: track.artists.map(artist => artist.name).join(', '),
    album: track.album.name,
    image: pickImage(track.album.images),
    url: track.external_urls.spotify,
  };
}

// Access tokens last an hour. Now Playing (`revalidate` 0) asks for a fresh one on every poll, as
// before. The top lists pass a cache time under that hour: a cached token is always still valid when
// it's used, and since nothing on /jukebox is fetched with `no-store` any more, the page is built
// ahead of time and rebuilt in the background at most hourly instead of on every visit.
async function getAccessToken(revalidate = 0) {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: refreshToken } = process.env;
  if (!id || !secret || !refreshToken) return null;

  // Now Playing polls again in 30 seconds anyway, so only the cached top lists retry.
  const request = revalidate === 0 ? fetch : fetchWithRetry;
  const res = await request('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
    ...(revalidate === 0 ? { cache: 'no-store' as const } : { next: { revalidate } }),
  });
  if (!res.ok) {
    console.error('Spotify token refresh failed', res.status);
    return null;
  }
  return ((await res.json()) as { access_token: string }).access_token;
}

// `revalidate` is in seconds; 0 means always fetch fresh.
async function spotifyGet<T>(path: string, revalidate: number, preloadedToken?: string): Promise<T | null> {
  const token = preloadedToken ?? (await getAccessToken());
  if (!token) return null;

  const request = revalidate === 0 ? fetch : fetchWithRetry;
  const res = await request(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    ...(revalidate === 0 ? { cache: 'no-store' as const } : { next: { revalidate } }),
  });
  // 204 means nothing is playing.
  if (res.status === 204) return null;
  if (!res.ok) {
    console.error('Spotify request failed', path, res.status);
    return null;
  }
  return (await res.json()) as T;
}

async function getTopTracks(timeRange: TimeRange, token: string): Promise<Track[] | null> {
  const data = await spotifyGet<{ items: SpotifyTrack[] }>(`/me/top/tracks?time_range=${timeRange}&limit=10`, 3600, token);
  return data ? data.items.map(toTrack) : null;
}

async function getTopArtists(timeRange: TimeRange, token: string): Promise<Artist[] | null> {
  const data = await spotifyGet<{ items: SpotifyArtist[] }>(`/me/top/artists?time_range=${timeRange}&limit=10`, 3600, token);
  return data
    ? data.items.map(artist => ({
        id: artist.id,
        name: artist.name,
        image: pickImage(artist.images),
        url: artist.external_urls.spotify,
        followers: artist.followers?.total ?? null,
      }))
    : null;
}

const NONE = { short_term: null, medium_term: null, long_term: null };
const NO_LISTS: TopListsByRange = { tracks: NONE, artists: NONE };

async function byRange<T>(load: (range: TimeRange) => Promise<T>) {
  const lists = await Promise.all(TIME_RANGES.map(async range => [range, await load(range)] as const));
  return Object.fromEntries(lists) as Record<TimeRange, T>;
}

// Fetch all three Spotify time ranges in parallel using a single token refresh so switching
// ranges on /jukebox is instant with zero client round-trips. A list that couldn't be loaded is null.
async function fetchAllTopLists(): Promise<TopListsByRange> {
  const token = await getAccessToken(TOKEN_CACHE_SECONDS);
  if (!token) return NO_LISTS;
  const [tracks, artists] = await Promise.all([
    byRange(range => getTopTracks(range, token)),
    byRange(range => getTopArtists(range, token)),
  ]);
  return { tracks, artists };
}

// The top lists for the page. When the live page is being rebuilt in the background and a list still
// fails after its retries, this throws on purpose: Next then keeps serving the last good page and
// tries again within 30 seconds, instead of saving "Couldn't load this" for the next hour. During a
// build (which a throw would fail), in dev, or without credentials, the page shows the fallback.
export async function getAllTopLists(): Promise<TopListsByRange> {
  const rebuilding =
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PHASE !== 'phase-production-build' &&
    Boolean(process.env.SPOTIFY_REFRESH_TOKEN);
  try {
    const lists = await fetchAllTopLists();
    const complete = [...Object.values(lists.tracks), ...Object.values(lists.artists)].every(list => list !== null);
    if (!complete && rebuilding) throw new Error('Spotify top lists incomplete; keeping the last good page');
    return lists;
  } catch (error) {
    if (rebuilding) throw error;
    console.error('Spotify top lists failed', error);
    return NO_LISTS;
  }
}

// The current track, or the most recently played one when nothing is playing.
export async function getNowPlaying(): Promise<NowPlaying | null> {
  const current = await spotifyGet<{ is_playing: boolean; item: SpotifyTrack | null }>('/me/player/currently-playing', 0);
  // `item` is null for podcasts and ads; fall through to recently played.
  if (current?.item) return { ...toTrack(current.item), isPlaying: current.is_playing };

  const recent = await spotifyGet<{ items: { track: SpotifyTrack }[] }>('/me/player/recently-played?limit=1', 0);
  const last = recent?.items[0]?.track;
  return last ? { ...toTrack(last), isPlaying: false } : null;
}
