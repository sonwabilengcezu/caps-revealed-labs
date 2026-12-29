# Build the Sivi Playground pages: the hub (g11/sivi-playground/index.html) and one page per bonus world
# (g11/sivi-playground/<slug>/index.html), from the templates, the worlds file (play.json from play.py) and the text below.
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(here, '..', '..', 'sivi-l01', 'build'))
import sivi_front
P = json.load(open('/home/claude/sivi_build/play.json'))
SVG = sivi_front.svg(False, 300)
LESSON_NEED = {'L3': 'functions that return, while loops and counters', 'L4': 'if and else, while loops, functions that return',
               'L5': 'variables, sensors and the discriminant (and everything before)'}
from texts1b import TEXT1B

def rows(pairs):
    return ''.join(f'<tr><td>{a}</td><td>{b}</td></tr>' for a, b in pairs)

TEXT = {
 'rain': dict(
  desc='Sivi Playground bonus world: Sivi counts a farm\'s daily rainfall, stored as brick stacks, and works out the mean and the standard deviation.',
  hook='A farm\'s rain gauge is read every morning. Sivi turns the readings into the two numbers a farmer plans with: the mean and the standard deviation.',
  chips='<span class="chip">Builds on Mathematics Gr 11: standard deviation</span><span class="chip">About 45 minutes</span>',
  story='<p>On a maize farm in the Free State, the rain gauge is read every morning. Each day\'s rain is kept as a stack of bricks in a row: <b>1 brick for every millimetre</b>. A day without rain is an empty block.</p><p>The farmer wants two numbers: the <b>mean</b> daily rainfall, and the <b>standard deviation</b>, which says how far the days typically are from the mean. Sivi can read the stacks, but the records are not Sivi\'s to change: <b>every brick must be back in place</b> at the end.</p>',
  new='<p>New here: <code>x ** 2</code> means x² and <code>math.sqrt(x)</code> is √x. Everything else comes from Lessons 1 to 3.</p>',
  data=[('Scale', '1 brick = 1 mm of rain (model scale). The rainfall numbers are made up for this puzzle; they are not real farm records.'),
        ('The row', 'One block per day, day 1 at the west end. Sivi starts on day 1 facing east. The row is exactly as long as the number of days.'),
        ('Counting', 'Sivi has no number sensor. <code>markers_present()</code> only says whether at least one brick is there. To count a stack, pick the bricks up one by one, then put them all back.'),
        ('Mean', 'x̄ = Σx ÷ n'),
        ('Standard deviation', 'σ = √( Σ(x − x̄)² ÷ n ). Divide by n, the number of days, as CAPS does.'),
        ('Output', '<code>print(f\'Mean: {mean:.1f} mm\')</code> and <code>print(f\'SD: {sd:.1f} mm\')</code>: one decimal place, as in the starter code.'),
        ('Worlds', 'Two visible worlds (7 days and 10 days) and a hidden world.')],
  res=('Brick lifts', 'every pick and every put: how many times Sivi handles a brick'),
  scorenote='This world has all four medals. For ⚡ Quick you need a smarter plan than the plain one: our one-trip solution sets par for both Actions and Lines.',
  intro='Two rows of days. One program must give the right mean and standard deviation for both, leave every brick where it was, and then work in the hidden world too.',
  goal='Read every day\'s rain, then print the <b>mean</b> and the <b>standard deviation</b> to one decimal place. Leave every brick where it was. The checker runs your program in both worlds, then in a hidden one.',
  why='Write <code>count_day()</code> first: it counts the stack under Sivi and puts the bricks back. Then visit every day. Careful: a row of n days needs only n − 1 moves.',
  q='Why does a row of 7 days need only 6 moves?', a='Sivi starts on day 1. Each move reaches one new day, so days 2 to 7 need 6 moves. Count day 1 before the loop, then move-and-count inside it.',
  hidden_hint='Does your program work for a row of any length? Try it in your head for a very short row.',
  hints=['Write <code>count_day()</code>: a <code>while markers_present():</code> loop that picks a brick and adds 1 to a counter, then a <code>for</code> loop that puts the same number back, then <code>return</code> the count.',
         'Visit every day: count day 1, then <code>while front_is_clear():</code> move and count. That is n − 1 moves for n days (a <b>fencepost</b>: 7 posts need 6 gaps).',
         'The standard deviation needs the mean first. One way: drive back west (<code>turn_left()</code> twice) and add up (x − x̄)² on the way.',
         '⚡ Quick: expand the brackets. Σ(x − x̄)² = Σx² − 2x̄Σx + n x̄² = Σx² − n x̄², so σ² = Σx² ÷ n − x̄². Keep a running total of x² on the first trip, and Sivi never needs a second trip.'],
  teaches='<ul><li><b>Counting means picking up and putting back</b>: Sivi has no number sensor.</li><li><b>The fencepost</b>: n days, n − 1 moves. Count before the loop, then move-and-count.</li><li><b>Algebra saves the robot work.</b> The two-trip plan uses 330 actions in the visible worlds; the one-trip plan with σ² = Σx²/n − x̄² uses 163. Same answer, half the work.</li><li><b>General beats hard-coded</b>: a <code>while</code> loop works for any number of days; <code>range(6)</code> works for one row only.</li></ul>',
  caps=[('Mean x̄ = Σx ÷ n', 'Mathematics Gr 10 · Statistics: measures of central tendency (mean) of ungrouped data'),
        ('Standard deviation σ = √(Σ(x − x̄)² ÷ n)', 'Mathematics Gr 11 · Statistics: variance and standard deviation of ungrouped data'),
        ('σ² = Σx² ÷ n − x̄²', '<b>Extension: beyond CAPS.</b> It follows from expanding (x − x̄)² (algebra from Gr 10).'),
        ('Loops, counters, functions that return', '<b>Extension: not CAPS content.</b> Robotics &amp; Coding enrichment by SVD STEM Institute.')],
  credit=''),
 'arch': dict(
  desc='Sivi Playground bonus world: Sivi rebuilds the broken piers of a village footbridge from a linear or quadratic number pattern.',
  hook='A flood broke the piers of the village footbridge. Sivi carries the bricks; the number pattern is the plan.',
  chips='<span class="chip">Builds on Mathematics Gr 11: quadratic number patterns</span><span class="chip">About 60 minutes</span>',
  story='<p>After a flood, the piers of a village footbridge are broken. The three piers nearest the bank survived. The engineer\'s note says only: <i>"The piers follow a pattern."</i></p><p>Sivi drives along the bank from west to east, carrying exactly the bricks the rebuild needs. It must rebuild every broken pier to the pattern, and park at the east end.</p>',
  new='<p>New here: a <b>list</b>, Python\'s numbered row of values. <code>heights = []</code> makes an empty list; <code>heights.append(5)</code> adds 5 at the end; <code>heights[-1]</code> is the last value and <code>heights[-2]</code> the one before it; <code>len(heights)</code> says how many there are. And <code>while True:</code> with <code>break</code>: repeat until the road ends.</p>',
  data=[('A pier', 'A stack of bricks on a grey foundation pad. <code>floor()</code> gives <code>\'pad\'</code> on a pad and <code>\'tiles\'</code> elsewhere. Bricks are drawn as Sivi\'s gold blocks, with the number in the stack.'),
        ('Spacing', 'Pads are 2 m apart in two worlds and 3 m apart in the third. Sivi starts at the west end, facing east.'),
        ('The piers', 'The first three piers are correct. Every pier after them is broken: too short, gone, or too tall.'),
        ('The pattern', 'The heights follow a <b>linear</b> pattern (constant first difference) or a <b>quadratic</b> pattern (constant second difference).'),
        ('The bag', 'Sivi carries exactly the bricks the rebuild needs, not one more.'),
        ('Counting', 'Sivi has no number sensor. To count a pier, pick its bricks up one by one, then put them back.'),
        ('Goal', 'Every pad holds the right number of bricks, there are no bricks anywhere else, and Sivi ends at the east end.')],
  res=('Brick lifts', 'every pick and every put'),
  scorenote='This world has no ⚡ Quick medal. Every correct plan must lift every brick to count it, put down exactly the right number, and drive the bank once, so Actions do not separate good programs here. Not every world has every medal.',
  intro='Three bridges: a straight ramp, an arch, and a falling ramp with wider spacing. Then a hidden bridge.',
  goal='Rebuild every broken pier so that all the piers follow the pattern of the first three. Park Sivi at the east end. The checker runs your program on all <b>three bridges</b>, then on a hidden one.',
  why='Count each of the first three piers and keep the heights in a list. From the fourth pier on, the list tells you what the pier should be. Make it so.',
  q='The first piers are 1, 4 and 6 bricks. What is the fourth?', a='First differences: 3, then 2. The second difference is −1, so the next first difference is 2 − 1 = 1, and the fourth pier is 6 + 1 = 7.',
  hidden_hint='Topping up a short pier works. What does your program do with a pier that is too tall? <code>range()</code> of a negative number is empty.',
  hints=['Write <code>count_bricks()</code>: pick bricks while <code>markers_present()</code>, counting; put the same number back; <code>return</code> the count.',
         'On each pad: while the list has fewer than 3 heights (<code>len(heights) &lt; 3</code>), count the pier and <code>append</code> its height.',
         'From the fourth pad on: d1 = last − the one before; second difference s = d1 − (the one before − the one before that); the pier should be last + d1 + s. Check: 2, 3, 4 gives 5; 1, 4, 6 gives 7.',
         '★ Hidden world: rebuild, do not patch. Lift the whole broken pier into the bag, then put down exactly the right number. That also fixes a pier that is too tall.'],
  teaches='<ul><li><b>Counting means picking up and putting back</b>: the oldest trick in Karel-style worlds, used here for a new job.</li><li><b>One rule builds both bridges.</b> next = last + last difference + second difference. A linear pattern is a quadratic one with second difference 0.</li><li><b>Rebuilding is simpler and safer than patching.</b> Topping up passes the visible bridges but fails when a pier is too tall. Engineers learn the same thing.</li><li><code>while True:</code> with <code>break</code> is the honest way to say "until the road ends".</li></ul>',
  caps=[('Linear patterns: constant first difference', 'Mathematics Gr 10 · Number patterns: linear number patterns'),
        ('Quadratic patterns: constant second difference', 'Mathematics Gr 11 · Number patterns: quadratic number patterns (constant second difference)'),
        ('Lists, <code>while True</code> and <code>break</code>, functions that return', '<b>Extension: not CAPS content.</b> Robotics &amp; Coding enrichment by SVD STEM Institute.')],
  credit='This world is inspired by the StoneMason problem in Stanford\'s Karel assignments (repairing columns); its story, pattern rule and code are original.'),
 'sort': dict(
  desc='Sivi Playground bonus world: Sivi sorts the stock stacks in a tuck shop storeroom and reports the median.',
  hook='Stock day in the school tuck shop\'s storeroom. Sort the stacks, shortest by the door, and report the median.',
  chips='<span class="chip">Builds on Mathematics Gr 10: the median</span><span class="chip">About 45 minutes</span>',
  story='<p>The school tuck shop\'s storeroom has a row of stock bays. The manager wants the stacks in order: <b>shortest by the door</b> (west), <b>tallest at the back</b> (east), so it is easy to see what is running low.</p><p>For the stock report the manager also wants the <b>median</b> stack height. Every parcel Sivi lifts and every metre it drives takes time.</p>',
  new='<p>New here: a <b>list</b> (<code>heights = []</code>, <code>heights.append(h)</code>, <code>len(heights)</code>), and <code>heights.sort()</code>, which puts the list in order, smallest first. <code>n % 2</code> is the remainder after dividing by 2 (1 for odd n), and <code>n // 2</code> is whole-number division.</p>',
  data=[('The bays', 'One bay per block, 1 m apart. Bay 1 is at the door, where Sivi starts facing east. An empty bay is a stack of 0.'),
        ('Parcels', 'All parcels are identical. Sivi\'s bag holds any number; it starts empty.'),
        ('Counting', 'Sivi has no number sensor: count a stack by lifting its parcels.'),
        ('Median', 'The middle value of the sorted data. With an even number of values, the mean of the middle two.'),
        ('Output', '<code>print(f\'Median: {median:.1f}\')</code>: one decimal place, as in the starter code.'),
        ('Goal', 'The stacks in order, shortest to tallest from the door, with no parcel left in the bag; and the median printed.')],
  res=('Parcel lifts', 'every pick and every put'),
  scorenote='A plan that swaps neighbouring stacks works, but every swap costs Sivi real moves: compare its Actions with par.',
  intro='Two storerooms with an odd number of bays. Then a hidden one.',
  goal='Sort the stacks from shortest (by the door, west) to tallest (east) and print the <b>median</b> stack height. The checker runs your program in both storerooms, then in a hidden one.',
  why='The parcels are identical, so a stack is just a number. Think about what really has to move: the parcels, or the numbers?',
  q='The sorted stacks are 0, 1, 2, 4, 5, 6, 7. What is the median?', a='There are 7 values, so the median is the 4th: 4.',
  hidden_hint='How many bays are there? The middle of an even number of values is not one value.',
  hints=['Write <code>lift_stack()</code>: pick parcels while <code>markers_present()</code>, counting, and <code>return</code> the count. Do not put them back yet.',
         'Lift every stack into the bag on one trip east, and <code>append</code> each height to a list. Now the bag holds all the stock and the list holds the numbers.',
         '<code>heights.sort()</code> sorts the list. Turn round and build the stacks on the way back to the door: tallest first.',
         '★ Hidden world: with n values, the median is the middle one when n is odd, and the mean of the two middle ones when n is even.'],
  teaches='<ul><li><b>Sort the numbers, not the parcels.</b> When the items are identical, moving numbers in a list is free; moving parcels costs time.</li><li><b>Swaps are expensive on a robot.</b> Our bubble sort with real swaps uses 538 actions in the visible worlds; lift, sort the list, rebuild uses 104.</li><li><b>The median of an even number of values</b> is the mean of the middle two: the hidden world checks it.</li></ul>',
  caps=[('Median of ungrouped data (odd and even number of values)', 'Mathematics Gr 10 · Statistics: measures of central tendency (median)'),
        ('Lists, sorting, sorting algorithms', '<b>Extension: not CAPS content.</b> Robotics &amp; Coding enrichment by SVD STEM Institute.')],
  credit=''),
}
TEXT.update(TEXT1B)
ORDER = ['rain', 'arch', 'sort', 'bridge', 'signal', 'fire', 'drone', 'mirror']
MEDALS = {k: 'shc' + ('q' if 'actions' in P[k]['par'] else '') + ('r' if 'res' in P[k]['par'] else '') for k in ORDER}

