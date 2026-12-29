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
# Sivi Playground gadgets (bonus worlds only; a world switches each one on with its own spec key). MODEL VALUES unless
# marked CAPS. Water cannon: nozzle exit speed PUMP_SPEED m/s at NOZZLE_H m above the ground, angle 0-80 degrees, 1 L a
# shot; a shot puts a fire out if it lands within 0.5 m of the centre of the burning block. Field sensor: E = kQ/r^2 with
# K_COULOMB from the CAPS data sheet. Mirrors: 45-degree floor mirrors, law of reflection (angle in = angle out).
PUMP_SPEED = 7.0
NOZZLE_H = 0.5
NOZZLE_MAX = 80.0
# Hover drone (Lesson 6): Sivi's drone has the same 2.0 kg mass; its rotors give an upward thrust from 0 to HOVER_MAX newtons
# (rotors push, they cannot pull down). Each fly(T) is one time step of HOVER_DT seconds: a = T/m - g, then v += a dt, h += v dt
# (semi-implicit Euler). The hall roof is the world's 'roof' (4.0 m); the floor stops a fall. Model values, not a real drone.
HOVER_MAX = 30.0
# Field navigation (Lesson 7): Sivi drives in continuous metres; each drive(angle) moves NAV_STEP m at that heading
# (degrees, anticlockwise from east). Pillars have radius NAV_PILLAR m and Sivi NAV_SIVI m: closer than their sum is a crash.
NAV_STEP = 0.1
NAV_PILLAR = 0.5
NAV_SIVI = 0.2
NAV_REACH = 0.15
HOVER_DT = 0.1
K_COULOMB = 9.0e9
HIT_TOL = 0.5
BOUNCE = {('/', 'east'): 'north', ('/', 'north'): 'east', ('/', 'west'): 'south', ('/', 'south'): 'west',
          ('\\', 'east'): 'south', ('\\', 'south'): 'east', ('\\', 'west'): 'north', ('\\', 'north'): 'west'}


class SiviError(Exception):
    """Sivi refuses an action (a wall, no marker...) or the program runs too long."""


# ---- Lesson 8: signs Sivi's camera can see (6 x 6 pixels, 1 = lit) and fixed example sets ----
SIGN_N = 6
SIGN_SHAPES = {'left': ["..#..", ".#...", "#####", ".#...", "..#.."], 'right': ["..#..", "...#.", "#####", "...#.", "..#.."]}


def sign_image(label, ox, oy, flips):
    """A 5 x 5 arrow placed at (ox, oy) in a 6 x 6 picture, row by row from the top; the pixels in flips are noise."""
    p = [0] * (SIGN_N * SIGN_N)
    for r, row in enumerate(SIGN_SHAPES[label]):
        for c, ch in enumerate(row):
            if ch == '#': p[(r + oy) * SIGN_N + c + ox] = 1
    for i in flips: p[i] = 1 - p[i]
    return p


def sign_set(n, seed, oys=(0, 1), noise=2):
    """n signs, left and right in turn, each shifted by up to one pixel and with noise pixels flipped (same every run)."""
    import random
    rng = random.Random(seed); out = []
    for k in range(n):
        lab = ('left', 'right')[k % 2]; ox = rng.choice((0, 1)); oy = rng.choice(oys)
        fl = [rng.randrange(SIGN_N * SIGN_N) for _ in range(noise)]
        out.append((sign_image(lab, ox, oy, fl), lab))
    return out


