# Lesson 9 "Code with an AI partner" + Sivi Mission Day: tasks built and every expected output computed by running sivi.py.
# AI attempts: the first answers of a fresh AI session (Claude, Anthropic) given only Sivi's command list and the spec, 29-12-2026,
# kept word for word. Planted bugs are marked PLANTED in the task title and in the code.
import json, random, sys
sys.path.insert(0, '/home/claude/caps-revealed-labs/lib/sivi')
import sivi
AI_COURIER = open('/home/claude/sivi_build/l09/ai_courier.py').read()
AI_SEARCH = open('/home/claude/sivi_build/l09/ai_search.py').read()
SPEC_C = "# Spec: Sivi starts at the west end of a straight corridor, facing east. Some squares hold parcels\n# (a square may hold more than one; some corridors have none). Pick up every parcel, drive to the\n# east end, put all the parcels down there, and print how many parcels Sivi delivered.\n# The AI's first answer, word for word:\n"
SPEC_S = "# Spec: a rectangular room, no inside walls; Sivi starts in the south-west corner facing east.\n# Exactly one parcel is somewhere in the room (maybe on the start square). Find it, stop on it,\n# print 'Found it'. The room can be one square wide or one square long.\n# The AI's first answer, word for word:\n"
FIX3 = AI_COURIER.replace("while bag_has_markers():\n    put_marker()\n\nprint(delivered)", "delivered = 0\nwhile bag_has_markers():\n    put_marker()\n    delivered += 1\n\nprint(delivered)")
BUG4 = """# PLANTED BUG: we changed the AI's program on purpose. Find the mistake.
delivered = 0

while front_is_clear():
    while markers_present():
        pick_marker()
        delivered += 1
    move()

while bag_has_markers():
    put_marker()

print(delivered)
"""
BUG5 = """# PLANTED BUG: a command that does not exist. AIs sometimes invent one.
delivered = 0

while True:
    delivered += pick_all()      # pick up every parcel here, and say how many
    if front_is_clear():
        move()
    else:
        break

while bag_has_markers():
    put_marker()

print(delivered)
"""
FIX5 = """def pick_all():
    n = 0
    while markers_present():
        pick_marker()
        n += 1
    return n

""" + BUG5.split('\n', 1)[1]
C = lambda cols, m, bag=0: {'cols': cols, 'rows': 1, 'sivi': [1, 1, 'east'], 'bag': bag, 'markers': m}
def R(c, r, m): return {'cols': c, 'rows': r, 'sivi': [1, 1, 'east'], 'markers': {m: 1}, 'goal': {'sivi_at': [int(v) for v in m.split(',')]}}
ROOMS = [R(5, 4, '3,3'), R(1, 4, '1,4'), R(5, 1, '5,1'), R(4, 3, '1,1'), R(6, 2, '1,2')]

