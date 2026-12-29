// يكشف نصًا فوق نص، أو نصًا خارج الشاشة، في أي تصميم HTML قبل تصديره.
// صورة:   node overlap.js <الملف.html> 1080x1350
// فيديو:  node overlap.js <الملف.html> 1080x1920 "<أمر الانتقال، وt هي الثانية>" <المدة>
// مثال:   node overlap.js scene.html 1080x1920 "at(t)" 13
const { chromium } = require('playwright');
const path = require('path');
const [file, size = '1080x1920', seek, dur = '0'] = process.argv.slice(2);
if (!file) { console.error('الاستخدام: node overlap.js <الملف.html> 1080x1920 ["at(t)" 13]'); process.exit(2); }
const [width, height] = size.split('x').map(Number);
const scan = ([W, H]) => {
  const items = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; n = tw.nextNode();) {
    const e = n.parentElement;
    if (!n.data.trim() || /^(SCRIPT|STYLE)$/.test(e.tagName)) continue;
    let o = 1;
    for (let p = e; p; p = p.parentElement) { const c = getComputedStyle(p); o *= c.visibility === 'hidden' || c.display === 'none' ? 0 : +c.opacity; }
    if (o < 0.2) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects()) {
      // نقص ارتفاع السطر الفارغ حتى لا نحسب التقارب العادي تداخلًا
      const pad = b.height * 0.18;
      if (b.width > 1) items.push({ e, t: n.data.trim().slice(0, 30), l: b.left, r: b.right, u: b.top + pad, d: b.bottom - pad });
    }
  }
  const out = [];
  for (let i = 0; i < items.length; i++) {
    const a = items[i];
    if (a.l < 0 || a.r > W || a.u < 0 || a.d > H) out.push(`خارج الشاشة: "${a.t}"`);
    for (const b of items.slice(i + 1)) {
      // نفس النص في المكان نفسه طبقتان لحركة واحدة وليس تداخلًا
      if (a.t === b.t || a.e.contains(b.e) || b.e.contains(a.e)) continue;
      if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > 2 && Math.min(a.d, b.d) - Math.max(a.u, b.u) > 2) out.push(`نص فوق نص: "${a.t}" و"${b.t}"`);
    }
  }
  return [...new Set(out)];
};
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width, height } });
  await page.goto('file://' + path.resolve(file));
  await page.evaluate(() => document.fonts.ready);
  const found = new Map();
  for (let t = 0; t <= Number(dur); t += 0.5) {
    if (seek) await page.evaluate(`{ const t = ${t}; ${seek} }`);
    for (const x of await page.evaluate(scan, [width, height])) found.set(x, [...(found.get(x) || []), t]);
  }
  await browser.close();
  for (const [x, t] of found) console.log(`- ${x}${seek ? `، من الثانية ${t[0]} إلى ${t[t.length - 1]}` : ''}`);
  console.log(found.size ? 'مرفوض' : 'لا يوجد تداخل');
  process.exit(found.size ? 1 : 0);
})();
