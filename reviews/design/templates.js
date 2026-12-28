// يبني صفحات HTML من ملف بيانات المباراة. لا تكتب أي رقم هنا، كل الأرقام في ملف البيانات.
const T = require('./tokens.json');
const fs = require('fs');
const path = require('path');
const C = T.colors;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  // يثبت ترتيب 3-2 و2026-2027 داخل النص العربي
  .replace(/\d+[-–:]\d+/g, n => `<bdi dir="ltr">${n}</bdi>`);
const display = `font-family:'${T.fonts.display}';font-weight:900`;

// فئة لون لكل جهة. الجهتان بنفس الحجم دائمًا، واللون من هويتنا وليس من ألوان الأندية.
const SIDE = [C.pink, C.lilac];

const page = (w, h, body, bg = C.ink, fg = C.paper) => `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alexandria:wght@700;900&family=IBM+Plex+Sans+Arabic:wght@400;500;700&display=block">
<style>*{box-sizing:border-box}body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${bg};color:${fg};font-family:'${T.fonts.text}';line-height:1.4}
h1{${display};margin:0;line-height:1.3;text-wrap:balance}p{margin:0}</style><body>${body}</body></html>`;

const tile = (v, size, bg, extra = '') => `<div style="position:relative;display:flex;align-items:center;justify-content:center;background:${bg};color:${C.ink};border-radius:${Math.max(10, size * .1)}px;height:${size * 1.3}px;padding:0 ${size * .22}px;${extra}"><span dir="ltr" style="${display};font-size:${size}px;line-height:1">${esc(v)}</span><i style="position:absolute;inset:calc(50% - ${size * .012}px) 0 auto;height:${Math.max(3, size * .024)}px;background:${C.ink}"></i></div>`;

// إذا نقصت صورة لاعب واحد، يتحول التصميم كله إلى نسخة دون صور، حتى يبقى الفريقان متساويين.
const hasAll = (list, dir) => list.every(p => p.photo && fs.existsSync(path.resolve(dir, p.photo.file)));
const src = (p, dir) => {
  const f = path.resolve(dir, p.photo.file);
  const type = /\.png$/i.test(f) ? 'png' : /\.webp$/i.test(f) ? 'webp' : 'jpeg';
  return `data:image/${type};base64,${fs.readFileSync(f).toString('base64')}`;
};
const img = (p, dir, h) => `<img src="${src(p, dir)}" style="display:block;width:100%;height:${h}px;object-fit:cover;object-position:${p.photo.position || '50% 20%'};background:#D9CFE3">`;
const credit = (list, on, size = 22) => on ? `<p style="font-size:${size}px;color:${C.lilac}">الصور: ${[...new Set(list.map(p => esc(p.photo.credit)))].join('، ')}</p>` : '';

function card(p, club, bg, photoOn, dir, h, num) {
  const top = photoOn ? img(p, dir, h) : `<div style="height:${h}px;display:flex;align-items:center;justify-content:center;background:${bg};color:${C.ink};position:relative"><span dir="ltr" style="${display};font-size:${h * .62}px;line-height:1">${esc(p.stat.value)}</span><i style="position:absolute;inset:calc(50% - 5px) 0 auto;height:10px;background:${C.ink2}"></i></div>`;
  const stat = photoOn ? `<div style="display:flex;align-items:center;gap:20px">${tile(p.stat.value, num, bg)}<b style="font-size:36px">${esc(p.stat.label)}</b></div>` : `<b style="font-size:42px">${esc(p.stat.label)}</b>`;
  return `<div style="min-width:0;border-radius:${T.radius.card}px;overflow:hidden;background:${C.ink2}">${top}<div style="padding:26px 28px 30px;display:flex;flex-direction:column;gap:12px"><span style="${display};font-size:46px;line-height:1.25">${esc(p.name)}</span><span style="font-size:32px;color:${C.lilac}">${esc(club)}</span>${stat}${photoOn && p.photo.kitNote ? `<span style="font-size:22px;color:${C.lilac}">${esc(p.photo.kitNote)}</span>` : ''}</div></div>`;
}
const grid = (inner, gap = 24) => `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:${gap}px">${inner}</div>`;
const wrap = (inner, pad, gap = 20) => `<div style="height:100%;padding:${pad};display:flex;flex-direction:column;gap:${gap}px">${inner}</div>`;
const when = (m, s) => `<p style="font-size:${s}px;font-weight:700;color:${C.lilac}">${esc(m.when)}</p>`;

