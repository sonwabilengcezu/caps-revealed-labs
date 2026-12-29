# Build g11/sivi-l07/index.html from the template, the task file (l07.json from l05.py), the word cards and the checks.
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sivi-l01', 'build')); import sivi_front
here = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(here, 'l07_template.html')).read()
L = json.load(open('/home/claude/sivi_build/l07.json'))
terms = [
 ('🗺️', 'Path planning', 'Choosing how a robot gets from where it is to its goal without hitting anything.', 'a maze rule, a field'),
 ('✋', 'Right-hand rule', 'Keep your right hand on the wall: turn right if you can, else go ahead, else turn left.', 'escapes a maze whose walls join the outside'),
 ('🧲', 'Potential field', 'Every point gets a direction: the goal pulls, obstacles push; the robot follows the resultant.', 'pull + Σ k / r²'),
 ('📉', 'Inverse square', 'A force that falls off as 1 / r²: half the distance, four times the force.', 'k / r²: gravitation, Coulomb'),
 ('➕', 'Resultant', 'The single vector equal to all the vectors added together, by components.', 'F<sub>x</sub> = Σ x-parts, F<sub>y</sub> = Σ y-parts'),
 ('🧭', 'atan2', 'The angle of a vector from its two components, in the correct quadrant.', '<code>math.atan2(-1, -1)</code> → −135°'),
 ('🕳️', 'Local minimum', 'A place where the forces cancel before the goal: the robot stops there.', '1 m before a pillar in line'),
 ('🚪', 'Escape rule', 'An extra rule for when the plan gets stuck.', 'step sideways (+90°) when |F| < 0.3'),
]
cards = ''.join(f'<div class="term"><div class="ti">{i}</div><div><b>{n}</b><p>{d}</p><span>In Sivi: {e}</span></div></div>' for i, n, d, e in terms)
checks = [
 ('A goal is at (Δx, Δy) = (−3, 3) from Sivi. What does math.atan2 give (in degrees), and what does tan⁻¹(Δy/Δx) give?', 'atan2 gives 135° (second quadrant: up and to the left). tan⁻¹(3/−3) = tan⁻¹(−1) = −45°, pointing down and to the right: the wrong quadrant.'),
 ('A pillar pushes with k / r² and k = 1.0. How strong is the push at 0.5 m, 1.0 m and 2.0 m?', '4.00, 1.00 and 0.25 units: halve the distance, four times the push.'),
 ('Sivi is at (2, 3), the goal at (9, 3), one pillar at (4, 3). Find the resultant force (pull 1 unit, k = 1.0).', 'Pull: (+1, 0). Push: k / r² with r = 2 m, away from the pillar: (−0.25, 0). Resultant: (+0.75, 0), heading 0°.'),
 ('Why does the right-hand rule never find a parcel in the middle of an empty room?', 'The rule only visits squares next to a wall, so Sivi goes round the outside for ever. The parcel touches no wall.'),
 ('Where does Sivi stop when one pillar is exactly in line with the goal, and why there?', 'About 1 m before the pillar: there the push k / r² = 1.0 / 1² = 1 unit equals the pull of 1 unit, in the opposite direction. The resultant is zero.'),
 ('Shannon\'s Theseus found its way through the maze on the second try without a mistake. What did it do differently from our right-hand rule?', 'It remembered: relays stored which way led on from each square during the first, trial-and-error run. The right-hand rule remembers nothing and does the same thing every time.'),
]
ck = ''.join(f'<li>{q}<details><summary>Answer</summary><p>{a}</p></details></li>' for q, a in checks)
t = t.replace('SIVI_SVG', sivi_front.svg(False, 300)).replace('STA_SVG', sivi_front.svg(True, 360)).replace('TERMS', cards).replace('CHECKS', ck).replace('LESSON_JSON', json.dumps(L, ensure_ascii=False))
open(os.path.join(here, '..', 'index.html'), 'w').write(t); print('built', len(t))
