# %% [markdown]
# coated_wire.py -- the CPR of a superconducting wire with a normal metal layer on top
#
# Theory: D. Yu. Vodolazov et al., arXiv:1803.01169, Appendix A (the equation numbers are from there)
#
#   (A1)   D Theta'' - ( 2 w + D q^2 cos(Theta) ) sin(Theta) + 2 Delta cos(Theta) = 0      for every w = pi T (2k+1)
#   (A2)   Delta ln(T) + 2 pi T * sum over k of ( Delta/w - sin(Theta) ) = 0               in the superconductor (Delta = 0 in the metal)
#   (A4)   J(q) = 2 pi T q * integral over the depth of (1/rho) * sum over k of sin^2(Theta)        <-- this is the CPR
#   (A5)   Theta and D Theta' are continuous where the two layers touch, Theta' = 0 at the two outer faces
#
# Units: length in xi_c, temperature and energy in kB Tc0, D_S = 1, D_N = rho_S / rho_N.   The phase of a wire of length L is q L.
#
#   step 1   cut the depth of the wire into cells and list the frequencies
#   step 2   solve (A1) for Theta
#   step 3   find the gap Delta that agrees with (A2)
#   step 4   the current J(q), equation (A4)
#   step 5   the first peak of J(q)
#   step 6   the finished wire for the graph files:   wire = coated_wire(phi0, rho_S, rho_N, d_S, d_N, T, Tc0, xi_c)
#
# This file draws nothing. It uses the same grid and the same frequencies as js/coated_wire.js, so the numbers match the website.
# Coated_Wire_CPR.py solves the same equations with every frequency one by one (slow), as a check.

# %%
import math
import numpy as np

pi = math.pi;

# %%
# step 1 -- cut the depth into cells and list the frequencies      (dS, dN in xi_c,  r = rho_S/rho_N,  T in Tc0)
def make_layers(dS, dN, r, T):
    step = max(0.05, (dS + dN) / 100);
    if dN > 0:
        nS = max(8, int(dS / step + 0.5));             # cells in the superconductor
        nN = max(6, int(dN / step + 0.5));             # cells in the metal
        h = [dS / nS] * nS + [dN / nN] * nN;         # size of each cell
        D = [1.0] * nS + [float(r)] * nN;            # diffusion constant of each cell (also 1/rho)
    else:
        nS = 1;                                      # without metal every depth is the same, so one cell is enough
        h = [dS];
        D = [1.0];

    # coupling between cell i and cell i+1. This form keeps Theta and D Theta' continuous, also where the layers touch (A5)
    g = [];
    for i in range(len(h) - 1):
        g.append(1 / (h[i] / (2 * D[i]) + h[i+1] / (2 * D[i+1])));

    # frequencies w = pi T (2k+1) up to w = 201 * 0.2 * pi, like the paper.   A cold wire has thousands of them.
    # The first 14 are used one by one. The rest changes slowly, so 16 points of a Gauss-Legendre integral over ln(k) replace it.
    k_max = max(14, math.ceil((201 * 0.2 / T - 1) / 2));
    w = [];
    weight = [];
    for k in range(14):
        w.append(pi * T * (2*k + 1));
        weight.append(1);
    low, high = math.log(14), math.log(k_max + 1);
    points, point_weights = np.polynomial.legendre.leggauss(16);
    for j in range(16):
        k_half = math.exp((low + high)/2 + (high - low)/2 * points[j]);        # this is k + 1/2
        w.append(2 * pi * T * k_half);
        weight.append(point_weights[j] * (high - low)/2 * k_half);

    layers = {"nS": nS, "cells": len(h), "h": np.array(h), "D": np.array(D), "g": g, "w": np.array(w), "weight": np.array(weight), "T": T};
    layers["Delta"] = np.array([1.76] * nS + [0.0] * (len(h) - nS));                          # first guess of the gap
    layers["Theta"] = np.arctan(1.76 / layers["w"])[:, None] * np.ones((1, len(h)));          # one row for each frequency
    return layers;

