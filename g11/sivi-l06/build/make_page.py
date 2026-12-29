# Build g11/sivi-l06/index.html from the template, the task file (l06.json from l05.py), the word cards and the checks.
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sivi-l01', 'build')); import sivi_front
here = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(here, 'l06_template.html')).read()
L = json.load(open('/home/claude/sivi_build/l06.json'))
terms = [
 ('🎛️', 'Controller', 'The part of a robot that decides what the motors do, from what the sensors say.', 'thrust = mg + kp × error − kd × v'),
 ('➡️', 'Open loop', 'Set the motors and never check the result.', '<code>fly(weight)</code> and hope'),
 ('🔁', 'Closed loop (feedback)', 'Measure the result, compare it with the target, correct, and repeat.', '<code>error = 2.0 - altitude()</code> every step'),
 ('🎯', 'Error', 'Target minus measured value: how far off you are, with a sign.', '2.0 − 1.80 = +0.20 m'),
 ('📈', 'Gain', 'A number you choose that sets how strongly the controller reacts.', 'kp = 4 N per metre'),
 ('🅿️', 'P-control', 'Correction proportional to the error: the further away, the harder you push back.', '<code>kp * error</code>'),
 ('🛞', 'Damping', 'A correction against the velocity that makes the bounce die away, like a shock absorber.', '<code>- kd * climb_rate()</code>'),
 ('🚁', 'Thrust', 'The upward push of the rotors, in newtons.', '<code>fly(19.6)</code>'),
 ('🌍', 'Universal gravitation', 'Every two masses attract: F = GMm/r². At a planet\'s surface this gives g = GM/R².', 'g on the Moon = 1.61 m/s²'),
 ('🧪', 'Scientific notation in Python', '<code>6.67e-11</code> means 6.67 × 10⁻¹¹.', '<code>G = 6.67e-11</code>'),
]
cards = ''.join(f'<div class="term"><div class="ti">{i}</div><div><b>{n}</b><p>{d}</p><span>In Sivi: {e}</span></div></div>' for i, n, d, e in terms)
checks = [
 ('A 2.0 kg drone hovers on Mars (g = 3.71 m/s²). What thrust do the rotors give, and what is the net force?', 'Thrust = weight = mg = 2.0 × 3.71 = 7.42 N. The net force is zero: 7.42 N up, 7.42 N down.'),
 ('Use g = GM/R² with M = 5.97 × 10²⁴ kg and R = 6.378 × 10⁶ m. What is g at Earth\'s surface?', 'g = 6.67 × 10⁻¹¹ × 5.97 × 10²⁴ / (6.378 × 10⁶)² = 9.79 m/s², the 9.8 m/s² on the CAPS data sheet.'),
 ('The drone is at 1.80 m, the target is 2.00 m and kp = 4. What does the P term add to the thrust?', 'error = 2.00 − 1.80 = 0.20 m; kp × error = 4 × 0.20 = 0.80 N extra thrust, upward.'),
 ('Someone writes <code>error = altitude() - 2.0</code>. What will the drone do?', 'The sign is flipped: below the target the "correction" lowers the thrust, so the drone runs away from the target, down to the floor (or up to the roof).'),
 ('Why does P-control alone keep a drone bouncing, while a car slowly stops by itself when you let go of the pedal?', 'The car has friction and air resistance that remove speed. In our model nothing removes the drone\'s speed, so it swings like a mass on a spring. The kd term plays the part of the friction.'),
 ('Why did Ingenuity need its own feedback controller instead of a pilot on Earth?', 'Radio signals take minutes to travel between Earth and Mars. A hover needs corrections many times a second, so the loop has to run on board.'),
]
ck = ''.join(f'<li>{q}<details><summary>Answer</summary><p>{a}</p></details></li>' for q, a in checks)
t = t.replace('SIVI_SVG', sivi_front.svg(False, 300)).replace('STA_SVG', sivi_front.svg(True, 360)).replace('TERMS', cards).replace('CHECKS', ck).replace('LESSON_JSON', json.dumps(L, ensure_ascii=False))
open(os.path.join(here, '..', 'index.html'), 'w').write(t); print('built', len(t))
