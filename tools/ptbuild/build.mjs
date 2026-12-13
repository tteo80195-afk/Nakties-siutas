import * as esbuild from 'esbuild';
import path from 'path';
const shim = path.resolve('three-shim.cjs');
await esbuild.build({
  entryPoints: ['entry.js'], bundle: true, minify: true, format: 'iife', globalName: 'THREE_PT',
  outfile: '../../app/vendor/pathtracer.min.js', target: 'es2019', legalComments: 'eof',
  plugins: [{ name: 'three-global', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: shim })); } }],
  logLevel: 'info',
});
