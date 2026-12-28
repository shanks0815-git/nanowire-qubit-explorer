# %% [markdown]
# nanowire.py -- the steps that every graph uses   (N nanowires in parallel)
#
# H = -4 Ec d^2/dphi^2 + E0 * U(phi)            Ec and E0 = hbar I0/2e are both in GHz here
#
#   step 1   positions of the wires
#   step 2   a_i and c_i                        phi_i = phi + a_i + c_i
#   step 3   the ten sums, then A, D and R      (Likharev CPR only)
#   step 4   the CPR of one wire, and its integral
#   step 5   total current I(phi) and potential U(phi) of the whole device
#   step 6   left barrier top, bottom of the well, right barrier top
#   step 7   energy levels
#
# What every function wants:
#   x = [x_1, x_2, ..., x_N]        positions of the wires, from -0.5 to +0.5
#   n = [n_1, n_2, ..., n_(N-1)]    vortex number of each loop
#   b                               the normalized field, b = B/dB with dB = (pi^2/8G) * Phi0/(d*W)
#                                   d = distance from the first to the last wire, W = width of the electrodes, G = 0.916
#   wire                            the CPR, made with likharev_wire, power_wire or coated_wire
#
# This file draws nothing. The graph files start with   from nanowire import *

# %%
import math
import numpy as np
from scipy.linalg import eigh_tridiagonal
from scipy.optimize import brentq

pi = math.pi;

# plot colors (blue / orange / aqua / red / grey) and one color for each wire, same as the website
c1, c2, c3, c4, grey = "#2a78d6", "#eb6834", "#1baf7a", "#c8412f", "#9a9994";
wire_colors = ["#2a78d6", "#eb6834", "#1baf7a", "#7a4fd0", "#c8412f", "#0f8ea8", "#b8860b", "#d2558e", "#4a7c2f", "#8b5a2b"];

# %%
# step 1 -- symmetric positions: x_i = (2i - N - 1) / (2(N - 1)),  i = 1 ... N   (from -0.5 to +0.5)
def uniform(N):
    x = [];
    for i in range(1, N + 1):
        x.append((2*i - N - 1) / (2*(N - 1)));
    return x;

# %%
# step 2 -- a_i and c_i for every wire
#   phi_i = phi + a_i + c_i
#   a_i = 2 pi b ( x_i - (1/N) sum_{k=1}^{N} x_k )
#   c_i = 2 pi ( (1/N) sum_{p=1}^{N-1} (N-p) n_p  -  sum_{j=1}^{i-1} n_j )
def get_a_c(x, n, b):
    N = len(x);
    x = [0] + x;          # dummy 0 in front, so that x[i] = x_i
    n = [0] + n;          # dummy 0 in front, so that n[k] = n_k

    # sum_{k=1}^{N} x_k
    sum_x = 0;
    for k in range(1, N + 1):
        sum_x = sum_x + x[k];

    # sum_{p=1}^{N-1} (N - p) n_p
    sum_n = 0;
    for p in range(1, N):
        sum_n = sum_n + (N - p) * n[p];

    a = [0] * (N + 1);    # a[i] = a_i   (a[0] is not used)
    c = [0] * (N + 1);    # c[i] = c_i   (c[0] is not used)
    for i in range(1, N + 1):
        a[i] = 2 * pi * b * (x[i] - sum_x / N);

        # n_1 + n_2 + ... + n_(i-1)     (for i = 1 this is an empty sum, so it stays 0)
        partial = 0;
        for j in range(1, i):
            partial = partial + n[j];

        c[i] = 2 * pi * (sum_n / N - partial);

    return a, c;

# %%
# step 3 -- the ten terms of (phi + a_i + c_i)^3, each one summed over the wires
#   the phi and phi^3 are left out, so terms 1, 4, 5, 6, 8, 10 are only the number in front of them
def get_ten_sums(x, n, b):
    N = len(x);
    a, c = get_a_c(x, n, b);
    s = [0] * 11;         # s[1] ... s[10]   (s[0] is not used)
    for i in range(1, N + 1):
        s[1] = s[1] + 1;                         # term 1   phi^3
        s[2] = s[2] + a[i]**3;                   # term 2   a_i^3
        s[3] = s[3] + c[i]**3;                   # term 3   c_i^3
        s[4] = s[4] + 3 * a[i];                  # term 4   3 phi^2 a_i      (always 0)
        s[5] = s[5] + 3 * c[i];                  # term 5   3 phi^2 c_i      (always 0)
        s[6] = s[6] + 3 * a[i]**2;               # term 6   3 a_i^2 phi
        s[7] = s[7] + 3 * a[i]**2 * c[i];        # term 7   3 a_i^2 c_i
        s[8] = s[8] + 3 * c[i]**2;               # term 8   3 c_i^2 phi
        s[9] = s[9] + 3 * c[i]**2 * a[i];        # term 9   3 c_i^2 a_i
        s[10] = s[10] + 6 * a[i] * c[i];         # term 10  6 phi a_i c_i
    return s;

