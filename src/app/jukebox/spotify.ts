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
export const TIME_RANGES: TimeRange[] = ['short_term', 'medium_term', 'long_term'];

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

  const res = await fetch('https://accounts.spotify.com/api/token', {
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

  const res = await fetch(`${API}${path}`, {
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

export async function getTopTracks(timeRange: TimeRange = 'short_term', limit = 10, token?: string): Promise<Track[] | null> {
  const data = await spotifyGet<{ items: SpotifyTrack[] }>(`/me/top/tracks?time_range=${timeRange}&limit=${limit}`, 3600, token);
  return data ? data.items.map(toTrack) : null;
}

export async function getTopArtists(timeRange: TimeRange = 'short_term', limit = 10, token?: string): Promise<Artist[] | null> {
  const data = await spotifyGet<{ items: SpotifyArtist[] }>(`/me/top/artists?time_range=${timeRange}&limit=${limit}`, 3600, token);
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

// Fetch all three Spotify time ranges in parallel using a single token refresh so switching
// ranges on /jukebox is instant with zero client round-trips.
export async function getAllTopLists(limit = 10): Promise<TopListsByRange> {
  const token = await getAccessToken(TOKEN_CACHE_SECONDS);
  if (!token) {
    return {
      tracks: { short_term: null, medium_term: null, long_term: null },
      artists: { short_term: null, medium_term: null, long_term: null },
    };
  }

  const [shortTracks, mediumTracks, longTracks, shortArtists, mediumArtists, longArtists] = await Promise.all([
    getTopTracks('short_term', limit, token),
    getTopTracks('medium_term', limit, token),
    getTopTracks('long_term', limit, token),
    getTopArtists('short_term', limit, token),
    getTopArtists('medium_term', limit, token),
    getTopArtists('long_term', limit, token),
  ]);

  return {
    tracks: { short_term: shortTracks, medium_term: mediumTracks, long_term: longTracks },
    artists: { short_term: shortArtists, medium_term: mediumArtists, long_term: longArtists },
  };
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
