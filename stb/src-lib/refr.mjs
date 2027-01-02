// node tools/refr.mjs <compId> <outDir> <f1,f2,...>  re-render single frames as JPEG at full size
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import path from 'path';
import fs from 'fs';
const [comp, outDir, frames] = process.argv.slice(2);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
fs.mkdirSync(outDir, {recursive: true});
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts'), publicDir: path.join(root, 'public')});
const browserExecutable = '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const puppeteerInstance = await openBrowser('chrome', {browserExecutable, chromiumOptions: {gl: 'swangle'}});
const composition = await selectComposition({serveUrl, id: comp, browserExecutable, chromiumOptions: {gl: 'swangle'}, puppeteerInstance, inputProps: {off: {audio: true}}});
for (const fs_ of frames.split(',')) {
  const frame = parseInt(fs_, 10);
  const output = path.join(outDir, `f_${String(frame + 1).padStart(5, '0')}.jpg`);
  await renderStill({serveUrl, composition, frame, output, scale: 1, imageFormat: 'jpeg', jpegQuality: 95, inputProps: {off: {audio: true}}, browserExecutable, overwrite: true, chromiumOptions: {gl: 'swangle'}, timeoutInMilliseconds: 240000, puppeteerInstance});
  console.log(frame);
}
await puppeteerInstance.close({silent: true});