module.exports = {
  // تيك توك وريلز: لاعب أمام لاعب
  'duel-reel': { size: [1080, 1920], needs: 'duel', html(m, dir) {
    const l = m.teams.map(t => t.duel), on = hasAll(l, dir);
    return page(1080, 1920, wrap(when(m, 40) + `<h1 style="font-size:78px">${esc(m.duelTitle)}</h1><div style="margin-top:20px">${grid(m.teams.map((t, i) => card(t.duel, t.name, SIDE[i], on, dir, on ? 520 : 640, 150)).join(''))}</div><p style="font-size:34px">${esc(m.period)}</p>` + credit(l, on), T.safe.video, 18));
  } },
  // منشور إنستغرام
  'duel-post': { size: [1080, 1350], needs: 'duel', html(m, dir) {
    const l = m.teams.map(t => t.duel), on = hasAll(l, dir);
    return page(1080, 1350, wrap(when(m, 36) + `<h1 style="font-size:66px">${esc(m.duelTitle)}</h1>${grid(m.teams.map((t, i) => card(t.duel, t.name, SIDE[i], on, dir, on ? 530 : 680, 130)).join(''))}<p style="font-size:32px">${esc(m.period)}</p>` + credit(l, on, 20), T.safe.post, 16));
  } },
  // ستوري 1: نجوم الفريقين هذا الموسم
  'story-stars': { size: [1080, 1920], needs: 'stars', html(m, dir) {
    const l = m.teams.flatMap(t => t.stars), on = hasAll(l, dir);
    const mini = (p, bg) => `<div style="min-width:0;border-radius:22px;overflow:hidden;background:${bg};color:${C.ink};text-align:center">${on ? img(p, dir, 330) : `<div style="padding-top:44px;${display};font-size:190px;line-height:1.1" dir="ltr">${esc(p.stat.value)}</div>`}<div style="padding:18px 10px 22px"><div style="${display};font-size:38px">${esc(p.name)}</div><b style="font-size:30px">${on ? `${esc(p.stat.value)} ` : ''}${esc(p.stat.label)}</b></div></div>`;
    return page(1080, 1920, wrap(`<h1 style="font-size:92px">${esc(m.starsTitle)}</h1>` + m.teams.map((t, i) => `<p style="font-size:46px;font-weight:700;margin-top:12px">${esc(t.name)}</p>${grid(t.stars.map(p => mini(p, SIDE[i])).join(''))}`).join('') + `<p style="font-size:32px">${esc(m.period)}</p>` + credit(l, on), T.safe.story, 16));
  } },
  // ستوري 2: تصويت
  'story-vote': { size: [1080, 1920], html: m => page(1080, 1920, wrap(when(m, 40) + `<h1 style="font-size:110px">${esc(m.voteTitle)}</h1><div style="margin-top:50px">${grid(m.teams.map((t, i) => `<div style="background:${SIDE[i]};color:${C.ink};border-radius:36px;padding:70px 20px;text-align:center"><div style="${display};font-size:78px">${esc(t.name)}</div><div style="${display};font-size:150px;line-height:1.3">${esc(t.points)}</div><b style="font-size:36px">نقطة، المركز ${esc(t.rank)}</b></div>`).join(''))}</div><p style="margin-top:60px;border:3px dashed ${C.lilac};border-radius:24px;padding:40px;text-align:center;font-size:40px;color:${C.lilac}">ضع ملصق التصويت هنا</p>`, T.safe.story)) },
  // ستوري 3: النتيجة. لا تنتج إلا بعد كتابة النتيجة المؤكدة.
  'story-result': { size: [1080, 1920], needs: 'score', html: m => page(1080, 1920, wrap(`<p style="font-size:44px;font-weight:700;color:${C.lilac}">نهاية المباراة</p><div style="margin-top:50px">${grid(m.teams.map((t, i) => `<div style="text-align:center"><div style="${display};font-size:76px;margin-bottom:26px">${esc(t.name)}</div>${tile(t.score, 400, SIDE[i])}</div>`).join(''))}</div><h1 style="font-size:64px;margin-top:60px">${esc(m.resultLine)}</h1>`, T.safe.story)) },
  // غياب مؤثر: X وإنستغرام. لا تذكر سبب غياب شخصي أو صحي غير معلن من النادي.
  'absence-x': { size: [1600, 900], needs: 'absence', html(m, dir) {
    const a = m.absence, on = hasAll([a], dir), n = on ? 190 : 230;
    return page(1600, 900, `<div style="height:100%;padding:${T.safe.x};display:grid;grid-template-columns:${on ? 'minmax(0,1fr) 480px' : 'minmax(0,1fr)'};gap:60px"><div style="display:flex;flex-direction:column;justify-content:center;gap:24px"><p style="font-size:36px;font-weight:700;color:${C.lilac}">${esc(a.kicker)}</p><h1 style="font-size:${on ? 66 : 84}px">${esc(a.title)}</h1><div style="display:flex;align-items:center;gap:32px">${tile(a.part, n, C.pink)}<b style="font-size:50px">من</b>${tile(a.total, n, C.lilac)}</div><b style="font-size:44px">${esc(a.unit)}</b><p style="font-size:36px">${esc(a.context)}</p><p style="font-size:28px;color:${C.lilac}">${esc(m.period)}${on ? `. الصورة: ${esc(a.photo.credit)}` : ''}</p></div>${on ? `<div style="border-radius:28px;overflow:hidden">${img(a, dir, 780)}</div>` : ''}</div>`);
  } },
  'absence-post': { size: [1080, 1350], needs: 'absence', html(m, dir) {
    const a = m.absence, on = hasAll([a], dir), n = on ? 170 : 290;
    const two = on ? `<div style="display:flex;align-items:center;gap:28px">${tile(a.part, n, C.pink)}<b style="font-size:46px">من</b>${tile(a.total, n, C.lilac)}</div>`
      : `<div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:22px;margin:50px 0 20px">${tile(a.part, n, C.pink, 'padding:0')}<b style="font-size:46px">من</b>${tile(a.total, n, C.lilac, 'padding:0')}</div>`;
    return page(1080, 1350, wrap(`<p style="font-size:36px;font-weight:700;color:${C.lilac}">${esc(a.kicker)}</p><h1 style="font-size:${on ? 66 : 84}px">${esc(a.title)}</h1>${on ? `<div style="border-radius:28px;overflow:hidden">${img(a, dir, 470)}</div>` : ''}${two}<b style="font-size:46px">${esc(a.unit)}</b><p style="font-size:38px">${esc(a.context)}</p><p style="font-size:28px;color:${C.lilac};margin-top:auto">${esc(m.period)}${on ? `. الصورة: ${esc(a.photo.credit)}` : ''}</p>`, T.safe.post));
  } }
};
module.exports.page = page;
Object.defineProperty(module.exports, 'page', { enumerable: false });
