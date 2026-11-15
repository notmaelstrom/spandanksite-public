#!/usr/bin/env node
// Turns a public Google Slides deck into files for components/SlideDeck.tsx, so a deck shows in
// the site's own viewer instead of Google's embed (whose control bar leaves black bars and hides
// the custom cursor).
//
//   node scripts/fetch-slides.mjs <Google Slides link> <name> [--video <Drive file id or YouTube id>=<local file> ...]
//
// Writes public/slides/<name>/ (one SVG per slide, plus MP4s for GIFs and videos) and
// src/content/slides/<name>.json. Re-run it after editing the deck. The deck must be shared as
// "anyone with the link can view", and ffmpeg must be on PATH.
//
// Slides are Google's SVG export, kept as vector so text stays sharp at any size, even fullscreen
// on an 8K display (text is already outlined, so no fonts are needed). The SVGs only show still
// images, so moving media is found in Google's .pptx export and placed over its spot on the slide:
// - GIFs become silent looping MP4s (they play like the GIF did).
// - Videos (in the .pptx, an image linking to a Drive file or a YouTube video) are downloaded and
//   become an MP4 with sound and play controls. A Drive video must be downloadable by anyone with
//   the link; YouTube videos need yt-dlp on PATH. Otherwise (e.g. a teammate's private file),
//   download it yourself and pass --video <Drive file id or YouTube video id>=<path>.
//   Google's start/end trim and autoplay settings aren't exported.
// Media inside grouped shapes isn't supported (its coordinates are relative to the group).

import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';
import sharp from 'sharp';

const args = process.argv.slice(2);
const localVideos = new Map();
for (let i = args.indexOf('--video'); i >= 0; i = args.indexOf('--video')) {
  const [fileId, ...file] = (args[i + 1] ?? '').split('=');
  localVideos.set(fileId, file.join('='));
  args.splice(i, 2);
}
const [link, name] = args;
const id = link?.match(/presentation\/d\/([\w-]+)/)?.[1];
if (!id || !name || !/^[a-z0-9-]+$/.test(name) || [...localVideos].some(([fileId, file]) => !fileId || !file)) {
  console.error('Usage: npm run slides -- <Google Slides link> <name> [--video <Drive file id or YouTube id>=<local file> ...]');
  console.error('       (name: lowercase letters, digits, dashes)');
  process.exit(1);
}

const deckUrl = `https://docs.google.com/presentation/d/${id}`;
const outDir = path.join('public', 'slides', name);
const manifestPath = path.join('src', 'content', 'slides', `${name}.json`);

// Retries dropped connections ("terminated"), which happen on Google's larger exports.
async function download(url, attempts = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { redirect: 'follow' });
      if (!res.ok) throw Object.assign(new Error(`${res.status} fetching ${url} — is the deck shared as "anyone with the link"?`), { final: true });
      return Buffer.from(await res.arrayBuffer());
    } catch (error) {
      if (error.final || attempt >= attempts) throw error;
      console.log(`  retrying ${url} (${error.message})`);
    }
  }
}

// Minimal .zip reader (stored and deflated entries, no zip64), enough for a .pptx.
function unzip(buf) {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error('The .pptx export is not a zip file');
  const files = new Map();
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = buf.readUInt16LE(eocd + 10); i > 0; i--) {
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLength = buf.readUInt16LE(p + 28);
    const local = buf.readUInt32LE(p + 42);
    const fileName = buf.toString('utf8', p + 46, p + 46 + nameLength);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    files.set(fileName, method === 0 ? raw : inflateRawSync(raw));
    p += 46 + nameLength + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32);
  }
  return files;
}

const decodeXml = text => text
  .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

const attr = (xml, tag, name) => xml.match(new RegExp(`<${tag}\\b[^>]*\\b${name}="([^"]*)"`))?.[1];

// Relationship id -> path inside the zip, for the part at `partPath`.
function relationships(files, partPath) {
  const dir = path.posix.dirname(partPath);
  const relsXml = files.get(`${dir}/_rels/${path.posix.basename(partPath)}.rels`)?.toString() ?? '';
  return new Map([...relsXml.matchAll(/<Relationship\b[^>]*>/g)].map(([tag]) => [
    attr(tag, 'Relationship', 'Id'),
    path.posix.normalize(`${dir}/${attr(tag, 'Relationship', 'Target')}`),
  ]));
}

