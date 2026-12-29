# Lesson 8 "Sivi learns to see": tasks built and every expected output computed by running sivi.py.
import json, random, sys
sys.path.insert(0, '/home/claude/caps-revealed-labs/lib/sivi')
import sivi

SCORE = """def score(w, p):
    return sum([wi * pi for wi, pi in zip(w, p)])
"""
GUESS = """        if label == 'left':
            target = 1
        else:
            target = -1
        if score(w, p) > 0:
            guess = 1
        else:
            guess = -1
"""
T1 = """pixels = camera()
print(len(pixels), 'pixels,', sum(pixels), 'lit')
for row in range(6):
    print(pixels[row * 6:row * 6 + 6])
show(pixels)
"""
T2 = SCORE + """
hand = []
for i in range(36):
    if i % 6 < 3:
        hand.append(1)      # left half of the picture: +1
    else:
        hand.append(-1)     # right half: -1
show(hand)

right = 0
for p, label in test_examples():
    if score(hand, p) > 0:
        guess = 'left'
    else:
        guess = 'right'
    if guess == label:
        right = right + 1
print(f'Hand rule: {right} of 40 test signs right')
"""
T3 = SCORE + """
w = [0] * 36
for rnd in range(5):
    mistakes = 0
    for p, label in training_examples():
""" + GUESS + """        if guess != target:
            mistakes = mistakes + 1
            w = [wi + target * pi for wi, pi in zip(w, p)]
    print(f'Pass {rnd + 1}: {mistakes} mistakes')
show(w)
"""
TRAIN = SCORE + """
def train(examples, passes):
    w = [0] * 36
    for rnd in range(passes):
        for p, label in examples:
""" + GUESS.replace('        ', '            ') + """            if guess != target:
                w = [wi + target * pi for wi, pi in zip(w, p)]
    return w

def predict(w, p):
    if score(w, p) > 0:
        return 'left'
    return 'right'

def accuracy(w, examples):
    right = 0
    for p, label in examples:
        if predict(w, p) == label:
            right = right + 1
    return right
"""
T4 = TRAIN + """
w = train(training_examples(), 5)
show(w)
print(f'Learned: {accuracy(w, test_examples())} of 40 new test signs right')
print(f'On its own training signs: {accuracy(w, training_examples())} of 40')
"""
T5 = TRAIN + """
w = train(top_examples(), 5)
show(w)
print(f'Arrows near the top: {accuracy(w, top_examples())} of 40 right')
print(f'Arrows near the bottom: {accuracy(w, low_examples())} of 40 right')
"""
T5FIX = T5.replace("w = train(top_examples(), 5)", "w = train(training_examples(), 5)")
TR = """def turn_right():
    turn_left()
    turn_left()
    turn_left()

"""
DRIVE = """
while not markers_present():
    if sees_sign():
        if predict(w, camera()) == 'left':
            turn_left()
        else:
            turn_right()
    move()
print(f'Parcel reached after {distance_travelled()} m')
"""
START = TR + SCORE + """
def predict(w, p):
    if score(w, p) > 0:
        return 'left'
    return 'right'

w = []                      # the hand rule from Task 2
for i in range(36):
    if i % 6 < 3:
        w.append(1)
    else:
        w.append(-1)
""" + DRIVE
SOL = TR + TRAIN + """
w = train(training_examples(), 5)
""" + DRIVE

# ---- worlds ----
def strip(x, y, sign):   # a short corridor with one sign under Sivi
    return {'cols': 3, 'rows': 1, 'sivi': [1, 1, 'east'], 'signs': {f'{x},{y}': sign}}
SEE = {'cols': 3, 'rows': 1, 'sivi': [1, 1, 'east'], 'signs': {}}
T1SIGN = ['left', sivi.sign_image('left', 1, 0, [35])]

L = {'east': 'north', 'north': 'west', 'west': 'south', 'south': 'east'}; R = {v: k for k, v in L.items()}
ST = {'east': (1, 0), 'west': (-1, 0), 'north': (0, 1), 'south': (0, -1)}
def corridor(cols, rows, start, d0, turns, seg, seed):
    rng = random.Random(seed)
    for _ in range(5000):
        x, y = start; d = d0; path = [(x, y)]; signs = {}; ok = True
        for k in range(turns + 1):
            for s in range(seg):
                dx, dy = ST[d]; x += dx; y += dy
                if not (1 <= x <= cols and 1 <= y <= rows) or (x, y) in path: ok = False; break
                path.append((x, y))
            if not ok: break
            if k < turns:
                lab = rng.choice(['left', 'right']); signs[(x, y)] = lab; d = (L if lab == 'left' else R)[d]
        if ok: return path, signs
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
def train(ex, passes=5):
    w = [0] * 36
    for _ in range(passes):
        for p, l in ex:
            t = 1 if l == 'left' else -1
            if (1 if score(w, p) > 0 else -1) != t: w = [a + t * b for a, b in zip(w, p)]
    return w