# Presenter key (29-12-2026): each world page carries its reference solution only encrypted with AES-256-GCM; the key comes
# from the presenter's passphrase by PBKDF2-SHA256. Solutions and passphrase live outside this repo (/home/claude/sivi_build).
import base64, secrets
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
PK_ITER = 600000
def encrypt_solution(k):
    code = open(f'/home/claude/sivi_build/solutions/{k}.py').read()
    pw = open('/home/claude/sivi_build/presenter_key.txt').read().strip().encode()
    salt, iv = secrets.token_bytes(16), secrets.token_bytes(12)
    key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=PK_ITER).derive(pw)
    ct = AESGCM(key).encrypt(iv, code.encode(), None)
    b = lambda x: base64.b64encode(x).decode()
    return {'salt': b(salt), 'iv': b(iv), 'ct': b(ct), 'iter': PK_ITER}

tpl = open(os.path.join(here, 'world_template.html')).read()
for k in ORDER:
    W, T = P[k], TEXT[k]; n = W['after'][1:]
    task = {'n': 1, 'kind': 'mission', 'bonus': True, 'playId': k, 'title': W['title'], 'worlds': W['worlds'], 'hidden': W['hidden'],
            'worldLabel': 'World', 'disp': False, 'goalCheck': {}, 'par': W['par'], 'resLabel': T['res'][0], 'resKey': P[k].get('resKey', 'lifts'), 'hiddenHint': T['hidden_hint'],
            'goal': T['goal'], 'why': T['why'], 'code': W['code'], 'q': T['q'], 'a': T['a'], 'expected': None}
    task['solx'] = encrypt_solution(k)          # presenter key: the reference solution, encrypted (no passphrase on the site)
    L = {'id': 'P-' + k, 'tasks': [task]}
    par = W['par']
    h = (tpl.replace('DESCRIPTION', T['desc']).replace('TITLE', W['title']).replace('HOOK', T['hook']).replace('CHIPS', T['chips'])
         .replace('SIVI_SVG', SVG).replace('STORY', T['story']).replace('NEW', T['new']).replace('LNEED', LESSON_NEED[W['after']])
         .replace('DATASHEET', '<table><tr><th>Item</th><th>Model values and rules</th></tr>' + rows(T['data']) + '</table><p style="font-size:13px;color:var(--mute)">Model values for Sivi\'s world: chosen for the puzzle, not measured.</p>')
         .replace('PARACT', str(par['actions']) + (' (from our fastest tested solution)' if k == 'rain' else '') if 'actions' in par else 'no par in this world')
         .replace('PARLINES', str(par['lines'])).replace('PARRES', str(par['res']) if 'res' in par else 'no par: compare with friends').replace('RESLABEL', T['res'][0]).replace('RESWHAT', T['res'][1]).replace('SCORENOTE', T['scorenote'])
         .replace('WORLDINTRO', T['intro']).replace('HINTS', ''.join(f'<li><details><summary>Hint {i}</summary><p>{x}</p></details></li>' for i, x in enumerate(T['hints'], 1)))
         .replace('TEACHES', T['teaches']).replace('CAPSROWS', rows(T['caps'])).replace('CREDIT', T['credit'])
         .replace('LBADGE', W['after']).replace('LNUM', n).replace('LESSON_JSON', json.dumps(L, ensure_ascii=False)))
    assert 'SIVI_SVG' not in h and 'LESSON_JSON' not in h
    d = os.path.join(here, '..', W['slug']); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w').write(h); print('built', W['slug'], len(h))

