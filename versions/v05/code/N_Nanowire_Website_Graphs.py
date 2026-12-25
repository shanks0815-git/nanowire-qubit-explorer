# %% [markdown]
# N Nanowire Qubit -- code for the four graphs on the website   (simple step-by-step version)
#
# H = -4 Ec d^2/dphi^2 + (hbar I0 / 2e) * ( 1/2 A phi^2 - 1/4 D phi^4 - R phi )       (Likharev cubic CPR)
#
# The four graphs are the same as the four plots on the website:
#   graph 1   the potential U(phi), with the energy levels drawn on it
#   graph 2   the bottom of the well with the levels (a zoom of graph 1)
#   graph 3   the energy levels in the well: a table, and E01 and the relative anharmonicity vs b
#   graph 4   the total current, wire by wire
#
# What you type in (cell "step 1"):
#   x = [x_1, x_2, ..., x_N]        positions of the wires   (uniform(N) gives the symmetric positions)
#   n = [n_1, n_2, ..., n_(N-1)]    vortex number of each loop
#   b                               the normalized field
# The a_i, c_i and the A, D, R come from the same two functions as in N_Nanowire_Potential_Plots.py.
# Each "# %%" block is one notebook cell, or run the whole file as a script from inside the code folder
# (the figures are saved in the folder figures).

# %%
# step 1 -- constants, plot settings and the device you want to look at
import math
import os
import numpy as np
import matplotlib.pyplot as plt
from scipy.linalg import eigh_tridiagonal

pi = math.pi;
phi0 = 10 * pi;           # phi critical from the Likharev CPR
I0 = 1e-6;                # critical current scale [A]
e = 1.602176634e-19;      # electron charge [C]
Ec_GHz = 0.0497;          # charging energy Ec/h [GHz] (the value that reproduces Table I)

hbarI0_2e_GHz = I0 / (4 * pi * e) / 1e9;    # (hbar*I0/2e)/h in GHz  -> about 496.68 GHz
Ec = Ec_GHz / hbarI0_2e_GHz;                # Ec in units of hbar*I0/2e

os.makedirs("figures", exist_ok=True);

# plot colors (blue / orange / aqua) and one color for each wire
c1, c2, c3 = "#2a78d6", "#eb6834", "#1baf7a";
wire_colors = ["#2a78d6", "#eb6834", "#1baf7a", "#7a4fd0", "#c8412f", "#0f8ea8", "#b8860b", "#d2558e", "#4a7c2f", "#8b5a2b"];
plt.rcParams.update({"font.size": 10, "axes.grid": True, "grid.alpha": 0.3});

# symmetric positions: x_i = (2i - N - 1) / (2(N - 1)),  i = 1 ... N   (from -0.5 to +0.5)
def uniform(N):
    x = [];
    for i in range(1, N + 1):
        x.append((2*i - N - 1) / (2*(N - 1)));
    return x;

# the device to look at: N = 3, symmetric, no vortices, b = 2   (the one the website starts with)
x = uniform(3);
n = [0, 0];
b = 2;
# another device, for example:   x = [-0.5, 0.2, 0.5];   n = [0, 0];   b = 5.7;

# %%
# step 2 -- a_i, c_i and A, D, R    (the same two functions as in N_Nanowire_Potential_Plots.py)
#   phi_i = phi + a_i + c_i
#   a_i = 2 pi b ( x_i - (1/N) sum_{k=1}^{N} x_k )
#   c_i = 2 pi ( (1/N) sum_{p=1}^{N-1} (N-p) n_p  -  sum_{j=1}^{i-1} n_j )
def get_a_c(N, x, b, n):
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

