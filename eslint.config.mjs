import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Next 16 dropped `next lint` and linting during `next build`: `npm run lint` runs ESLint
// directly, and `prebuild` runs it so a build still fails on lint errors.
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "platen-app/**", "public/platen/**"]),
]);