EXAMPLE_SETS = {'training': (40, 1, (0, 1)), 'test': (40, 2, (0, 1)), 'top': (40, 3, (0,)), 'low': (40, 4, (1,))}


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
        self.gadgets(spec)
        self.frame('start', None)

    # ---------------- Sivi Playground gadgets: each is off unless the world's spec switches it on ----------------
    def gadgets(self, spec):
        cell = lambda k: tuple(int(v) for v in k.split(','))
        self.res = None          # the world's resource count for the score strip (None: this world has none)
        self.ev = None           # a one-frame event for the page to draw (a spray, a reading, a beam, a drop)
        self._fxlast = None
        # parcels with masses (Rickety Bridge): "x,y": [kg, ...], the last one on top; a bridge rated bridge_N newtons
        self.pm = None
        if 'masses' in spec:
            self.pm = {cell(k): [float(m) for m in v] for k, v in spec['masses'].items()}
            self.bagm = []
        self.bridge_N = float(spec['bridge_N']) if 'bridge_N' in spec else None
        if self.bridge_N is not None: self.res = 0
        # water cannon (Fire Line)
        self.fires = None
        if 'fires' in spec:
            self.fires = {cell(k) for k in spec['fires']}
            self.water = int(spec.get('water', 6)); self.pump = float(spec.get('pump', PUMP_SPEED)); self.res = 0
        # hidden charged sphere (Signal Hunt): [x, y, depth in m, charge in nC]
        self.sphere = None
        if 'sphere' in spec:
            x, y, dep, q = spec['sphere']; self.sphere = (int(x), int(y), float(dep), float(q)); self.res = 0
        # drone (Drone Drop): {h: height m, u: speed m/s, x0: start x}; clinic pads on row 1
        self.drone = None
        if 'drone' in spec:
            d = spec['drone']; self.drone = {'h': float(d['h']), 'u': float(d['u']), 'x': float(d.get('x0', 1)), 't': 0.0}
            self.pads = [int(k.split(',')[0]) for k in spec.get('pads', [])]; self.served = []
            self.boxes = int(spec.get('boxes', len(self.pads))); self.res = 0
        # mirrors and laser (Mirror Relay)
        # hover drone (Lesson 6): {g, place, alt0, roof, gusts: [[t, dv], ...]}; a gust changes the climb rate by dv at time t
        # field navigation (Lesson 7): {size: [W, H], start: [x, y], goal: [x, y], pillars: [[x, y], ...]}
        # road signs (Lesson 8): {"x,y": [label, [36 pixels]]}; the camera sees the sign on Sivi's square
        self.signs = None
        if 'signs' in spec:
            self.signs = {cell(k): (v[0], [int(b) for b in v[1]]) for k, v in spec['signs'].items()}
        self.nav = None
        if 'nav' in spec:
            n = spec['nav']
            self.nav = {'W': float(n['size'][0]), 'H': float(n['size'][1]), 'x': float(n['start'][0]), 'y': float(n['start'][1]), 'a': 0.0,
                        'goal': [float(v) for v in n['goal']], 'pillars': [[float(a), float(b)] for a, b in n.get('pillars', [])], 'dist': 0.0}
        self.hv = None
        if 'hover' in spec:
            h = spec['hover']
            self.hv = {'g': float(h['g']), 'place': h.get('place', 'Earth'), 'h': float(h.get('alt0', 0.0)), 'v': 0.0, 't': 0.0, 'T': 0.0,
                       'roof': float(h.get('roof', 4.0)), 'gusts': [[float(t), float(dv)] for t, dv in h.get('gusts', [])], 'hist': []}
        self.mirrors = None
        if 'mirrors' in spec:
            self.mirrors = {cell(k): m for k, m in spec['mirrors'].items()}
            L = spec['laser']; self.las = ((int(L[0]), int(L[1])), L[2]); self.rec = tuple(int(v) for v in spec['receiver']); self.res = 0

    def fx_state(self):
        f = {}
        if self.pm is not None: f['pm'] = {f'{x},{y}': v[-1] for (x, y), v in self.pm.items() if v}; f['bagm'] = round(sum(self.bagm), 4)
        if self.fires is not None: f['fires'] = sorted(f'{x},{y}' for x, y in self.fires); f['water'] = self.water
        if self.drone is not None: f['drone'] = [round(self.drone['x'], 4), self.drone['h'], round(self.drone['t'], 4)]; f['served'] = list(self.served)
        if self.nav is not None: f['nav'] = [round(self.nav['x'], 4), round(self.nav['y'], 4), round(self.nav['a'], 3)]
        if self.hv is not None: f['hv'] = [round(self.hv['t'], 4), round(self.hv['h'], 4), round(self.hv['v'], 4), round(self.hv['T'], 4)]
        if self.mirrors is not None: f['mir'] = {f'{x},{y}': m for (x, y), m in self.mirrors.items()}
        return f

    def beam(self):
        """Trace the laser through the mirrors: the cells it crosses and whether it reaches the receiver."""
        (x, y), d = self.las; path = [(x, y)]; lit = False
        for _ in range(4 * self.cols * self.rows + 4):
            dx, dy = STEP[d]; x += dx; y += dy
            if not (1 <= x <= self.cols and 1 <= y <= self.rows):
                path.append((x, y)); break
            path.append((x, y))
            if (x, y) == self.rec:
                lit = True; break
            if (x, y) in self.mirrors: d = BOUNCE[(self.mirrors[(x, y)], d)]
        return path, lit

    def bridge_check(self, ln, nxt):
        # Rickety Bridge: Sivi reads the sign and refuses to drive onto the bridge if it and its load weigh too much
        if self.bridge_N is None or self.floors.get(nxt) != 'bridge': return
        wt = self.total_mass() * G
        if wt > self.bridge_N + 1e-9:
            self.frame('bump', ln, f'The sign says {self.bridge_N:g} N. Sivi and its load weigh {wt:.2f} N: Sivi stays off the bridge.')
            raise SiviError(f'Line {ln}: Sivi and its load weigh {wt:.2f} N (mg with m = {self.total_mass():.2f} kg), but the bridge is rated for {self.bridge_N:g} N. Sivi will not drive onto it.')
        if self.floors.get((self.x, self.y)) != 'bridge': self.res += 1     # a new crossing starts

    def fire_check(self, ln, nxt):
        if self.fires is not None and nxt in self.fires:
            self.frame('bump', ln, 'Too hot: Sivi will not drive into a burning block.')
            raise SiviError(f'Line {ln}: the block ahead, ({nxt[0]}, {nxt[1]}), is burning. Put it out first; Sivi will not drive into a fire.')

    def need(self, what, ok):
        if not ok: raise SiviError(f'Line {self.line()}: {what} is not part of this world.')

    # --- water cannon ---
    def landing(self, angle):
        t = math.radians(angle); vx, vy = self.pump * math.cos(t), self.pump * math.sin(t)
        tf = (vy + math.sqrt(vy * vy + 2 * G * NOZZLE_H)) / G     # y = h + vy t - g t^2 / 2 = 0, the positive root
        return vx * tf, tf

    def spray(self, angle):
        self.need('spray()', self.fires is not None); self.count(); ln = self.line()
        try: angle = float(angle)
        except (TypeError, ValueError): raise SiviError(f'Line {ln}: spray() needs an angle in degrees, a number, not {angle!r}.')
        if not 0 <= angle <= NOZZLE_MAX:
            self.frame('bump', ln, f'The nozzle turns from 0 to {NOZZLE_MAX:g} degrees, not {angle:.2f}.')
            raise SiviError(f'Line {ln}: the nozzle turns from 0 to {NOZZLE_MAX:g} degrees, not {angle:.2f}. (Is that a root you should reject?)')
        if self.water <= 0:
            self.frame('bump', ln, 'The water tank is empty.')
            raise SiviError(f'Line {ln}: the water tank is empty: every litre is used.')
        self.water -= 1; self.res += 1
        R, tf = self.landing(angle); dx, dy = STEP[self.d]; k = round(R)
        c = (self.x + dx * k, self.y + dy * k); hit = k >= 1 and abs(R - k) <= HIT_TOL and c in self.fires
        if hit: self.fires.discard(c)
        self.ev = {'spray': [round(angle, 3), round(R, 4), round(tf, 4), hit, self.pump, NOZZLE_H]}
        self.frame('spray', ln, f'{angle:.1f}°: the water lands {R:.2f} m ahead after {tf:.2f} s' + (' and puts the fire out.' if hit else ': no fire there.'))
        return round(R, 4)

    def fire_ahead(self):
        self.need('fire_ahead()', self.fires is not None)
        dx, dy = STEP[self.d]; x, y = self.x, self.y; k = 0
        while not self.blocked(x, y, self.d):
            x += dx; y += dy; k += 1
            if (x, y) in self.fires: return float(k)
        return 0.0

    # --- field sensor ---
    def field_strength(self):
        self.need('field_strength()', self.sphere is not None); self.count(); ln = self.line()
        sx, sy, dep, q = self.sphere
        r2 = (self.x - sx) ** 2 + (self.y - sy) ** 2 + dep ** 2
        E = K_COULOMB * q * 1e-9 / r2; self.res += 1
        self.ev = {'read': round(E, 6)}
        self.frame('read', ln, f'E = {E:.3f} N/C')
        return E

    # --- drone ---
    def fall_time(self):
        return math.sqrt(2 * self.drone['h'] / G)

    def wait(self, dt):
        self.need('wait()', self.drone is not None); self.count(); ln = self.line()
        try: dt = float(dt)
        except (TypeError, ValueError): raise SiviError(f'Line {ln}: wait() needs a time in seconds, a number.')
        if dt <= 0: raise SiviError(f'Line {ln}: wait({dt:g}): time only runs forward. Give a positive number of seconds.')
        d = self.drone; d['x'] += d['u'] * dt; d['t'] += dt; self.res += 1
        if d['x'] > self.cols + 0.5:
            self.frame('fly', ln, 'The drone has flown off the map.')
            raise SiviError(f'Line {ln}: the drone has flown past the end of the map (x = {d["x"]:.2f} m) without releasing every box.')
        self.frame('fly', ln)

    def release(self):
        self.need('release()', self.drone is not None); self.count(); ln = self.line(); d = self.drone
        if self.boxes <= 0: raise SiviError(f'Line {ln}: the drone has no boxes left.')
        self.boxes -= 1; tf = self.fall_time(); xl = d['x'] + d['u'] * tf
        near = min(self.pads, key=lambda p: abs(p - xl)) if self.pads else None
        hit = near is not None and abs(near - xl) <= HIT_TOL and near not in self.served
        self.ev = {'drop': [round(d['x'], 4), round(xl, 4), round(tf, 4), d['h'], d['u'], hit]}
        if hit:
            self.served.append(near)
            self.frame('drop', ln, f'Released at x = {d["x"]:.2f} m: the box falls for {tf:.2f} s and lands at {xl:.2f} m, on the clinic pad.')
            return round(xl, 4)
        off = xl - near if near is not None else 0
        self.frame('drop', ln, f'The box lands at {xl:.2f} m: {abs(off):.2f} m {"past" if off > 0 else "short of"} the pad.')
        raise SiviError(f'Line {ln}: released at x = {d["x"]:.2f} m, the box fell for {tf:.2f} s and landed at x = {xl:.2f} m, '
                        f'{abs(off):.2f} m {"past" if off > 0 else "short of"} the clinic pad at {near} m. It must land within {HIT_TOL} m.')

    def drive(self, angle):
        """Drive NAV_STEP m at heading angle (degrees, anticlockwise from east) in a field world."""
        self.need('drive()', self.nav is not None); self.count(); ln = self.line(); d = self.nav
        try: angle = float(angle)
        except (TypeError, ValueError): raise SiviError(f'Line {ln}: drive() needs an angle in degrees, a number.')
        if angle != angle: raise SiviError(f'Line {ln}: drive() got "not a number". Check the angle calculation (a division by zero?).')
        r = math.radians(angle); d['a'] = angle % 360
        d['x'] += NAV_STEP * math.cos(r); d['y'] += NAV_STEP * math.sin(r); d['dist'] += NAV_STEP
        for px, py in d['pillars']:
            if math.hypot(d['x'] - px, d['y'] - py) < NAV_PILLAR + NAV_SIVI:
                self.frame('bump', ln, f'Sivi hits the pillar at ({px:g}, {py:g}).')
                raise SiviError(f'Line {ln}: Sivi hit the pillar at ({px:g}, {py:g}): it came closer than {NAV_PILLAR + NAV_SIVI:.1f} m to its centre (pillar {NAV_PILLAR} m + Sivi {NAV_SIVI} m).')
        if not (NAV_SIVI <= d['x'] <= d['W'] - NAV_SIVI and NAV_SIVI <= d['y'] <= d['H'] - NAV_SIVI):
            self.frame('bump', ln, 'Sivi hits the edge of the field.')
            raise SiviError(f'Line {ln}: Sivi drove off the edge of the field at ({d["x"]:.2f}, {d["y"]:.2f}).')
        self.frame('drive', ln)

    def camera(self):
        """Sivi's camera: the 36 pixels of the sign on its square (all 0 if there is none), row by row from the top."""
        self.need('camera()', self.signs is not None); ln = self.line()
        lab_img = self.signs.get((self.x, self.y)); p = list(lab_img[1]) if lab_img else [0] * (SIGN_N * SIGN_N)
        self.ev = {'cam': p}; self.frame('look', ln)
        return p

    def show(self, values):
        """Draw 36 numbers as a 6 x 6 picture above the board (a camera image, or a set of weights)."""
        self.need('show()', self.signs is not None); ln = self.line()
        try: vals = [float(v) for v in values]
        except (TypeError, ValueError): raise SiviError(f'Line {ln}: show() needs a list of 36 numbers.')
        if len(vals) != SIGN_N * SIGN_N: raise SiviError(f'Line {ln}: show() needs a list of 36 numbers; this one has {len(vals)}.')
        self.ev = {'show': [round(v, 3) for v in vals]}; self.frame('show', ln)

    def fly(self, T):
        """One time step of the hover drone with rotor thrust T newtons (0 to HOVER_MAX; rotors cannot pull down)."""
        self.need('fly()', self.hv is not None); self.count(); ln = self.line(); d = self.hv
        try: T = float(T)
        except (TypeError, ValueError): raise SiviError(f'Line {ln}: fly() needs a thrust in newtons, a number.')
        if T != T: raise SiviError(f'Line {ln}: fly() got "not a number". Check the calculation of the thrust.')
        note = None
        if T > HOVER_MAX: note = f'Asked for {T:.2f} N; the rotors give at most {HOVER_MAX:g} N.'; T = HOVER_MAX
        elif T < 0: note = f'Asked for {T:.2f} N; rotors cannot pull down, so the thrust is 0 N.'; T = 0.0
        t0 = d['t']
        for tg, dv in d['gusts']:
            if t0 - 1e-9 <= tg < t0 + HOVER_DT - 1e-9:
                d['v'] += dv; note = (note + ' ' if note else '') + f'A gust changes the climb rate by {dv:+.2f} m/s.'
        a = T / self.mass - d['g']
        if d['h'] <= 0 and a <= 0 and d['v'] <= 0: a = 0.0        # resting on the floor: the floor pushes back
        d['v'] += a * HOVER_DT; d['h'] += d['v'] * HOVER_DT; d['t'] = round(t0 + HOVER_DT, 9); d['T'] = T
        if d['h'] <= 0:
            if d['v'] < -1.0: note = (note + ' ' if note else '') + f'The drone hits the floor at {-d["v"]:.2f} m/s.'
            d['h'] = 0.0; d['v'] = 0.0
        d['hist'].append([d['t'], round(d['h'], 4)])
        if d['h'] >= d['roof']:
            d['h'] = d['roof']; self.frame('bump', ln, f'The drone hits the roof at {d["roof"]:g} m.')
            w8 = self.mass * d['g']
            why = (f' The thrust was {T:.2f} N, more than the weight here ({w8:.2f} N), so the drone kept speeding up.' if T > w8 + 1e-9
                   else f' It was still climbing at {d["v"]:.2f} m/s: nothing slowed it down in time.')
            raise SiviError(f'Line {ln}: the drone hit the roof ({d["roof"]:g} m) at t = {d["t"]:.1f} s.' + why)
        self.frame('hover', ln, note)

    def next_pad(self):
        self.need('next_pad()', self.drone is not None)
        ahead = [p for p in self.pads if p not in self.served]
        return float(min(ahead)) if ahead else None

    # --- mirrors ---
    def turn_mirror(self):
        self.need('turn_mirror()', self.mirrors is not None); self.count(); ln = self.line(); c = (self.x, self.y)
        if c not in self.mirrors:
            self.frame('bump', ln, f'There is no mirror at ({self.x}, {self.y}).')
            raise SiviError(f'Line {ln}: there is no mirror at ({self.x}, {self.y}) to turn.')
        self.mirrors[c] = '\\' if self.mirrors[c] == '/' else '/'; self.res += 1
        self.frame('mirror', ln, f'Mirror at ({self.x}, {self.y}) turned to {self.mirrors[c]}')

    def fire_laser(self):
        self.need('fire_laser()', self.mirrors is not None); self.count(); ln = self.line()
        path, lit = self.beam(); self.ev = {'laser': [[x, y] for x, y in path], 'lit': lit}
        self.frame('laser', ln, 'The receiver is lit!' if lit else 'The beam misses the receiver.')
        return lit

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
        if getattr(self, 'res', None) is not None or getattr(self, 'pm', None) is not None or getattr(self, 'hv', None) is not None or getattr(self, 'nav', None) is not None or getattr(self, 'signs', None) is not None:
            # gadget state: written only when it changes (the page looks back for the last one); events on their own frame
            f = self.fx_state(); k = json.dumps(f, sort_keys=True)
            if k != self._fxlast: self.frames[-1]['fx'] = f; self._fxlast = k
            if self.ev is not None: self.frames[-1]['ev'] = self.ev; self.ev = None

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
        if self.res is not None or self.pm is not None:
            self.fire_check(ln, (self.x + dx, self.y + dy)); self.bridge_check(ln, (self.x + dx, self.y + dy))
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
        if getattr(self, 'pm', None) is not None:      # parcels with their own masses (Rickety Bridge)
            return self.mass + sum(self.bagm) + PARCEL_MASS * max(0, self.bag - len(self.bagm))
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
        if self.pm is not None:
            st = self.pm.get((self.x, self.y)); self.bagm.append(st.pop() if st else PARCEL_MASS)
        self.frame('pick', ln)

    def put_marker(self):
        self.count()
        ln = self.line()
        if self.bag <= 0:
            self.frame('bump', ln, 'Sivi has no markers in the bag.')
            raise SiviError(f'Line {ln}: Sivi has no markers in the bag to put down.')
        self.markers[(self.x, self.y)] = self.markers.get((self.x, self.y), 0) + 1
        self.bag -= 1
        if self.pm is not None:
            self.pm.setdefault((self.x, self.y), []).append(self.bagm.pop() if self.bagm else PARCEL_MASS)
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
    } | gadget_api(w)


