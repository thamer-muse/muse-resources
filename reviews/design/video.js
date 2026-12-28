// الاستخدام: node video.js matches/<ملف>.json [مجلد الإخراج]
// يحتاج playwright وffmpeg. ينتج نسخة بالموسيقى ونسخة دونها.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { colors, motion } = require('./tokens.json');
const SECONDS = 13.2;

(async () => {
  const m = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  if (!m.absence?.matches?.length) { console.error('بيانات absence ناقصة'); process.exit(1); }
  const out = process.argv[3] || path.join('out', m.id);
  fs.mkdirSync(out, { recursive: true });
  const silent = path.join(out, 'absence-reel-silent.mp4');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.join(__dirname, 'video.html'));
  await page.evaluate(([d, c]) => setup(d, c), [m, colors]);
  await page.evaluate(() => document.fonts.ready);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(motion.fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silent]);
  const done = new Promise((ok, bad) => ff.on('close', c => c ? bad(new Error('ffmpeg ' + c)) : ok()));
  for (let i = 0; i < Math.round(SECONDS * motion.fps); i++) {
    await page.evaluate(t => at(t), i / motion.fps);
    if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await done;
  await browser.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-i', path.join(__dirname, 'music.m4a'), '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', path.join(out, 'absence-reel.mp4')]);
  console.log('تم', out);
})();
