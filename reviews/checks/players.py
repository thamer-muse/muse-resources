"""أبرز لاعبي فريق أو مباراة من ملفات PitchAPI المحفوظة خارج المستودع.
كل مباراة لها ملفان: ID_players.json وID_shots.json، ومعها matches.json.
  python3 reviews/checks/players.py مجلد team "Al Ittihad"     أبرز لاعبي الفريق هذا الموسم
  python3 reviews/checks/players.py مجلد match ID              أبرز لاعبي المباراة
  python3 reviews/checks/players.py مجلد league                متصدرو الدوري
xG محسوب من مجموع التسديدات دون تقريب، ويقارن بالرقم المجموع من صفحات اللاعبين.
"""
import collections, json, sys
from pathlib import Path

root, mode, arg = Path(sys.argv[1]), sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else '')
KEYS = ['goals', 'assists', 'expected_goals', 'total_shots', 'ShotsOnTarget', 'chances_created',
        'dribbles_succeeded', 'matchstats.headers.tackles', 'defensive_actions', 'recoveries',
        'saves', 'goals_prevented', 'minutes_played']
load = lambda p: json.loads((root / p).read_text())['data']
done = [m for m in load('matches.json')['matches'] if m['status'] == 'finished']
if mode == 'match':
    done = [m for m in done if m['id'] == arg]
    if not done:
        sys.exit('لا توجد مباراة منتهية بهذا الرقم')
teams, names, box, shot_xg = {}, {}, collections.defaultdict(collections.Counter), collections.Counter()
for m in done:
    for side in ('home_team', 'away_team'):
        teams[m[side]['id']] = m[side]['name']
    for p in load(f"{m['id']}_players.json"):
        key = (p['team_id'], p['player']['id'])
        names[key], seen = p['player']['name'], set()
        for group in p['stats']:
            for s in group['stats'].values():
                value = s['stat'].get('value')
                if s['key'] in KEYS and s['key'] not in seen and isinstance(value, (int, float)):
                    seen.add(s['key'])
                    box[key][s['key']] += value
        box[key]['played'] += 1 if 'minutes_played' in seen else 0
    for period in load(f"{m['id']}_shots.json")['periods']:
        for s in period['shots']:
            if period['period'] != 'PenaltyShootout':
                shot_xg[(s['team_id'], s['player']['id'])] += s['expected_goals'] or 0
rows = [k for k in box if mode != 'team' or teams[k[0]] == arg]
if not rows:
    sys.exit('اسم غير معروف. الأسماء: ' + '، '.join(sorted(teams.values())))
print(len(done), 'مباراة، آخرها', max(m['date'] for m in done))
for key in KEYS:
    best = sorted(rows, key=lambda k: -box[k][key])[:5]
    print(f'\n{key}')
    for k in best:
        extra = f" (من التسديدات {shot_xg[k]:.2f})" if key == 'expected_goals' else ''
        print(f"  {names[k]} [{teams[k[0]]}] {round(box[k][key], 2)}{extra}، لعب {box[k]['played']}")