// Slide text, one line per paragraph, for the image's alt text.
const slideText = xml => [...xml.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)]
  .map(([, para]) => [...para.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(([, t]) => decodeXml(t)).join('').trim())
  .filter(Boolean)
  .join('\n');

// The SVG export inlines every image as PNG/JPEG (logos repeat on each slide, and whole GIFs are
// included), and an SVG shown through <img> can't load outside files. Re-encode each as WebP at
// the same resolution when that's smaller; a GIF becomes its first frame, since the MP4 plays
// over that spot anyway. Text is vector paths, so this doesn't touch it.
async function shrinkImages(svg) {
  const uris = [...new Set(svg.match(/data:image\/(?:gif|png|jpeg);base64,[^"]+/g) ?? [])];
  for (const uri of uris) {
    const original = Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64');
    const webp = await sharp(original).webp({ quality: 85, alphaQuality: 90 }).toBuffer();
    if (webp.length < original.length || uri.startsWith('data:image/gif')) {
      svg = svg.replaceAll(uri, `data:image/webp;base64,${webp.toString('base64')}`);
    }
  }
  return svg;
}

function ffmpeg(input, outFile, args) {
  const result = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', input, ...args, '-movflags', '+faststart', outFile], { stdio: 'inherit' });
  if (result.error || result.status !== 0) throw new Error(`ffmpeg failed on ${input}${result.error ? `: ${result.error.message}` : ''}`);
}

// Silent and looping in the viewer, like the GIF was.
function convertGif(gif, crop, outFile) {
  const { l, t, r, b } = crop;
  const filters = [
    `crop=iw*${1 - l - r}:ih*${1 - t - b}:iw*${l}:ih*${t}`,
    'scale=trunc(iw/2)*2:trunc(ih/2)*2', // H.264 needs even dimensions
  ].join(',');
  ffmpeg(gif, outFile, ['-vf', filters, '-c:v', 'libx264', '-crf', '23', '-pix_fmt', 'yuv420p', '-an']);
}

// Phone and camera videos are often HEVC .mov files that some browsers can't play; re-encode to
// H.264/AAC, at most 1080p, keeping the sound.
function convertVideo(video, outFile) {
  ffmpeg(video, outFile, [
    '-vf', "scale='min(1920,iw)':'min(1080,ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2",
    '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k',
  ]);
}

// The video a Drive file id points to: a --video file if given, otherwise a public download.
async function driveVideo(fileId, tmp) {
  if (localVideos.has(fileId)) return localVideos.get(fileId);

  const data = await download(`https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`).catch(() => null);
  // Without access, Drive answers with an HTML sign-in or error page instead of the file.
  if (!data || /^\s*<(!doctype html|html)/i.test(data.subarray(0, 512).toString())) {
    throw new Error(
      `Can't download the Drive video https://drive.google.com/file/d/${fileId}/view — it isn't shared as "anyone with ` +
      `the link". Download it yourself and re-run with --video ${fileId}=<path to the file>.`,
    );
  }
  // ffmpeg detects the format from the contents, so the extension doesn't matter.
  const file = path.join(tmp, `${fileId}.video`);
  await writeFile(file, data);
  return file;
}

// A YouTube video, downloaded so it plays from the site like the Drive videos (YouTube's embedded
// player can refuse to play on other sites): a --video file if given, otherwise yt-dlp.
async function youtubeVideo(videoId, tmp) {
  if (localVideos.has(videoId)) return localVideos.get(videoId);

  const url = `https://www.youtube.com/watch?v=${videoId}`;
  const output = path.join(tmp, `${videoId}.mp4`);
  const ytdlpArgs = [
    '--quiet', '--no-warnings', '-f', 'bv*[height<=1080]+ba/b[height<=1080]/b', '--merge-output-format', 'mp4', '-o', output, url,
  ];
  // The yt-dlp command if it's on PATH, otherwise the pip-installed Python module.
  let result = spawnSync('yt-dlp', ytdlpArgs, { stdio: 'inherit' });
  if (result.error) result = spawnSync('python', ['-m', 'yt_dlp', ...ytdlpArgs], { stdio: 'inherit' });
  if (result.error || result.status !== 0) {
    throw new Error(
      `Can't download the YouTube video ${url}${result.error ? ' — yt-dlp isn\'t installed (winget install yt-dlp.yt-dlp)' : ''}. ` +
      `Install yt-dlp, or download it yourself and re-run with --video ${videoId}=<path to the file>.`,
    );
  }
  return output;
}

const youtubeId = url => url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/)?.[1];
const driveFileId = url => url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/)?.[1];

async function main() {
  console.log(`Reading ${deckUrl}`);
  // The embed page lists every slide's page id in order; they're needed for the per-slide export.
  const embedHtml = (await download(`${deckUrl}/embed`)).toString();
  const pageIds = [...embedHtml.matchAll(/setPageData\('([^']+)'/g)].map(([, pageId]) => pageId);

  const files = unzip(await download(`${deckUrl}/export/pptx`));
  const presentation = files.get('ppt/presentation.xml').toString();
  const presentationRels = relationships(files, 'ppt/presentation.xml');
  const slideParts = [...presentation.matchAll(/<p:sldId\b[^>]*r:id="([^"]+)"/g)].map(([, rId]) => presentationRels.get(rId));
  const slideWidth = Number(attr(presentation, 'p:sldSz', 'cx'));
  const slideHeight = Number(attr(presentation, 'p:sldSz', 'cy'));

  if (pageIds.length !== slideParts.length) {
    throw new Error(`Google's embed lists ${pageIds.length} slides but the .pptx has ${slideParts.length}`);
  }

  await rm(outDir, { recursive: true, force: true });
  await mkdir(outDir, { recursive: true });
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'slides-'));
  const pct = (value, total) => Math.round((value / total) * 1e5) / 1e3;

  try {
    const slides = [];
    for (const [i, part] of slideParts.entries()) {
      const number = String(i + 1).padStart(2, '0');
      const xml = files.get(part).toString();
      const rels = relationships(files, part);

      const svg = await shrinkImages((await download(`${deckUrl}/export/svg?pageid=${encodeURIComponent(pageIds[i])}`)).toString());
      await writeFile(path.join(outDir, `${number}.svg`), svg);

      const media = [];
      for (const [pic] of xml.matchAll(/<p:pic>[\s\S]*?<\/p:pic>/g)) {
        const target = rels.get(attr(pic, 'a:blip', 'r:embed'));
        // Google exports a video as its thumbnail image linking to the video.
        const linkTarget = rels.get(attr(pic, 'a:hlinkClick', 'r:id')) ?? '';
        const youtube = youtubeId(linkTarget);
        const driveFile = driveFileId(linkTarget);
        const isGif = target?.toLowerCase().endsWith('.gif');
        if (!youtube && !driveFile && !isGif) continue;

        const x = Number(attr(pic, 'a:off', 'x'));
        const y = Number(attr(pic, 'a:off', 'y'));
        const w = Number(attr(pic, 'a:ext', 'cx'));
        const h = Number(attr(pic, 'a:ext', 'cy'));
        // srcRect crops are in thousandths of a percent.
        const crop = Object.fromEntries(['l', 't', 'r', 'b'].map(side => [side, Number(attr(pic, 'a:srcRect', side) ?? 0) / 1e5]));
        // A roundRect's corner radius is adj (default 16667) hundred-thousandths of its shorter side.
        const isRounded = attr(pic, 'a:prstGeom', 'prst') === 'roundRect';
        const radius = isRounded ? (Number(pic.match(/<a:gd\b[^>]*fmla="val (\d+)"/)?.[1] ?? 16667) / 1e5) * Math.min(w, h) : 0;

        const file = `${number}-${media.length + 1}.mp4`;
        let source;
        if (youtube || driveFile) {
          const video = youtube ? await youtubeVideo(youtube, tmp) : await driveVideo(driveFile, tmp);
          convertVideo(video, path.join(outDir, file));
          source = { kind: 'video', src: `/slides/${name}/${file}` };
        } else {
          const gifPath = path.join(tmp, path.posix.basename(target));
          await writeFile(gifPath, files.get(target));
          convertGif(gifPath, crop, path.join(outDir, file));
          source = { kind: 'loop', src: `/slides/${name}/${file}` };
        }

        media.push({
          ...source,
          x: pct(x, slideWidth),
          y: pct(y, slideHeight),
          width: pct(w, slideWidth),
          height: pct(h, slideHeight),
          radius: radius ? [pct(radius, w), pct(radius, h)] : undefined,
        });
      }

      slides.push({ src: `/slides/${name}/${number}.svg`, alt: slideText(xml), media: media.length ? media : undefined });
      const kinds = media.map(m => ({ loop: 'GIF', video: 'video' })[m.kind]).join(', ');
      console.log(`  slide ${i + 1}/${slideParts.length}${kinds ? ` (${kinds})` : ''}`);
    }

    await mkdir(path.dirname(manifestPath), { recursive: true });
    await writeFile(manifestPath, JSON.stringify({ source: `${deckUrl}/edit?usp=sharing`, slides }, null, 2) + '\n');
    console.log(`Wrote ${outDir}/ and ${manifestPath}`);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

main().catch(error => {
  console.error(error.message);
  process.exit(1);
});