# %%
# step 2 -- solve (A1) for Theta when Delta and q are known, by Newton's method
#   every Newton step is a set of equations  low * d[i-1] + mid * d[i] + up * d[i+1] = rhs,  solved from left to right and back
def solve_theta(layers, q):
    h, D, g, w, Delta = layers["h"], layers["D"], layers["g"], layers["w"][:, None], layers["Delta"];
    cells = layers["cells"];
    Theta = layers["Theta"];
    for attempt in range(200):
        s, c = np.sin(Theta), np.cos(Theta);
        F = (-(2*w + D*q*q*c) * s + 2 * Delta * c) * h;            # the last two terms of (A1), times the cell size
        slope = 2*w*c + D*q*q*(c*c - s*s) + 2 * Delta * s;
        safe = 2*w*c + D*q*q*c*s/np.maximum(Theta, 1e-12) + 2 * Delta * s;
        mid = -np.where(slope < 0, safe, slope) * h;               # the safe slope keeps Newton away from false solutions

        # the first term of (A1): exchange with the neighbour cells
        for i in range(cells - 1):
            flow = g[i] * (Theta[:, i+1] - Theta[:, i]);
            F[:, i] = F[:, i] + flow;
            F[:, i+1] = F[:, i+1] - flow;
            mid[:, i] = mid[:, i] - g[i];
            mid[:, i+1] = mid[:, i+1] - g[i];

        # from left to right
        cc = np.zeros_like(Theta);
        dd = np.zeros_like(Theta);
        for i in range(cells):
            up = g[i] if i < cells - 1 else 0;
            if i == 0:
                cc[:, i] = up / mid[:, i];
                dd[:, i] = -F[:, i] / mid[:, i];
            else:
                m = mid[:, i] - g[i-1] * cc[:, i-1];
                cc[:, i] = up / m;
                dd[:, i] = (-F[:, i] - g[i-1] * dd[:, i-1]) / m;
        # and back
        for i in range(cells - 2, -1, -1):
            dd[:, i] = dd[:, i] - cc[:, i] * dd[:, i+1];

        dd = np.clip(dd, -0.5, 0.5);
        Theta = np.clip(Theta + dd, 0, pi / 2);                    # the real solution lies between 0 and pi/2
        if np.max(abs(dd)) < 1e-10:
            break;
    layers["Theta"] = Theta;

# %%
# step 3 -- find the gap Delta that agrees with (A2)
#   (A2) can be written as   Delta = 2 pi T sum sin(Theta) / ( ln T + 2 pi T sum 1/w )
#   put Delta in, solve Theta, compute the new Delta, repeat.   Mixing the last few tries (Anderson) only makes it faster.
def solve_gap(layers, q):
    nS, T, w, weight = layers["nS"], layers["T"], layers["w"], layers["weight"];
    bottom = math.log(T) + 2 * pi * T * np.sum(weight / w);
    tries = [];
    errors = [];
    for attempt in range(300):
        solve_theta(layers, q);
        old = layers["Delta"][:nS].copy();
        new = 2 * pi * T * (weight @ np.sin(layers["Theta"][:, :nS])) / bottom;
        error = new - old;
        if np.max(abs(error)) < 1e-8 * max(np.max(new), 1e-3):
            break;
        tries.append(old);
        errors.append(error);
        tries, errors = tries[-6:], errors[-6:];
        best = new;
        if len(tries) > 1:
            dE = np.array([errors[j+1] - errors[j] for j in range(len(errors) - 1)]).T;
            dX = np.array([tries[j+1] - tries[j] for j in range(len(tries) - 1)]).T;
            y = np.linalg.lstsq(dE, error, rcond=1e-8)[0];
            best = new - (dX + dE) @ y;
        layers["Delta"][:nS] = np.maximum(best, 0);

