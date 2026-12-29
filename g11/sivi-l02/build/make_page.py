# Build g11/sivi-l02/index.html from the template, the task file (l02.json from l02.py), the word cards and the call tree.
import json, os, html, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sivi-l01', 'build')); import sivi_front
here = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(here, 'l02_template.html')).read()
L = json.load(open('/home/claude/sivi_build/l02.json'))
terms = [
 ('🪓', 'Decomposition', 'Splitting a big job into smaller jobs until each one is easy to do and to test.', 'Round Trip → four legs → small turns and moves'),
 ('🏷️', 'Function', 'A named block of steps that does one job. You write it once and use it many times.', '<code>turn_right()</code>'),
 ('✍️', 'Define (def)', 'Teach Python a new function: its name, its parameters and its body. Defining runs nothing.', '<code>def turn_right():</code>'),
 ('📞', 'Call', 'Use a function: Python jumps into its body, runs it, and comes back to the line after the call.', '<code>turn_right()</code>'),
 ('📦', 'Body', 'The indented lines under <code>def</code>. Indentation (four spaces) is how Python knows they belong to the function.', 'the three <code>turn_left()</code> lines'),
 ('🔌', 'Parameter', 'An input slot in the definition: a variable that gets its value when the function is called.', '<code>def report(name):</code>'),
 ('🎯', 'Argument', 'The actual value you pass in a call. It fills the parameter.', "<code>report('Stop A')</code>"),
 ('↩️', 'Return value', 'The value a function hands back with <code>return</code>. The call is replaced by it.', '<code>R = distance_from_home()</code>'),
 ('🧩', 'Composition', 'Building bigger things from smaller ones: functions from functions, and data from data.', '<code>step_back()</code> from <code>turn_around()</code> from <code>turn_left()</code>'),
 ('🧺', 'Tuple', 'Several values composed into one value, in brackets. Unpack it into separate variables.', '<code>x, y = position()</code>'),
 ('🫥', 'Abstraction', 'Using a part by its name and its job, without thinking about how it works inside.', 'calling <code>turn_right()</code> without counting left turns'),
 ('📚', 'Call stack', 'The list of functions that are running right now, each waiting for the one it called.', '📚 inside <code>turn_around()</code> ← <code>step_back()</code>'),
 ('📋', 'Pre- and postcondition', 'What must be true before a function runs, and what is true after it.', 'pre: home, facing east · post: on A, facing north'),
 ('⭕', 'Closed path', 'A path that ends where it started. Its resultant displacement is zero: Σ Δx = 0 and Σ Δy = 0.', 'Round Trip: 14 m driven, R = 0.00 m'),
 ('📐', 'Components', 'The parts of a vector along x and y. Add vectors by adding their components.', '<code>dx, dy = displacement()</code>'),
]
cards = ''.join(f'<div class="term"><div class="ti">{i}</div><div><b>{n}</b><p>{d}</p><span>In Sivi: {e}</span></div></div>' for i, n, d, e in terms)
checks = [
 ('What is the difference between defining a function and calling it?', 'Defining (<code>def</code>) teaches Python the name and the body; nothing runs. Calling it (<code>name()</code>) runs the body, every time it is called.'),
 ('<code>def f(n):</code> … and later <code>f(3)</code>. Which is the parameter and which is the argument?', '<code>n</code> is the parameter (the slot in the definition); <code>3</code> is the argument (the value passed in the call).'),
 ('Sivi drives 3 m east, 2 m north, 5 m west, 2 m south and 2 m east. Give the distance travelled and the resultant displacement.', 'Distance 14 m. Components: Σ Δx = 3 − 5 + 2 = 0 m, Σ Δy = 2 − 2 = 0 m, so R = 0 m: a closed path.'),
 ('Three force vectors acting on a body form a closed triangle, head to tail. What is the resultant force, and what does it tell you about the body?', 'The resultant is zero: the forces are in equilibrium, so the body stays at rest or moves at constant velocity (Newton\'s first law).'),
 ('A function <code>turn_right()</code> has the third <code>turn_left()</code> without indentation. What does Sivi actually do when you call it?', 'Only two left turns, a turn-around (180°). The unindented line is not in the body: it ran once, when Python read the definition.'),
 ('Why do engineers give each function one job?', 'It can be tested on its own, given a clear name, reused, and fixed in one place. Big programs become compositions of small tested parts.'),
]
ck = ''.join(f'<li>{q}<details><summary>Answer</summary><p>{a}</p></details></li>' for q, a in checks)