#   I/I0 = N phi/phi0  -  (1/phi0^3) * [ sum of the ten terms over i = 1 ... N ]  =  A phi - D phi^3 - R
def get_ADR(N, x, b, n):
    a, c = get_a_c(N, x, b, n);

    sum2 = 0;      # term 2   a_i^3
    sum3 = 0;      # term 3   c_i^3
    sum6 = 0;      # term 6   3 a_i^2 phi        (the phi is left out here, it is the coefficient of phi)
    sum7 = 0;      # term 7   3 a_i^2 c_i
    sum8 = 0;      # term 8   3 c_i^2 phi        (coefficient of phi)
    sum9 = 0;      # term 9   3 c_i^2 a_i
    sum10 = 0;     # term 10  6 phi a_i c_i      (coefficient of phi)
    for i in range(1, N + 1):
        sum2 = sum2 + a[i]**3;
        sum3 = sum3 + c[i]**3;
        sum6 = sum6 + 3 * a[i]**2;
        sum7 = sum7 + 3 * a[i]**2 * c[i];
        sum8 = sum8 + 3 * c[i]**2;
        sum9 = sum9 + 3 * c[i]**2 * a[i];
        sum10 = sum10 + 6 * a[i] * c[i];

    # term 1 is phi^3 added N times, so its coefficient is N
    sum1 = N;
    # terms 4 and 5 (3 phi^2 a_i and 3 phi^2 c_i) are zero because sum a_i = 0 and sum c_i = 0

    # D: only term 1 has phi^3
    D = sum1 / phi0**3;

    # A: the linear part N phi/phi0 = N phi0^2 phi/phi0^3 and the terms 6, 8, 10 (they have one phi)
    A = (N * phi0**2 - (sum6 + sum8 + sum10)) / phi0**3;

    # R: the terms without phi, which are 2, 3, 7, 9
    R = (sum2 + sum3 + sum7 + sum9) / phi0**3;

    return A, D, R;

# %%
# step 3 -- the potential, the total current and the well
#   U(phi) = 1/2 A phi^2 - 1/4 D phi^4 - R phi          [hbar*I0/2e]
#   I(phi) = dU/dphi = A phi - D phi^3 - R               [I0]   this is the total current, the sum over the wires
def get_U(phi, A, D, R):
    return 0.5*A*phi**2 - 0.25*D*phi**4 - R*phi;

def get_I(phi, A, D, R):
    return A*phi - D*phi**3 - R;

# stationary points of U:  I(phi) = 0   ->   -D phi^3 + 0 phi^2 + A phi - R = 0
# three real roots = left barrier top, bottom of the well, right barrier top. Only one real root = no well.
def get_stationary(A, D, R):
    roots = np.roots([-D, 0, A, -R]);
    real_roots = [];
    for r in roots:
        if abs(r.imag) < 1e-7:
            real_roots.append(r.real);
    real_roots.sort();
    return real_roots;

# the two turning points of a level E (measured from the bottom of the well):  U(phi) = Umin + E
#   -D/4 phi^4 + A/2 phi^2 - R phi - (Umin + E) = 0, then take the real root closest to the bottom on each side
def get_turning_points(E, A, D, R, phi_min):
    Umin = get_U(phi_min, A, D, R);
    roots = np.roots([-0.25*D, 0, 0.5*A, -R, -(Umin + E)]);
    left = -1e9;
    right = 1e9;
    for r in roots:
        if abs(r.imag) < 1e-7:
            if r.real < phi_min and r.real > left:
                left = r.real;
            if r.real > phi_min and r.real < right:
                right = r.real;
    return left, right;

# how far the real potential is from a pure parabola at the point phi, in percent of the parabola's height
#   parabola = 1/2 U'' (phi - phi_min)^2   with   U'' = A - 3 D phi_min^2   at the bottom of the well
def get_deviation(phi, phi_min, A, D, R):
    U2 = A - 3*D*phi_min**2;
    parabola = 0.5 * U2 * (phi - phi_min)**2;
    real = get_U(phi, A, D, R) - get_U(phi_min, A, D, R);
    return abs(real - parabola) / parabola * 100;

# energy levels: second-order finite difference on a grid between the two barrier tops (0.05 inside them)
#   -4 Ec psi''  ->  -4 Ec (psi[i+1] - 2 psi[i] + psi[i-1]) / dphi^2, so H is a tridiagonal matrix:
#   diagonal = U[i] + 8 Ec / dphi^2       off-diagonal = -4 Ec / dphi^2
# returns the lowest levels measured from the bottom of the well [hbar*I0/2e] and the lower barrier height
def get_levels(A, D, R, n_levels=5, dphi=1e-4):
    pts = get_stationary(A, D, R);
    if len(pts) < 3:
        return None;                                     # no well -> nothing to diagonalize
    phi_left, phi_min, phi_right = pts;

    phi = np.arange(phi_left + 0.05, phi_right - 0.05, dphi);
    U = get_U(phi, A, D, R);
    diag = U + 8*Ec/dphi**2;
    off = -4*Ec/dphi**2 * np.ones(len(phi) - 1);
    E = eigh_tridiagonal(diag, off, eigvals_only=True, select="i", select_range=(0, n_levels - 1));

    Umin = get_U(phi_min, A, D, R);
    barrier_low = min(get_U(phi_left, A, D, R), get_U(phi_right, A, D, R)) - Umin;
    return E - Umin, barrier_low;