WL = train(sivi.sign_set(*sivi.EXAMPLE_SETS['training'][:2], sivi.EXAMPLE_SETS['training'][2]))
HAND = [1 if i % 6 < 3 else -1 for i in range(36)]
def mworld(seed, start, d0):
    path, signs = corridor(9, 7, start, d0, 4, 2, seed); rng = random.Random(100 + seed); S = {}; hw = 0
    for (x, y), lab in signs.items():
        for _ in range(500):
            p = sivi.sign_image(lab, rng.choice((0, 1)), rng.choice((0, 1)), [rng.randrange(36) for _ in range(2)])
            if ('left' if score(WL, p) > 0 else 'right') == lab: break
        S[f'{x},{y}'] = [lab, p]; hw += ('left' if score(HAND, p) > 0 else 'right') != lab
    end = path[-1]
    print('  world', seed, 'path', len(path) - 1, 'm, signs', [v[0] for v in S.values()], 'hand rule wrong on', hw)
    return {'cols': 9, 'rows': 7, 'sivi': [start[0], start[1], d0], 'walls': walls_for(path, 9, 7), 'markers': {f'{end[0]},{end[1]}': 1}, 'signs': S, 'goal': {'sivi_at': list(end)}}
MW = [mworld(11, (1, 1), 'east'), mworld(22, (1, 7), 'east'), mworld(33, (9, 1), 'west')]

