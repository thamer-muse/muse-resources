// يفحص فيديو عموديًا قبل التسليم. الاستخدام: node video.js <الفيديو.mp4> [مجلد الإخراج]
// يحتاج ffmpeg فقط. لا يتصل بالإنترنت، ولا يعدل الفيديو.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const [file, out = 'check-out'] = process.argv.slice(2);
if (!file) { console.error('الاستخدام: node video.js <الفيديو.mp4> [مجلد الإخراج]'); process.exit(2); }
const info = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file]));
const v = info.streams.find(s => s.codec_type === 'video'), sec = Number(info.format.duration);
const bad = [], note = [];
if (v.width !== 1080 || v.height !== 1920) bad.push(`المقاس ${v.width}×${v.height}، والمطلوب 1080×1920`);
if (sec < 8 || sec > 30) bad.push(`المدة ${sec.toFixed(1)} ثانية، والمطلوب بين 8 و30`);
if (!info.streams.some(s => s.codec_type === 'audio')) note.push('الفيديو صامت. سلم نسخة بموسيقى مرخصة ونسخة دونها');

const W = 108, H = 192, FPS = 5;
const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `fps=${FPS},scale=${W}:${H}`, '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
const frames = Array.from({ length: Math.floor(raw.length / (W * H)) }, (_, i) => raw.subarray(i * W * H, (i + 1) * W * H));
// الخلفية هي أكثر درجة تكررت في الإطار
const back = f => { const h = new Uint32Array(256); f.forEach(p => h[p]++); return h.indexOf(Math.max(...h)); };
const peak = f => { const b = back(f); return f.reduce((m, p) => Math.max(m, Math.abs(p - b)), 0); };
const at = i => (i / FPS).toFixed(1);
const spans = hits => hits.reduce((a, i) => (a.length && i - a[a.length - 1][1] <= 1 ? a[a.length - 1][1] = i : a.push([i, i]), a), []).map(([a, b]) => a === b ? `${at(a)}` : `${at(a)} إلى ${at(b)}`).join('، ');

const contrast = frames.map(peak), top = Math.max(...contrast);
const dim = frames.map((_, i) => i).filter(i => contrast[i] < top * 0.5);
if (dim.length) bad.push(`إطارات معتمة أو باهتة عند الثانية: ${spans(dim)}`);
if (dim.includes(0)) bad.push('أول إطار معتم، فلا يصلح غلافًا ولا يوقف المتصفح');

// هوامش الأمان من design/tokens.json: أعلى 216، والجانبان 136، وأسفل 480. النص قرب الحافة خطأ، وخلف الأزرار تنبيه
const zone = (x0, x1, y0, y1) => frames.map((_, i) => i).filter(i => {
  if (dim.includes(i)) return false;
  const f = frames[i], b = back(f);
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (Math.abs(f[y * W + x] - b) > 40) n++;
  return n > 3;
});
// أول 30 بكسل من الأعلى لا تفحص هنا، فالشريط الملون بعرض الشاشة زينة وليس نصًا
const edge = zone(0, 7, 3, H).concat(zone(W - 7, W, 3, H)).sort((a, b) => a - b);
if (edge.length) bad.push(`محتوى أقرب من 70 بكسل إلى الحافة اليمنى أو اليسرى عند الثانية: ${spans([...new Set(edge)])}`);
const low = zone(0, W, H - 48, H);
if (low.length) bad.push(`محتوى خلف وصف التطبيق وأزراره (آخر 480 بكسل) عند الثانية: ${spans(low)}`);

fs.mkdirSync(out, { recursive: true });
const sheet = path.join(out, path.basename(file, path.extname(file)) + '-sheet.png');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `fps=1,scale=480:-1,tile=4x${Math.ceil(sec / 4) + 1}`, '-frames:v', '1', sheet]);
console.log(bad.length ? 'مرفوض:\n- ' + bad.join('\n- ') : 'نجح الفحص الآلي');
if (note.length) console.log('تنبيه:\n- ' + note.join('\n- '));
console.log(`إطار لكل ثانية: ${sheet}\nافتحها واقرأ كل نص. تداخل النصوص يكشفه overlap.js أو عينك، وليس هذا الفحص.`);
process.exit(bad.length ? 1 : 0);