cards = ''
for k in ORDER:
    W, T = P[k], TEXT[k]; n = W['after'][1:]
    cards += (f'<article class="pcard" data-id="{k}" data-need="{W["after"]}" data-medals="{MEDALS[k]}"><span class="need soft">Recommended after Lesson {n}</span>'
              f'<h3>{W["title"]}</h3><p>{T["hook"]}</p><p style="font-size:14px;color:var(--mute)">Needs Lesson {n}: {LESSON_NEED[W["after"]]}.</p>'
              f'<p class="mine" style="font-size:14px"></p><a class="go2 soft" href="{W["slug"]}/">Play anyway ▶</a></article>')
hub = open(os.path.join(here, 'hub_template.html')).read().replace('SIVI_SVG', SVG).replace('CARDS', cards)
open(os.path.join(here, '..', 'index.html'), 'w').write(hub); print('built hub', len(hub))

# teacher results page: re-runs pasted share links on the teacher's device
WJ = {k: {'title': P[k]['title'], 'worlds': P[k]['worlds'], 'hidden': P[k]['hidden'], 'resKey': P[k].get('resKey', 'lifts'), 'resLabel': TEXT[k]['res'][0]} for k in ORDER}
tt = open(os.path.join(here, 'teacher_template.html')).read().replace('WORLDS_JSON', json.dumps(WJ, ensure_ascii=False))
open(os.path.join(here, '..', 'teacher.html'), 'w').write(tt); print('built teacher', len(tt))
