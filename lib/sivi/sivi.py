import json
# Sivi's world: a grid robot for "Launchpad with Sivi" (SVD STEM Institute, CAPS Revealed).
# Sivi is inspired by Karel the Robot, created by Richard E. Pattis at Stanford University (book, 1981).
# This file is original code. It runs the learner's program and records every action as a frame
# that the page animates. Coordinates: x = avenue (east), y = street (north), (1, 1) is the bottom-left corner.
import sys, math

DIRS = ['east', 'north', 'west', 'south']
STEP = {'east': (1, 0), 'north': (0, 1), 'west': (-1, 0), 'south': (0, -1)}
OPP = {'east': 'west', 'west': 'east', 'north': 'south', 'south': 'north'}
MAX_ACTIONS = 2000
MAX_LINES = 200000


# Floors (Lesson 3 on): effective friction coefficients for Sivi's wheels on each floor. MODEL VALUES for the simulation,
# not measured: tiles grip less than carpet. Sivi's mass with its battery pack is 2.0 kg; g = 9.8 m/s^2 (CAPS data sheet).
FLOORS = {'tiles': {'mu_s': 0.40, 'mu_k': 0.30}, 'carpet': {'mu_s': 0.70, 'mu_k': 0.55}}
SIVI_MASS = 2.0
G = 9.8
# Ramps (Lesson 4 on): MODEL VALUES. The motors can push with at most MOTOR_MAX newtons along the ground; each parcel
# in the bag adds PARCEL_MASS kilograms. Driving up a ramp at constant speed needs F = m g sin(theta) + mu_k m g cos(theta).
MOTOR_MAX = 15.0
PARCEL_MASS = 0.5
# Braking (Lesson 5 on): MODEL VALUES. Sivi cruises at SPEED m/s; brake() applies a constant braking force BRAKE_FORCE N,
# so a = F / m (m includes the parcels). With d metres to the wall, x = u t - a t^2 / 2 reaches d when
# (a/2) t^2 - u t + d = 0: discriminant u^2 - 2 a d. < 0: stops in time; = 0: just touches; > 0: hits the wall at sqrt(disc) m/s.
SPEED = 2.0
BRAKE_FORCE = 3.0


class SiviError(Exception):
    """Sivi refuses an action (a wall, no marker...) or the program runs too long."""


