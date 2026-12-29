// تباين لونين: node contrast.js "#ffffff" "#B34A00"
// الحد: 4.5 للنص العادي، و3 للنص الكبير والأرقام الكبيرة
const L = h => {
  if (!/^#[0-9a-f]{6}$/i.test(h || '')) { console.error('اكتب لونين بصيغة "#RRGGBB"'); process.exit(1); }
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const [a, b] = process.argv.slice(2, 4).map(L).concat(NaN, NaN);
if (Number.isNaN(a) || Number.isNaN(b)) { console.error('اكتب لونين'); process.exit(1); }
const c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const f = (Math.floor(c * 100) / 100).toFixed(2);
console.log(`${f} | نص عادي: ${c >= 4.5 ? 'ناجح' : 'راسب'} | نص كبير: ${c >= 3 ? 'ناجح' : 'راسب'}`);
