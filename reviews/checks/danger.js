#!/usr/bin/env node
// من أين تأتي خطورة الفريق؟ يجمع تسديدات PitchAPI حسب مكانها في الملعب ونوع اللعبة.
// node danger.js <folder> <team_id> [--left=high|low] [--without=<رقم اللاعب أو اسمه كما في الملف>]
// المجلد: ملف json واحد لكل مباراة، كما رجع من /v1/matches/{id}/shots دون تعديل.
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const without = (args.find(a => a.startsWith('--without=')) || '').slice(10);
const [dir, team, flag = ''] = args.filter(a => !a.startsWith('--without='));
if (!dir || !team) { console.error('node danger.js <folder> <team_id> [--left=high|low]'); process.exit(2); }
const left = (flag.match(/^--left=(high|low)$/) || [])[1];
if (flag && !left) { console.error('--left=high أو --left=low فقط'); process.exit(2); }
const files = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();
if (!files.length) { console.error('لا توجد ملفات json'); process.exit(2); }

const shots = [], warn = [];
const collect = (o, out) => {
  if (Array.isArray(o)) o.forEach(v => collect(v, out));
  else if (o && typeof o === 'object') {
    if ('x' in o && 'y' in o && 'team_id' in o) out.push(o);
    else Object.values(o).forEach(v => collect(v, out));
  }
};
const seen = new Set();
for (const f of files) {
  const out = []; collect(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), out);
  const key = JSON.stringify(out);
  if (out.length && seen.has(key)) { console.error(`مرفوض: ${f} مكرر`); process.exit(1); }
  seen.add(key);
  const teams = new Set(out.map(s => String(s.team_id)));
  if (!out.length) warn.push(`${f}: لا توجد تسديدات، لم تحسب المباراة`);
  else if (!teams.has(team)) warn.push(`${f}: الفريق غير موجود فيها`);
  shots.push(...out.map(s => ({ ...s, f })));
}
const used = new Set(shots.filter(s => String(s.team_id) === team).map(s => s.f));
const bad = shots.filter(s => typeof s.x !== 'number' || typeof s.y !== 'number' || s.x < 0 || s.x > 105 || s.y < 0 || s.y > 68);
if (bad.length) { console.error(`مرفوض: ${bad.length} تسديدة إحداثياتها خارج الملعب`); process.exit(1); }

const side = y => { const hi = y > 34; return left ? ((left === 'high') === hi ? 'يسار' : 'يمين') : (hi ? 'جهة y الأعلى' : 'جهة y الأقل'); };
// أمام المرمى: عرض منطقة الستة ياردات 18.32م حول y=34
const zone = s => { const c = Math.abs(s.y - 34) <= 9.16; const box = s.x >= 88.5 && Math.abs(s.y - 34) <= 20.16;
  return box ? (c ? 'داخل المنطقة، أمام المرمى' : `داخل المنطقة، ${side(s.y)}`) : 'خارج المنطقة'; };
const kinds = { RegularPlay: 'لعب مفتوح', IndividualPlay: 'لعب مفتوح', FastBreak: 'هجمة مرتدة', FromCorner: 'ركنية', SetPiece: 'كرة ثابتة أخرى', FreeKick: 'كرة ثابتة أخرى', ThrowInSetPiece: 'كرة ثابتة أخرى' };

const report = (title, list) => {
  const own = list.filter(s => s.is_own_goal), pen = list.filter(s => !s.is_own_goal && s.situation === 'Penalty');
  const l = list.filter(s => !s.is_own_goal && s.situation !== 'Penalty');
  const xg = a => a.reduce((t, s) => t + (s.expected_goals || 0), 0), goals = a => a.filter(s => s.event_type === 'Goal').length;
  const noXg = l.filter(s => typeof s.expected_goals !== 'number').length;
  console.log(`\n### ${title}\n\n${l.length} تسديدة دون ركلات الجزاء، في ${used.size} مباراة. ركلات الجزاء: ${pen.length}، أهدافها ${goals(pen)}. أهداف عكسية: ${own.length}.`);
  if (noXg) console.log(`تنبيه: ${noXg} تسديدة دون أهداف متوقعة.`);
  for (const [name, fn] of [['المكان', zone], ['نوع اللعبة', s => kinds[s.situation] || `غير معروف (${s.situation})`]]) {
    const g = {}; l.forEach(s => (g[fn(s)] ??= []).push(s));
    console.log(`\n| ${name} | تسديدات | نسبتها | أهداف | أهداف متوقعة | نسبتها |\n|---|---|---|---|---|---|`);
    Object.entries(g).sort((a, b) => xg(b[1]) - xg(a[1])).forEach(([k, a]) =>
      console.log(`| ${k} | ${a.length} | ${Math.round(a.length / l.length * 100)}% | ${goals(a)} | ${xg(a).toFixed(1)} | ${Math.round(xg(a) / (xg(l) || 1) * 100)}% |`));
  }
};
console.log(`ملفات: ${files.length}، مباريات فيها الفريق: ${used.size}`);
warn.forEach(w => console.log('تنبيه:', w));
if (!used.size) process.exit(1);
if (!left) console.log('تنبيه: لم تحدد اليمين واليسار. لا تنشر جهة قبل التأكد منها.');
const isOut = s => { const p = s.player; const ids = p && typeof p === 'object' ? Object.values(p) : [p]; return ids.some(v => String(v) === without); };
const removed = without ? shots.filter(s => used.has(s.f) && isOut(s)).length : 0;
if (without && !removed) { console.error(`مرفوض: لم أجد تسديدات للاعب ${without}`); process.exit(1); }
if (without) console.log(`دون ${without}: حذفت ${removed} تسديدة`);
const inMatch = shots.filter(s => used.has(s.f) && !(without && isOut(s)));
report('خطورة الفريق', inMatch.filter(s => String(s.team_id) === team));
report("الخطورة عليه (اليمين واليسار من جهة الخصم المهاجم)", inMatch.filter(s => String(s.team_id) !== team));