class World:
    def __init__(self, spec):
        self.cols = int(spec.get('cols', 6))
        self.rows = int(spec.get('rows', 4))
        s = spec.get('sivi', [1, 1, 'east'])
        self.x, self.y, self.d = int(s[0]), int(s[1]), s[2]
        self.start = (self.x, self.y)
        self.bag = spec.get('bag', 0)  # number of markers Sivi carries; 'inf' = unlimited
        self.bag = math.inf if self.bag == 'inf' else int(self.bag)
        self.markers = {}
        for k, n in spec.get('markers', {}).items():
            x, y = (int(v) for v in k.split(','))
            self.markers[(x, y)] = int(n)
        self.floors = {}
        for k, name in spec.get('floors', {}).items():
            x, y = (int(v) for v in k.split(','))
            self.floors[(x, y)] = name
        self.mass = float(spec.get('mass', SIVI_MASS))
        # ramps: "x,y": [angle in degrees, uphill direction]
        self.ramps = {}
        for k, v in spec.get('ramps', {}).items():
            x, y = (int(q) for q in k.split(','))
            self.ramps[(x, y)] = (float(v[0]), v[1])
        self.walls = set()
        for x, y, side in spec.get('walls', []):
            self.add_wall(int(x), int(y), side)
        self.frames = []
        self.api_names = set()
        self.out = []
        self.actions = 0
        self.dist = 0
        self.frame('start', None)

    def add_wall(self, x, y, side):
        dx, dy = STEP[side]
        self.walls.add((x, y, side))
        self.walls.add((x + dx, y + dy, OPP[side]))

    def blocked(self, x, y, side):
        dx, dy = STEP[side]
        nx, ny = x + dx, y + dy
        if nx < 1 or ny < 1 or nx > self.cols or ny > self.rows:
            return True
        return (x, y, side) in self.walls

    def line(self):
        f = sys._getframe(1)
        while f is not None:
            if f.f_code.co_filename == '<sivi>':
                return f.f_lineno
            f = f.f_back
        return None

    def user_vars(self, f=None):
        f = f or getattr(self, 'last_frame', None) if f is None and getattr(self, 'use_last', False) else (f or sys._getframe(1))
        while f is not None and f.f_code.co_filename != '<sivi>':
            f = f.f_back
        if f is None:
            return {}
        out = {}
        for k, v in list(f.f_locals.items()):
            if k.startswith('_') or k in self.api_names or callable(v) or k == 'math':
                continue
            if isinstance(v, (bool, int, float, str, tuple, list)):
                r = repr(round(v, 4) if isinstance(v, float) else v)
                out[k] = r if len(r) <= 40 else r[:37] + '...'
        return out

    def frame(self, act, line, msg=None):
        o = getattr(self, 'off', 0.0); ox, oy = STEP[self.d]
        self.frames.append({'v': self.user_vars(),'a': act, 'x': round(self.x + o * ox, 4) if o else self.x, 'y': round(self.y + o * oy, 4) if o else self.y, 'd': self.d, 'line': line,
                            'm': {f'{x},{y}': n for (x, y), n in self.markers.items() if n},
                            'bag': None if self.bag == math.inf else self.bag,
                            'out': len(self.out), 'msg': msg, 'dist': self.dist, 'stack': list(getattr(self, 'stack', []))})

    def count(self):
        self.actions += 1
        if self.actions > MAX_ACTIONS:
            raise SiviError('Sivi stopped after 2 000 actions, the most one run allows. Either a loop never ends, '
                            'or the plan makes Sivi do too much. If the same lines repeat for ever, fix the loop; '
                            'if not, find a plan with fewer actions.')

    # ---- actions ----
    def stopped(self, ln):
        if getattr(self, 'braked', False):
            raise SiviError(f'Line {ln}: Sivi has braked to a stop. In this world brake() is the last driving command.')

    def distance_ahead(self):
        """Distance sensor: metres of free floor in front of Sivi, up to the next wall."""
        if getattr(self, 'braked', False): return round(self.gap, 4)
        n, x, y = 0, self.x, self.y
        while not self.blocked(x, y, self.d):
            dx, dy = STEP[self.d]; x += dx; y += dy; n += 1
        return float(n)

    def brake(self):
        self.count(); ln = self.line(); self.stopped(ln)
        d = self.distance_ahead(); a = BRAKE_FORCE / self.total_mass(); disc = SPEED ** 2 - 2 * a * d
        if disc > 1e-9:
            self.off = d; self.frame('brake', ln)
            v = math.sqrt(disc)
            self.frame('bump', ln, f'Too late: Sivi hits the wall at {v:.2f} m/s.')
            raise SiviError(f'Line {ln}: Sivi braked with {d:g} m to go and hit the wall at {v:.2f} m/s (discriminant u² − 2ad = {disc:.2f} > 0).')
        if disc > -1e-9:
            self.off = d; self.frame('brake', ln)
            self.frame('bump', ln, 'Sivi just touches the wall: no safety margin.')
            raise SiviError(f'Line {ln}: Sivi braked with {d:g} m to go and just touches the wall (discriminant = 0): no safety margin.')
        st = SPEED ** 2 / (2 * a)
        self.off = st; self.braked = True; self.gap = d - st; self.dist += st
        self.frame('brake', ln, f'Stopped {self.gap:.2f} m from the wall.')

    def move(self):
        self.count()
        ln = self.line(); self.stopped(ln)
        if self.blocked(self.x, self.y, self.d):
            self.frame('bump', ln, f'Sivi bumped into a wall at ({self.x}, {self.y}) facing {self.d}.')
            raise SiviError(f'Line {ln}: Sivi cannot move: a wall is in front at ({self.x}, {self.y}) facing {self.d}.')
        dx, dy = STEP[self.d]
        r = self.ramps.get((self.x + dx, self.y + dy))
        if r and r[1] == self.d:
            need = self.force_up(r[0], (self.x + dx, self.y + dy))
            if need > MOTOR_MAX + 1e-9:
                self.frame('bump', ln, f'The wheels spin: the {r[0]:g}° ramp needs {need:.2f} N, the motors give at most {MOTOR_MAX:g} N.')
                raise SiviError(f'Line {ln}: Sivi cannot climb the {r[0]:g}° ramp: it needs {need:.2f} N, but the motors give at most {MOTOR_MAX:g} N.')
        self.x += dx
        self.y += dy
        self.dist += 1
        self.frame('move', ln)

    def total_mass(self):
        return self.mass + PARCEL_MASS * (0 if self.bag == math.inf else self.bag)

    def force_up(self, angle, cell):
        t = math.radians(angle); mu = FLOORS[self.floors.get(cell, 'tiles')]['mu_k']
        return self.total_mass() * G * (math.sin(t) + mu * math.cos(t))

    def ramp_angle(self):
        dx, dy = STEP[self.d]
        r = self.ramps.get((self.x + dx, self.y + dy))
        a = r[0] if r and r[1] == self.d and not self.blocked(self.x, self.y, self.d) else 0
        return int(a) if float(a).is_integer() else a

    def turn_left(self):
        self.count(); self.stopped(self.line())
        self.d = DIRS[(DIRS.index(self.d) + 1) % 4]
        self.frame('turn', self.line())

    def pick_marker(self):
        self.count()
        ln = self.line()
        if self.markers.get((self.x, self.y), 0) == 0:
            self.frame('bump', ln, f'No marker to pick up at ({self.x}, {self.y}).')
            raise SiviError(f'Line {ln}: Sivi found no marker to pick up at ({self.x}, {self.y}).')
        self.markers[(self.x, self.y)] -= 1
        self.bag += 1
        self.frame('pick', ln)

    def put_marker(self):
        self.count()
        ln = self.line()
        if self.bag <= 0:
            self.frame('bump', ln, 'Sivi has no markers in the bag.')
            raise SiviError(f'Line {ln}: Sivi has no markers in the bag to put down.')
        self.markers[(self.x, self.y)] = self.markers.get((self.x, self.y), 0) + 1
        self.bag -= 1
        self.frame('put', ln)

    # ---- sensors (questions Sivi can ask) ----
    def front_is_clear(self):
        return not self.blocked(self.x, self.y, self.d)

    def left_is_clear(self):
        return not self.blocked(self.x, self.y, DIRS[(DIRS.index(self.d) + 1) % 4])

    def right_is_clear(self):
        return not self.blocked(self.x, self.y, DIRS[(DIRS.index(self.d) + 3) % 4])

    def markers_present(self):
        return self.markers.get((self.x, self.y), 0) > 0