# blue for symmetric positions, orange when the wires are not at the symmetric positions
def get_color(x):
    if x == uniform(len(x)):
        return c1;
    return c2;

# %%
# checks (simple ones)
# check 1: sum a_i = 0 and sum c_i = 0 for N = 4,  x = (-0.5, -0.2, 0.3, 0.5),  b = 3.3,  n = (1, 0, -1)
xt = [-0.5, -0.2, 0.3, 0.5];
nt = [1, 0, -1];
a, c = get_a_c(4, xt, 3.3, nt);
sum_a = 0;
sum_c = 0;
for i in range(1, 5):
    sum_a = sum_a + a[i];
    sum_c = sum_c + c[i];
print("check 1:   sum a_i =", round(sum_a, 12), "   sum c_i =", round(sum_c, 12));

# check 2: at the bottom of the well the currents of the wires add up to zero (three different devices)
tests = [(uniform(3), [0, 0], 2), ([-0.5, 0.2, 0.5], [0, 0], 5.7), (xt, nt, 2.7)];
for xt2, nt2, bt in tests:
    Nt = len(xt2);
    a, c = get_a_c(Nt, xt2, bt, nt2);
    A, D, R = get_ADR(Nt, xt2, bt, nt2);
    phi_min = get_stationary(A, D, R)[1];
    total = 0;
    for i in range(1, Nt + 1):
        q = (phi_min + a[i] + c[i]) / phi0;
        total = total + q - q**3;
    print(f"check 2:   N = {Nt}, b = {bt}:   sum of the wire currents at the bottom of the well = {total:+.1e}");

# check 3: add up the Likharev currents of the wires directly at phi = 7 and compare with  A phi - D phi^3 - R
phi_test = 7.0;
a, c = get_a_c(4, xt, 3.3, nt);
A, D, R = get_ADR(4, xt, 3.3, nt);
I_direct = 0;
for i in range(1, 5):
    q = (phi_test + a[i] + c[i]) / phi0;
    I_direct = I_direct + q - q**3;
print(f"check 3:   I/I0 direct = {I_direct:.10f}   A phi - D phi^3 - R = {get_I(phi_test, A, D, R):.10f}");

# check 4: N = 3 symmetric, b = 2, finite-difference levels against perturbation theory (Appendix E)
#   beta1 = A/2,  gamma = -D/4,   E_j = 4 sqrt(beta1 Ec) (j + 1/2) + (Ec gamma / beta1) (6 j^2 + 6 j + 3)
A, D, R = get_ADR(3, uniform(3), 2, [0, 0]);
E_num, barrier_low = get_levels(A, D, R, 3);
beta1 = 0.5 * A;
gamma = -0.25 * D;
max_diff = 0;
for j in range(3):
    E_pert = 4*math.sqrt(beta1*Ec)*(j + 0.5) + (Ec*gamma/beta1)*(6*j**2 + 6*j + 3);
    max_diff = max(max_diff, abs(E_num[j] - E_pert));
print(f"check 4:   N = 3, b = 2:   finite difference E = {E_num[0]:.6f} {E_num[1]:.6f} {E_num[2]:.6f}   largest difference to perturbation theory = {max_diff:.1e}");

