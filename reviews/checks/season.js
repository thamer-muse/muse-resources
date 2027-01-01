// جداول لا تظهر في الترتيب العادي، من كل نتائج الموسم: على الملعب، وخارجه، وأمام الخمسة الأوائل، وآخر 5، والسلاسل.
// الاستخدام: node season.js data/season/2026-27-results.txt [اسم فريق بالإنجليزي]
// هذه نقطة بداية لفكرة، لا رقم للنشر: كل رقم منها يحتاج بطاقة ومصدرًا ثانيًا.
const [f, only] = process.argv.slice(2);
if (!f) { console.error('الاستخدام: node season.js <ملف النتائج> [فريق]'); process.exit(2); }
const key = (r, d) => (+d.slice(0, 2) < 7 ? '1' : '0') + d;
const M = require('fs').readFileSync(f, 'utf8').trim().split('\n').map(l => { const [r, d, x] = l.split('|'), m = x.match(/^(.+) (\d+)–(\d+) (.+)$/); if (!m) throw Error('سطر غير مفهوم: ' + l); return { r: +r, d, h: m[1], a: +m[2], b: +m[3], w: m[4] }; }).sort((x, y) => key(x.r, x.d) < key(y.r, y.d) ? -1 : 1);
const dup = M.map(m => m.h + m.w).filter((v, i, s) => s.indexOf(v) != i); if (dup.length) throw Error('مباراة مكررة: ' + dup);
const games = {}; for (const m of M) { (games[m.h] ??= []).push({ x: m.a, y: m.b, o: m.w, s: 'h' }); (games[m.w] ??= []).push({ x: m.b, y: m.a, o: m.h, s: 'a' }); }
const sum = g => g.reduce((t, q) => ({ p: t.p + 1, pts: t.pts + (q.x > q.y ? 3 : q.x == q.y ? 1 : 0), f: t.f + q.x, c: t.c + q.y }), { p: 0, pts: 0, f: 0, c: 0 });
const table = (name, pick) => { const t = Object.entries(games).map(([k, g]) => [k, sum(pick(g))]).filter(q => q[1].p).sort((a, b) => b[1].pts - a[1].pts || (b[1].f - b[1].c) - (a[1].f - a[1].c) || b[1].f - a[1].f);
  console.log('\n' + name); t.forEach(([k, v], i) => (!only || k == only) && console.log(`${i + 1}. ${k}: لعب ${v.p}، نقاط ${v.pts}، سجل ${v.f}، استقبل ${v.c}`)); return t; };
console.log(`${M.length} مباراة`);
const all = table('الترتيب', g => g), top = all.slice(0, 5).map(q => q[0]);
table('على ملعبه فقط', g => g.filter(q => q.s == 'h')); table('خارج ملعبه فقط', g => g.filter(q => q.s == 'a'));
table('أمام الخمسة الأوائل (' + top + ')', g => g.filter(q => top.includes(q.o))); table('آخر 5 مباريات', g => g.slice(-5));
const run = (g, ok) => { let n = 0; for (const q of [...g].reverse()) { if (!ok(q)) break; n++; } return n; };
console.log('\nالسلاسل الحالية'); for (const [k, g] of Object.entries(games)) if (!only || k == only) console.log(`${k}: دون خسارة ${run(g, q => q.x >= q.y)}، دون فوز ${run(g, q => q.x <= q.y)}، يسجل ${run(g, q => q.x)}، يستقبل ${run(g, q => q.y)}، شباك نظيفة ${g.filter(q => !q.y).length} من ${g.length}`);
