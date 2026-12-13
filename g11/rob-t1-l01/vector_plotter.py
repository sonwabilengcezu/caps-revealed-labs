"""CAPS Revealed · Robotics & Coding Lab 1 · Python vector plotter
SVD STEM Institute · Grade 11 · links to Physical Sciences Term 1 (vectors in two dimensions)

Adds up to four coplanar vectors by the component method, states the resultant the
way CAPS asks for it, and draws the head-to-tail diagram.
Angles are measured anticlockwise from the positive x-axis (east), in degrees.
Run:  python vector_plotter.py        (needs matplotlib for the drawing:  pip install matplotlib)
"""
import math

def resolve(F, deg):
    """Return the x and y components of a vector of size F at deg degrees from +x."""
    t = math.radians(deg)                 # math.cos and math.sin work in radians
    return F * math.cos(t), F * math.sin(t)

def add_vectors(vectors):
    """Sum the components of [(F, deg), ...] and return (Rx, Ry, R, theta_deg)."""
    rx, ry = 0.0, 0.0
    for F, deg in vectors:
        x, y = resolve(F, deg)
        rx += x
        ry += y
    R = math.hypot(rx, ry)                            # Pythagoras on the totals
    theta = math.degrees(math.atan2(ry, rx)) % 360    # atan2 keeps the quadrant
    return rx, ry, R, theta

def caps_direction(theta):
    """Describe an angle from +x as CAPS does: 'a° north of east' etc., plus a bearing."""
    q = int(theta // 90) % 4
    ref = [("north", "east"), ("west", "north"), ("south", "west"), ("east", "south")][q]
    a = theta - 90 * q
    bearing = (90 - theta) % 360
    return f"{a:.1f}° {ref[0]} of {ref[1]} (bearing {bearing:05.1f}°)"

def plot(vectors, fname=None):
    import matplotlib.pyplot as plt
    fig, ax = plt.subplots(figsize=(6, 6))
    x = y = 0.0
    pts = [(0.0, 0.0)]
    for i, (F, deg) in enumerate(vectors, 1):
        dx, dy = resolve(F, deg)
        ax.annotate("", xy=(x + dx, y + dy), xytext=(x, y), arrowprops=dict(arrowstyle="-|>", lw=2))
        ax.text(x + dx / 2, y + dy / 2, f" F{i}", fontsize=11)
        x, y = x + dx, y + dy
        pts.append((x, y))
    xs, ys = zip(*pts); pad = 0.15 * max(max(xs) - min(xs), max(ys) - min(ys), 1)
    ax.set_xlim(min(xs) - pad, max(xs) + pad); ax.set_ylim(min(ys) - pad, max(ys) + pad)   # annotate() does not autoscale
    ax.annotate("", xy=(x, y), xytext=(0, 0), arrowprops=dict(arrowstyle="-|>", lw=2.5, color="red"))
    ax.text(x / 2, y / 2, " R", color="red", fontsize=12)
    ax.axhline(0, color="grey", lw=0.6); ax.axvline(0, color="grey", lw=0.6)
    ax.set_aspect("equal"); ax.grid(alpha=0.3); ax.set_xlabel("x (N)"); ax.set_ylabel("y (N)")
    ax.set_title("Head to tail: first tail to last head")
    if fname: fig.savefig(fname, dpi=120, bbox_inches="tight")
    else: plt.show()

def test():
    """Test before you trust: the pilot answer and the quadrant trap."""
    _, _, R, th = add_vectors([(300, 0), (400, 90)])
    assert round(R, 1) == 500.0 and round(th, 1) == 53.1, (R, th)
    _, _, R, th = add_vectors([(300, 180), (400, 270)])
    assert round(th, 1) == 233.1, th                  # 53.1° south of west, not 53.1°
    print("tests passed")

if __name__ == "__main__":
    test()
    vectors = [(300, 0), (400, 60), (200, 150), (250, 270)]   # (F in N, angle in degrees)
    rx, ry, R, theta = add_vectors(vectors)
    print(f"Rx = {rx:.1f} N, Ry = {ry:.1f} N")
    print(f"R = {R:.1f} N at {theta:.1f}° from +x, i.e. {caps_direction(theta)}")
    try:
        plot(vectors, "resultant.png")
        print("drawing saved as resultant.png")
    except ImportError:
        print("install matplotlib to draw the diagram: pip install matplotlib")