#   I/I0 = N phi/phi0  -  (1/phi0^3) * [ the ten sums ]  =  A phi - D phi^3 - R
def get_ADR(x, n, b, phi0):
    N = len(x);
    s = get_ten_sums(x, n, b);
    D = s[1] / phi0**3;                                       # the only term with phi^3
    A = (N * phi0**2 - (s[6] + s[8] + s[10])) / phi0**3;      # the terms with one phi
    R = (s[2] + s[3] + s[7] + s[9]) / phi0**3;                # the terms without phi
    return A, D, R;

# %%
# step 4 -- the CPR of one wire
#   crip = critical phase of the wire,   cric = critical current of the wire in units of I0

# Likharev:   I/I0 = q - q^3   with   q = phi_i / phi0
def likharev_wire(phi0):
    crip = phi0 / math.sqrt(3);
    cric = 2 / (3 * math.sqrt(3));
    return {"cpr": "likharev", "phi0": phi0, "crip": crip, "cric": cric};

# 2m+1 law:   I/I0 = q - a q^(2m+1)         (m = 1 and a = 1 is the Likharev CPR)
def power_wire(phi0, m, a):
    q_top = (1 / (a * (2*m + 1)))**(1 / (2*m));      # the slope 1 - a (2m+1) q^(2m) is zero here
    return {"cpr": "power", "phi0": phi0, "m": m, "a": a, "crip": phi0 * q_top, "cric": q_top - a * q_top**(2*m + 1)};

# the coated wire comes from coated_wire.py. Its CPR up to the peak is  I = cric * (p0 X + p1 X^3 + p2 X^5 + ...)  with  X = phi_i / crip

# current of one wire, in units of I0
def get_I_wire(phi_i, wire):
    if wire["cpr"] == "coated":
        X = phi_i / wire["crip"];
        inside = X * np.polyval(wire["p"][::-1], X**2);
        outside = 0.5 * X * (3 - X**2);              # past the peak the curve is closed like Likharev
        return wire["cric"] * np.where(abs(X) <= 1, inside, outside);
    q = phi_i / wire["phi0"];
    if wire["cpr"] == "power":
        return q - wire["a"] * q**(2*wire["m"] + 1);
    return q - q**3;

# potential of one wire = integral of the current from 0 to phi_i, in units of E0
def get_U_wire(phi_i, wire):
    if wire["cpr"] == "coated":
        X = phi_i / wire["crip"];
        ip = [];                                     # integral of p_k X^(2k+1) is p_k X^(2k+2) / (2k+2)
        for k in range(len(wire["p"])):
            ip.append(wire["p"][k] / (2*k + 2));
        inside = X**2 * np.polyval(ip[::-1], X**2);
        outside = sum(ip) + (0.75*X**2 - 0.125*X**4) - (0.75 - 0.125);
        return wire["cric"] * wire["crip"] * np.where(abs(X) <= 1, inside, outside);
    phi0 = wire["phi0"];
    q = phi_i / phi0;
    if wire["cpr"] == "power":
        m = wire["m"];
        return phi0 * (q**2 / 2 - wire["a"] * q**(2*m + 2) / (2*m + 2));
    return phi0 * (q**2 / 2 - q**4 / 4);

# %%
# step 5 -- the whole device
#   Likharev:       I = A phi - D phi^3 - R          U = 1/2 A phi^2 - 1/4 D phi^4 - R phi
#   the other two:  add up the wires one by one      (U is zero at phi = 0, same as above)
def get_I(phi, x, n, b, wire):
    if wire["cpr"] == "likharev":
        A, D, R = get_ADR(x, n, b, wire["phi0"]);
        return A*phi - D*phi**3 - R;
    a, c = get_a_c(x, n, b);
    total = 0;
    for i in range(1, len(x) + 1):
        total = total + get_I_wire(phi + a[i] + c[i], wire);
    return total;

def get_U(phi, x, n, b, wire):
    if wire["cpr"] == "likharev":
        A, D, R = get_ADR(x, n, b, wire["phi0"]);
        return 0.5*A*phi**2 - 0.25*D*phi**4 - R*phi;
    a, c = get_a_c(x, n, b);
    total = 0;
    for i in range(1, len(x) + 1):
        total = total + get_U_wire(phi + a[i] + c[i], wire) - get_U_wire(a[i] + c[i], wire);
    return total;

