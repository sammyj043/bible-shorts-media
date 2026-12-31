// node tools/stills.mjs <compId> <outDir> <t1,t2,...seconds> [scale]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'path';
import fs from 'fs';
const [comp, outDir, times, scale = '0.5'] = process.argv.slice(2);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public')});
const browserExecutable = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const puppeteerInstance = await openBrowser('chrome', {browserExecutable, chromiumOptions: {gl: 'swangle'}});
const composition = await selectComposition({serveUrl, id: comp, browserExecutable, chromiumOptions: {gl: 'swangle'}, puppeteerInstance});
for (const ts of times.split(',')) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(parseFloat(ts) * 30));
  const output = path.join(outDir, `f_${String(frame).padStart(5, '0')}.jpg`);
  await renderStill({serveUrl, composition, frame, output, scale: parseFloat(scale), imageFormat: 'jpeg', browserExecutable, overwrite: true, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 120000, puppeteerInstance});
  console.log(output);
}
await puppeteerInstance.close({silent: true});