# %%
# graph 1 -- the potential U(phi) with the energy levels drawn on it
#   blue / orange = the full potential,  dotted aqua = a pure parabola with the same curvature at the bottom
#   black lines = the lowest 5 energy levels,  shaded box = the part that graph 2 magnifies
#   right axis = the same energy scale in GHz above the bottom of the well
def plot_potential(x, n, b, fname=None):
    N = len(x);
    A, D, R = get_ADR(N, x, b, n);
    pts = get_stationary(A, D, R);
    if len(pts) < 3:
        print("graph 1:  no well for this device");
        return;
    phi_left, phi_min, phi_right = pts;
    Umin = get_U(phi_min, A, D, R);
    height = max(get_U(phi_left, A, D, R), get_U(phi_right, A, D, R)) - Umin;
    E_above, barrier_low = get_levels(A, D, R, 5);
    color = get_color(x);

    # the potential and the parabola (U'' at the bottom is A - 3 D phi_min^2)
    span = 1.3 * max(abs(phi_left), abs(phi_right));
    phi_values = np.linspace(-span, span, 1500);
    U_values = get_U(phi_values, A, D, R);
    U2 = A - 3*D*phi_min**2;
    parabola = Umin + 0.5*U2*(phi_values - phi_min)**2;

    fig, ax = plt.subplots(figsize=(8.5, 5.2));
    if color == c2:
        A_s, D_s, R_s = get_ADR(N, uniform(N), b, n);      # dashed grey = the symmetric positions
        ax.plot(phi_values, get_U(phi_values, A_s, D_s, R_s), color="#9a9994", lw=1.3, ls="--", label="symmetric positions");
    ax.plot(phi_values, parabola, color=c3, lw=1.6, ls=":", label="pure parabola (harmonic part only)");
    ax.plot(phi_values, U_values, color=color, lw=2.4, label=r"$U(\phi)$, full");
    ax.plot(phi_min, Umin, "o", ms=8, color=color, mec="white", label="bottom of the well");
    ax.plot([phi_left, phi_right], [get_U(phi_left, A, D, R), get_U(phi_right, A, D, R)], "o", ms=7, mfc="white", mec=color, mew=1.5, label="barrier tops");

    # the levels: one black line from the left to the right turning point of each level
    for k in range(len(E_above)):
        left, right = get_turning_points(E_above[k], A, D, R, phi_min);
        ax.plot([left, right], [Umin + E_above[k], Umin + E_above[k]], color="k", lw=1.2, label="energy levels" if k == 0 else None);

    # the shaded box = the window that graph 2 shows
    E_top = min(1.25 * E_above[-1], 0.95 * barrier_low);
    left, right = get_turning_points(E_top, A, D, R, phi_min);
    ax.add_patch(plt.Rectangle((left, Umin), right - left, E_top, color=c1, alpha=0.16, lw=0));
    ax.annotate("the levels live in here (graph 2)", xy=(right, Umin + 0.5*E_top), xytext=(right + 0.1*span, Umin - 0.1*height),
                arrowprops=dict(arrowstyle="->", color=c1), color=c1, fontsize=9, va="center");

    ax.set_xlim(-span, span);
    ax.set_ylim(Umin - 0.2*height, Umin + 1.25*height);
    ax.set_xlabel(r"$\phi$");
    ax.set_ylabel(r"$U(\phi)$  [$\hbar I_0/2e$]");
    ax.legend(fontsize=8, loc="upper center");

    # the same energy scale in GHz on the right
    def to_GHz(U):
        return (U - Umin) * hbarI0_2e_GHz;
    def to_U(E_GHz):
        return E_GHz / hbarI0_2e_GHz + Umin;
    ax2 = ax.secondary_yaxis("right", functions=(to_GHz, to_U));
    ax2.set_ylabel("E/h above the bottom of the well  [GHz]");

    ax.set_title(f"Potential and energy levels   (N = {N}, b = {b}, n = {n})");
    plt.tight_layout();
    if fname is not None:
        plt.savefig(f"figures/{fname}.png", dpi=150);
    plt.show();

    # why the zoomed graph 2 looks like a parabola: the levels only use the very bottom of the well
    left_top, right_top = get_turning_points(E_above[-1], A, D, R, phi_min);
    barrier_phi = phi_left if get_U(phi_left, A, D, R) < get_U(phi_right, A, D, R) else phi_right;
    print(f"graph 1:   the {len(E_above)} levels span {E_above[-1]*hbarI0_2e_GHz:.2f} GHz, which is "
          f"{E_above[-1]/barrier_low*100:.3f}% of the lower barrier ({barrier_low*hbarI0_2e_GHz:.0f} GHz)");
    print(f"           U differs from the parabola by {get_deviation(right_top, phi_min, A, D, R):.4f}% at the top level "
          f"and by {get_deviation(barrier_phi, phi_min, A, D, R):.1f}% at the barrier top");