# %%
# step 6 -- the well:  I(phi) = dU/dphi = 0
#   I goes from - to +  :  bottom of a well
#   I goes from + to -  :  top of a barrier
# returns phi_left, phi_min, phi_right   (or None if there is no well)
def get_well(x, n, b, wire):
    a, c = get_a_c(x, n, b);
    biggest = 0;
    for i in range(1, len(x) + 1):
        biggest = max(biggest, abs(a[i] + c[i]));
    span = 2.5 * math.sqrt(3) * wire["crip"] + biggest;
    if wire["cpr"] != "coated":
        span = 2.5 * wire["phi0"] + biggest;

    # walk through phi and write down every place where the current changes sign
    phi_values = np.linspace(-span, span, 6001);
    I_values = get_I(phi_values, x, n, b, wire);
    bottoms = [];
    tops = [];
    for k in range(len(phi_values) - 1):
        if I_values[k] * I_values[k + 1] < 0 or I_values[k] == 0:
            left = phi_values[k];
            if I_values[k] == 0:
                left = phi_values[k] - 0.5 * (phi_values[1] - phi_values[0]);
            zero = brentq(get_I, left, phi_values[k + 1], args=(x, n, b, wire), xtol=1e-13);
            if I_values[k + 1] > 0:
                bottoms.append(zero);
            else:
                tops.append(zero);

    # keep the bottom that is closest to phi = 0, and the barrier on each side of it
    if len(bottoms) == 0:
        return None;
    phi_min = min(bottoms, key=abs);
    lefts = [p for p in tops if p < phi_min];
    rights = [p for p in tops if p > phi_min];
    if len(lefts) == 0 or len(rights) == 0:
        return None;
    return lefts[-1], phi_min, rights[0];

# height above the bottom of the well, in GHz
def get_height(phi, x, n, b, wire, E0):
    phi_min = get_well(x, n, b, wire)[1];
    return (get_U(phi, x, n, b, wire) - get_U(phi_min, x, n, b, wire)) * E0;

# the lower one of the two barriers, in GHz above the bottom of the well
def get_barrier(x, n, b, wire, E0):
    phi_left, phi_min, phi_right = get_well(x, n, b, wire);
    return min(get_height(phi_left, x, n, b, wire, E0), get_height(phi_right, x, n, b, wire, E0));

# curvature U'' at the bottom of the well.   The pure parabola is  1/2 U'' (phi - phi_min)^2
def get_curvature(x, n, b, wire):
    phi_min = get_well(x, n, b, wire)[1];
    h = 1e-3 * wire["crip"];
    return (get_U(phi_min + h, x, n, b, wire) - 2*get_U(phi_min, x, n, b, wire) + get_U(phi_min - h, x, n, b, wire)) / h**2;

# the two points where the potential reaches the energy E (GHz above the bottom)
def get_turning_points(E, x, n, b, wire, E0):
    phi_left, phi_min, phi_right = get_well(x, n, b, wire);
    U_min = get_U(phi_min, x, n, b, wire);

    def difference(phi):
        return (get_U(phi, x, n, b, wire) - U_min) * E0 - E;

    left = phi_left;
    right = phi_right;
    if difference(phi_left) > 0:
        left = brentq(difference, phi_left, phi_min);
    if difference(phi_right) > 0:
        right = brentq(difference, phi_min, phi_right);
    return left, right;

# %%
# step 7 -- energy levels, in GHz above the bottom of the well
#   second-order finite difference:   -4 Ec psi''  ->  -4 Ec (psi[i+1] - 2 psi[i] + psi[i-1]) / dphi^2
#   so the Hamiltonian matrix is tridiagonal:
#     diagonal     = U[i] + 8 Ec / dphi^2
#     off-diagonal = -4 Ec / dphi^2
#   the grid goes up to 25 level spacings above the bottom, or up to the lower barrier if that comes first
def get_levels(x, n, b, wire, Ec, E0, n_levels=5, points=20000):
    if get_well(x, n, b, wire) is None:
        return None;                                     # no well -> nothing to diagonalize
    spacing = math.sqrt(8 * Ec * E0 * get_curvature(x, n, b, wire));      # harmonic estimate [GHz]
    top = min(get_barrier(x, n, b, wire, E0), 25 * spacing);
    left, right = get_turning_points(top, x, n, b, wire, E0);

    phi = np.linspace(left, right, points + 2)[1:-1];    # psi is zero at the two ends
    dphi = phi[1] - phi[0];
    U = get_height(phi, x, n, b, wire, E0);
    diag = U + 8*Ec/dphi**2;
    off = -4*Ec/dphi**2 * np.ones(points - 1);
    return eigh_tridiagonal(diag, off, eigvals_only=True, select="i", select_range=(0, n_levels - 1));

# %%
# the field where the first wire reaches its critical phase (with phi = 0), or None if that never works out
#   |a_i + c_i| < crip   and   a_i grows like b, so every wire gives its own largest b
def get_b_limit(x, n, wire):
    slope, c = get_a_c(x, n, 1);                         # a_i at b = 1 is the slope of a_i
    limit = 1e9;
    for i in range(1, len(x) + 1):
        if abs(slope[i]) > 1e-12:
            sign = 1 if slope[i] > 0 else -1;
            limit = min(limit, (wire["crip"] - sign*c[i]) / abs(slope[i]));
    for i in range(1, len(x) + 1):
        if limit <= 0 or abs(slope[i]*limit + c[i]) > wire["crip"] * (1 + 1e-9):
            return None;
    return limit;
