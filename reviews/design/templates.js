// يبني صفحات HTML من ملف بيانات المباراة. لا تكتب أي رقم هنا، كل الأرقام في ملف البيانات.
const T = require('./tokens.json');
const fs = require('fs');
const path = require('path');
const C = T.colors;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  // يثبت ترتيب 3-2 و2026-2027 داخل النص العربي
  .replace(/\d+[-–:]\d+/g, n => `<bdi dir="ltr">${n}</bdi>`);
// كل مسافة من مضاعفات 8. القاعدة في ../skills.md
const r8 = n => Math.round(n / 8) * 8;
const display = `font-family:'${T.fonts.display}';font-weight:900`;

// فئة لون لكل جهة. الجهتان بنفس الحجم دائمًا، واللون من هويتنا وليس من ألوان الأندية.
const SIDE = [C.pink, C.lilac];

const page = (w, h, body, bg = C.ink, fg = C.paper) => `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alexandria:wght@700;900&family=IBM+Plex+Sans+Arabic:wght@400;500;700&display=block">
<style>*{box-sizing:border-box}body{margin:0;width:${w}px;height:${h}px;overflow:hidden;background:${bg};color:${fg};font-family:'${T.fonts.text}';line-height:1.4}
h1{${display};margin:0;line-height:1.3;text-wrap:balance}p{margin:0}</style><body>${body}</body></html>`;

const tile = (v, size, bg, extra = '') => `<div style="position:relative;display:flex;align-items:center;justify-content:center;background:${bg};color:${C.ink};border-radius:${Math.max(10, size * .1)}px;height:${size * 1.3}px;padding:0 ${r8(size * .22)}px;${extra}"><span dir="ltr" style="${display};font-size:${size}px;line-height:1">${esc(v)}</span><i style="position:absolute;inset:calc(50% - ${size * .012}px) 0 auto;height:${Math.max(3, size * .024)}px;background:${C.ink}"></i></div>`;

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
  const stat = photoOn ? `<div style="display:flex;align-items:center;gap:24px">${tile(p.stat.value, num, bg)}<b style="font-size:36px">${esc(p.stat.label)}</b></div>` : `<b style="font-size:42px">${esc(p.stat.label)}</b>`;
  return `<div style="min-width:0;border-radius:${T.radius.card}px;overflow:hidden;background:${C.ink2}">${top}<div style="padding:24px 32px 32px;display:flex;flex-direction:column;gap:16px"><span style="${display};font-size:46px;line-height:1.25">${esc(p.name)}</span><span style="font-size:32px;color:${C.lilac}">${esc(club)}</span>${stat}${photoOn && p.photo.kitNote ? `<span style="font-size:22px;color:${C.lilac}">${esc(p.photo.kitNote)}</span>` : ''}</div></div>`;
}
const grid = (inner, gap = 24) => `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:${gap}px">${inner}</div>`;
const wrap = (inner, pad, gap = 24) => `<div style="height:100%;padding:${pad};display:flex;flex-direction:column;gap:${gap}px">${inner}</div>`;
const when = (m, s) => `<p style="font-size:${s}px;font-weight:700;color:${C.lilac}">${esc(m.when)}</p>`;