# ---- Mission Day roads ----
TR_ = """def turn_right():
    turn_left()
    turn_left()
    turn_left()

def score(w, p):
    return sum([wi * pi for wi, pi in zip(w, p)])

def train(examples, passes):
    w = [0] * 36
    for rnd in range(passes):
        for p, label in examples:
            if label == 'left':
                target = 1
            else:
                target = -1
            if score(w, p) > 0:
                guess = 1
            else:
                guess = -1
            if guess != target:
                w = [wi + target * pi for wi, pi in zip(w, p)]
    return w

def predict(w, p):
    if score(w, p) > 0:
        return 'left'
    return 'right'

"""
PLAN = """# Sivi Mission Day: Delivery Day. The plan:
# 1. train the sign model                                  (Lesson 8)
# 2. on every square: pick up all its parcels, counting   (Lessons 3, 5)
# 3. at a sign: turn the way it points                     (Lessons 2, 4, 8)
# 4. on the final straight (distance_ahead() >= 5 or less after it): brake so Sivi
#    stops in the 1 m dock; the stopping distance grows with the load (Lessons 5, 6)
# 5. put every parcel down and print how many              (Lessons 1, 7)
"""
START = PLAN + TR_ + """w = train(training_examples(), 5)
parcels = 0
final = False
while True:
    while markers_present():
        pick_marker()
        parcels += 1
    if sees_sign():
        if predict(w, camera()) == 'left':
            turn_left()
        else:
            turn_right()
    if distance_ahead() >= 5:
        final = True
    if final and distance_ahead() == 2:   # TODO: a fixed brake point. Fine when Sivi is light...
        brake()
        break
    move()
print(f'Parcels delivered: {parcels}')         # TODO: put the parcels down first
"""
SOL = PLAN + TR_ + """w = train(training_examples(), 5)
parcels = 0
final = False
while True:
    while markers_present():
        pick_marker()
        parcels += 1
    if sees_sign():
        if predict(w, camera()) == 'left':
            turn_left()
        else:
            turn_right()
    d = distance_ahead()
    if d >= 5:
        final = True
    a = brake_force() / total_mass()
    stop = speed() ** 2 / (2 * a)
    if final and d > stop and d - stop <= 1:
        brake()
        break
    move()
while bag_has_markers():
    put_marker()
print(f'Parcels delivered: {parcels}, stopping distance {stop:.2f} m')
"""
L = {'east': 'north', 'north': 'west', 'west': 'south', 'south': 'east'}; RR = {v: k for k, v in L.items()}
ST = {'east': (1, 0), 'west': (-1, 0), 'north': (0, 1), 'south': (0, -1)}
def walls_for(path, cols, rows):
    nb = {}
    for a, b in zip(path, path[1:]): nb.setdefault(a, set()).add(b); nb.setdefault(b, set()).add(a)
    W = []
    for (x, y) in path:
        for side, (dx, dy) in (('east', (1, 0)), ('north', (0, 1)), ('west', (-1, 0)), ('south', (0, -1))):
            n = (x + dx, y + dy)
            if 1 <= n[0] <= cols and 1 <= n[1] <= rows and n not in nb.get((x, y), ()): W.append([x, y, side])
    return W
def score(w, p): return sum(a * b for a, b in zip(w, p))
def trainp(ex, passes=5):
    w = [0] * 36
    for _ in range(passes):
        for p, l in ex:
            t = 1 if l == 'left' else -1
            if (1 if score(w, p) > 0 else -1) != t: w = [a + t * b for a, b in zip(w, p)]
    return w
WL = trainp(sivi.sign_set(*sivi.EXAMPLE_SETS['training'][:2], sivi.EXAMPLE_SETS['training'][2]))
HAND = [1 if i % 6 < 3 else -1 for i in range(36)]
def road(start, d0, legs, turns, parcels, seed, cols=10, rows=5):
    x, y = start; d = d0; path = [(x, y)]; signs = {}
    for k, n in enumerate(legs):
        for _ in range(n):
            dx, dy = ST[d]; x += dx; y += dy; path.append((x, y))
        if k < len(turns): signs[(x, y)] = turns[k]; d = (L if turns[k] == 'left' else RR)[d]
    while x < cols: x += 1; path.append((x, y))
    assert y == 1 and d == 'east' and len(set(path)) == len(path), (path, d)
    rng = random.Random(seed); S = {}
    for (sx, sy), lab in signs.items():
        for _ in range(500):
            p = sivi.sign_image(lab, rng.choice((0, 1)), rng.choice((0, 1)), [rng.randrange(36) for _ in range(2)])
            if ('left' if score(WL, p) > 0 else 'right') == lab: break
        S[f'{sx},{sy}'] = [lab, p]
    cand = [c for c in path[1:-4] if c not in signs]; M = {}
    for i in range(parcels): c = cand[(i * 3 + seed) % len(cand)]; M[f'{c[0]},{c[1]}'] = M.get(f'{c[0]},{c[1]}', 0) + 1
    return {'cols': cols, 'rows': rows, 'sivi': [start[0], start[1], d0], 'bag': 0, 'walls': walls_for(path, cols, rows), 'markers': M, 'signs': S, 'dock': 1.0}
