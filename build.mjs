// Baut aus src/ das fertige Paket in dist/. Das Modell dist/maia3.onnx liegt schon dort.
import { copyFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { build } from 'esbuild';

const require = createRequire(import.meta.url);
await build({
  entryPoints: ['src/maia.mjs'], outfile: 'dist/maia.mjs', bundle: true, platform: 'node', format: 'esm', target: 'node22', conditions: ['onnxruntime-web-use-extern-wasm'], minify: false, legalComments: 'inline',
  banner: { js: "import { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);" },
});
const ort = dirname(require.resolve('onnxruntime-web'));
for (const file of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) copyFileSync(join(ort, file), join('dist', file));
