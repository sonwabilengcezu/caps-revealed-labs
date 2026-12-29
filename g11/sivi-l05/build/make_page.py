# Build g11/sivi-l05/index.html from the template, the task file (l05.json from l05.py), the word cards and the checks.
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sivi-l01', 'build')); import sivi_front
here = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(here, 'l05_template.html')).read()
L = json.load(open('/home/claude/sivi_build/l05.json'))
terms = [
 ('📏', 'Distance sensor', 'Measures how far away a wall or object is. An ultrasonic one times an echo: d = vt/2.', '<code>distance_ahead()</code> → 7.0'),
 ('📦', 'Variable', 'A named box that holds a value. Storing a new value replaces the old one.', '<code>d = distance_ahead()</code>'),
 ('🔢', 'Counter', 'A variable that starts at 0 and goes up by one each time something happens.', '<code>blocks = blocks + 1</code>'),
 ('🧮', 'Measurement', 'A number from a sensor, with a unit. Check it against another way of measuring.', 'sensor 5.0 m, count 5 blocks'),
 ('⚖️', "Newton's second law", 'The net force on an object equals its mass times its acceleration: F<sub>net</sub> = ma, so a = F/m.', '3 N / 3.0 kg = 1.0 m·s⁻²'),
 ('🛑', 'Deceleration', 'Acceleration that slows an object down (against its velocity).', 'a = 1.5 m·s⁻²'),
 ('📐', 'Stopping distance', 'How far an object moves while braking to rest: s = u²/(2a).', '2.00 m with 2 parcels'),
 ('🔍', 'Discriminant', 'For ax² + bx + c = 0, Δ = b² − 4ac tells how many real roots there are: 2, 1 or none.', 'here Δ = u² − 2ad'),
 ('✳️', '** (power)', 'Python for "to the power of". <code>^</code> means something else.', '<code>u**2</code> = u²'),
 ('🔀', 'elif', 'else if: a second question, asked only when the if before it was False.', '<code>elif disc == 0:</code>'),
]
cards = ''.join(f'<div class="term"><div class="ti">{i}</div><div><b>{n}</b><p>{d}</p><span>In Sivi: {e}</span></div></div>' for i, n, d, e in terms)
checks = [
 ('A wall is 2.00 m away. How long does the ultrasonic echo take (sound at 343 m/s)?', 't = 2d / v = 2 × 2.00 / 343 = 0.01166 s, about 11.66 ms.'),
 ('Sivi carries 1 parcel (m = 2.5 kg). Find its deceleration and its stopping distance from 2 m/s.', 'a = F/m = 3 / 2.5 = 1.20 m·s⁻² (against the motion). s = u²/(2a) = 2² / (2 × 1.20) = 1.67 m.'),
 ('With 1 parcel, Sivi brakes 2 m from the wall. Use the discriminant to decide whether it stops in time.', 'Δ = u² − 2ad = 4 − 2 × 1.20 × 2 = −0.80 &lt; 0: no real root, so Sivi stops in time, 2 − 1.67 = 0.33 m from the wall.'),
 ('With no parcels, Sivi brakes 1 m from the wall. What happens?', 'a = 1.5 m·s⁻²: Δ = 4 − 2 × 1.5 × 1 = 1 &gt; 0, so it hits the wall, at √1 = 1.00 m/s.'),
 ('What does <code>blocks = blocks + 1</code> do, and why can\'t it be true in maths?', 'Python works out the right side first (the old value plus 1) and stores it back in blocks. It is an instruction, not an equation: = means "store", not "equals".'),
 ('Why does the K53 rule use seconds, not metres?', 'The distance needed to stop grows with speed; a time gap gives more metres at higher speed automatically (at 120 km/h, 2 s is 66.7 m).'),
]
ck = ''.join(f'<li>{q}<details><summary>Answer</summary><p>{a}</p></details></li>' for q, a in checks)
t = t.replace('SIVI_SVG', sivi_front.svg(False, 300)).replace('STA_SVG', sivi_front.svg(True, 360)).replace('TERMS', cards).replace('CHECKS', ck).replace('LESSON_JSON', json.dumps(L, ensure_ascii=False))
open(os.path.join(here, '..', 'index.html'), 'w').write(t); print('built', len(t))
