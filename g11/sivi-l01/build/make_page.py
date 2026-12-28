# Build g11/sivi-l01/index.html from the template, the task file (l01.json from l01.py) and the Sivi drawing.
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here)
import sivi_front
t = open(os.path.join(here, 'l01_template.html')).read()
L = json.load(open('/home/claude/sivi_build/l01.json'))
checks = [("Sivi's floor sensor reports \"parcel here\", the program decides to pick it up, and the gripper lifts it. Name the three steps of the robot loop in order.", "Sense (the floor sensor), think (the program decides), act (the gripper lifts the parcel)."),
 ('Sivi drives 3 m east and then 4 m north. Give the distance travelled and the displacement (size and direction, two decimals).', 'Distance 7 m. Displacement R = √(3² + 4²) = 5.00 m at tan⁻¹(4/3) = 53.13° north of east.'),
 ('Why did Pattis give Karel only a handful of commands?', 'So that beginners learn the ideas of programming (order, planning, debugging) without a complicated language getting in the way.'),
 ('A program crashes at line 7 of 12. Which lines did the robot carry out?', 'Lines 1 to 6 fully; line 7 failed, and lines 8 to 12 never ran. Programs stop at the first error.')]
ck = ''.join(f'<li>{q}<details><summary>Answer</summary><p>{a}</p></details></li>' for q, a in checks)
t = t.replace('<div class="terms">', '<div class="terms">', 1)
t = t.replace('SIVI_SVG', sivi_front.svg(False, 300)).replace('STA_SVG', sivi_front.svg(True, 360)).replace('CHECKS', ck).replace('LESSON_JSON', json.dumps(L, ensure_ascii=False))
open(os.path.join(here, '..', 'index.html'), 'w').write(t); print('built', len(t))
