import { getNowPlaying } from '../../jukebox/spotify';

// Polled by the jukebox's Now Playing card, so it must never be cached.
export const dynamic = 'force-dynamic';

export async function GET() {
  const track = await getNowPlaying();
  return Response.json(track, { headers: { 'Cache-Control': 'no-store' } });
}