# %%
# step 4 -- the current for one q, equation (A4)
#   strength of one cell = (1/rho) * sum over the frequencies of sin^2(Theta)    (how much current flows at that depth)
def get_strength(layers, q):
    solve_gap(layers, q);
    strength = [];
    for i in range(layers["cells"]):
        strength.append(layers["D"][i] * np.sum(layers["weight"] * np.sin(layers["Theta"][:, i])**2));
    return strength;

def get_J(layers, q):
    strength = get_strength(layers, q);
    total = 0;
    for i in range(layers["cells"]):
        total = total + strength[i] * layers["h"][i];
    return 2 * pi * layers["T"] * q * total;

# %%
# step 5 -- the first peak of J(q): walk up until J falls, then close in on the top
def get_first_peak(layers, q_start):
    q_before = 0;
    q_now = q_start;
    J_now = get_J(layers, q_now);
    while True:
        q_next = 1.2 * q_now;
        J_next = get_J(layers, q_next);
        if J_next < J_now:
            break;
        q_before, q_now, J_now = q_now, q_next, J_next;
        if q_now > 2 or J_now < 1e-9:
            raise ValueError("no supercurrent: the metal has removed the superconductivity at this temperature");

    left, right = q_before, q_next;
    for attempt in range(12):                        # throw away one third of the interval each time
        q1 = left + (right - left) / 3;
        q2 = right - (right - left) / 3;
        if get_J(layers, q1) > get_J(layers, q2):
            right = q2;
        else:
            left = q1;

    # a parabola through three points around the top
    qm = (left + right) / 2;
    d = 0.02 * qm;
    y1, y2, y3 = get_J(layers, qm - d), get_J(layers, qm), get_J(layers, qm + d);
    qc = qm - 0.5 * d * (y3 - y1) / (y3 - 2*y2 + y1);
    return qc, get_J(layers, qc);

# %%
# step 6 -- the finished wire
#   phi0 describes the wire WITHOUT the metal.   The metal changes the critical phase by qc/qc_bare and the critical current by Jc/Jc_bare
#   rho in microohm cm,  thickness and xi_c in nm,  temperature in K
def coated_wire(phi0, rho_S, rho_N, d_S, d_N, T, Tc0, xi_c):
    # the four numbers the equations need, kept inside the range of the website
    dS = min(max(d_S / xi_c, 0.5), 8);
    dN = min(d_N / xi_c, 8);
    if dN > 0:
        dN = max(dN, 0.05);
    r = min(max(rho_S / rho_N, 1), 1000);
    t = min(max(T / Tc0, 0.002), 0.95);

    # the same wire without the metal, then the wire itself
    qc_bare, Jc_bare = get_first_peak(make_layers(dS, 0, 1, t), 0.3);
    qc, Jc = qc_bare, Jc_bare;
    if dN > 0:
        qc, Jc = get_first_peak(make_layers(dS, dN, r, t), 0.012);

    # J at 12 well placed points up to the peak, and one polynomial through them
    #   I/cric = X ( p0 + p1 X^2 + p2 X^4 + ... )      only odd powers of the phase, like the Likharev and 2m+1 CPRs
    layers = make_layers(dS, dN, r, t);
    X2_list = [];
    ratio_list = [];
    for k in range(12):
        X2 = 0.5 - 0.5 * math.cos(pi * (k + 0.5) / 12);
        X = math.sqrt(X2);
        X2_list.append(X2);
        ratio_list.append(get_J(layers, X * qc) / Jc / X);
    p = np.polynomial.polynomial.Polynomial.fit(X2_list, ratio_list, 11, domain=[0, 1]).convert(domain=[-1, 1]).coef;

    wire = {"cpr": "coated", "phi0": phi0, "p": p};
    wire["crip"] = phi0 / math.sqrt(3) * qc / qc_bare;
    wire["cric"] = 2 / (3 * math.sqrt(3)) * Jc / Jc_bare;
    wire["dS"], wire["dN"], wire["r"], wire["t"] = dS, dN, r, t;
    wire["qc"], wire["Jc"], wire["qc_bare"], wire["Jc_bare"] = qc, Jc, qc_bare, Jc_bare;
    return wire;