plot_potential(x, n, b, fname="graph1_potential");

# %%
# graph 2 -- the bottom of the well with the levels
#   this is the shaded box of graph 1, drawn in GHz above the bottom of the well
#   the real potential (blue / orange) lies right on top of the pure parabola (dotted aqua) because the levels only
#   use the very bottom of the well. The nonlinear term shows up in the spacing of the levels, not in the shape.
def plot_well_bottom(x, n, b, fname=None):
    N = len(x);
    A, D, R = get_ADR(N, x, b, n);
    pts = get_stationary(A, D, R);
    if len(pts) < 3:
        print("graph 2:  no well for this device");
        return;
    phi_left, phi_min, phi_right = pts;
    Umin = get_U(phi_min, A, D, R);
    E_above, barrier_low = get_levels(A, D, R, 5);
    color = get_color(x);

    # the window goes a bit above the top level (but never above the barrier)
    E_top = min(1.25 * E_above[-1], 0.95 * barrier_low);
    left, right = get_turning_points(E_top, A, D, R, phi_min);
    phi_values = np.linspace(left, right, 600);
    U_GHz = (get_U(phi_values, A, D, R) - Umin) * hbarI0_2e_GHz;
    U2 = A - 3*D*phi_min**2;
    parabola_GHz = 0.5 * U2 * (phi_values - phi_min)**2 * hbarI0_2e_GHz;

    fig, ax = plt.subplots(figsize=(7, 5));
    ax.plot(phi_values, U_GHz, color=color, lw=2.4, label=r"$U(\phi)$, full");
    ax.plot(phi_values, parabola_GHz, color=c3, lw=1.6, ls=":", label="pure parabola (drawn on top)");
    for k in range(len(E_above)):
        E_GHz = E_above[k] * hbarI0_2e_GHz;
        left_k, right_k = get_turning_points(E_above[k], A, D, R, phi_min);
        ax.plot([left_k, right_k], [E_GHz, E_GHz], color="k", lw=1.6);
        ax.text(right_k, E_GHz, f" {k}", va="center", fontsize=9);

    ax.set_xlim(left, right + 0.08*(right - left));
    ax.set_ylim(0, E_top * hbarI0_2e_GHz);
    ax.set_xlabel(r"$\phi$");
    ax.set_ylabel(r"E/h  [GHz]  (from the bottom of the well)");
    ax.set_title(f"Bottom of the well with the levels   (N = {N}, b = {b}, n = {n})");
    ax.legend(fontsize=9, loc="upper center");
    plt.tight_layout();
    if fname is not None:
        plt.savefig(f"figures/{fname}.png", dpi=150);
    plt.show();

plot_well_bottom(x, n, b, fname="graph2_well_bottom");