// شارة "مثال" لازمة في كل عينة أرقامها غير حقيقية
const badge = (b, size = 32) => b ? `<b style="background:${C.paper};color:${C.ink};border-radius:14px;padding:8px 24px;font-size:${size}px;white-space:nowrap">${esc(b)}</b>` : '';
const head = (kicker, b, size = 36) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:24px"><p style="font-size:${size}px;font-weight:700;color:${C.lilac}">${esc(kicker)}</p>${badge(b)}</div>`;
// نتيجة باسم كل فريق فوق رقمه، حتى لا يلتبس ترتيب 1-0 في العربية
const scores = (names, vals, size, label, gap = 24) => grid(names.map((n, i) => `<div style="text-align:center;min-width:0"><div style="${display};font-size:${label}px;line-height:1.7;margin-bottom:16px">${esc(n)}</div>${tile(vals[i], size, SIDE[i], 'padding:0')}</div>`).join(''), gap);
const meeting = i => ({ size: [1080, 1350], needs: 'h2h', html(m) {
  const g = m.h2h.meetings[i];
  return page(1080, 1350, wrap(head(g.date) + `<h1 style="font-size:92px">${esc(g.title)}</h1><div style="margin:auto 0">${scores(m.h2h.names, g.scores, 440, 68)}</div><p style="font-size:44px;font-weight:700">${esc(g.note)}</p>`, T.safe.post));
} });
// Sofascore يشترط شعاره قرب التقييم، وألوانه كما هي، ومنزلة عشرية واحدة
function ratings(m, dir, name, num, pad, gap) {
  const r = m.ratings, logo = r.logo && path.resolve(dir, r.logo), has = logo && fs.existsSync(logo);
  if (!has && !m.badge) throw new Error('شعار Sofascore ناقص، ولا يجوز عرض التقييم دونه');
  const color = v => v >= 9 ? '#374DF5' : v >= 8 ? '#00ADC4' : v >= 7 ? '#00C424' : v >= 6.5 ? '#D9AF00' : v >= 6 ? '#ED7E07' : '#DC0C00';
  const type = has && (/\.svg$/i.test(logo) ? 'svg+xml' : 'png');
  const mark = has ? `<img src="data:image/${type};base64,${fs.readFileSync(logo).toString('base64')}" style="height:56px;margin:24px 0">` : `<span style="border:3px dashed ${C.lilac};border-radius:16px;height:56px;padding:0 24px;font-size:32px;line-height:50px;margin:24px 0">مكان شعار Sofascore</span>`;
  return head(r.kicker, m.badge) + `<h1 style="font-size:78px">${esc(r.title)}</h1><div style="display:flex;flex-direction:column;gap:${gap}px;margin-top:8px">${r.players.map(p => `<div style="display:flex;justify-content:space-between;align-items:center;background:${C.ink2};border-radius:28px;padding:${pad}px 40px"><div><div style="${display};font-size:${name}px;line-height:1.35">${esc(p.name)}</div><span style="font-size:${name * .62}px;color:${C.lilac}">${esc(p.team)}</span></div><span dir="ltr" style="${display};background:${color(p.rating)};color:#fff;border-radius:22px;padding:16px 32px;font-size:${num}px;line-height:1.1">${p.rating.toFixed(1)}</span></div>`).join('')}</div><div style="margin-top:auto;display:flex;align-items:center">${mark}</div>`;
}
const compare = (m, size, h, label, pad) => wrap(head(m.compare.kicker) + `<h1 style="font-size:${h}px">${esc(m.compare.question)}</h1><div style="margin:auto 0">${grid(m.compare.items.map((c, i) => `<div style="min-width:0;background:${C.ink2};border-radius:32px;padding:24px 32px 32px"><div style="${display};font-size:56px;line-height:1.7;margin-bottom:16px">${esc(c.name)}</div>${tile(c.value, size, SIDE[i], 'padding:0')}<p style="font-size:${label}px;line-height:1.4;font-weight:700;margin-top:24px">${esc(c.label)}</p></div>`).join(''))}</div><p style="font-size:32px;color:${C.lilac}">${esc(m.period)}</p>`, pad);
// هدافو فريق في صفوف: الاسم وعدد أهدافه
const scorers = (list, bg, size) => `<div style="display:flex;flex-direction:column;gap:16px">${list.map(s => `<div style="display:flex;justify-content:space-between;align-items:center;gap:16px;background:${C.ink2};border-radius:22px;padding:16px 32px"><span style="${display};font-size:${size}px;line-height:1.6">${esc(s.name)}</span><b dir="ltr" style="${display};font-size:${size}px;color:${bg}">${esc(s.goals)}</b></div>`).join('')}</div>`;
const answer = i => ({ size: [1080, 1350], needs: 'answer', html(m) {
  const a = m.answer[i], many = a.scorers.length > 2;
  return page(1080, 1350, wrap(head(a.question, m.badge, 40) + `<h1 style="font-size:84px;line-height:1.45">${esc(a.title)}</h1><div style="margin:auto 0;display:flex;flex-direction:column;gap:32px">${tile(a.goals, many ? 230 : 330, SIDE[i])}${scorers(a.scorers, SIDE[i], many ? 46 : 60)}</div><p style="font-size:42px;font-weight:700">${esc(a.note)}</p>`, T.safe.post));
} });

