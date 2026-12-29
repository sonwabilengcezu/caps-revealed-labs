# Build g11/sivi-l09/index.html from the template, the task file (l09.json from l05.py), the word cards and the checks.
import json, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sivi-l01', 'build')); import sivi_front
here = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(here, 'l09_template.html')).read()
L = json.load(open('/home/claude/sivi_build/l09.json'))
terms = [
 ('📝', 'Specification (spec)', 'An exact description of what a program must do: inputs, outputs and awkward cases.', '"a square may hold more than one parcel"'),
 ('🧩', 'Decomposition', 'Splitting a big job into small parts you can write and check one at a time.', 'the five steps of Mission Day'),
 ('🧪', 'Test case', 'One world plus the result you expect in it.', 'a 1 × 4 room, parcel at the top'),
 ('📐', 'Edge case', 'An awkward, extreme case where programs often break.', 'parcel on the start square'),
 ('🐞', 'Bug', 'A mistake that makes a program do the wrong thing.', 'the last square never searched'),
 ('🪄', 'Hallucination', 'When an AI states something false with confidence, such as a command that does not exist.', 'pick_all()'),
 ('🛑', 'Stopping distance', 'How far Sivi travels after it starts braking: u² / (2a), with a = F / m.', '3.67 m with 7 parcels'),
 ('✅', 'Responsibility', 'You own the program you hand in: you tested it and can explain every line.', 'say when you had help'),
]
cards = ''.join(f'<div class="term"><div class="ti">{i}</div><div><b>{n}</b><p>{d}</p><span>In Sivi: {e}</span></div></div>' for i, n, d, e in terms)
checks = [
 ('A program passes the one world you tried. Is it correct?', 'You do not know yet. One passing test proves only that world. Test the edge cases: empty, one square, the start square, the last square.'),
 ('The courier delivered 3 parcels but printed 1. Was it a bug in the code or a gap in the spec?', 'Both, in a way: the spec never said Sivi might start with parcels, or what "how many delivered" means then. Fix the spec, then make the code count the parcels it puts down.'),
 ('An AI answer calls sivi.scan_room(). The command list has no such command. What do you do?', 'Treat it as invented: Python will stop with an error. Write the job from commands that exist (or define the function yourself with def), then test it.'),
 ('Sivi has 4 parcels (mass 4.0 kg). Find its stopping distance at 2.0 m/s with a braking force of 3.0 N.', 'a = 3.0 / 4.0 = 0.75 m/s²; s = 2.0² / (2 × 0.75) = 2.67 m. It must brake with 3 m to go (gap 0.33 m).'),
 ('A 15-year-old wants to use Claude to help with this lesson. What does Anthropic\'s rule say?', 'Claude is for people 18 and over. Use the AI answers on this page instead, or a service whose rules allow your age, with a parent\'s or teacher\'s permission where needed.'),
 ('Why did the moth in 1947 get taped into the logbook?', 'It was the cause of a fault in the Harvard Mark II: a real insect in a relay. The team recorded it as the "first actual case of bug being found".'),
]
ck = ''.join(f'<li>{q}<details><summary>Answer</summary><p>{a}</p></details></li>' for q, a in checks)
t = t.replace('SIVI_SVG', sivi_front.svg(False, 300)).replace('STA_SVG', sivi_front.svg(True, 360)).replace('TERMS', cards).replace('CHECKS', ck).replace('LESSON_JSON', json.dumps(L, ensure_ascii=False))
open(os.path.join(here, '..', 'index.html'), 'w').write(t); print('built', len(t))