class _Out:
    def __init__(self, w):
        self.w = w

    def write(self, s):
        self.w.out.append(s)

    def flush(self):
        pass


def api(w):
    """The names a learner's program can use."""
    return {
        'move': w.move, 'turn_left': w.turn_left,
        'pick_marker': w.pick_marker, 'put_marker': w.put_marker,
        'front_is_clear': w.front_is_clear, 'front_is_blocked': lambda: not w.front_is_clear(),
        'left_is_clear': w.left_is_clear, 'right_is_clear': w.right_is_clear,
        'markers_present': w.markers_present, 'no_markers_present': lambda: not w.markers_present(),
        'facing_east': lambda: w.d == 'east', 'facing_north': lambda: w.d == 'north',
        'facing_west': lambda: w.d == 'west', 'facing_south': lambda: w.d == 'south',
        'bag_has_markers': lambda: w.bag > 0,
        'position': lambda: (w.x, w.y),
        'displacement': lambda: (w.x - w.start[0], w.y - w.start[1]),
        'distance_travelled': lambda: w.dist,
        'floor': lambda: w.floors.get((w.x, w.y), 'tiles'),
        'mu_k': lambda: FLOORS[w.floors.get((w.x, w.y), 'tiles')]['mu_k'],
        'mu_s': lambda: FLOORS[w.floors.get((w.x, w.y), 'tiles')]['mu_s'],
        'mass': lambda: w.mass, 'g': G,
        'ramp_angle': w.ramp_angle, 'ramp_ahead': lambda: w.ramp_angle() > 0,
        'motor_max': lambda: MOTOR_MAX, 'total_mass': w.total_mass,
        'bag_count': lambda: (0 if w.bag == math.inf else w.bag),
        'distance_ahead': w.distance_ahead, 'brake': w.brake, 'speed': lambda: SPEED, 'brake_force': lambda: BRAKE_FORCE,
        'math': math,
    }


