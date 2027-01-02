"""إحصائيات الفرق كاملة من ملفات PitchAPI المحفوظة (انظر players.py).
  python3 reviews/checks/teams.py مجلد rank                       ترتيب تحويل التسديدات إلى أهداف
  python3 reviews/checks/teams.py مجلد vs "Al Kholood" "Al Ittihad"  مقارنة فريقين
  python3 reviews/checks/teams.py مجلد match ID                   إحصائيات مباراة كاملة
  python3 reviews/checks/teams.py مجلد json "Al Kholood" "Al Ittihad"  أرقام الصور للفريقين
التحويل دون ركلات الجزاء ودون الأهداف العكسية: أهدافه من اللعب ÷ تسديداته من اللعب. ركلات الجزاء تغير الترتيب، فتعرض في عمود وحدها.
"""
import collections, json, sys
from pathlib import Path

root, mode, args = Path(sys.argv[1]), sys.argv[2], sys.argv[3:]
load = lambda p: json.loads((root / p).read_text())['data']
done = [m for m in load('matches.json')['matches'] if m['status'] == 'finished']
if mode == 'match':
    done = [m for m in done if m['id'] == args[0]] or sys.exit('لا توجد مباراة منتهية بهذا الرقم')
WAYS = {'Penalty': 'ركلة جزاء', 'FromCorner': 'ركنية', 'SetPiece': 'كرة ثابتة', 'FreeKick': 'كرة ثابتة',
        'ThrowInSetPiece': 'كرة ثابتة'}
form = collections.defaultdict(list)
done.sort(key=lambda m: m['time_utc'])
own, against = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter)

def parts(text):
    """'302 (77%)' تعطي 302 و77."""
    bits = str(text if text is not None else 0).replace('(', '').replace('%)', '').split()
    return [float(b) for b in bits]

for m in done:
    items = {}
    for p in load(f"{m['id']}_stats.json")['periods']:
        if p['period'] == 'All':
            for g in p['groups']:
                for i in g['items']:
                    items.setdefault(i['key'], (i['home'], i['away']))
    sides = ('home', 'away')
    for a, side in enumerate(sides):
        t, o = m[f'{side}_team']['name'], sides[1 - a]
        own[t].update(n=1, gf=m[f'score_{side}'], ga=m[f'score_{o}'], clean=int(m[f'score_{o}'] == 0))
        for key, v in items.items():
            mine = parts(v[a])
            own[t][key] += mine[0]
            if len(mine) > 1 and mine[1]:
                own[t][key + '_tries'] += round(mine[0] * 100 / mine[1])
            against[t][key] += parts(v[1 - a])[0]
        gf, ga = m[f'score_{side}'], m[f'score_{o}']
        points = 3 if gf > ga else 1 if gf == ga else 0
        own[t].update({f'points_{side}': points, f'n_{side}': 1})
        form[t].append('فوز' if gf > ga else 'تعادل' if gf == ga else 'خسارة')
    ids = {m[f'{s}_team']['id']: m[f'{s}_team']['name'] for s in sides}
    for p in load(f"{m['id']}_shots.json")['periods']:
        for s in p['shots']:
            goal = s['event_type'] == 'Goal' and not s.get('is_own_goal')
            box = own[ids[s['team_id']]]
            if s['situation'] == 'Penalty':
                box.update(pens=1, pen_goals=int(goal))
            else:
                box.update(scored=int(goal))
            if goal:
                other = next(name for name in ids.values() if name != ids[s['team_id']])
                half = 'h1' if p['period'] == 'FirstHalf' else 'h2'
                box.update({'by_' + WAYS.get(s['situation'], 'لعب مفتوح'): 1, half: 1,
                            'late': int(s['minute'] >= 76), 'heads': int(s['shot_type'] == 'Header')})
                against[other].update({half: 1, 'late': int(s['minute'] >= 76)})

def line(t):
    c, v = own[t], against[t]
    tries = c['total_shots'] - c['pens']
    n, pct = c['n'], lambda a, b: f'{100 * a / b:.1f}%' if b else '-'
    return {
        'مباريات': n, 'أهداف': c['gf'], 'استقبل': c['ga'], 'شباك نظيفة': c['clean'],
        'xG': round(c['expected_goals'] + 1e-6, 1), 'xG عليه': round(v['expected_goals'] + 1e-6, 1),
        'تسديدات': int(c['total_shots']), 'على المرمى': int(c['ShotsOnTarget']),
        'تحويل التسديدات': pct(c['scored'], tries), 'أهداف دون الجزاء': c['scored'], 'تسديدات دون الجزاء': int(tries),
        'ركلات جزاء': f"{c['pen_goals']} من {c['pens']}",
        'فرص كبيرة': int(c['big_chance']), 'فرص كبيرة ضائعة': int(c['big_chance_missed_title']),
        'تحويل الفرص الكبيرة': pct(c['big_chance'] - c['big_chance_missed_title'] - c['pen_goals'], c['big_chance'] - c['pens']),
        'استحواذ': f"{c['BallPossesion'] / n:.0f}%", 'تمريرات صحيحة': pct(c['accurate_passes'], c['passes']),
        'لمسات في منطقة الخصم': int(c['touches_opp_box']), 'ركنيات': int(c['corners']),
        'مراوغات ناجحة': int(c['dribbles_succeeded']), 'التحامات رابحة': int(c['duel_won']),
        'افتكاك': int(c['matchstats.headers.tackles']), 'اعتراض': int(c['interceptions']),
        'إبعاد': int(c['clearances']), 'تصديات': int(c['keeper_saves']),
        'تسديدات عليه': int(v['total_shots']), 'أخطاء': int(c['fouls']),
        'صفراء': int(c['yellow_cards']), 'حمراء': int(c['red_cards'])}

print(len(done), 'مباراة، آخرها', max(m['date'] for m in done), file=sys.stderr if mode == 'json' else sys.stdout)
if mode == 'json':
    print(json.dumps({t: {**line(t), **{k[3:]: v for k, v in own[t].items() if k.startswith('by_')},
        'سجل في الشوط الأول': own[t]['h1'], 'سجل في الشوط الثاني': own[t]['h2'], 'سجل من الدقيقة 76': own[t]['late'],
        'أهداف بالرأس': own[t]['heads'], 'استقبل في الشوط الثاني، دون العكسية': against[t]['h2'],
        'استقبل من الدقيقة 76، دون العكسية': against[t]['late'],
        'مستضيفًا': [own[t]['points_home'], own[t]['n_home']], 'ضيفًا': [own[t]['points_away'], own[t]['n_away']],
        'آخر 5، الأقدم أولًا': form[t][-5:]} for t in args}, ensure_ascii=False, indent=1))
elif mode == 'rank':
    for i, t in enumerate(sorted(own, key=lambda t: -own[t]['scored'] / (own[t]['total_shots'] - own[t]['pens'])), 1):
        r = line(t)
        print(i, t, r['تحويل التسديدات'], f"({r['أهداف دون الجزاء']} من {r['تسديدات دون الجزاء']})، ركلات الجزاء {r['ركلات جزاء']}، الفرص الكبيرة {r['تحويل الفرص الكبيرة']}، مباريات {r['مباريات']}")
else:
    pair = args if mode == 'vs' else list(own)
    if any(t not in own for t in pair):
        sys.exit('اسم غير معروف. الأسماء: ' + '، '.join(sorted(own)))
    a, b = map(line, pair)
    print('البند |', ' | '.join(pair))
    for k in a:
        print(k, '|', a[k], '|', b[k])
