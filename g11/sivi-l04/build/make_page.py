# Build g11/sivi-l04/index.html from the template, the task file (l04.json from l04.py), the word cards and the checks.
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sivi-l01', 'build')); import sivi_front
here = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(here, 'l04_template.html')).read()
L = json.load(open('/home/claude/sivi_build/l04.json'))
terms = [
 ('❓', 'Condition', 'A question with the answer True or False. Sensors and comparisons give conditions.', '<code>markers_present()</code>, <code>need &lt;= motor_max()</code>'),
 ('🔀', 'if', 'Run the indented lines only when the condition is True; otherwise skip them.', '<code>if markers_present():</code>'),
 ('↩️', 'else', 'The lines to run when the if condition is False. It lines up with its if.', '<code>else:</code> → take the long way'),
 ('⚖️', 'Comparison', '<code>==</code> equal, <code>!=</code> not equal, <code>&lt;</code> <code>&gt;</code> less or greater, <code>&lt;=</code> <code>&gt;=</code> or equal. The answer is True or False.', '<code>12.23 &lt;= 15</code> is True'),
 ('🟰', '= or ==', 'One equals sign stores a value in a variable; two compare two values.', '<code>angle = 20</code> vs <code>angle == 20</code>'),
 ('🚪', 'break', 'Leave the loop at once; Python carries on after the loop.', 'stop at the first angle that is too steep'),
 ('📐', 'Tilt sensor', 'Measures how steeply something is tilted. In real robots and phones it is an accelerometer.', '<code>ramp_angle()</code>'),
 ('⛰️', 'Inclined plane', 'A flat surface tilted at an angle θ to the horizontal: a ramp.', 'the 20° ramp'),
 ('↘️', 'Weight components', 'On a ramp, mg splits into mg sin θ down the slope and mg cos θ into the ramp.', '20°: 6.70 N and 18.42 N'),
 ('⬆️', 'Normal force on a ramp', 'The ramp pushes back at right angles to its surface: N = mg cos θ, less than mg.', '20°: N = 18.42 N'),
 ('🧽', 'Friction on a ramp', 'Kinetic friction f<sub>k</sub> = μ<sub>k</sub>N = μ<sub>k</sub>mg cos θ, against the motion: down the slope while Sivi climbs.', '20°: 5.53 N'),
 ('🔋', 'Motor limit', 'The largest push the motors can give. If a climb needs more, the wheels spin.', '15 N'),
 ('🧮', 'Linear inequality', 'Like an equation, but with ≤, ≥, &lt; or &gt;. Solve it the same way; flip the sign only when you multiply or divide by a negative number.', '(2.0 + 0.5n) × 5.376 ≤ 15'),
]
cards = ''.join(f'<div class="term"><div class="ti">{i}</div><div><b>{n}</b><p>{d}</p><span>In Sivi: {e}</span></div></div>' for i, n, d, e in terms)
checks = [
 ('What does Python do with the lines under <code>if markers_present():</code> when there is no parcel?', 'It skips them: the condition is False, so the indented lines do not run, and Python carries on with the next line at the same indent as the if.'),
 ('Sivi (2.0 kg) is on a 20° ramp. Find the component of its weight down the slope, the normal force and the kinetic friction (μ<sub>k</sub> = 0.30).', 'mg sin θ = 2.0 × 9.8 × sin 20° = 6.70 N down the slope; N = mg cos θ = 2.0 × 9.8 × cos 20° = 18.42 N; f<sub>k</sub> = μ<sub>k</sub>N = 0.30 × 18.42 = 5.53 N. At constant speed F = 6.70 + 5.53 = 12.23 N.'),
 ('How many 0.5 kg parcels can Sivi carry up a 15° ramp? Each kilogram needs 9.8 × (sin 15° + 0.30 cos 15°) = 5.376 N, and the motors give at most 15 N.', '(2.0 + 0.5n) × 5.376 ≤ 15 ⇒ 2.0 + 0.5n ≤ 2.790 ⇒ 0.5n ≤ 0.790 ⇒ n ≤ 1.58. n is a whole number of parcels, so at most <b>1 parcel</b>.'),
 ('What is wrong with <code>if angle = 20:</code>?', 'One = stores a value, which is not allowed in an if. To compare, write <code>if angle == 20:</code>.'),
 ('A wheelchair ramp must not be steeper than 1:12 (SANS 10400-S). What angle is that?', 'tan θ = 1/12 ⇒ θ = tan⁻¹(1/12) ≈ 4.76°: far gentler than Sivi\'s 30°.'),
 ('In Task 4, why is a loop with <code>break</code> a good way to find the steepest ramp?', 'The loop tests the angles in order; the first one that needs more than 15 N is too steep, so there is no reason to test any more: break stops the loop there, and the angle before it is the answer.'),
]
ck = ''.join(f'<li>{q}<details><summary>Answer</summary><p>{a}</p></details></li>' for q, a in checks)
t = t.replace('SIVI_SVG', sivi_front.svg(False, 300)).replace('STA_SVG', sivi_front.svg(True, 360)).replace('TERMS', cards).replace('CHECKS', ck).replace('LESSON_JSON', json.dumps(L, ensure_ascii=False))
open(os.path.join(here, '..', 'index.html'), 'w').write(t); print('built', len(t))
