import { readFile } from 'node:fs/promises';
import nodePath from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';

/*
  Link preview images (Open Graph / Twitter cards), drawn at build time by each segment's
  opengraph-image.tsx. Dark theme: copper traces on the dark background, like the home page's PCB
  board, with a copper kicker over the page title. The title is Newsreader, like the site's titles;
  the rest is Geist. Both come from src/app/fonts as static TTFs (the image renderer can't read
  variable fonts or woff2). Newsreader-72-400.ttf is the variable font fixed at weight 400 and its
  largest optical size (72), the shapes the browser picks for big titles, subset to Latin.
*/

export const ogSize = { width: 1200, height: 630 };

const BG = '#191919';
const COPPER = '#de9673';
const TEXT = '#ece5de';
const MUTED = '#a9a199';

const fontFile = (file: string) => readFile(nodePath.join(process.cwd(), 'src/app/fonts', file));
const font = (weight: number) => fontFile(`Geist-${weight}.ttf`);

// Faint traces routed at 0°/45° with a via at each end: along the right side, and only short stubs
// at the left, top and bottom edges, so none run behind the text (which starts 110px in).
const TRACES = [
  'M0 170 H40 L70 200 V290',
  'M0 400 H30 L60 430 V480',
  'M380 0 V20 L410 50 H560',
  'M640 0 V36 L670 66',
  'M470 630 V605 L500 575 H620',
  'M700 630 V600 L730 570',
  'M1200 80 H1020 L960 140 H860',
  'M1200 120 H1050 L1000 170 V230',
  'M1200 300 H1130 L1100 330 V380',
  'M1200 470 H1080 L1020 530 H900',
  'M1200 520 H1110 L1060 570 V630',
  'M1100 0 V40 L1060 80',
  'M900 630 V600 L940 560 H990',
];

function boardSvg() {
  const vias = TRACES.flatMap(d => {
    // A via at the trace's end. H and V commands give one coordinate, so track the pen.
    let x = 0;
    let y = 0;
    for (const [, cmd, a, b] of d.matchAll(/([MLHV])\s*(-?[\d.]+)(?:\s+(-?[\d.]+))?/g)) {
      if (cmd === 'H') x = +a;
      else if (cmd === 'V') y = +a;
      else {
        x = +a;
        y = +b;
      }
    }
    return [`<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="${COPPER}" stroke-width="3"/>`];
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <g opacity="0.28" fill="none" stroke="${COPPER}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
      ${TRACES.map(d => `<path d="${d}"/>`).join('')}
    </g>
    <g opacity="0.28">${vias.join('')}</g>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

async function headshot() {
  const jpg = await sharp(nodePath.join(process.cwd(), 'public/headshot.jpg')).resize(400, 400).jpeg({ quality: 85 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString('base64')}`;
}

// A photo for the right side (recipes), cropped to `crop` (pixels in the original) and shown as a
// rounded card. `src` is relative to public/.
type OgPhoto = { src: string; crop?: { left: number; top: number; width: number; height: number } };

const PHOTO_W = 520;
const PHOTO_H = 330;

async function cardPhoto({ src, crop }: OgPhoto) {
  let img = sharp(nodePath.join(process.cwd(), 'public', src));
  if (crop) img = img.extract(crop);
  const jpg = await img.resize(PHOTO_W * 2, PHOTO_H * 2, { fit: 'cover' }).jpeg({ quality: 82 }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString('base64')}`;
}

type OgOptions = {
  kicker: string; // Small copper line above the title, e.g. "Project" or "Experience".
  title: string;
  subtitle?: string;
  tags?: string[];
  photo?: boolean; // The headshot on the right (home page).
  image?: OgPhoto; // A rounded photo card on the right (recipes).
};

export async function ogImage({ kicker, title, subtitle, tags, photo, image }: OgOptions) {
  const [light, regular, serif, photoSrc, imageSrc] = await Promise.all([
    font(300),
    font(400),
    fontFile('Newsreader-72-400.ttf'),
    photo ? headshot() : null,
    image ? cardPhoto(image) : null,
  ]);
  // Long titles step down so they stay within two or three lines; next to a photo card the text
  // column is narrow, so titles there are smaller.
  const titleSize = image ? 76 : photo ? 84 : title.length > 34 ? 68 : title.length > 20 ? 80 : 96;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: BG, fontFamily: 'Geist', position: 'relative' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={boardSvg()} width={1200} height={630} alt="" style={{ position: 'absolute', top: 0, left: 0 }} />
        <div style={{ display: 'flex', alignItems: 'center', width: '100%', padding: '0 110px 40px', gap: 56 }}>
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div style={{ color: COPPER, fontSize: 28, fontWeight: 400, letterSpacing: 4, textTransform: 'uppercase' }}>{kicker}</div>
            <div style={{ color: TEXT, fontFamily: 'Newsreader', fontSize: titleSize, fontWeight: 400, lineHeight: 1.08, marginTop: 20, letterSpacing: -1 }}>{title}</div>
            {subtitle && <div style={{ color: MUTED, fontSize: 30, fontWeight: 300, marginTop: 20 }}>{subtitle}</div>}
            <div style={{ width: 120, height: 3, background: COPPER, marginTop: 32, borderRadius: 2 }} />
            {tags && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 32 }}>
                {tags.map(tag => (
                  <div key={tag} style={{ color: '#e5e3e0', background: '#292827', fontSize: 22, fontWeight: 400, padding: '7px 18px', borderRadius: 999 }}>
                    {tag}
                  </div>
                ))}
              </div>
            )}
          </div>
          {imageSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageSrc} width={PHOTO_W} height={PHOTO_H} alt="" style={{ borderRadius: 20, border: `3px solid ${COPPER}`, objectFit: 'cover' }} />
          )}
          {photoSrc && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoSrc} width={260} height={260} alt="" style={{ borderRadius: 999, border: `4px solid ${COPPER}` }} />
          )}
        </div>
        <div style={{ position: 'absolute', bottom: 46, left: 110, color: MUTED, fontSize: 24, fontWeight: 400, letterSpacing: 1 }}>
          spandan.kottakota.com
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: 'Geist', data: light, weight: 300, style: 'normal' },
        { name: 'Geist', data: regular, weight: 400, style: 'normal' },
        { name: 'Newsreader', data: serif, weight: 400, style: 'normal' },
      ],
    },
  );
}