def gadget_api(w):
    """Extra names, only in the bonus worlds that have the gadget."""
    ns = {}
    if w.pm is not None or w.bridge_N is not None:
        ns.update({'parcel_mass': lambda: (w.pm.get((w.x, w.y)) or [0.0])[-1] if w.pm is not None else 0.0,
                   'bridge_limit': lambda: w.bridge_N, 'world_size': lambda: (w.cols, w.rows)})
    if w.fires is not None:
        ns.update({'spray': w.spray, 'fire_ahead': w.fire_ahead, 'pump_speed': lambda: w.pump,
                   'nozzle_height': lambda: NOZZLE_H, 'water_left': lambda: w.water})
    if w.sphere is not None:
        ns.update({'field_strength': w.field_strength, 'sphere_charge': lambda: w.sphere[3],
                   'sphere_depth': lambda: w.sphere[2], 'world_size': lambda: (w.cols, w.rows)})
    if w.drone is not None:
        ns.update({'wait': w.wait, 'release': w.release, 'next_pad': w.next_pad, 'drone_x': lambda: round(w.drone['x'], 9),
                   'drone_height': lambda: w.drone['h'], 'drone_speed': lambda: w.drone['u'], 'clock': lambda: round(w.drone['t'], 9)})
    if w.nav is not None:
        n = w.nav
        ns.update({'drive': w.drive, 'position': lambda: (round(n['x'], 4), round(n['y'], 4)), 'goal': lambda: tuple(n['goal']),
                   'pillars': lambda: [tuple(p) for p in n['pillars']], 'heading': lambda: round(n['a'], 3),
                   'at_goal': lambda: math.hypot(n['x'] - n['goal'][0], n['y'] - n['goal'][1]) < NAV_REACH,
                   'distance_travelled': lambda: round(n['dist'], 3)})
    if w.signs is not None:
        def examples(kind):
            n, seed, oys = EXAMPLE_SETS[kind]
            return lambda: [(list(p), lab) for p, lab in sign_set(n, seed, oys)]
        ns.update({'camera': w.camera, 'show': w.show, 'sees_sign': lambda: (w.x, w.y) in w.signs,
                   'training_examples': examples('training'), 'test_examples': examples('test'),
                   'top_examples': examples('top'), 'low_examples': examples('low')})
    if w.hv is not None:
        ns.update({'fly': w.fly, 'altitude': lambda: round(w.hv['h'], 6), 'climb_rate': lambda: round(w.hv['v'], 6),
                   'gravity': lambda: w.hv['g'], 'max_thrust': lambda: HOVER_MAX, 'clock': lambda: round(w.hv['t'], 9),
                   'place': lambda: w.hv['place']})
    if w.mirrors is not None:
        ns.update({'turn_mirror': w.turn_mirror, 'fire_laser': w.fire_laser, 'mirror_map': lambda: dict(w.mirrors),
                   'laser': lambda: w.las, 'receiver': lambda: w.rec, 'world_size': lambda: (w.cols, w.rows)})
    return ns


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
    if goal.get('all_delivered'):
        left = {k: n for k, n in w.markers.items() if n and k != (w.x, w.y)}
        if left: bad.append(f"{sum(left.values())} parcel(s) not delivered: still at " + ', '.join(f'({x}, {y})' for x, y in sorted(left)) + '.')
        if w.bag and w.bag != math.inf: bad.append(f'{w.bag} parcel(s) still in the bag: put every parcel down at the dock.')
    if goal.get('ifs'):
        import ast
        try:
            ni = sum(isinstance(n, ast.If) for n in ast.walk(ast.parse(getattr(w, 'code', '') or '')))
        except SyntaxError:
            ni = 0
        if ni < goal['ifs']:
            bad.append('Use an if (with else): the ramp is different in each world, so Sivi has to decide which way to go.')
    if goal.get('fires_out') and w.fires:
        bad.append(f"{len(w.fires)} fire(s) still burning: " + ', '.join(f'({x}, {y})' for x, y in sorted(w.fires)) + '.')
    if goal.get('delivered') and w.drone is not None and len(w.served) < len(w.pads):
        bad.append(f'{len(w.pads) - len(w.served)} clinic pad(s) still waiting for a box.')
    if goal.get('reach_goal') and w.nav is not None:
        n = w.nav; gap = math.hypot(n['x'] - n['goal'][0], n['y'] - n['goal'][1])
        if gap >= NAV_REACH:
            bad.append(f"Sivi should end at the goal ({n['goal'][0]:g}, {n['goal'][1]:g}); it is {gap:.2f} m away, at ({n['x']:.2f}, {n['y']:.2f}).")
    if 'hover_hold' in goal and w.hv is not None:
        g = goal['hover_hold']; hist = w.hv['hist']; t0, t1, alt, tol = g['t0'], g['t1'], g['alt'], g['tol']
        if not hist or hist[-1][0] < t1 - 1e-6:
            bad.append(f"Keep flying until at least t = {t1:g} s (the drone flew {hist[-1][0] if hist else 0:.1f} s).")
        else:
            out = [(t, h) for t, h in hist if t0 - 1e-6 <= t <= t1 + 1e-6 and abs(h - alt) > tol]
            if out:
                t, h = out[0]
                bad.append(f"On {w.hv['place']}, from t = {t0:g} s to {t1:g} s the drone must stay at {alt:.2f} ± {tol:.2f} m; at t = {t:.1f} s it was at {h:.2f} m.")
    if goal.get('lit') and w.mirrors is not None and not w.beam()[1]:
        bad.append('The receiver is still dark: with the mirrors as they are now, the beam misses it.')
    if 'printed' in goal:
        text = ''.join(w.out)
        for p in goal['printed']:
            if p not in text:
                bad.append(f'Your output should include: {p}')
    return bad


