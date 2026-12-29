# Lesson 7 "Sivi finds a way": tasks built and every expected output computed by running sivi.py.
import json, random, sys
sys.path.insert(0, '/home/claude/caps-revealed-labs/lib/sivi')
import sivi

def maze(cols, rows, seed):
    """A perfect maze (one path between any two cells) by depth-first search; walls as [x, y, side] between neighbours."""
    rnd = random.Random(seed); seen = {(1, 1)}; stack = [(1, 1)]; open_ = set()
    while stack:
        x, y = stack[-1]; nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 1 <= x + dx <= cols and 1 <= y + dy <= rows and (x + dx, y + dy) not in seen]
        if not nb: stack.pop(); continue
        n = rnd.choice(nb); open_.add(frozenset([(x, y), n])); seen.add(n); stack.append(n)
    walls = []
    for x in range(1, cols + 1):
        for y in range(1, rows + 1):
            if x < cols and frozenset([(x, y), (x + 1, y)]) not in open_: walls.append([x, y, 'east'])
            if y < rows and frozenset([(x, y), (x, y + 1)]) not in open_: walls.append([x, y, 'north'])
    return walls
RH = """def turn_right():
    turn_left()
    turn_left()
    turn_left()

while not markers_present():
    if right_is_clear():
        turn_right()
        move()
    elif front_is_clear():
        move()
    else:
        turn_left()
print(f'Exit found after {distance_travelled()} m')
"""
RH2 = """def turn_right():
    turn_left()
    turn_left()
    turn_left()

moves = 0
while not markers_present() and moves < 40:
    if right_is_clear():
        turn_right()
        move()
    elif front_is_clear():
        move()
    else:
        turn_left()
    moves = moves + 1
if markers_present():
    print('Parcel found')
else:
    print(f'No parcel after {moves} steps of the rule')
"""
M1 = {'cols': 6, 'rows': 4, 'sivi': [1, 1, 'east'], 'walls': maze(6, 4, 7), 'markers': {'6,4': 1}}
ROOM = {'cols': 5, 'rows': 5, 'sivi': [1, 1, 'east'], 'markers': {'3,3': 1}}
def F(pillars, start=(1, 3), goal=(9, 3)): return {'cols': 1, 'rows': 1, 'sivi': [1, 1, 'east'], 'nav': {'size': [10, 6], 'start': list(start), 'goal': list(goal), 'pillars': [list(p) for p in pillars]}}
SEEK = """gx, gy = goal()
for step in range(200):
    if at_goal():
        break
    x, y = position()
    angle = math.degrees(math.atan2(gy - y, gx - x))
    drive(angle)
print(f'At the goal after {distance_travelled():.1f} m')
"""
FIELD = """k = 1.0
gx, gy = goal()
for step in range(300):
    if at_goal():
        break
    x, y = position()
    d = math.hypot(gx - x, gy - y)
    fx = (gx - x) / d                 # pull: 1 unit towards the goal
    fy = (gy - y) / d
    for px, py in pillars():
        r = math.hypot(x - px, y - py)
        fx = fx + k * (x - px) / r ** 3   # push: k / r², away from the pillar
        fy = fy + k * (y - py) / r ** 3
    drive(math.degrees(math.atan2(fy, fx)))
x, y = position()
print(f'Sivi ends at ({x:.2f}, {y:.2f}) after {distance_travelled():.1f} m')
"""
ESC = FIELD.replace("    drive(math.degrees(math.atan2(fy, fx)))\n", "    angle = math.degrees(math.atan2(fy, fx))\n    if math.hypot(fx, fy) < 0.3:      # stuck: the forces cancel\n        angle = angle + 90            # step sideways\n    drive(angle)\n")
GOAL = {'reach_goal': True}
tasks = [
 dict(n=1, title='Maze Runner: the right-hand rule', world=M1,
  goal='The exit of this maze is marked with a parcel. Use the <b>right-hand rule</b>: keep your right hand on the wall and you will find the exit. <b>Predict</b> how far Sivi drives.',
  why='Each step, Sivi asks three questions in order: is there an opening on my right? Take it. If not, is the way ahead open? Go on. If not, turn left. In a maze where every wall is joined to the outside wall, following one wall must lead to the exit.',
  code=RH, goalCheck={'sivi_at': [6, 4]},
  try_='Change the rule to a left-hand rule (swap right_is_clear for left_is_clear and turn_right for turn_left). Does Sivi still get out? Is the path longer or shorter?',
  q='Why does the order of the questions matter? What would happen if Sivi asked "is the way ahead open?" first?', a='Then Sivi would drive straight past openings on its right and stop following the wall: it could go round in circles. The rule works only if the right turn always wins.'),
 dict(n=2, title='When the rule fails', world=ROOM,
  goal='The same rule in a new room: the parcel is in the <b>middle</b>, not against a wall. This time a counter stops Sivi after 40 steps of the rule. <b>Predict</b>: will the right-hand rule find it?',
  why='The right-hand rule only visits squares next to a wall. A goal that touches no wall is never reached, and Sivi circles the room for ever. Without the counter, the loop would never end. A plan can be correct for one kind of world and fail in another.',
  code=RH2,
  try_='Delete <code>and moves &lt; 40</code> and run it. What happens, and what does Python say? Then put it back.',
  q='Sketch the path Sivi takes. Which squares are never visited?', a='Sivi follows the outer wall round and round: (1,1) → (5,1) → (5,5) → (1,5) → back to (1,1). The inner squares, including the parcel at (3,3), are never visited.'),
 dict(n=3, title='Head for the goal: atan2', world=F([], start=(1, 1), goal=(9, 5)),
  goal='A new kind of world: an open field in metres. Every step, work out the <b>angle</b> from Sivi to the goal and drive 0.1 m that way.',
  why='The direction from (x, y) to (gx, gy) has tan θ = Δy / Δx. <code>math.atan2(Δy, Δx)</code> gives θ in the right <b>quadrant</b> (CAST): it looks at the signs of Δy and Δx separately, which <code>math.atan(Δy / Δx)</code> cannot. <code>math.degrees</code> turns radians into degrees.',
  code=SEEK,
  try_='Test the quadrants: add <code>print(math.degrees(math.atan2(-1, -1)), math.degrees(math.atan(-1 / -1)))</code> as the first line. A goal down and to the left (south-west): which answer points the right way?',
  q='Sivi is at (1, 1) and the goal at (9, 5). What angle does Sivi drive at first?', a='Δx = 8, Δy = 4: θ = tan⁻¹(4/8) = 26.57°, first quadrant (both positive).'),
 dict(n=4, title='Pillars push: the inverse square', world=F([[5, 3.6]]),
  goal='Now there is a pillar. The goal <b>pulls</b> Sivi with 1 unit of force; the pillar <b>pushes</b> with k / r². Add the forces as vectors and drive along the resultant.',
  why='Close to the pillar the push is huge; far away it fades with 1/r², the same shape as Newton\'s gravitation and Coulomb\'s law. <code>(x - px) / r</code> is the unit vector away from the pillar, so <code>k * (x - px) / r ** 3</code> is its x-component of k / r². Adding components gives the resultant, and atan2 gives its direction.',
  code=FIELD,
  try_='Change k to 0.2. Does Sivi still miss the pillar? And k = 3?',
  q='Sivi is 2.0 m from the pillar and k = 1.0. How big is the push? And at 1.0 m?', a='k / r² = 1.0 / 2.0² = 0.25 units at 2 m; 1.0 / 1.0² = 1.00 unit at 1 m: half the distance, four times the push.'),
 dict(n=5, title='The trap: when forces cancel', world=F([[5, 3]]),
  goal='Same program, but the pillar is <b>exactly</b> between Sivi and the goal. <b>Predict</b> what happens.',
  why='On the line through the pillar, the push points straight back at Sivi. At r = 1 m the push, k / r² = 1, cancels the pull of 1 unit: the resultant is zero. Sivi stops there, rocking back and forth: a <b>local minimum</b>. Real robots meet this too, and planners add an escape rule.',
  code=FIELD,
  try_='Add the escape rule: if the resultant is smaller than 0.3, add 90° to the angle (step sideways). Does Sivi now reach the goal?',
  q='Where exactly does Sivi get stuck, and why there?', a='About 1 m before the pillar, near (4.0, 3.0): there the push k / r² = 1.0 / 1² = 1 equals the pull of 1 unit and points the opposite way, so the resultant is zero.'),
]
MW = [F([[5, 3]]), F([[5, 2], [5, 3], [5, 4]]), F([[4.5, 3], [7, 3]])]
mission = dict(n=6, kind='mission', title='Field Navigator', badgeId='L7', badge='Lesson 7 · Field Navigator', worlds=MW, worldLabel='Field', goalCheck=GOAL,
  goal='Drive Sivi from (1, 3) to the goal at (9, 3) without touching a pillar. The checker runs your program in <b>three fields</b>: one pillar in the way, a wall of three pillars, and two pillars in a line. Every one is a trap for a plain field.',
  why='Start from the Task 4 field and add an escape rule for when the forces cancel. Keep the loop limit (300 steps): Sivi must arrive well before that.',
  code=SEEK.replace("print(f'At the goal after {distance_travelled():.1f} m')\n", "print(f'Sivi is at {position()}')\n"),
  solution=ESC,
  q='Why does the escape rule turn by +90° and not +180°?', a='+180° would drive straight back the way Sivi came, into the same trap again. +90° steps sideways, off the line through the pillar, so the push gets a sideways part and carries Sivi round.')
