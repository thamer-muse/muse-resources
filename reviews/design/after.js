// الاستخدام: node after.js after/<ملف>.json [مجلد الإخراج]
// تكتب النتيجة والهدافين ورقم المباراة فقط، وتخرج صور المنصات والفيديو والنصوص حسب النتيجة.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const file = process.argv[2];
if (!file) { console.error('اكتب مسار ملف ما بعد المباراة'); process.exit(1); }
const m = JSON.parse(fs.readFileSync(file, 'utf8'));
const out = path.resolve(process.argv[3] || path.join('out', m.id));
const [neom, ahli] = m.teams;
const total = t => t.scorers.reduce((n, s) => n + s.goals, 0);

// لا يخرج شيء من بيانات ناقصة
const errors = [];
for (const t of m.teams) {
  if (!Number.isInteger(t.score)) errors.push(`اكتب عدد أهداف ${t.name}`);
  else if (total(t) !== t.score) errors.push(`مجموع هدافي ${t.name} هو ${total(t)}، والنتيجة ${t.score}`);
}
if (m.fact.value == null || !m.fact.label) errors.push('اكتب رقم المباراة ووصفه في fact');
if (m.toneyAbsent !== true) errors.push('تأكد أن توني لم يلعب، ثم اكتب toneyAbsent: true. إذا لعب فلا تستخدم هذه القوالب');
if (!m.badge && new Set(m.sources).size < 2) errors.push('اكتب رابطي مصدرين مختلفين في sources');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const goals = n => n === 1 ? 'هدفًا واحدًا' : n === 2 ? 'هدفين' : n <= 10 ? `${n} أهداف` : `${n} هدفًا`;
const onlyOwn = t => t.score > 0 && t.scorers.every(s => s.own);
// أكثر من 4 هدافين: الأكثر تسجيلًا أولًا، والبقية في صف واحد
const list = t => {
  const l = t.scorers.map(s => ({ name: s.own ? 'هدف عكسي' : s.name, goals: s.goals })).sort((a, b) => b.goals - a.goals);
  return l.length <= 4 ? l : [...l.slice(0, 3), { name: 'لاعبون آخرون', goals: l.slice(3).reduce((n, s) => n + s.goals, 0) }];
};
const names = t => list(t).map(s => s.goals > 1 ? `${s.name} (${s.goals})` : s.name).join('، ');
const points = (a, b) => a.score > b.score ? 3 : a.score === b.score ? 1 : 0;

const resultLine = neom.score > ahli.score ? 'نيوم يفوز على الأهلي لأول مرة في الدوري'
  : neom.score < ahli.score ? 'الأهلي يفوز على نيوم في تبوك'
  : neom.score === 0 ? 'تعادل نيوم والأهلي بلا أهداف' : 'أول تعادل بين نيوم والأهلي في الدوري';
const closing = 'من كان الأفضل في المباراة؟';
const answer = [
  { question: 'هل سجل نيوم في الأهلي؟', goals: neom.score, scorers: list(neom),
    title: neom.score === 0 ? 'لا، للمباراة الثالثة في الدوري' : onlyOwn(neom) ? 'نعم، بهدف عكسي لأول مرة في الدوري' : 'نعم، ولأول مرة في الدوري',
    note: neom.score === 0 ? '3 مباريات أمام الأهلي دون هدف' : 'لم يسجل في أول مباراتين أمام الأهلي' },
  { question: 'من سجل للأهلي دون توني؟', goals: ahli.score, scorers: list(ahli),
    title: ahli.score === 0 ? 'لا أحد، لم يسجل الأهلي' : onlyOwn(ahli) ? 'لا أحد، والهدف عكسي' : `الأهلي سجل ${goals(ahli.score)}`,
    note: 'توني سجل في المباراتين السابقتين أمام نيوم' }
];
if (onlyOwn(neom) && neom.score > 1) answer[0].title = 'نعم، بأهداف عكسية لأول مرة في الدوري';
if (onlyOwn(ahli) && ahli.score > 1) answer[1].title = 'لا أحد، والأهداف عكسية';

const teams = m.teams.map((t, i) => ({ ...t, pointsAfter: t.pointsBefore + points(t, m.teams[1 - i]), pointsNote: `كان ${t.pointsBefore}` }));
const logo = m.ratings?.logo && path.resolve(path.dirname(file), m.ratings.logo);
const match = { id: m.id, badge: m.badge, teams, resultLine, resultFact: m.fact, answer, closing };
if (m.ratings?.players?.length) match.ratings = { kicker: 'نيوم والأهلي', title: 'أعلى 3 تقييمات', logo, players: m.ratings.players };

