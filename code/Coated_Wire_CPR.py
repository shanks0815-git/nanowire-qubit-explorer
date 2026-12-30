# %% [markdown]
# Coated wire -- the CPR of a superconducting wire with a normal metal layer on top   (simple step-by-step version)
#
# Theory: D. Yu. Vodolazov et al., arXiv:1803.01169, Appendix A (the equation numbers below are from there).
#
#   (A1)   D Theta'' - ( 2 w + D q^2 cos(Theta) ) sin(Theta) + 2 Delta cos(Theta) = 0      for every w = pi T (2n+1)
#   (A2)   Delta ln(T) + 2 pi T * sum over n of ( Delta/w - sin(Theta) ) = 0               in the superconductor (Delta = 0 in the metal)
#   (A4)   J(q) = 2 pi T q * integral over the depth of (1/rho) * sum over n of sin^2(Theta)        <-- this is the CPR
#   (A5)   Theta and D Theta' are continuous where the two layers touch, Theta' = 0 at the two outer faces
#
# Units: length in xi_c = sqrt(hbar D_S / (kB Tc0)), temperature and energy in kB Tc0, D_S = 1, D_N = rho_S / rho_N.
# The phase of a wire of length L is phi = q L.
#
# This file solves the equations on its own. The website does it separately in js/coated_wire.js, and the two are compared.
# The graphs are
#   coated 1   the CPR for four metal thicknesses, on top of the points of Fig. 2 of the paper
#   coated 2   the shape of the CPR, warm and cold, against the Likharev and 2m+1 CPRs
#   coated 3   the potential and the energy levels of an N wire device, without and with the metal
# Each "# %%" block is one notebook cell, or run the whole file as a script from inside the code folder (about three minutes).

# %%
# step 1 -- the material, the constants and the device
import json
import math
import os
import numpy as np
import matplotlib.pyplot as plt
from scipy.linalg import eigh_tridiagonal

pi = math.pi;

# the material (NbN and silver, values from the paper)
rho_S = 300;      # resistivity of the superconductor [microohm cm]
rho_N = 1.5;      # resistivity of the metal          [microohm cm]
d_S = 13;         # thickness of the superconductor   [nm]
d_N = 6.5;        # thickness of the metal            [nm]
T_K = 0.18;       # temperature                       [K]     (0.02 Tc0: colder than this the CPR changes by about 1 percent)
Tc0 = 9;          # critical temperature of the superconductor without the metal [K]
xi_c = 6.5;       # sqrt(hbar D_S / (kB Tc0))         [nm]

# the device (phi0 and I0 are those of the wire WITHOUT the metal)
phi0 = 10 * pi;
I0 = 1e-6;                                  # [A]
e = 1.602176634e-19;                        # [C]
Ec_GHz = 0.0497;                            # charging energy Ec/h [GHz]
E0_GHz = I0 / (4 * pi * e) / 1e9;           # (hbar I0/2e)/h [GHz]  -> about 496.68
x = [-0.5, 0, 0.5];                         # wire positions
n = [0, 0];                                 # vortex number of each loop
b = 0.2;                                    # normalized field, b = 0.742 * B*L*W/Phi0 (small: the coated wire has a small critical phase)

os.makedirs("figures", exist_ok=True);
c1, c2, c3 = "#2a78d6", "#eb6834", "#1baf7a";
plt.rcParams.update({"font.size": 10, "axes.grid": True, "grid.alpha": 0.3});

# %%
# step 2 -- set up one wire: cut the depth into small cells and list the frequencies
#   dS, dN in xi_c,   r = rho_S/rho_N,   T in Tc0
def make_wire(dS, dN, r, T, step=0.04):
    nS = max(10, round(dS / step));          # cells in the superconductor
    nN = 0;                                  # cells in the metal
    if dN > 0:
        nN = max(6, round(dN / step));

    h = [dS / nS] * nS + [dN / max(nN, 1)] * nN;     # size of each cell
    D = [1.0] * nS + [float(r)] * nN;                # diffusion constant of each cell (also 1/rho)

    # coupling between cell i and cell i+1. This form keeps Theta and D Theta' continuous, also where the layers touch (A5)
    g = [];
    for i in range(nS + nN - 1):
        g.append(1 / (h[i] / (2 * D[i]) + h[i+1] / (2 * D[i+1])));

    # the paper uses n = 0 ... 100 at T = 0.2. The same highest frequency is kept at every T.
    n_max = math.ceil((201 * 0.2 / T - 1) / 2);
    w = [];
    for k in range(n_max + 1):
        w.append(pi * T * (2 * k + 1));

    wire = {"nS": nS, "n": nS + nN, "h": np.array(h), "D": np.array(D), "g": np.array(g), "w": np.array(w), "T": T};
    wire["Delta"] = np.array([1.76] * nS + [0.0] * nN);                               # first guess of the gap
    wire["Theta"] = np.arctan(1.76 / wire["w"])[:, None] * np.ones((1, nS + nN));     # one row for each frequency
    return wire;

