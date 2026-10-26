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

async function getAccessToken() {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: refreshToken } = process.env;
  if (!id || !secret || !refreshToken) return null;

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken }),
    cache: 'no-store',
  });
  if (!res.ok) {
    console.error('Spotify token refresh failed', res.status);
    return null;
  }
  return ((await res.json()) as { access_token: string }).access_token;
}

// `revalidate` is in seconds; 0 means always fetch fresh.
async function spotifyGet<T>(path: string, revalidate: number): Promise<T | null> {
  const token = await getAccessToken();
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

export async function getTopTracks(limit = 10): Promise<Track[] | null> {
  const data = await spotifyGet<{ items: SpotifyTrack[] }>(`/me/top/tracks?time_range=short_term&limit=${limit}`, 3600);
  return data ? data.items.map(toTrack) : null;
}

export async function getTopArtists(limit = 10): Promise<Artist[] | null> {
  const data = await spotifyGet<{ items: SpotifyArtist[] }>(`/me/top/artists?time_range=short_term&limit=${limit}`, 3600);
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

// The current track, or the most recently played one when nothing is playing.
export async function getNowPlaying(): Promise<NowPlaying | null> {
  const current = await spotifyGet<{ is_playing: boolean; item: SpotifyTrack | null }>('/me/player/currently-playing', 0);
  // `item` is null for podcasts and ads; fall through to recently played.
  if (current?.item) return { ...toTrack(current.item), isPlaying: current.is_playing };

  const recent = await spotifyGet<{ items: { track: SpotifyTrack }[] }>('/me/player/recently-played?limit=1', 0);
  const last = recent?.items[0]?.track;
  return last ? { ...toTrack(last), isPlaying: false } : null;
}
