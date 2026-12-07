// Renders the soundtrack to audio files so it can be heard without playing: node scripts/musicshots.mjs [outdir] [seconds]
// Uses the game's own note code (src/music.js) in an offline audio context, then ffmpeg (if present) to make mp3s.
import { execSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { resolve, join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || 'test-results/music', secs = +process.argv[3] || 0;
if (!process.argv.includes('--no-build')) execSync('npx vite build', { stdio: 'inherit' });
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.route(/fonts\.(googleapis|gstatic)/, r => r.fulfill({ body: '', contentType: 'text/css' }));
await page.goto('file://' + resolve('dist/index.html'));
await page.waitForFunction(() => window.__dd && window.__dd.st === 'title', null, { timeout: 30000 });
const names = ['title', '12th-avenue', 'scenic-highway', 'pensacola-beach'];
for (let i = 0; i < names.length; i++){
  const r = await page.evaluate(async ([i, secs]) => {
    const m = window.__dd.music, song = i ? m.SONGS.streets[i - 1] : m.SONGS.title, sl = 15 / song.bpm, sr = 32000;
    const steps = secs ? Math.ceil(secs / sl) : m.loopSteps(song), len = steps * sl + 2;
    const ac = new OfflineAudioContext(1, Math.ceil(len * sr), sr), bus = m.makeBus(ac, ac.destination, song); m.makeWeather(ac, ac.destination, song);
    for (let n = 0; n < steps; n++) m.step(bus, song, n, .1 + n * sl);
    const a = (await ac.startRendering()).getChannelData(0); let peak = 0, sq = 0;
    for (const v of a){ peak = Math.max(peak, Math.abs(v)); sq += v * v; }
    const pcm = new Int16Array(a.length); for (let j = 0; j < a.length; j++) pcm[j] = Math.max(-1, Math.min(1, a[j])) * 32767;
    let bin = ''; const u = new Uint8Array(pcm.buffer); for (let j = 0; j < u.length; j += 8192) bin += String.fromCharCode(...u.subarray(j, j + 8192));
    return { sr, len, peak, rms: Math.sqrt(sq / a.length), b64: btoa(bin) };
  }, [i, secs]);
  const pcm = Buffer.from(r.b64, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(r.sr, 24); h.writeUInt32LE(r.sr * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  const wav = join(out, names[i] + '.wav'), mp3 = join(out, names[i] + '.mp3'); writeFileSync(wav, Buffer.concat([h, pcm]));
  const ff = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-b:a', '96k', mp3]);
  if (ff.status === 0) unlinkSync(wav);
  console.log(`${names[i]}: ${r.len.toFixed(0)} s, peak ${r.peak.toFixed(3)}, rms ${r.rms.toFixed(3)} -> ${ff.status === 0 ? mp3 : wav}`);
}
await browser.close();