out = []
for t in tasks + [mission]:
    t = dict(t); t.setdefault('kind', 'task')
    if 'try_' in t: t['try'] = t.pop('try_')
    sol = t.pop('solution', None); code = sol or t['code']
    specs = t.get('worlds') or [t['world']]
    for i, sp in enumerate(specs):
        r = sivi.run(code, sp, t.get('goalCheck'))
        print(t['n'], i, t['title'][:28], '|', ''.join(r['out']).strip().replace('\n', ' / ')[:90], '|', (r['error'] or '')[:110], '| pass' if r.get('passed') else '', '| frames', len(r['frames']), 'actions', r.get('actions'))
    r = sivi.run_all(code, specs, t.get('goalCheck'))
    t['expected'] = ''.join(r['out']).rstrip('\n') if not sol and not r['error'] else None
    if sol:
        rs = sivi.run_all(t['code'], specs, t.get('goalCheck') or {}); print('   starter:', (rs['error'] or '')[:110], rs['fails'][:1])
        t['_sol'] = sol
    out.append(t)
sols = {t['n']: t.pop('_sol') for t in out if '_sol' in t}
sols['5'] = ESC
json.dump({'id': 'L7', 'tasks': out}, open('/home/claude/sivi_build/l07.json', 'w'), indent=1)
json.dump(sols, open('/home/claude/sivi_build/sol7.json', 'w'), indent=1)
