// الاستخدام: node render.js matches/<ملف>.json [مجلد الإخراج]
// يحتاج: npm i playwright، ثم npx playwright install chromium
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const templates = require('./templates.js');

const file = process.argv[2];
if (!file) { console.error('اكتب مسار ملف المباراة'); process.exit(1); }
const m = JSON.parse(fs.readFileSync(file, 'utf8'));
const dir = path.dirname(path.resolve(file));
const out = process.argv[3] || path.join('out', m.id);

const ready = {
  duel: () => m.teams?.every(t => t.duel),
  stars: () => m.teams?.every(t => t.stars?.length) && new Set(m.teams.map(t => t.stars.length)).size === 1,
  score: () => m.teams?.every(t => Number.isInteger(t.score)) && m.resultLine,
  absence: () => m.absence,
  ratings: () => m.ratings?.players?.length,
  points: () => m.teams?.every(t => t.points != null),
  compare: () => m.compare?.items?.length === 2 && m.period,
  h2h: () => m.h2h?.meetings?.length === 2 && m.h2h.absence && m.h2h.cover,
  answer: () => m.answer?.length === 2,
  resultFact: () => m.resultFact && m.resultLine && m.teams?.every(t => Number.isInteger(t.score))
};

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  let failed = false;
  for (const [name, t] of Object.entries(templates)) {
    if (t.needs && !ready[t.needs]()) { console.log(`تخطي ${name}: بيانات ${t.needs} ناقصة أو غير متساوية`); continue; }
    const [width, height] = t.size;
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(t.html(m, dir), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    // يفشل بدل أن يسلم نصًا خارج الإطار
    const over = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => {
      const r = e.getBoundingClientRect();
      return r.width && (r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1);
    }).map(e => e.textContent.slice(0, 40)));
    if (over.length) { failed = true; console.error(`خارج الإطار في ${name}:`, over.slice(0, 3)); }
    await page.screenshot({ path: path.join(out, `${name}.png`) });
    console.log(`تم ${name}`);
    await page.close();
  }
  await browser.close();
  process.exit(failed ? 1 : 0);
})();
