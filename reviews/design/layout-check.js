// يفحص أن كل مسافة في القوالب من مضاعفات 8. القاعدة في ../skills.md
// الاستخدام: node layout-check.js
const fs = require('fs');
const path = require('path');
const bad = [];
fs.readFileSync(path.join(__dirname, 'templates.js'), 'utf8').split('\n').forEach((line, i) => {
  for (const [rule] of line.matchAll(/(?:padding|gap|margin)(?:-(?:top|bottom|left|right))?:[^;"`<]*/g))
    for (const [, n] of rule.matchAll(/(\d+)px/g)) if (n % 8) bad.push(`templates.js سطر ${i + 1}: ${rule}`);
});
for (const [name, v] of Object.entries(require('./tokens.json').safe))
  for (const n of v.match(/\d+/g)) if (n % 8) bad.push(`tokens.json safe.${name}: ${v}`);
console.log(bad.length ? 'مسافات خارج السلم:\n' + bad.join('\n') : 'كل المسافات من مضاعفات 8');
process.exit(bad.length ? 1 : 0);