def check(w, goal):
    """Return a list of failed goal descriptions (empty = mission passed)."""
    bad = []
    if 'sivi_at' in goal and [w.x, w.y] != list(goal['sivi_at']):
        bad.append(f"Sivi should end at ({goal['sivi_at'][0]}, {goal['sivi_at'][1]}), not ({w.x}, {w.y}).")
    if 'facing' in goal and w.d != goal['facing']:
        bad.append(f"Sivi should end facing {goal['facing']}, not {w.d}.")
    if 'markers' in goal:
        want = {tuple(int(v) for v in k.split(',')): n for k, n in goal['markers'].items()}
        for (x, y), n in want.items():
            have = w.markers.get((x, y), 0)
            if have != n:
                bad.append(f'Corner ({x}, {y}) should hold {n} marker(s), not {have}.')
        if goal.get('exact_markers'):
            for (x, y), n in w.markers.items():
                if n and (x, y) not in want:
                    bad.append(f'Corner ({x}, {y}) should be empty but holds {n} marker(s).')
    if 'defines' in goal or 'min_functions' in goal:
        import ast
        try:
            tree = ast.parse(getattr(w, 'code', '') or '')
            defs = {n.name: n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)}
        except SyntaxError:
            defs = {}
        for name in goal.get('defines', []):
            if name not in defs:
                bad.append(f"Define your own function {name}() with def, and use it.")
        if len(defs) < goal.get('min_functions', 0):
            bad.append(f"Use at least {goal['min_functions']} functions that you define yourself (you have {len(defs)}).")
        used = {n.func.id for n in ast.walk(tree) if isinstance(n, ast.Call) and isinstance(n.func, ast.Name)} if defs else set()
        for name in defs:
            if name not in used:
                bad.append(f"You defined {name}() but never called it. A definition only teaches the word; a call uses it.")
    if goal.get('loops'):
        import ast
        try:
            tree = ast.parse(getattr(w, 'code', '') or '')
            nl = sum(isinstance(n, (ast.For, ast.While)) for n in ast.walk(tree))
        except SyntaxError:
            nl = 0
        if nl < goal['loops']:
            bad.append(f"Use a loop (for or while): the corridor's length is unknown, so a list of move() lines cannot work in every world.")
    if 'safe_stop' in goal:
        g = goal['safe_stop']
        if not getattr(w, 'braked', False):
            bad.append('Sivi must brake to a safe stop before the wall: use brake().')
        elif w.gap > g + 1e-9:
            bad.append(f'Sivi stopped safely, but {w.gap:.2f} m from the wall: the loading dock is the last {g:g} m. Drive closer before braking.')
    if goal.get('ifs'):
        import ast
        try:
            ni = sum(isinstance(n, ast.If) for n in ast.walk(ast.parse(getattr(w, 'code', '') or '')))
        except SyntaxError:
            ni = 0
        if ni < goal['ifs']:
            bad.append('Use an if (with else): the ramp is different in each world, so Sivi has to decide which way to go.')
    if 'printed' in goal:
        text = ''.join(w.out)
        for p in goal['printed']:
            if p not in text:
                bad.append(f'Your output should include: {p}')
    return bad