# %%
# step 3 -- solve (A1) for Theta when Delta and q are known, by Newton's method
#   every Newton step is a set of equations  low * d[i-1] + mid * d[i] + up * d[i+1] = rhs,  solved from left to right and back
def solve_theta(wire, q):
    h, D, g, w, Delta = wire["h"], wire["D"], wire["g"], wire["w"][:, None], wire["Delta"];
    N = wire["n"];
    Theta = wire["Theta"];
    for step in range(200):
        s, c = np.sin(Theta), np.cos(Theta);
        F = (-(2*w + D*q*q*c) * s + 2 * Delta * c) * h;            # the last two terms of (A1), times the cell size
        slope = 2*w*c + D*q*q*(c*c - s*s) + 2 * Delta * s;
        safe = 2*w*c + D*q*q*c*s/np.maximum(Theta, 1e-12) + 2 * Delta * s;
        mid = -np.where(slope < 0, safe, slope) * h;               # the safe slope keeps Newton away from false solutions
        for i in range(N - 1):                                     # the first term of (A1): exchange with the neighbours
            flow = g[i] * (Theta[:, i+1] - Theta[:, i]);
            F[:, i] = F[:, i] + flow;
            F[:, i+1] = F[:, i+1] - flow;
            mid[:, i] = mid[:, i] - g[i];
            mid[:, i+1] = mid[:, i+1] - g[i];

        cc = np.zeros_like(Theta);
        dd = np.zeros_like(Theta);
        for i in range(N):
            low = g[i-1] if i > 0 else 0;
            up = g[i] if i < N - 1 else 0;
            before_c = cc[:, i-1] if i > 0 else 0;
            before_d = dd[:, i-1] if i > 0 else 0;
            m = mid[:, i] - low * before_c;
            cc[:, i] = up / m;
            dd[:, i] = (-F[:, i] - low * before_d) / m;
        for i in range(N - 2, -1, -1):
            dd[:, i] = dd[:, i] - cc[:, i] * dd[:, i+1];

        dd = np.clip(dd, -0.5, 0.5);
        Theta = np.clip(Theta + dd, 0, pi / 2);
        if np.max(np.abs(dd)) < 1e-10:
            break;
    wire["Theta"] = Theta;

# %%
# step 4 -- find the gap Delta that agrees with (A2)
#   (A2) can be written as   Delta = 2 pi T sum sin(Theta) / ( ln T + 2 pi T sum 1/w ).
#   Put Delta in, solve Theta, compute the new Delta, repeat. The mixing of the last few tries (Anderson) only makes it faster.
def solve_gap(wire, q):
    nS, T, w = wire["nS"], wire["T"], wire["w"];
    bottom = math.log(T) + 2 * pi * T * np.sum(1 / w);
    tries, errors = [], [];
    for k in range(300):
        solve_theta(wire, q);
        old = wire["Delta"][:nS].copy();
        new = 2 * pi * T * np.sum(np.sin(wire["Theta"][:, :nS]), axis=0) / bottom;
        error = new - old;
        if np.max(np.abs(error)) < 1e-8 * max(np.max(new), 1e-3):
            break;
        tries.append(old);
        errors.append(error);
        tries, errors = tries[-6:], errors[-6:];
        nxt = new;
        if len(tries) > 1:
            dE = np.array([errors[j+1] - errors[j] for j in range(len(errors) - 1)]).T;
            dX = np.array([tries[j+1] - tries[j] for j in range(len(tries) - 1)]).T;
            y = np.linalg.lstsq(dE, error, rcond=1e-10)[0];
            nxt = new - (dX + dE) @ y;
        wire["Delta"][:nS] = np.maximum(nxt, 0);