# %%
# graph 3 -- the energy levels in the well
#   first the table for the device above:  level k, E - Umin, the gap E(k,k+1) and how far the gap is from E01
#   then alpha = E12 - E01 and the relative anharmonicity  alpha_r = alpha / E01   (the project target is about 3 %)
#   then the graph: E01 and |alpha_r| as b goes from 0 to b_max (a point is skipped if there is no well or the well is too shallow)
def plot_energy_levels(x, n, b, b_max=8, fname=None):
    N = len(x);

    # the table at the field b
    A, D, R = get_ADR(N, x, b, n);
    result = get_levels(A, D, R, 5);
    if result is None:
        print("graph 3:  no well at this b, so no table");
    else:
        E_above, barrier_low = result;
        E_GHz = E_above * hbarI0_2e_GHz;
        E01 = E_GHz[1] - E_GHz[0];
        print(f"graph 3:   N = {N}, b = {b}, n = {n}");
        print("   level k   E - Umin [GHz]   gap E(k,k+1) [GHz]   (gap - E01)/E01 [%]");
        for k in range(len(E_GHz)):
            if k < len(E_GHz) - 1:
                gap = E_GHz[k + 1] - E_GHz[k];
                print(f"   {k:>7}   {E_GHz[k]:>14.5f}   {gap:>18.5f}   {(gap - E01)/E01*100:>+19.4f}");
            else:
                print(f"   {k:>7}   {E_GHz[k]:>14.5f}");
        alpha = ((E_GHz[2] - E_GHz[1]) - E01) * 1e3;          # MHz
        alpha_r = alpha / (E01 * 1e3) * 100;                  # percent
        print(f"   E01 = {E01:.4f} GHz,   alpha = E12 - E01 = {alpha:+.3f} MHz,   alpha_r = {alpha_r:+.4f} %");

    # the sweep over b  (a coarser grid, dphi = 5e-4, to keep it fast)
    b_values = [];
    E01_values = [];
    alpha_r_values = [];
    for i in range(41):
        b_now = b_max * i / 40;
        A, D, R = get_ADR(N, x, b_now, n);
        result = get_levels(A, D, R, 3, dphi=5e-4);
        if result is None:
            continue;
        E_above, barrier_low = result;

        # level 2 above the lower barrier is not bound, so the gap E12 means nothing there
        if E_above[2] >= barrier_low:
            continue;

        E01_now = E_above[1] - E_above[0];
        E12_now = E_above[2] - E_above[1];
        b_values.append(b_now);
        E01_values.append(E01_now * hbarI0_2e_GHz);
        alpha_r_values.append(abs((E12_now - E01_now) / E01_now) * 100);

    fig, ax = plt.subplots(figsize=(7.5, 4.8));
    line1, = ax.plot(b_values, E01_values, color=c1, lw=2, label=r"$E_{01}$");
    ax.axvline(b, color="#7b7f88", lw=1, ls=":");
    ax.set_xlabel("b");
    ax.set_ylabel(r"$E_{01}/h$  [GHz]");

    ax2 = ax.twinx();
    ax2.grid(False);
    line2, = ax2.plot(b_values, alpha_r_values, color=c2, lw=2, label=r"$|\alpha_r| = |\alpha|/E_{01}$");
    line3 = ax2.axhline(3, color="#c8412f", lw=1.3, ls=":", label="3 % target");
    line4 = ax2.axhline(1, color="#f0a35e", lw=1.3, ls=":", label="1 %");
    ax2.set_yscale("log");
    ax2.set_ylabel(r"$|\alpha_r|$  [%]");

    ax.legend(handles=[line1, line2, line3, line4], fontsize=8, loc="center left");
    ax.set_title(f"Qubit frequency and relative anharmonicity vs b   (N = {N}, n = {n})");
    plt.tight_layout();
    if fname is not None:
        plt.savefig(f"figures/{fname}.png", dpi=150);
    plt.show();

plot_energy_levels(x, n, b, fname="graph3_energy_levels");

