"""يسحب أرقام الموسم من PitchAPI ويطبع مجموع كل فريق: كله، ثم أمام الخمسة الأوائل.
المفتاح لا يكتب هنا ولا في المستودع. ضعه في ملف خارج المستودع بهذا السطر:
  header = "X-API-KEY: ..."
ثم: python3 reviews/checks/pitchapi.py /tmp/ملف-المفتاح hilal,nassr,qadsiah,ahli,ittihad
"""
import collections, json, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

conf, top = sys.argv[1], set(sys.argv[2].split(','))
KEYS = {'total_shots': 'shots', 'ShotsOnTarget': 'on', 'expected_goals': 'xg', 'big_chance': 'big'}

def get(path):
    for _ in range(3):
        out = subprocess.run(['curl', '-s', '-K', conf, 'https://api.pitchapi.dev/v1/' + path],
                             capture_output=True, text=True).stdout
        try:
            d = json.loads(out)
            if 'data' in d:
                return d['data']
        except ValueError:
            pass
        time.sleep(3)
    sys.exit('لم يرد: ' + path)

def name(t):
    return re.sub(r'[^a-z]', '', re.sub(r'^al[ -]|\bfc\b|\bsc\b', '', t.lower()))

def stats(match):
    got = {}
    for p in get(f"matches/{match['id']}/stats")['periods']:
        if p['period'] == 'All':
            for g in p['groups']:
                for i in g['items']:
                    if i['key'] in KEYS:
                        got[KEYS[i['key']]] = [float(str(i[s] or 0).split()[0]) for s in ('home', 'away')]
    return match, got

done = [m for m in get('leagues/l_0Lpz1f/matches')['matches'] if m['status'] == 'finished']
with ThreadPoolExecutor(5) as pool:
    rows = list(pool.map(stats, done))
total, big5 = collections.defaultdict(collections.Counter), collections.defaultdict(collections.Counter)
for m, s in rows:
    names, goals = (name(m['home_team']['name']), name(m['away_team']['name'])), (m['score_home'], m['score_away'])
    for i in (0, 1):
        for box in [total] + ([big5] if names[1 - i] in top else []):
            box[names[i]].update({'n': 1, 'goals': goals[i], **{k: v[i] for k, v in s.items()}})
unknown = top - set(total)
if unknown:
    sys.exit('اسم غير معروف: ' + ','.join(unknown))
for title, box in (('الموسم', total), ('أمام الخمسة الأوائل', big5)):
    print(f'\n{title} ({len(done)} مباراة في الملف)')
    for t, c in sorted(box.items(), key=lambda x: -x[1]['shots']):
        print(f"{t:10} مباريات {c['n']:2} أهداف {c['goals']:2} تسديدات {c['shots']:.0f} على المرمى {c['on']:.0f} فرص كبيرة {c['big']:.0f} xG {c['xg']:.1f}")