const side = (t, value, from, note) => ({ name: t.name, value, from, note });
const scene = (a, i, seconds) => a.scorers.length
  ? { type: 'rows', seconds, kicker: a.question, title: a.title, rows: a.scorers.map(s => ({ label: s.name, value: s.goals })) }
  : { type: 'number', seconds, side: i, kicker: a.question, title: a.title, value: 0 };
const reel = { id: 'answer-reel', badge: m.badge, scenes: [
  { type: 'versus', seconds: 2.8, kicker: 'نهاية المباراة', title: resultLine, sides: teams.map(t => side(t, t.score, 0)) },
  scene(answer[0], 0, 2.8), scene(answer[1], 1, 3),
  { type: 'versus', seconds: 2.4, title: 'النقاط بعد المباراة', sides: teams.map(t => side(t, t.pointsAfter, t.pointsBefore, t.pointsNote)) },
  { type: 'question', seconds: 2.2, theme: 'pink', title: closing, note: 'اكتب اسمه في التعليقات' }
] };

const score = `نيوم ${neom.score}، الأهلي ${ahli.score}`;
const neomText = neom.score === 0 ? 'هل سجل نيوم؟ لا، للمباراة الثالثة أمام الأهلي في الدوري.' : `هل سجل نيوم؟ نعم، لأول مرة أمام الأهلي في الدوري: ${names(neom)}.`;
const ahliText = ahli.score === 0 ? 'من سجل للأهلي دون توني؟ لا أحد.' : `من سجل للأهلي دون توني؟ ${names(ahli)}.`;
const pointsText = `النقاط الآن: نيوم ${teams[0].pointsAfter}، الأهلي ${teams[1].pointsAfter}.`;
const texts = `# نصوص ما بعد المباراة${m.badge ? `\n\n**${m.badge}**` : ''}

## 1. خلال ساعة من النهاية

**X**، مع \`result-x.png\`:

> نهاية المباراة: ${score}.
>
> رقم المباراة: ${m.fact.value} ${m.fact.label}.
>
> هل تعكس النتيجة ما شاهدته؟

**ستوري إنستغرام:** \`story-result.png\`، ومعها ملصق سؤال: "${closing}"

## 2. الليلة نفسها

**X**، مع \`answer-x.png\`:

> سألنا قبل المباراة سؤالين، وهذا جوابهما.
>
> ${neomText}
>
> ${ahliText}

**إنستغرام**، 4 صور بالترتيب: \`result-post.png\` ثم \`answer-post-2.png\` و\`answer-post-3.png\` و\`answer-post-4.png\`:

> ${score}. ${pointsText}
>
> ${closing}

**تيك توك**، مع \`answer-reel.mp4\`:

> ${score}. ${closing}

## 3. السبت ظهرًا

${match.ratings ? `**X**، مع \`ratings-x.png\`:

> أعلى 3 تقييمات في مباراة نيوم والأهلي:
${m.ratings.players.map(p => `> ${p.name}: ${p.rating.toFixed(1)}`).join('\n')}
>
> التقييمات من https://www.sofascore.com

**إنستغرام**، مع \`ratings-post.png\`: النص نفسه. الرابط لا يفتح من وصف إنستغرام، فضعه في رابط الحساب أو ملصق رابط في الستوري.` : 'أضف التقييمات والشعار الرسمي في ملف البيانات، ثم شغل الأمر مرة ثانية.'}

## لمن يسأل عن المصدر

${m.sources.length ? m.sources.map(s => `- ${s}`).join('\n') : 'اكتب رابطي المصدرين في ملف البيانات.'}
`;

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'match.json'), JSON.stringify(match, null, 2));
fs.writeFileSync(path.join(out, 'reel.json'), JSON.stringify(reel, null, 2));
const run = (...a) => new Promise(ok => spawn('node', a, { cwd: __dirname, stdio: ['ignore', 'ignore', 'inherit'] }).on('close', ok));
Promise.all([run('render.js', path.join(out, 'match.json'), out), run('reel.js', path.join(out, 'reel.json'), out)]).then(codes => {
  if (codes.some(Boolean)) { console.error('فشل الإنتاج، ولا تنشر الملفات الناتجة'); process.exit(1); }
  fs.writeFileSync(path.join(out, 'texts.md'), texts);
  console.log('تم', m.id, score);
});