tasks = [
 dict(n=1, title='What Sivi sees', world=strip(1, 1, T1SIGN),
  goal='Sivi stands on a road sign. Its camera turns the sign into a <b>list of 36 numbers</b>, one per pixel: 1 = lit, 0 = dark. <b>Predict</b> how many pixels are lit.',
  why='To a computer a picture is only numbers. The 6 × 6 pixels are stored row by row from the top, so pixel number <code>row * 6 + col</code> sits in that row and column, the same idea as coordinates. A slice <code>pixels[a:b]</code> takes one row of 6 at a time.',
  code=T1,
  try_='Change <code>row * 6 + 6</code> to <code>row * 6 + 3</code>. What does each printed row show now?',
  q='The arrow itself has 9 lit pixels. Why does the camera report 10?', a='One pixel is noise: a speck of dirt or glare lit a pixel that is not part of the arrow (bottom right). Real cameras always add some noise, so a good rule must not depend on every single pixel.'),
 dict(n=2, title='A rule by hand', world=SEE,
  goal='Write a rule yourself: give each pixel a <b>weight</b>, +1 on the left half and −1 on the right half. The <b>score</b> of a picture is the sum of weight × pixel. Score above 0: say left. Test it on 40 signs. <b>Predict</b> how many it gets right.',
  why='<code>score</code> multiplies each pixel by its weight and adds them all up (a weighted sum). A left arrow has its arrow head on the left, so more lit pixels land on the +1 side. But the arrows are shifted and noisy, so a simple half-and-half rule makes mistakes.',
  code=T2,
  try_='Try weights of +1 only for the first two columns (<code>i % 6 &lt; 2</code>) and 0 for the middle two. Better or worse?',
  q='A picture has 6 lit pixels on the left half and 4 on the right half. What is its score with the hand rule, and what does Sivi say?', a='score = 6 × (+1) + 4 × (−1) = 2. It is above 0, so Sivi says left.'),
 dict(n=3, title='Sivi learns from examples', world=SEE,
  goal='Now let Sivi find the weights itself. Start with all weights 0. For each of 40 labelled training signs: guess; if the guess is wrong, nudge the weights towards the right answer. Go through the signs 5 times. <b>Predict</b>: do the mistakes go down?',
  why='This is the <b>perceptron learning rule</b> (Rosenblatt, 1958). A mistake on a left sign adds its pixels to the weights; a mistake on a right sign subtracts them. Pixels that are lit in left arrows slowly become positive, pixels of right arrows negative. When a whole pass has no mistakes, the rule stops changing.',
  code=T3,
  try_='Change <code>range(5)</code> to <code>range(2)</code>. How many mistakes are left, and what does the weight picture look like now?',
  q='Look at the weight picture. Which pixels are blue (positive) and which red? Why?', a='Blue on the left part of the picture, where left-arrow heads are; red on the right, where right-arrow heads are. The learned weights have drawn the difference between the two arrows.'),
 dict(n=4, title='Test it on new signs', world=SEE,
  goal='A model must work on signs it has <b>never seen</b>. Package the learning as a function <code>train()</code> and the guess as <code>predict()</code>, then score the model on 40 new test signs. <b>Predict</b>: better than the hand rule\'s 27?',
  why='Scoring a model on its own training signs flatters it: it has seen them. Machine-learning engineers always keep a <b>test set</b> back. The trained weights are a component you can reuse: <code>train</code> builds them, <code>predict</code> uses them.',
  code=T4,
  try_='Train for 1 pass instead of 5. What happens to the test score?',
  q='The model gets 38 of 40 test signs right. What is that as a percentage, and how much better is it than the hand rule\'s 27?', a='38 / 40 = 95%. The hand rule: 27 / 40 = 67.5%. That is 11 more signs right, 27.5 percentage points better.'),
 dict(n=5, title='Bias in the examples', world=SEE,
  goal='Train the same way, but only on arrows that sit <b>near the top</b> of the picture. Then test on arrows near the top and arrows near the bottom. <b>Predict</b> both scores.',
  why='A model learns only what its examples show it. Trained on top arrows alone, it never saw a low arrow, so on those it does little better than guessing. This is <b>bias in the data</b>. In 2018 Joy Buolamwini and Timnit Gebru (MIT, Stanford) tested three commercial face-analysis programs: they got gender wrong for at most 0.8% of light-skinned men but up to 34.7% of dark-skinned women, and a data set used to judge one of them was more than 77% male and 83% white.',
  code=T5,
  try_='Change <code>top_examples()</code> to <code>training_examples()</code> (high and low arrows mixed) in the train line. Now how many low arrows are right?',
  q='Trained on top arrows only, the model gets 21 of 40 low arrows right. Why is that "little better than guessing"?', a='With two answers, a coin toss gets about 20 of 40 right. 21 of 40 (52.5%) is barely above that: the model has not learned low arrows at all. Trained on the mixed set, it gets 39 of 40.'),
]
mission = dict(n=6, kind='mission', title='Sign Reader', badgeId='L8', badge='Lesson 8 · Sign Reader', worlds=MW, worldLabel='Road',
  goal='Sivi drives along a winding road. At every junction a sign says <b>left</b> or <b>right</b>; a wrong turn hits a wall. The checker runs your program on <b>three roads</b> with noisy, shifted signs. Get Sivi to the parcel on all three.',
  why='The starter reads the signs with the hand rule from Task 2, and it crashes on every road. Train a model on the training examples (Tasks 3 and 4) and use it to read the signs instead.',
  code=START, solution=SOL, goalCheck={},
  q='Why train on training_examples() and not on the signs of the road itself?', a='The road signs are the real test: Sivi meets them for the first time when it drives. Training on them would be like seeing the exam paper before the exam: the score would not show whether the model can read new signs.')
out = []
for t in tasks + [mission]:
    t = dict(t); t.setdefault('kind', 'task')
    if 'try_' in t: t['try'] = t.pop('try_')
    sol = t.pop('solution', None); code = sol or t['code']
    specs = t.get('worlds') or [t['world']]
    for i, sp in enumerate(specs):
        r = sivi.run(code, sp, t.get('goalCheck'))
        print(t['n'], i, t['title'][:28], '|', ''.join(r['out']).strip().replace('\n', ' / ')[:150], '|', (r['error'] or '')[:110], '| frames', len(r['frames']))
    r = sivi.run_all(code, specs, t.get('goalCheck'))
    t['expected'] = ''.join(r['out']).rstrip('\n') if not sol and not r['error'] else None
    if sol:
        rs = sivi.run_all(t['code'], specs, t.get('goalCheck') or {}); print('   starter:', (rs['error'] or '')[:140], rs['fails'][:1])
        print('   solution:', r.get('passed'), r['fails'][:1], (r['error'] or '')[:100])
        t['_sol'] = sol
    out.append(t)
for extra, code in (('T5 fix', T5FIX),):
    r = sivi.run(code, SEE); print(extra, '|', ''.join(r['out']).strip().replace('\n', ' / '))
sols = {t['n']: t.pop('_sol') for t in out if '_sol' in t}
json.dump({'id': 'L8', 'tasks': out}, open('/home/claude/sivi_build/l08.json', 'w'), indent=1)
json.dump(sols, open('/home/claude/sivi_build/sol8.json', 'w'), indent=1)
