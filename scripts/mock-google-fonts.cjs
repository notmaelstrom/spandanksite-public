// Lets `next build` run where fonts.googleapis.com can't be reached (sandboxed or offline machines):
// next/font/google reads this through NEXT_FONT_GOOGLE_MOCKED_RESPONSES and gets @font-face rules
// pointing at a local TTF instead. Webpack builds only (Turbopack reads the variable as a fixed JSON
// map of exact URLs):
//   NEXT_FONT_GOOGLE_MOCKED_RESPONSES="$PWD/scripts/mock-google-fonts.cjs" npx next build --webpack
// For checking a build compiles and prerenders; text metrics differ slightly from the real fonts.
// next/font loads this file with require(), so it has to be CommonJS.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'src', 'app', 'fonts', 'Geist-400.ttf');

module.exports = new Proxy(
  {},
  {
    get(_, url) {
      if (typeof url !== 'string') return undefined;
      const family = decodeURIComponent((url.match(/family=([^:&]+)/) || [])[1] || 'Mock').replace(/\+/g, ' ');
      return `@font-face { font-family: '${family}'; font-style: normal; font-weight: 400; font-display: swap; src: url(${FILE}) format('truetype'); }`;
    },
  },
);