# call tree of the Round Trip solution
def box(x, y, w, label, fill, ink='#fff', mono=True):
    f = 'JetBrains Mono,ui-monospace,monospace' if mono else 'Inter,system-ui,sans-serif'
    return f'<rect x="{x - w/2}" y="{y - 17}" width="{w}" height="34" rx="9" fill="{fill}"/><text x="{x}" y="{y + 5}" text-anchor="middle" font-family="{f}" font-size="13" font-weight="700" fill="{ink}">{html.escape(label)}</text>'
def line(x1, y1, x2, y2): return f'<line x1="{x1}" y1="{y1 + 17}" x2="{x2}" y2="{y2 - 17}" stroke="#8a96ad" stroke-width="2"/>'
W = 560
top = (W / 2, 30); legs = [(80, 110, 'go_to_A()'), (215, 110, 'go_to_B()'), (350, 110, 'go_to_C()'), (480, 110, 'go_home()')]
mid = [(300, 178, 'turn_right()'), (470, 178, 'turn_around()')]
base = [(70, 270, 'move()'), (190, 270, 'turn_left()'), (320, 270, 'pick_marker()'), (450, 270, 'displacement()')]
svg = [f'<svg viewBox="0 0 {W} 300" role="img" aria-label="Call tree of the Round Trip program" style="width:100%;height:auto">']
for x, y, _ in legs: svg.append(line(*top, x, y))
# legs that call words you teach: B and home call turn_right(); home calls turn_around(); both call turn_left()
for li, mi in [(1, 0), (3, 0), (3, 1)]: svg.append(line(legs[li][0], legs[li][1], mid[mi][0], mid[mi][1]))
for x, y, _ in mid: svg.append(line(x, y, base[1][0], base[1][1]))
# every leg also uses the basic words directly: one thin line down to a shared bar above the gold row
bus = 238
for x, y, _ in legs: svg.append(f'<line x1="{x}" y1="{y + 17}" x2="{x}" y2="{bus}" stroke="#b9c2d3" stroke-width="1.4" stroke-dasharray="4 3"/>')
svg.append(f'<line x1="{legs[0][0]}" y1="{bus}" x2="{legs[3][0]}" y2="{bus}" stroke="#b9c2d3" stroke-width="1.4" stroke-dasharray="4 3"/>')
for x, y, _ in base: svg.append(f'<line x1="{x}" y1="{bus}" x2="{x}" y2="{y - 17}" stroke="#b9c2d3" stroke-width="1.4" stroke-dasharray="4 3"/>')
svg.append(box(*top, 160, 'Round Trip', '#13203a', '#f2b632', False))
for x, y, l in legs: svg.append(box(x, y, 112, l, '#1a1aa3'))
for x, y, l in mid: svg.append(box(x, y, 130, l, '#1f6fb2'))
for x, y, l in base: svg.append(box(x, y, 124, l, '#f2b632', '#13203a'))
svg.append('<text x="8" y="296" font-family="Inter,system-ui,sans-serif" font-size="12" fill="#8a96ad">gold = words Sivi already knows · blue = words you teach it · dashed = each leg also uses these</text></svg>')
t = t.replace('SIVI_SVG', sivi_front.svg(False, 300)).replace('STA_SVG', sivi_front.svg(True, 360)).replace('TERMS', cards).replace('CHECKS', ck).replace('CALLTREE_SVG', ''.join(svg)).replace('LESSON_JSON', json.dumps(L, ensure_ascii=False))
open(os.path.join(here, '..', 'index.html'), 'w').write(t); print('built', len(t))