# %%
# graph 4 -- the total current, wire by wire
#   wire i has the phase phi_i = phi + z_i  (z_i = a_i + c_i)  and carries I_i/I0 = q - q^3  with  q = phi_i / phi0
#   the total current is the sum over the wires = A phi - D phi^3 - R, and it is zero at the bottom of the well
#   the table is evaluated at phi_eval (the bottom of the well if you do not give one); the graph shows every phi
def plot_wire_currents(x, n, b, phi_eval=None, fname=None):
    N = len(x);
    a, c = get_a_c(N, x, b, n);
    A, D, R = get_ADR(N, x, b, n);
    pts = get_stationary(A, D, R);
    if len(pts) < 3:
        print("graph 4:  no well for this device");
        return;
    phi_left, phi_min, phi_right = pts;
    if phi_eval is None:
        phi_eval = phi_min;

    # the current in each wire at phi_eval, in plain words first and then step by step
    currents = [];
    for i in range(1, N + 1):
        q = (phi_eval + a[i] + c[i]) / phi0;
        currents.append(q - q**3);

    print(f"graph 4:   N = {N}, b = {b}, n = {n},   phi = {phi_eval:+.4f}" + ("  (bottom of the well)" if phi_eval == phi_min else ""));
    for i in range(1, N + 1):
        direction = "one way (+)";
        if currents[i - 1] < 0:
            direction = "the other way (-)";
        if abs(currents[i - 1]) < 1e-9:
            direction = "nowhere (no current)";
        print(f"   wire {i}:  I/I0 = {currents[i - 1]:+.6f}   flows {direction}");
    print(f"   total:   {sum(currents):+.2e}");

    print("   wire        x_i        z_i = phi_i - phi    phi_i = phi + z_i    q_i = phi_i/phi0    linear q    -q^3      I_i/I0");
    sum_z = 0;
    sum_linear = 0;
    sum_cubic = 0;
    for i in range(1, N + 1):
        z = a[i] + c[i];
        phi_i = phi_eval + z;
        q = phi_i / phi0;
        print(f"   {i:>4}   {x[i - 1]:>8.3f}   {z:>17.4f}   {phi_i:>18.4f}   {q:>17.5f}   {q:>8.5f}   {-q**3:>+8.5f}   {q - q**3:>+9.6f}");
        sum_z = sum_z + z;
        sum_linear = sum_linear + q;
        sum_cubic = sum_cubic - q**3;
    print(f"   sum    {'':>8}   {sum_z:>+17.1e}   {'':>18}   {'':>17}   {sum_linear:>+8.5f}   {sum_cubic:>+8.5f}   {sum(currents):>+9.2e}");
    print(f"   sum of the wires = {sum(currents):+.3e}     A phi - D phi^3 - R = {get_I(phi_eval, A, D, R):+.3e}");

    # critical currents: the two lobes of the total current, (2A/3) sqrt(A/3D) -/+ R
    core = (2*A/3) * math.sqrt(A / (3*D));
    print(f"   critical current:  Ic+ = {core - R:.5f} I0 (positive lobe),   Ic- = {core + R:.5f} I0 (negative lobe)");

    # the graph: every wire (dotted) and the total (black)
    span = 1.15 * max(abs(phi_left), abs(phi_right));
    phi_values = np.linspace(-span, span, 600);
    fig, ax = plt.subplots(figsize=(8.5, 5));
    for i in range(1, N + 1):
        z = a[i] + c[i];
        I_values = [];
        for phi in phi_values:
            q = (phi + z) / phi0;
            I_values.append(q - q**3);
        ax.plot(phi_values, I_values, color=wire_colors[(i - 1) % 10], lw=1.5, ls=":", label=f"wire {i}  (x = {x[i - 1]:.3f})");
    ax.plot(phi_values, get_I(phi_values, A, D, R), color="k", lw=2.6, label="total (sum of the wires)");
    ax.axhline(0, color="k", lw=0.6);
    ax.axvline(phi_eval, color="#c8412f", lw=1, ls=":");
    ax.plot(phi_eval, sum(currents), "o", ms=8, color="#c8412f", mec="white", label=r"$\phi$ evaluated");

    ax.set_xlim(-span, span);
    ax.set_xlabel(r"$\phi$");
    ax.set_ylabel(r"$I/I_0$");
    ax.set_title(f"Current in each wire and their sum   (N = {N}, b = {b}, n = {n})");
    ax.legend(fontsize=8, loc="upper left");
    plt.tight_layout();
    if fname is not None:
        plt.savefig(f"figures/{fname}.png", dpi=150);
    plt.show();

plot_wire_currents(x, n, b, fname="graph4_wire_currents");

# %%
# another device: N = 3 asymmetric (the middle wire at x_2 = 0.2), b = 5.7
#   here the well is tilted (R is not zero), so the two critical currents Ic+ and Ic- are different
x_asym = [-0.5, 0.2, 0.5];
plot_potential(x_asym, [0, 0], 5.7, fname="asym_graph1_potential");
plot_wire_currents(x_asym, [0, 0], 5.7, fname="asym_graph4_wire_currents");

# %%
# any other device: change x, n and b, then run this cell as often as you like
#   x has N entries in increasing order, n has N - 1 entries (one per loop)
my_x = [-0.5, -0.1, 0.25, 0.5];
my_n = [0, 1, 0];
my_b = 2;
plot_potential(my_x, my_n, my_b, fname="my_graph1_potential");
plot_well_bottom(my_x, my_n, my_b, fname="my_graph2_well_bottom");
plot_energy_levels(my_x, my_n, my_b, fname="my_graph3_energy_levels");
plot_wire_currents(my_x, my_n, my_b, fname="my_graph4_wire_currents");
