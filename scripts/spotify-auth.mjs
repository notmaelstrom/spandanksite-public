#!/usr/bin/env node
// One-time Spotify login for the jukebox page. Gets a long-lived refresh token for your account and
// saves SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and SPOTIFY_REFRESH_TOKEN to .env.local (gitignored).
// Copy the same three values into the Vercel project's environment variables for the live site.
//
//   npm run spotify-auth -- <client id> <client secret>
//
// The Spotify app (developer.spotify.com/dashboard) must list REDIRECT_URI below as a redirect URI.

import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';

const REDIRECT_URI = 'http://127.0.0.1:8888/callback';
const SCOPES = 'user-read-currently-playing user-read-recently-played user-top-read';
const ENV_FILE = '.env.local';

const [clientId, clientSecret] = process.argv.slice(2);
if (!clientId || !clientSecret) {
  console.error('Usage: npm run spotify-auth -- <client id> <client secret>');
  process.exit(1);
}

// Replaces or appends each key, leaving any other lines in the file alone.
async function saveEnv(values) {
  let text = '';
  try {
    text = await readFile(ENV_FILE, 'utf8');
  } catch {
    // No file yet.
  }
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${value}`;
    const pattern = new RegExp(`^${key}=.*$`, 'm');
    text = pattern.test(text) ? text.replace(pattern, line) : `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`;
  }
  await writeFile(ENV_FILE, text);
}

const state = randomBytes(16).toString('hex');
const authUrl = `https://accounts.spotify.com/authorize?${new URLSearchParams({
  client_id: clientId,
  response_type: 'code',
  redirect_uri: REDIRECT_URI,
  scope: SCOPES,
  state,
})}`;

const server = createServer(async (req, res) => {
  const url = new URL(req.url, REDIRECT_URI);
  if (url.pathname !== '/callback') {
    res.writeHead(404).end();
    return;
  }

  const finish = (message, ok) => {
    res.writeHead(ok ? 200 : 400, { 'Content-Type': 'text/plain' }).end(message);
    console.log(message);
    server.close();
    if (!ok) process.exitCode = 1;
  };

  if (url.searchParams.get('state') !== state) return finish('State mismatch; run the script again.', false);
  const code = url.searchParams.get('code');
  if (!code) return finish(`Spotify returned an error: ${url.searchParams.get('error')}`, false);

  const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT_URI }),
  });
  if (!tokenRes.ok) return finish(`Token exchange failed (${tokenRes.status}): ${await tokenRes.text()}`, false);

  const { refresh_token: refreshToken } = await tokenRes.json();
  await saveEnv({ SPOTIFY_CLIENT_ID: clientId, SPOTIFY_CLIENT_SECRET: clientSecret, SPOTIFY_REFRESH_TOKEN: refreshToken });
  finish(`Saved Spotify credentials to ${ENV_FILE}. You can close this tab.`, true);
});

server.listen(8888, '127.0.0.1', () => {
  console.log(`Open this URL in your browser and log in to Spotify:\n\n${authUrl}\n`);
});