# step 5 -- the current for one q, equation (A4)
def J(wire, q):
    solve_gap(wire, q);
    total = 0;
    for i in range(wire["n"]):
        total = total + wire["D"][i] * wire["h"][i] * np.sum(np.sin(wire["Theta"][:, i])**2);
    return 2 * pi * wire["T"] * q * total;

# %%
# step 6 -- the first peak of J(q): walk up until J falls, then close in on the top
def first_peak(wire, q_start):
    q_before, q_now, J_now = 0, q_start, J(wire, q_start);
    while True:
        q_next = 1.2 * q_now;
        J_next = J(wire, q_next);
        if J_next < J_now:
            break;
        q_before, q_now, J_now = q_now, q_next, J_next;
        if q_now > 2:
            raise ValueError("no peak found");
    left, right = q_before, q_next;
    for k in range(12):                       # keep the best third of the interval
        q1 = left + (right - left) / 3;
        q2 = right - (right - left) / 3;
        if J(wire, q1) > J(wire, q2):
            right = q2;
        else:
            left = q1;
    # a parabola through three points around the top
    qm = (left + right) / 2;
    d = 0.02 * qm;
    y1, y2, y3 = J(wire, qm - d), J(wire, qm), J(wire, qm + d);
    qc = qm - 0.5 * d * (y3 - y1) / (y3 - 2*y2 + y1);
    return qc, J(wire, qc);

# step 7 -- the whole CPR of one wire, ready to use
#   F(x) = I/I_c with x = phi/phi_c.  From 0 to the peak it is computed; past the peak it is closed like the Likharev CPR.
def coated_wire(dS, dN, r, T):
    bare = make_wire(dS, 0, 1, T, step=dS / 10);
    qcS, JcS = first_peak(bare, 0.3);                      # the same wire without the metal
    wire = make_wire(dS, dN, r, T);
    qc, Jc = first_peak(wire, 0.012 if dN > 0 else 0.3);

    wire = make_wire(dS, dN, r, T);
    s = [];                                                # s = x^2 at 12 well placed points
    ratio = [];                                            # F/x there
    for k in range(12):
        s.append(0.5 - 0.5 * math.cos(pi * (k + 0.5) / 12));
        xk = math.sqrt(s[k]);
        ratio.append(J(wire, xk * qc) / Jc / xk);
    # F = x ( p0 + p1 x^2 + p2 x^4 + ... )     only odd powers of the phase, like the Likharev and 2m+1 CPRs
    p = np.polynomial.polynomial.Polynomial.fit(s, ratio, 11, domain=[0, 1]).convert().coef;
    return {"p": p, "qc": qc, "Jc": Jc, "ratio_phi": qc / qcS, "ratio_I": Jc / JcS, "qcS": qcS, "JcS": JcS};

def F(cw, x):
    x = np.asarray(x, dtype=float);
    inside = x * np.polynomial.polynomial.polyval(x**2, cw["p"]);
    outside = 0.5 * x * (3 - x**2);
    return np.where(np.abs(x) <= 1, inside, outside);

def F_integral(cw, x):                                     # integral of F from 0 to x
    x = np.asarray(x, dtype=float);
    total, at_one = 0, 0;
    for k in range(len(cw["p"])):
        total = total + cw["p"][k] * x**(2*k + 2) / (2*k + 2);
        at_one = at_one + cw["p"][k] / (2*k + 2);
    outside = at_one + (0.75*x**2 - 0.125*x**4) - (0.75 - 0.125);
    return np.where(np.abs(x) <= 1, total, outside);

# %%
# step 8 -- check against Fig. 2 of the paper:  dS = 2 xi_c, rho_S/rho_N = 200, T = 0.2 Tc0
paper = json.load(open("paper_fig2_points.json"));
fig, ax = plt.subplots(figsize=(8, 5));
colors = {0.5: "black", 1: c2, 2: c3, 4: c1};
bare = make_wire(2, 0, 1, 0.2, step=0.2);
qcS, JcS = first_peak(bare, 0.3);
q_list = np.concatenate([np.arange(0.0025, 0.2, 0.0075), np.arange(0.2, 1.05, 0.03)]);
print("Check against Fig. 2 of the paper (peak position q_c xi_c and peak height; the points of the paper are 0.01 apart in q xi_c)");
print("  no metal       this code %.3f, 1.000" % qcS);
bare = make_wire(2, 0, 1, 0.2, step=0.2);
ax.plot(q_list, [J(bare, q) / JcS for q in q_list], color="0.45", label="no metal");
pts = np.array(paper["no metal"]);
ax.plot(pts[:, 0], pts[:, 1], "s", color="0.45", ms=3.5, mfc="none");
for dN in [0.5, 1, 2, 4]:
    wire = make_wire(2, dN, 200, 0.2);
    qc, Jc = first_peak(wire, 0.012);
    wire = make_wire(2, dN, 200, 0.2);
    pts = np.array(paper["dN = %g" % dN]);
    near = pts[pts[:, 0] < 0.15];
    top = near[np.argmax(near[:, 1])];
    print("  dN = %-4g      this code %.3f, %.3f      paper %.3f, %.3f" % (dN, qc, Jc / JcS, top[0], top[1]));
    ax.plot(q_list, [J(wire, q) / JcS for q in q_list], color=colors[dN], label="metal %g $\\xi_c$ thick" % dN);
    ax.plot(pts[:, 0], pts[:, 1], "o", color=colors[dN], ms=3, mfc="none");
