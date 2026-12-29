# Build g11/sivi-l03/index.html from the template, the task file (l03.json from l03.py), the word cards and the checks.
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sivi-l01', 'build')); import sivi_front
here = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(here, 'l03_template.html')).read()
L = json.load(open('/home/claude/sivi_build/l03.json'))
terms = [
 ('🔁', 'Loop', 'Code that repeats. The repeated lines are the loop\'s body, indented under the loop header.', '<code>for step in range(5):</code>'),
 ('🔂', 'Iteration', 'One pass through the body of a loop.', '5 iterations = 5 moves'),
 ('🔢', 'for and range()', 'Repeat a fixed number of times. <code>range(n)</code> gives 0, 1, …, n − 1.', '<code>range(5)</code> → 0 1 2 3 4'),
 ('🏷️', 'Loop variable', 'The name that takes the next value on every pass of a for loop.', '<code>step</code> = 0, 1, 2, …'),
 ('⏳', 'while', 'Repeat as long as a condition is True. The condition is checked before every pass.', '<code>while front_is_clear():</code>'),
 ('❓', 'Condition', 'A question with the answer True or False. Sensors give conditions.', '<code>markers_present()</code>'),
 ('➕', 'Counter', 'A variable that goes up by one each time something happens.', '<code>moves += 1</code>'),
 ('🪆', 'Nested loop', 'A loop inside another loop: the inner one finishes completely on every pass of the outer one.', 'pick up while parcels, inside drive to the end'),
 ('🧱', 'Off-by-one error', 'A loop that runs one time too many or too few: counting corners instead of gaps.', '<code>range(6)</code> in a 6-block corridor'),
 ('♾️', 'Infinite loop', 'A loop whose condition never becomes False, because the body never changes what it tests. Sivi stops a program that runs too long.', '<code>while front_is_clear(): print(\'going\')</code>'),
 ('⚙️', 'Actuator', 'The part that makes the robot move: motor, gearbox and wheel.', 'two DC motors'),
 ('🛑', 'Static friction', 'Holds an object still; at most f<sub>s,max</sub> = μ<sub>s</sub>N. To start moving, the push must be bigger.', 'tiles: 0.40 × 2.0 × 9.8 = 7.84 N'),
 ('🧽', 'Kinetic friction', 'Acts against the motion of a moving object: f<sub>k</sub> = μ<sub>k</sub>N.', 'carpet: 10.78 N'),
 ('⬆️', 'Normal force', 'The push of a surface on an object, at right angles to the surface. On a level floor N = mg.', 'N = 2.0 × 9.8 = 19.6 N'),
 ('⚖️', 'Constant velocity', 'No acceleration, so the net force is zero (Newton\'s first law): forward push = friction.', 'F<sub>motor</sub> = f<sub>k</sub>'),
]
cards = ''.join(f'<div class="term"><div class="ti">{i}</div><div><b>{n}</b><p>{d}</p><span>In Sivi: {e}</span></div></div>' for i, n, d, e in terms)
checks = [
 ('How many times does <code>for i in range(7):</code> run its body, and what is the last value of <code>i</code>?', '7 times; the last value is 6 (range starts at 0 and stops before 7).'),
 ('You know a corridor is 10 blocks long. Write the shortest program that drives Sivi from one end to the other, two ways.', '<code>for i in range(9): move()</code> (9 gaps, not 10), or <code>while front_is_clear(): move()</code>.'),
 ('Sivi (2.0 kg) drives at constant speed on carpet (μ<sub>k</sub> = 0.55). What is the motor force? What is the net force?', 'F<sub>motor</sub> = f<sub>k</sub> = μ<sub>k</sub>mg = 0.55 × 2.0 × 9.8 = 10.78 N. The net force is 0 N, because the velocity is constant (Newton\'s first law).'),
 ('Sivi stands still on tiles (μ<sub>s</sub> = 0.40). The motor pushes with 6.00 N. Does Sivi start to move?', 'No. Static friction can hold up to μ<sub>s</sub>mg = 0.40 × 2.0 × 9.8 = 7.84 N, which is more than 6.00 N, so friction matches the push and Sivi stays still.'),
 ('Why does a while loop suit a corridor of unknown length better than a for loop?', 'A for loop needs the number of repetitions in advance; a while loop asks the sensor before every pass and stops when the wall is reached, whatever the length.'),
 ('A loop never stops. Name the usual cause.', 'Its condition never becomes False: nothing in the body changes what the condition tests (for example <code>while front_is_clear(): print(\'going\')</code>: Sivi never moves, so the front stays clear).'),
]
ck = ''.join(f'<li>{q}<details><summary>Answer</summary><p>{a}</p></details></li>' for q, a in checks)
t = t.replace('SIVI_SVG', sivi_front.svg(False, 300)).replace('STA_SVG', sivi_front.svg(True, 360)).replace('TERMS', cards).replace('CHECKS', ck).replace('LESSON_JSON', json.dumps(L, ensure_ascii=False))
open(os.path.join(here, '..', 'index.html'), 'w').write(t); print('built', len(t))
