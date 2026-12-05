import { rm, mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';

const files = [
  'index.html',
  'assets/favicon.svg',
  'assets/json-xml-formatter-icon.png',
  'src/styles/style.css',
  'src/tree/tree-view.js',
  'src/tree/tree-controller.js',
  'src/styles/tree-view.css',
  'src/app.js',
  'src/feature-flags.js',
  'src/compare/compare-feature.js',
  'src/compare/compare-diff.js',
  'src/compare/compare-normalize.js',
  'src/compare/compare-worker.js',
  'src/compare/compare-path.js',
  'src/compare/compare-export.js',
  'src/compare/compare-session.js',
  'src/styles/compare.css',
  'src/ui-controls.js',
  'src/format/formatter-worker.js',
  'src/format/payload-detection.js',
  'src/history/payload-history.js',
  'src/history/history-store.js',
  'src/panels/epoch-converter.js',
  'src/panels/epoch-popover.js',
  'src/format/resilient-format.js',
  'src/history/window-manager.js',
  'src/format/input-normalization.js',
  'src/format/xml-format.js',
  'src/editor/text-editor.js',
  'src/editor/text-search.js',
  'src/panels/inspector.js',
  'src/editor/minimap.js',
  'src/format/payload-diagnose.js',
  'src/editor/issue-helper.js',
  'src/styles/text-editor.css',
  'vendor/codemirror/codemirror.js',
  'vendor/codemirror/LICENSE',
  '.nojekyll',
];

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });

for (const file of files) {
  await mkdir(dirname(`dist/${file}`), { recursive: true });
  await copyFile(file, `dist/${file}`);
}

// One deterministic asset revision also invalidates nested worker/module imports.
// A changed grammar or tree renderer cannot be mixed with cached older modules.
const hash = createHash('sha256');
for (const file of files) hash.update(file).update(await readFile(file));
const revision = hash.digest('hex').slice(0, 16);
for (const file of files.filter(file => /\.(?:js|html)$/.test(file))) {
  let source = await readFile(`dist/${file}`, 'utf8');
  if (file.endsWith('.js')) {
    source = source.replace(/(['"])(\.\.?\/[^'"\s]+\.(?:js|css))(?:\?[^'"\s]*)?\1/g,
      (_, quote, path) => `${quote}${path}?v=${revision}${quote}`);
  } else {
    source = source.replace(/(\.\/[^'"\s]+\.(?:js|css))(?:\?[^'"\s]*)?/g,
      (_, path) => `${path}?v=${revision}`);
  }
  await writeFile(`dist/${file}`, source);
}

// Notepad++ download: the formatter bundled into one dependency-free file
// for Node.js, the NppExec script and the install guide, loose and zipped.
const { build } = await import('esbuild');
const { zipFiles } = await import('./zip.mjs');
const nppDir = 'dist/notepad-plus-plus';
await mkdir(nppDir, { recursive: true });
await build({
  entryPoints: ['integrations/notepad-plus-plus/payload-format.mjs'],
  outfile: `${nppDir}/payload-format.mjs`,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node18',
  legalComments: 'none',
  logLevel: 'warning',
});
const nppFiles = ['payload-format.mjs', 'format-json-xml.nppexec.txt', 'README.txt'];
for (const name of nppFiles.slice(1)) await copyFile(`integrations/notepad-plus-plus/${name}`, `${nppDir}/${name}`);
const zip = zipFiles(await Promise.all(nppFiles.map(async (name) => ({
  name: `PayloadFormatter-NotepadPlusPlus/${name}`,
  data: await readFile(`${nppDir}/${name}`),
}))));
await writeFile('dist/payload-formatter-notepad-plus-plus.zip', zip);

console.log('Static production files created in dist/');