ax.set_xlabel("phase per length, $q\\,\\xi_c$");
ax.set_ylabel("current / critical current without metal");
ax.set_title("CPR of the coated wire: lines from this code, open points from Fig. 2 of arXiv:1803.01169");
ax.title.set_fontsize(10);
ax.set_xlim(0, 1.05);
ax.set_ylim(0, 1.3);
ax.legend();
fig.tight_layout();
fig.savefig("figures/coated1_cpr_vs_paper.png", dpi=150);
plt.show();

# %%
# step 9 -- the chosen material, warm and cold, against the Likharev and 2m+1 shapes
dS, dN, r = d_S / xi_c, d_N / xi_c, rho_S / rho_N;
cold = coated_wire(dS, dN, r, T_K / Tc0);
warm = coated_wire(dS, dN, r, 0.2);

def power_law(x, m):                          # 2m+1 CPR divided by its own peak (m = 1 is Likharev, the constant a drops out)
    return ((2*m + 1) * x - x**(2*m + 1)) / (2*m);

xs = np.linspace(0, 1, 201);
fig, ax = plt.subplots(figsize=(7, 5));
ax.plot(xs, power_law(xs, 1), color="black", label="Likharev (m = 1)");
ax.plot(xs, power_law(xs, 2), color=c3, ls="--", label="2m+1 with m = 2");
ax.plot(xs[::10], F(warm, xs[::10]), "^", color=c2, mfc="white", ms=7, label="coated wire, T = 0.2 $T_{c0}$");
ax.plot(xs[::10], F(cold, xs[::10]), "o", color=c1, ms=5, label="coated wire, T = %.3g $T_{c0}$" % (T_K / Tc0));
ax.set_xlabel("$\\varphi / \\varphi_c$");
ax.set_ylabel("$I / I_c$");
ax.set_title("Shape of the CPR up to its peak");
ax.legend();
fig.tight_layout();
fig.savefig("figures/coated2_shape.png", dpi=150);
plt.show();
print("\nrho_S/rho_N = %.0f, dS = %.2f xi_c, dN = %.2f xi_c" % (r, dS, dN));
for name, cw in [["warm, 0.2 Tc0", warm], ["cold, %.3g Tc0" % (T_K / Tc0), cold]]:
    gap = np.max(np.abs(F(cw, xs) - power_law(xs, 1)));
    print("  %-15s phi_c changes by %.4f, I_c changes by %.4f, largest gap to the Likharev shape %.2f percent of I_c" % (name, cw["ratio_phi"], cw["ratio_I"], 100 * gap));

# %%
# step 10 -- the N wire device:  phi_i = phi + a_i + c_i  (the same a_i and c_i as in nanowire.py)
def get_offsets(x, n, b):
    N = len(x);
    sum_x = 0;
    for k in range(N):
        sum_x = sum_x + x[k];
    sum_n = 0;
    for p in range(1, N):
        sum_n = sum_n + (N - p) * n[p-1];
    s = [];
    for i in range(N):
        a_i = 2 * pi * b * (x[i] - sum_x / N);
        c_i = 2 * pi * (sum_n / N - sum(n[:i]));
        s.append(a_i + c_i);
    return s;