module.exports = {
  // المواجهات. X: الصورة وحدها تكفي لفهم المعلومة.
  'h2h-x': { size: [1600, 900], needs: 'h2h', html: m => page(1600, 900, wrap(head(m.h2h.kicker) + `<h1 style="font-size:76px">${esc(m.h2h.title)}</h1><div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;margin:auto 0 16px">${m.h2h.meetings.map(g => `<div style="background:${C.ink2};border-radius:32px;padding:24px 40px 32px"><p style="font-size:34px;font-weight:700;color:${C.lilac};margin-bottom:8px">${esc(g.title)}، ${esc(g.date)}</p>${scores(m.h2h.names, g.scores, 184, 44)}</div>`).join('')}</div><p style="font-size:60px;line-height:1.3;font-weight:700">${esc(m.h2h.absence.title)}</p>`, T.safe.x)) },
  // المواجهات. إنستغرام: 4 صور متتابعة، الغلاف سؤال.
  'h2h-post-1': { size: [1080, 1350], needs: 'h2h', html: m => page(1080, 1350, wrap(`<p style="font-size:38px;font-weight:700">${esc(m.h2h.kicker)}</p><div style="display:flex;align-items:center;gap:40px;margin-top:40px">${tile(m.h2h.cover.value, 290, C.paper)}<b style="font-size:54px;line-height:1.4">${esc(m.h2h.cover.label)}</b></div><h1 style="font-size:118px;line-height:1.45;margin:auto 0">${esc(m.h2h.question)}</h1><p style="font-size:44px;font-weight:700">${esc(m.h2h.swipe)}</p>`, T.safe.post), C.pink, C.ink) },
  'h2h-post-2': meeting(0),
  'h2h-post-3': meeting(1),
  'h2h-post-4': { size: [1080, 1350], needs: 'h2h', html: m => page(1080, 1350, wrap(head(m.h2h.kicker) + `<h1 style="font-size:80px;line-height:1.48">${esc(m.h2h.absence.title)}</h1><div style="margin:auto 0">${tile(m.h2h.absence.value, 440, C.lilac)}<p style="font-size:50px;font-weight:700;margin-top:32px">${esc(m.h2h.absence.label)}</p></div><p style="font-size:44px;font-weight:700;color:${C.pink}">${esc(m.h2h.cta)}</p>`, T.safe.post)) },
  // رقم واحد لكل نادٍ، بنفس الحجم
  'compare-x': { size: [1600, 900], needs: 'compare', html: m => page(1600, 900, compare(m, 200, 76, 38, T.safe.x)) },
  'compare-post': { size: [1080, 1350], needs: 'compare', html: m => page(1080, 1350, compare(m, 330, 92, 42, T.safe.post)) },
  // النتيجة مع رقم واحد يفسرها: X
  'result-x': { size: [1600, 900], needs: 'resultFact', html: m => page(1600, 900, wrap(head('نهاية المباراة', m.badge) + `<div style="display:grid;grid-template-columns:900px minmax(0,1fr);gap:64px;align-items:center;margin:auto 0">${scores(m.teams.map(t => t.name), m.teams.map(t => t.score), 380, 64)}<div><p style="font-size:50px;font-weight:700;color:${C.lilac}">رقم المباراة</p><h1 style="font-size:230px;line-height:1.1;color:${C.pink}">${esc(m.resultFact.value)}</h1><p style="font-size:58px;font-weight:700;line-height:1.35">${esc(m.resultFact.label)}</p></div></div>`, T.safe.x)) },
  // تيك توك وريلز: لاعب أمام لاعب
  'duel-reel': { size: [1080, 1920], needs: 'duel', html(m, dir) {
    const l = m.teams.map(t => t.duel), on = hasAll(l, dir);
    return page(1080, 1920, wrap(when(m, 40) + `<h1 style="font-size:78px">${esc(m.duelTitle)}</h1><div style="margin-top:24px">${grid(m.teams.map((t, i) => card(t.duel, t.name, SIDE[i], on, dir, on ? 520 : 640, 150)).join(''))}</div><p style="font-size:34px">${esc(m.period)}</p>` + credit(l, on), T.safe.video, 16));
  } },
  // منشور إنستغرام
  'duel-post': { size: [1080, 1350], needs: 'duel', html(m, dir) {
    const l = m.teams.map(t => t.duel), on = hasAll(l, dir);
    return page(1080, 1350, wrap(when(m, 36) + `<h1 style="font-size:66px">${esc(m.duelTitle)}</h1><div style="margin-top:16px">${grid(m.teams.map((t, i) => card(t.duel, t.name, SIDE[i], on, dir, on ? 530 : 680, 130)).join(''))}</div><p style="font-size:32px">${esc(m.period)}</p>` + credit(l, on, 20), T.safe.post, 16));
  } },
  // ستوري 1: نجوم الفريقين هذا الموسم
  'story-stars': { size: [1080, 1920], needs: 'stars', html(m, dir) {
    const l = m.teams.flatMap(t => t.stars), on = hasAll(l, dir);
    const mini = (p, bg) => `<div style="min-width:0;border-radius:22px;overflow:hidden;background:${bg};color:${C.ink};text-align:center">${on ? img(p, dir, 330) : `<div style="padding-top:48px;${display};font-size:190px;line-height:1.1" dir="ltr">${esc(p.stat.value)}</div>`}<div style="padding:16px 8px 24px"><div style="${display};font-size:38px">${esc(p.name)}</div><b style="font-size:30px">${on ? `${esc(p.stat.value)} ` : ''}${esc(p.stat.label)}</b></div></div>`;
    return page(1080, 1920, wrap(`<h1 style="font-size:92px">${esc(m.starsTitle)}</h1>` + m.teams.map((t, i) => `<p style="font-size:46px;font-weight:700;margin-top:${i ? 40 : 24}px">${esc(t.name)}</p>${grid(t.stars.map(p => mini(p, SIDE[i])).join(''))}`).join('') + `<p style="font-size:32px">${esc(m.period)}</p>` + credit(l, on), T.safe.story, 16));
  } },
  // ستوري 2: تصويت
  'story-vote': { size: [1080, 1920], needs: 'points', html: m => page(1080, 1920, wrap(when(m, 40) + `<h1 style="font-size:110px">${esc(m.voteTitle)}</h1><div style="margin-top:48px">${grid(m.teams.map((t, i) => `<div style="background:${SIDE[i]};color:${C.ink};border-radius:36px;padding:72px 24px;text-align:center"><div style="${display};font-size:78px">${esc(t.name)}</div><div style="${display};font-size:150px;line-height:1.3">${esc(t.points)}</div><b style="font-size:36px">نقطة${m.teams.every(x => x.rank != null) ? `، المركز ${esc(t.rank)}` : ''}</b></div>`).join(''))}</div><p style="margin-top:64px;border:3px dashed ${C.lilac};border-radius:24px;padding:40px;text-align:center;font-size:40px;color:${C.lilac}">ضع ملصق التصويت هنا</p>`, T.safe.story)) },
  // ستوري 3: النتيجة. لا تنتج إلا بعد كتابة النتيجة المؤكدة.
  'story-result': { size: [1080, 1920], needs: 'score', html: m => page(1080, 1920, wrap(head('نهاية المباراة', m.badge, 44) + `<div style="margin-top:48px">${grid(m.teams.map((t, i) => `<div style="text-align:center"><div style="${display};font-size:76px;margin-bottom:24px">${esc(t.name)}</div>${tile(t.score, 400, SIDE[i])}</div>`).join(''))}</div><h1 style="font-size:64px;line-height:1.45;margin-top:48px">${esc(m.resultLine)}</h1>${m.resultFact ? `<div style="display:flex;align-items:center;gap:32px;background:${C.ink2};border-radius:32px;padding:24px 32px;margin-top:16px"><span style="${display};font-size:150px;line-height:1.2;color:${C.pink}">${esc(m.resultFact.value)}</span><span><p style="font-size:36px;font-weight:700;color:${C.lilac}">رقم المباراة</p><p style="font-size:46px;font-weight:700">${esc(m.resultFact.label)}</p></span></div>` : ''}`, T.safe.story)) },
  // النتيجة: إنستغرام، وهي أول صورة في مجموعة الجواب
  'result-post': { size: [1080, 1350], needs: 'resultFact', html: m => page(1080, 1350, wrap(head('نهاية المباراة', m.badge, 40) + `<h1 style="font-size:80px;line-height:1.45">${esc(m.resultLine)}</h1><div style="margin:auto 0">${scores(m.teams.map(t => t.name), m.teams.map(t => t.score), 340, 64)}</div><div style="display:flex;align-items:center;gap:32px"><span style="${display};font-size:150px;line-height:1.2;color:${C.pink}">${esc(m.resultFact.value)}</span><span><p style="font-size:36px;font-weight:700;color:${C.lilac}">رقم المباراة</p><p style="font-size:48px;font-weight:700">${esc(m.resultFact.label)}</p></span></div>`, T.safe.post)) },
  // جواب سؤالي ما قبل المباراة. إنستغرام: الصور 2 و3 و4 بعد result-post
  'answer-post-2': answer(0),
  'answer-post-3': answer(1),
  'answer-post-4': { size: [1080, 1350], needs: 'answer', html: m => page(1080, 1350, wrap(head('دوري روشن', m.badge, 40) + `<h1 style="font-size:92px;line-height:1.45">النقاط بعد المباراة</h1><div style="margin:auto 0">${scores(m.teams.map(t => t.name), m.teams.map(t => t.pointsAfter), 290, 64)}<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;text-align:center;font-size:42px;font-weight:700;margin-top:16px">${m.teams.map(t => `<span>${esc(t.pointsNote)}</span>`).join('')}</div></div><p style="font-size:46px;font-weight:700;color:${C.pink}">${esc(m.closing)}</p>`, T.safe.post)) },
  'answer-x': { size: [1600, 900], needs: 'answer', html: m => page(1600, 900, wrap(head('نيوم والأهلي بعد المباراة', m.badge) + `<div style="margin:auto 0">${grid(m.answer.map((a, i) => `<div style="min-width:0"><p style="font-size:38px;font-weight:700;color:${SIDE[i]}">${esc(a.question)}</p><h1 style="font-size:56px;line-height:1.5;min-height:3em;margin-bottom:24px">${esc(a.title)}</h1>${a.scorers.length ? scorers(a.scorers, SIDE[i], a.scorers.length > 3 ? 34 : 44) : tile(0, 200, SIDE[i])}</div>`).join(''), 64)}</div>`, T.safe.x)) },
  // غياب مؤثر: X وإنستغرام. لا تذكر سبب غياب شخصي أو صحي غير معلن من النادي.
  'absence-x': { size: [1600, 900], needs: 'absence', html(m, dir) {
    const a = m.absence, on = hasAll([a], dir), n = on ? 184 : 208;
    return page(1600, 900, `<div style="height:100%;padding:${T.safe.x};display:grid;grid-template-columns:${on ? 'minmax(0,1fr) 480px' : 'minmax(0,1fr)'};gap:64px"><div style="display:flex;flex-direction:column;justify-content:center;gap:24px"><p style="font-size:36px;font-weight:700;color:${C.lilac}">${esc(a.kicker)}</p><h1 style="font-size:${on ? 66 : 84}px">${esc(a.title)}</h1><div style="display:flex;align-items:center;gap:32px;margin-top:16px">${tile(a.part, n, C.pink)}<b style="font-size:50px">من</b>${tile(a.total, n, C.lilac)}</div><b style="font-size:44px">${esc(a.unit)}</b><p style="font-size:46px;font-weight:700;line-height:1.35">${esc(a.context)}</p><p style="font-size:28px;color:${C.lilac}">${esc(m.period)}${on ? `. الصورة: ${esc(a.photo.credit)}` : ''}</p></div>${on ? `<div style="border-radius:28px;overflow:hidden">${img(a, dir, 780)}</div>` : ''}</div>`);
  } },
  'absence-post': { size: [1080, 1350], needs: 'absence', html(m, dir) {
    const a = m.absence, on = hasAll([a], dir), n = on ? 170 : 290;
    const two = on ? `<div style="display:flex;align-items:center;gap:32px">${tile(a.part, n, C.pink)}<b style="font-size:46px">من</b>${tile(a.total, n, C.lilac)}</div>`
      : `<div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:24px;margin:48px 0 24px">${tile(a.part, n, C.pink, 'padding:0')}<b style="font-size:46px">من</b>${tile(a.total, n, C.lilac, 'padding:0')}</div>`;
    return page(1080, 1350, wrap(`<p style="font-size:36px;font-weight:700;color:${C.lilac}">${esc(a.kicker)}</p><h1 style="font-size:${on ? 66 : 84}px">${esc(a.title)}</h1>${on ? `<div style="border-radius:28px;overflow:hidden">${img(a, dir, 470)}</div>` : ''}${two}<b style="font-size:46px">${esc(a.unit)}</b><p style="font-size:48px;font-weight:700">${esc(a.context)}</p><p style="font-size:28px;color:${C.lilac};margin-top:auto">${esc(m.period)}${on ? `. الصورة: ${esc(a.photo.credit)}` : ''}</p>`, T.safe.post));
  } },
  // أعلى التقييمات بعد المباراة. شروط Sofascore: شعاره قرب التقييم، ورابطه في نص المنشور، وألوانه كما هي، ومنزلة عشرية واحدة.
  'ratings-post': { size: [1080, 1350], needs: 'ratings', html: (m, dir) => page(1080, 1350, wrap(ratings(m, dir, 58, 92, 32, 24), T.safe.post)) },
  'ratings-x': { size: [1600, 900], needs: 'ratings', html: (m, dir) => page(1600, 900, wrap(ratings(m, dir, 44, 64, 8, 16), T.safe.x, 8)) }
};
module.exports.page = page;
Object.defineProperty(module.exports, 'page', { enumerable: false });
