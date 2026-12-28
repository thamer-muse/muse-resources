// الاستخدام: node reel.js reels/<ملف>.json [مجلد الإخراج]
// يحتاج playwright وffmpeg. ينتج نسخة بالموسيقى ونسخة دونها، ولوحة إطارات للمراجعة.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { colors, motion } = require('./tokens.json');

(async () => {
  const reel = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const out = process.argv[3] || path.join('out', reel.id);
  fs.mkdirSync(out, { recursive: true });
  const file = n => path.join(out, `${reel.id}${n}`);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.join(__dirname, 'reel.html'));
  const seconds = await page.evaluate(([r, c]) => setup(r, c), [reel, colors]);
  await page.evaluate(() => document.fonts.ready);
  // يفشل إذا دخل نص في منطقة أزرار التطبيق أو خرج من الإطار
  let end = 0;
  for (const s of reel.scenes) {
    end += s.seconds;
    const over = await page.evaluate(t => { at(t); return [...document.querySelectorAll('.s')].filter(d => d.style.display === 'flex').flatMap(d => [...d.querySelectorAll('*')]).filter(e => { const r = e.getBoundingClientRect(); return r.bottom > 1920 - 470 || r.left < 0 || r.right > 1080 || e.scrollWidth > e.clientWidth + 2 && e.clientWidth; }).map(e => e.textContent.slice(0, 40)); }, end - .01);
    if (over.length) { console.error('نص خارج المساحة الآمنة:', s.title, over.slice(0, 3)); await browser.close(); process.exit(1); }
  }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(motion.fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file('-silent.mp4')]);
  const done = new Promise((ok, bad) => ff.on('close', c => c ? bad(new Error('ffmpeg ' + c)) : ok()));
  for (let i = 0; i < Math.round(seconds * motion.fps); i++) {
    await page.evaluate(t => at(t), i / motion.fps);
    if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await done;
  await browser.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file('-silent.mp4'), '-i', path.join(__dirname, 'music.m4a'), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-af', `afade=t=out:st=${seconds - .8}:d=0.8`, '-t', String(seconds), '-movflags', '+faststart', file('.mp4')]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', file('-silent.mp4'), '-vf', 'fps=2,scale=216:-1,tile=9x3', '-frames:v', '1', file('-frames.jpg')]);
  console.log('تم', file('.mp4'), `${seconds} ثانية`);
})();