#   phi_c = (phi0/sqrt(3)) * (q_c / q_c without metal),     I_c/I0 = 2/(3 sqrt(3)) * (J_c / J_c without metal)
#   U(phi) = sum over the wires of the integral of I_w/I0 from phi_i(0) to phi_i(phi)
def potential(cw, x, n, b, phi):
    phi_c = phi0 / math.sqrt(3) * cw["ratio_phi"];
    Ic = 2 / (3 * math.sqrt(3)) * cw["ratio_I"];
    total = np.zeros_like(phi);
    for s_i in get_offsets(x, n, b):
        total = total + Ic * phi_c * (F_integral(cw, (phi + s_i) / phi_c) - F_integral(cw, s_i / phi_c));
    return total;

# energy levels: second-order finite differences between the two barrier tops, in GHz above the bottom of the well
def levels(cw, x, n, b, how_many=5, points=20000):
    phi_c = phi0 / math.sqrt(3) * cw["ratio_phi"];
    phi = np.linspace(-1.9 * phi_c, 1.9 * phi_c, 40001);
    U = potential(cw, x, n, b, phi);
    middle = np.argmin(np.where(np.abs(phi) < phi_c, U, np.inf));
    left = np.argmax(U[:middle]);
    right = middle + np.argmax(U[middle:]);
    barrier = (min(U[left], U[right]) - U[middle]) * E0_GHz;
    # the lowest levels sit near the bottom, so 25 level spacings are enough
    curv = (U[middle+20] - 2*U[middle] + U[middle-20]) / (20 * (phi[1] - phi[0]))**2;
    top = min(barrier, 25 * math.sqrt(8 * Ec_GHz * E0_GHz * curv));
    inside = [k for k in range(left, right + 1) if (U[k] - U[middle]) * E0_GHz <= top];
    grid = np.linspace(phi[inside[0]], phi[inside[-1]], points);
    dx = grid[1] - grid[0];
    V = (potential(cw, x, n, b, grid) - U[middle]) * E0_GHz;
    E = eigh_tridiagonal(8 * Ec_GHz / dx**2 + V, np.full(points - 1, -4 * Ec_GHz / dx**2), select="i", select_range=(0, how_many - 1))[0];
    return E, barrier, phi, (U - U[middle]) * E0_GHz;

bare = coated_wire(dS, 0, 1, T_K / Tc0);
print("\nN = %d, x = %s, n = %s, b = %g" % (len(x), x, n, b));
fig, axes = plt.subplots(1, 2, figsize=(12, 4.8));
for ax, name, cw, color in [[axes[0], "without the metal", bare, "0.35"], [axes[1], "with the metal", cold, c2]]:
    E, barrier, phi, U = levels(cw, x, n, b);
    E01 = E[1] - E[0];
    alpha = (E[2] - E[1]) - E01;
    phi_c = phi0 / math.sqrt(3) * cw["ratio_phi"];
    u = math.sqrt(1.5) * phi_c;
    length_factor = 1 - math.tanh(u) / u;       # Ginzburg-Landau estimate for a wire of finite length (see the website, "What this model leaves out")
    print("  %-18s phi_c = %6.3f   E01 = %7.4f GHz   alpha = %8.3f MHz   (%8.3f with the wire length)   barrier = %6.0f GHz" % (name, phi_c, E01, 1e3 * alpha, 1e3 * alpha * length_factor, barrier));
    keep = U < 1.25 * E[-1];
    ax.plot(phi[keep], U[keep], color=color, lw=2);
    for k in range(len(E)):
        on = phi[U < E[k]];
        ax.plot([on[0], on[-1]], [E[k], E[k]], "--", color="black", lw=1);
    ax.set_title("%s:  E01 = %.2f GHz,  alpha = %.2f MHz" % (name, E01, 1e3 * alpha));
    ax.set_xlabel("$\\varphi$");
    ax.set_ylabel("U/h and E/h [GHz], from the bottom of the well");
    ax.set_ylim(0, 1.25 * E[-1]);
fig.tight_layout();
fig.savefig("figures/coated3_potential.png", dpi=150);
plt.show();

# %%
# step 11 -- numbers for the website's self-check: dS, dN, r, T, q_c, I_c/I_c(bare), and F = k1 x + k3 x^3 + ... at small x
print("\nreference numbers for js/coated_wire_page.js");
for wire in [[2, 1, 200, 0.2], [2, 1, 100, 0.02], [2, 2, 50, 0.1]]:
    cw = coated_wire(*wire);
    print("  [%g,%g,%g,%g, %.5f,%.5f,%.4f,%.4f]," % (*wire, cw["qc"], cw["ratio_I"], cw["p"][0], cw["p"][1]));
