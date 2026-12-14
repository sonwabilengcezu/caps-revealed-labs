"""CAPS Revealed · Robotics & Coding Lab 3 · Fit the best straight line
SVD STEM Institute · Grade 11 · Newton's second law formal practical, Parts 1 and 2

Reads a CSV of (x, y) results, fits y = m x + c by least squares, reports the gradient
with its uncertainty, and draws the graph with the residuals.
Run:  python fit_line.py              (uses the built-in example data)
      python fit_line.py results.csv  (two columns with a header row: x, y)
"""
import csv, math, sys

# Part 1: constant total mass 0.600 kg; x = net force F (N), y = acceleration a (m/s^2)
PART1 = [(0.196, 0.315), (0.392, 0.642), (0.588, 0.968), (0.784, 1.292), (0.980, 1.599)]
# Part 2: constant force 0.392 N; x = total mass M (kg), y = acceleration a (m/s^2)
PART2 = [(0.600, 0.648), (0.800, 0.494), (1.000, 0.389), (1.200, 0.329), (1.400, 0.278)]

def read_csv(path):
    with open(path, newline="") as f:
        rows = list(csv.reader(f))
    return [(float(r[0]), float(r[1])) for r in rows[1:] if len(r) >= 2]

def fit(points):
    """Least-squares line y = m x + c. Returns m, c and the standard error of m."""
    n = len(points)
    xs, ys = [p[0] for p in points], [p[1] for p in points]
    xbar, ybar = sum(xs) / n, sum(ys) / n
    sxx = sum((x - xbar) ** 2 for x in xs)
    sxy = sum((x - xbar) * (y - ybar) for x, y in points)
    m = sxy / sxx
    c = ybar - m * xbar                          # the line passes through (xbar, ybar)
    res = [y - (m * x + c) for x, y in points]   # residuals: vertical gaps to the line
    se_m = math.sqrt(sum(r * r for r in res) / (n - 2) / sxx) if n > 2 else float("nan")
    return m, c, se_m, res

def report(points, xname, yname):
    m, c, se, res = fit(points)
    print(f"{yname} = {m:.3f} {xname} {c:+.3f}    gradient = {m:.3f} ± {se:.3f}")
    print("residuals:", ", ".join(f"{r:+.3f}" for r in res))
    return m, c, se

def plot(points, m, c, xlab, ylab, fname):
    import matplotlib.pyplot as plt
    xs, ys = zip(*points)
    fig, ax = plt.subplots(figsize=(6, 4.5))
    ax.plot(xs, ys, "o", label="results")
    x0, x1 = 0, max(xs) * 1.08
    ax.plot([x0, x1], [m * x0 + c, m * x1 + c], "-", label=f"best fit: gradient {m:.3f}")
    for x, y in points:
        ax.plot([x, x], [y, m * x + c], "r:", lw=1)   # residuals
    ax.set_xlim(left=0); ax.set_ylim(bottom=0); ax.grid(alpha=0.3)
    ax.set_xlabel(xlab); ax.set_ylabel(ylab); ax.legend()
    fig.savefig(fname, dpi=120, bbox_inches="tight")

if __name__ == "__main__":
    data = read_csv(sys.argv[1]) if len(sys.argv) > 1 else PART1
    print("Part 1: a against F (constant mass)")
    m, c, se = report(data, "F", "a")
    print(f"total mass M = 1/gradient = {1/m:.3f} ± {se/m**2:.3f} kg")

    print("\nPart 2: a against 1/M (constant force)")
    lin = [(1 / M, a) for M, a in PART2]          # linearise: a = F x (1/M)
    m2, c2, se2 = report(lin, "(1/M)", "a")
    print(f"net force F = gradient = {m2:.3f} ± {se2:.3f} N")
    try:
        plot(data, m, c, "F (N)", "a (m/s²)", "part1_a_vs_F.png")
        plot(lin, m2, c2, "1/M (kg⁻¹)", "a (m/s²)", "part2_a_vs_invM.png")
        print("\ngraphs saved: part1_a_vs_F.png, part2_a_vs_invM.png")
    except ImportError:
        print("install matplotlib to draw the graphs: pip install matplotlib")