class _WrapComps(__import__('ast').NodeTransformer):
    # Python 3.12 (Pyodide 0.26) inlines comprehensions into the frame that holds them, and a line-by-line tracer
    # (the debugger) can then overwrite the comprehension's hidden variables with None. Running each comprehension
    # inside (lambda: ...)(), which the tracer does not step through, keeps them safe. The result is the same.
    def wrap(self, node):
        import ast
        self.generic_visit(node)
        lam = ast.Lambda(args=ast.arguments(posonlyargs=[], args=[], kwonlyargs=[], kw_defaults=[], defaults=[]), body=node)
        return ast.copy_location(ast.Call(func=ast.copy_location(lam, node), args=[], keywords=[]), node)
    visit_ListComp = visit_SetComp = visit_DictComp = wrap


def compile_learner(code):
    import ast
    try:
        tree = ast.parse(code, '<sivi>')
    except SyntaxError:
        return compile(code, '<sivi>', 'exec')      # the usual message for a syntax error
    tree = ast.fix_missing_locations(_WrapComps().visit(tree))
    return compile(tree, '<sivi>', 'exec')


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
        if event == 'call' and co.co_name == '<lambda>' and co.co_filename == '<sivi>':
            return None   # a lambda (and every comprehension, wrapped in one) runs as one step, without line tracing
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
        exec(compile_learner(code), ns)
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
    acts = {k: sum(f['a'] == k for f in w.frames) for k in ('move', 'turn', 'pick', 'put', 'brake', 'spray', 'read', 'fly', 'drop', 'mirror', 'laser', 'hover', 'drive')}
    return {'frames': w.frames, 'out': w.out, 'error': err, 'fails': fails,
            'passed': bool(goal) and not err and not fails,
            'end': [w.x, w.y, w.d], 'dist': w.dist, 'disp': [w.x - w.start[0], w.y - w.start[1]],
            'actions': sum(acts.values()), 'lifts': acts['pick'] + acts['put'], 'res': w.res}


def run_all(code, specs, goal):
    """Run the same program in several worlds (a mission). Every world's result is summarised; the page shows the
    world where a rule of the world (a wall, a ramp too steep, no parcel) stopped the program first, else the first
    world that failed a check, else the first world."""
    results = [run(code, s, goal) for s in specs]
    summary = [{'world': i, 'passed': r['passed'], 'error': r['error'], 'fails': r['fails'], 'actions': r['actions'], 'lifts': r['lifts'], 'res': r['res']}
               for i, r in enumerate(results)]
    idx = next((i for i, r in enumerate(results) if r['error']), None)
    if idx is None: idx = next((i for i, r in enumerate(results) if not r['passed']), 0)
    r = results[idx]; r['world'] = idx; r['of'] = len(results); r['summary'] = summary
    return r
