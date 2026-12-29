// يفحص بطاقات الأرقام. الاستخدام: node card.js ../../data/<الملف>.md
// كل رقم قسم يبدأ بـ ##، وداخله الخانات المكتوبة في agents/01-data.md
const fs = require('fs');
const FIELDS = ['الرقم', 'الجملة الكاملة', 'التعريف', 'الفترة', 'المصدر 1', 'المصدر 2', 'هل المصدران مستقلان', 'شروط الاستخدام', 'تنتهي صلاحية الرقم', 'الحالة'];
const STATES = ['بانتظار التدقيق', 'مقبول', 'مرفوض'];
let failed = 0;
for (const file of process.argv.slice(2)) {
  const cards = fs.readFileSync(file, 'utf8').split(/^## /m).slice(1);
  if (!cards.length) { console.log(`${file}: لا توجد بطاقات تبدأ بـ ##`); failed++; }
  for (const card of cards) {
    const [title, ...rest] = card.split('\n'), bad = [], f = {};
    let key;
    for (const line of rest) {
      const k = FIELDS.find(x => new RegExp(`^[-*\\s]*${x}[^:]{0,20}:`).test(line));
      if (k) { key = k; f[k] = line.slice(line.indexOf(':') + 1).trim(); } else if (key) f[key] += '\n' + line;
    }
    for (const k of FIELDS) if (!f[k]?.trim()) bad.push(`ناقص: ${k}`);
    const hosts = [1, 2].map(n => {
      const s = f[`المصدر ${n}`]?.trim();
      if (!s) return null;
      const u = s.match(/https?:\/\/([^/\s)]+)/);
      if (!u) bad.push(`المصدر ${n} بلا رابط`);
      if (/reviews\/|stats-plan|github\.com\/thamer-muse/.test(s)) bad.push(`المصدر ${n} ملف من عندنا، والمطلوب الموقع نفسه`);
      if (!/\d{1,2}:\d{2}/.test(s.replace(/https?:\S+/g, ''))) bad.push(`المصدر ${n} بلا وقت فتح`);
      return u?.[1].replace(/^www\./, '');
    });
    if (hosts[0] && hosts[0] === hosts[1]) bad.push('المصدران من الموقع نفسه');
    if (f['الحالة'] && !STATES.some(s => f['الحالة'].includes(s))) bad.push(`الحالة ليست واحدة من: ${STATES.join('، ')}`);
    console.log(`${bad.length ? 'مرفوض' : 'مكتمل'}: ${title.trim()}${bad.map(b => '\n  - ' + b).join('')}`);
    failed += bad.length ? 1 : 0;
  }
}
console.log(failed ? `\n${failed} بطاقة تحتاج إصلاحًا` : '\nكل البطاقات مكتملة. هذا لا يعني أن الأرقام صحيحة، فالتدقيق يفتح المصادر.');
process.exit(failed ? 1 : 0);