MW = [road((1, 4), 'east', [2, 3], ['right', 'left'], 1, 1),
      road((1, 1), 'north', [2, 2, 2], ['right', 'right', 'left'], 4, 2),
      road((1, 5), 'south', [2, 2, 2], ['left', 'right', 'left'], 7, 3)]
GOAL = {'safe_stop': 1.0, 'all_delivered': True}

tasks = [
 dict(n=1, title="The AI's first try", world=C(6, {'2,1': 1, '4,1': 2}),
  goal='A learner wrote a spec in plain English and gave it to an AI. This is the AI\'s first answer, <b>word for word</b>. <b>Predict</b>: does it do what the spec asks?',
  why='Read the code before you trust it. The outer loop works square by square: pick up everything here, then move on until a wall stops Sivi. The second loop empties the bag. It looks right. Looking right is not the same as being tested.',
  code=SPEC_C + AI_COURIER,
  try_='Before you run it, write down what it should print in this world (two squares hold parcels: 1 and 2).',
  q='Name two things in the spec that the AI had to get right.', a='Any two of: a square can hold more than one parcel (an inner while loop, not an if); the corridor length is unknown (loop until a wall, not a fixed count); there may be no parcels at all; put every parcel down at the end; print the count.'),
 dict(n=2, title='Test it like an engineer', worlds=ROOMS, worldLabel='Room',
  goal='A second spec, a second AI answer (word for word). One test proves little: run it in <b>five rooms</b>, including the awkward ones. <b>Predict</b> which room could break it.',
  why='Good tests hunt for the edges: a room one square wide, one square long, the parcel on the start square, the parcel in the last corner. Run the program in every room with the Room buttons below the board. A program you have not tested is a guess.',
  code=SPEC_S + AI_SEARCH, goalCheck={},
  try_='Add a sixth test of your own in your head: a 1 × 1 room with the parcel on Sivi. What should happen? Read the first lines of search() to check.',
  q='Why does the AI check markers_present() before the first move()?', a='The spec says the parcel may be on the start square. Without that check, Sivi would drive away from it.'),
 dict(n=3, title='A gap in the spec', world=C(5, {'3,1': 1}, bag=2),
  goal='The same courier program, but this time Sivi <b>starts with 2 parcels already in its bag</b>. The spec never said this could happen. <b>Predict</b> what it prints.',
  why='The program delivers 3 parcels but prints 1, because <code>delivered</code> counts the parcels it picked up, not the ones it put down. Nothing in the spec said what to do here: the mistake is in the spec as much as in the code. Fix it by counting while putting down. Then fix the spec too.',
  code=SPEC_C + AI_COURIER,
  try_='Fix it: set <code>delivered = 0</code> just before the last loop and add 1 inside it, each time a parcel is put down. Now what does it print?',
  q='Rewrite one sentence of the spec so the program and the spec cannot disagree.', a='For example: "Sivi may start with parcels in its bag. Print the number of parcels put down at the east end."'),
 dict(n=4, title='PLANTED BUG: the last square', world=C(5, {'3,1': 1, '5,1': 2}),
  goal='<b>We planted this bug</b>: a small change to the AI\'s program. In this corridor the last square holds 2 parcels. <b>Predict</b> what it prints, then find the bug.',
  why='<code>while front_is_clear():</code> stops the loop as soon as Sivi reaches the last square, before it looks for parcels there. The AI\'s original loop picks up first and only then checks the wall. An off-by-one at the end is one of the commonest bugs, from people and from AIs.',
  code=BUG4,
  try_='Fix it by picking up what is on the last square after the loop ends (copy the inner while loop below it). Run it again: 3 parcels.',
  q='Which test world from Task 2\'s idea would have caught this bug?', a='A corridor with parcels on the last square (the edge). A test with parcels only in the middle passes and hides the bug.'),
 dict(n=5, title='PLANTED BUG: an invented command', world=C(5, {'2,1': 2, '4,1': 1}),
  goal='<b>We planted this bug</b> too: the program calls <code>pick_all()</code>, a command Sivi does not have. AIs sometimes invent a function that sounds right. <b>Predict</b> what Python says.',
  why='Python stops with an error the moment it meets a name it does not know. The fix is yours to write: define <code>pick_all()</code> from commands that do exist, and make it <b>return</b> how many it picked up. That is composition again (Lesson 2): a new word built from old ones.',
  code=BUG5,
  try_='Define it above the main program: <code>def pick_all():</code> with a counter, a <code>while markers_present():</code> loop, and <code>return n</code>. Run it: 3 parcels.',
  q='How can you tell an invented command from a real one, before you run the code?', a='Check it against the list of commands and sensors that exist (the lab page lists them). If it is not there and the program does not define it with def, it does not exist.'),
]
mission = dict(n=6, kind='mission', title='Sivi Mission Day: Delivery Day', badgeId='L9', badge='Lesson 9 · Mission Day', worlds=MW, worldLabel='Road', goalCheck=GOAL,
  goal='The capstone. Sivi drives a road with junction signs, collects every parcel, and must stop in the <b>1 m loading dock</b> at the far wall without touching it, then put every parcel down and print how many. Three roads: different junctions, and <b>1, 4 and 7 parcels</b>.',
  why='Junction legs are at most 3 m and the final straight at least 6 m, so <code>distance_ahead() &gt;= 5</code> tells Sivi it is on the final straight. Every parcel adds 0.5 kg, so the stopping distance u²/(2a), with a = F/m, grows with the load: a fixed brake point cannot work on all three roads.',
  code=START, solution=SOL,
  q='With 7 parcels, Sivi\'s mass is 5.5 kg. Work out its stopping distance (u = 2.0 m/s, braking force 3.0 N).', a='a = F / m = 3.0 / 5.5 = 0.545 m/s²; s = u² / (2a) = 4.0 / 1.09 = 3.67 m. Sivi must brake with 4 m to go (gap 0.33 m, inside the dock).')
