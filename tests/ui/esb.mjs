// Bundles the UI harness like the real browser build: three.js stubbed out, and lib/engine/countries/boot.ts
// swapped for boot-client.ts (next.config.ts does the same), so other countries load on demand.
// REAL3D=1 keeps the real three.js (it must be installed: npm ci), so the page draws the real 3D city
// (tests/ui/city-shots.py photographs it).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const esbuild = require(process.env.ESBUILD_JS || '/opt/npm-tools/node_modules/esbuild');
const out = process.argv[2] || '/tmp/ui';
const three = ['three', 'three/addons/geometries/RoundedBoxGeometry.js', 'three/addons/environments/RoomEnvironment.js', 'three/addons/postprocessing/EffectComposer.js', 'three/addons/postprocessing/RenderPass.js', 'three/addons/postprocessing/UnrealBloomPass.js', 'three/addons/postprocessing/OutputPass.js', 'three/addons/postprocessing/GTAOPass.js'];
const real3d = process.env.REAL3D === '1';
const alias = Object.fromEntries([...(real3d ? [] : three.map((m) => [m, './tests/ui/three-stub.js'])), ['@supabase/ssr', './tests/ui/empty-stub.js'], ['@', '.']]);
const browserBoot = { name: 'browser-boot', setup(b) { b.onResolve({ filter: /countries[\\/]boot\.ts$/ }, (a) => ({ path: a.resolveDir + '/' + a.path.replace(/boot\.ts$/, 'boot-client.ts') })); } };
await esbuild.build({ entryPoints: ['tests/ui/entry.ts'], bundle: true, format: 'iife', outfile: out + '/bundle.js', alias, resolveExtensions: ['.ts', '.js'], logLevel: 'error', define: { 'process.env.NODE_ENV': '"test"' }, plugins: [browserBoot] });