def run(code, spec, goal=None):
    """Run a learner's program in a fresh world. Returns a dict the page can animate."""
    if isinstance(spec.get('goal'), dict):
        # a world may carry its own goal (bonus worlds: each world has its own target piers); it adds to the task's goal
        goal = dict(goal or {}, **spec['goal'])
    w = World(spec)
    w.code = code
    ns = api(w)
    w.api_names = set(ns)
    ns['__name__'] = '__main__'
    err = None
    lines = [0]
    last = {'line': None, 'n': 0}
    old_out, old_trace = sys.stdout, sys.gettrace()

    def flush_line():
        # the previous line ran without moving Sivi (an assignment, a print, a loop header...): give it its own step
        if last['line'] is not None and len(w.frames) == last['n']:
            if w.frames and w.frames[-1]['a'] == 'ret' and last.get('rv') is not None:
                # back from a function: show the calling line again only if it stored or printed something
                if len(w.out) == last['ro'] and w.user_vars(w.last_frame) == last['rv']:
                    last['rv'] = None
                    return
            last['rv'] = None
            w.frame('line', last['line'])
            if len(w.frames) > MAX_ACTIONS * 3:
                # the step recorder is full. Thinking (lines that do not move Sivi) counts as steps too, so a long
                # calculation can end here as well as a loop that never ends: name both, with the numbers
                raise SiviError(f'Python stopped after {MAX_ACTIONS * 3:,} steps'.replace(',', ' ') +
                                f' (Sivi did {w.actions} actions; the other steps were lines of thinking). Either a loop never ends, '
                                'or the program does a lot of work. If the same lines repeat for ever, fix the loop; if not, find a way to do less work.')

    w.stack = []

    def tracer(frame, event, arg):
        co = frame.f_code
        if co.co_filename == '<sivi>' and event in ('call', 'return') and not co.co_name.startswith('<'):
            # a function the learner defined: its call and its return are steps of their own
            back = frame.f_back
            caller = back.f_lineno if back is not None and back.f_code.co_filename == '<sivi>' else None
            if not (event == 'call' and last['line'] == caller and len(w.frames) == last['n']):
                flush_line()   # the calling line is shown by the call step itself
            if event == 'call':
                args = ', '.join(f'{k}={repr(frame.f_locals[k])}' for k in co.co_varnames[:co.co_argcount] if k in frame.f_locals)
                w.stack.append(co.co_name)
                w.frame('call', caller, json.dumps({'fn': co.co_name, 'args': args, 'def': co.co_firstlineno}))
            else:
                w.frame('ret', caller, json.dumps({'fn': co.co_name, 'value': repr(arg)[:40]}))
                if w.stack:
                    w.stack.pop()
                # back in the calling line: if it stores the value, that gets its own step
                last['line'] = caller; last['n'] = len(w.frames); w.last_frame = back
                last['ro'] = len(w.out); last['rv'] = w.user_vars(back)
                return tracer
            last['line'] = None
            return tracer
        if co.co_filename == '<sivi>' and event == 'line':
            lines[0] += 1
            if lines[0] > MAX_LINES:
                raise SiviError(f'Python stopped after running {MAX_LINES:,} lines.'.replace(',', ' ') +
                                ' Either a loop never ends, or the program does far too much work. '
                                'If the same lines repeat for ever, fix the loop; if not, find a way to do less work.')
            flush_line()
            last['line'] = frame.f_lineno
            w.last_frame = frame
            last['n'] = len(w.frames)
        return tracer

    sys.stdout = _Out(w)
    try:
        sys.settrace(tracer)
        exec(compile(code, '<sivi>', 'exec'), ns)
        sys.settrace(None)
        w.use_last = True
        flush_line()
    except SiviError as e:
        err = str(e)
    except SyntaxError as e:
        err = f'Line {e.lineno}: Python could not read this line ({e.msg}). Check brackets, colons and spelling.'
    except NameError as e:
        name = str(e).split("'")[1] if "'" in str(e) else str(e)
        ln = None
        tb = e.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == '<sivi>':
                ln = tb.tb_lineno
            tb = tb.tb_next
        err = f"Line {ln}: Sivi does not know the word '{name}'. Check the spelling, or define it first."
    except Exception as e:
        ln = None
        tb = e.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == '<sivi>':
                ln = tb.tb_lineno
            tb = tb.tb_next
        err = f'Line {ln}: {type(e).__name__}: {e}'
    finally:
        sys.settrace(old_trace)
        sys.stdout = old_out
    w.frame('end', None, err)
    fails = check(w, goal) if (goal and not err) else []
    # the score strip (bonus worlds): Sivi's actions that happened, and the parcel or brick lifts among them
    acts = {k: sum(f['a'] == k for f in w.frames) for k in ('move', 'turn', 'pick', 'put', 'brake')}
    return {'frames': w.frames, 'out': w.out, 'error': err, 'fails': fails,
            'passed': bool(goal) and not err and not fails,
            'end': [w.x, w.y, w.d], 'dist': w.dist, 'disp': [w.x - w.start[0], w.y - w.start[1]],
            'actions': sum(acts.values()), 'lifts': acts['pick'] + acts['put']}


def run_all(code, specs, goal):
    """Run the same program in several worlds (a mission). Every world's result is summarised; the page shows the
    world where a rule of the world (a wall, a ramp too steep, no parcel) stopped the program first, else the first
    world that failed a check, else the first world."""
    results = [run(code, s, goal) for s in specs]
    summary = [{'world': i, 'passed': r['passed'], 'error': r['error'], 'fails': r['fails'], 'actions': r['actions'], 'lifts': r['lifts']}
               for i, r in enumerate(results)]
    idx = next((i for i, r in enumerate(results) if r['error']), None)
    if idx is None: idx = next((i for i, r in enumerate(results) if not r['passed']), 0)
    r = results[idx]; r['world'] = idx; r['of'] = len(results); r['summary'] = summary
    return r