out = []
for t in tasks + [mission]:
    t = dict(t); t.setdefault('kind', 'task')
    if 'try_' in t: t['try'] = t.pop('try_')
    sol = t.pop('solution', None); code = sol or t['code']
    specs = t.get('worlds') or [t['world']]
    for i, sp in enumerate(specs):
        r = sivi.run(code, sp, t.get('goalCheck'))
        print(t['n'], i, t['title'][:28], '|', ''.join(r['out']).strip().replace('\n', ' / ')[:120], '|', (r['error'] or '')[:120], '| pass', r.get('passed'), r.get('fails', [])[:1], '| frames', len(r['frames']))
    r = sivi.run_all(code, specs, t.get('goalCheck'))
    t['expected'] = ''.join(r['out']).rstrip('\n') if not sol and not r['error'] else None
    if sol:
        rs = sivi.run_all(t['code'], specs, t.get('goalCheck') or {}); print('   starter:', (rs['error'] or '')[:140], rs['fails'][:2])
        t['_sol'] = sol
    out.append(t)
for name, code, w in (('T3 fix', FIX3, tasks[2]['world']), ('T5 fix', FIX5, tasks[4]['world']), ('T4 fix', BUG4.replace("\nwhile bag_has_markers", "\nwhile markers_present():\n    pick_marker()\n    delivered += 1\n\nwhile bag_has_markers"), tasks[3]['world'])):
    r = sivi.run(code, w); print(name, '|', ''.join(r['out']).strip(), '|', r['error'])
sols = {t['n']: t.pop('_sol') for t in out if '_sol' in t}
sols['3'] = FIX3; sols['5'] = FIX5
json.dump({'id': 'L9', 'tasks': out}, open('/home/claude/sivi_build/l09.json', 'w'), indent=1)
json.dump(sols, open('/home/claude/sivi_build/sol9.json', 'w'), indent=1)
