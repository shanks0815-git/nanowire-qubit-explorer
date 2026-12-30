# %% [markdown]
# graph 2 -- the potential U(phi) with its energy levels
#
#   blue (orange if the wires are not at the symmetric positions)    the full potential
#   dotted aqua       pure parabola with the same curvature at the bottom
#   dashed grey       the potential of the symmetric positions (only when your positions are not symmetric)
#   dashed black      the energy levels below the lower barrier
# Everything is in GHz, measured from the bottom of the well.

# %%
import os
import matplotlib.pyplot as plt
from nanowire import *
from coated_wire import *

os.makedirs("figures", exist_ok=True);
plt.rcParams.update({"font.size": 10, "axes.grid": True, "grid.alpha": 0.3});

# %%
# step 1 -- the device you want to look at      (these are the values the website starts with)
x = uniform(2);              # wire positions, from -0.5 to +0.5      for example [-0.5, 0.2, 0.5]
n = [0];                     # vortex number of each loop, so N - 1 numbers
b = 5.7;                     # normalized field, b = 0.742 * B*L*W/Phi0
phi0 = 10 * pi;              # phi0 in the CPR
Ec = 0.0497;                 # charging energy Ec/h [GHz]
E0 = 496.68;                 # (hbar I0/2e)/h [GHz], this is I0 = 1 microamp
wire = likharev_wire(phi0);  # the CPR of the wires. The other two:
#      power_wire(phi0, m=2, a=1)
#      coated_wire(phi0, rho_S=300, rho_N=1.5, d_S=13, d_N=6.5, T=0.02, Tc0=9, xi_c=6.5)      (needs a small b, like 0.2)

# %%
# step 2 -- the numbers that go with the graph
N = len(x);
color = c1 if x == uniform(N) else c2;
well = get_well(x, n, b, wire);
if wire["cpr"] == "likharev":
    A, D, R = get_ADR(x, n, b, phi0);
    print(f"A = {A:.6f}    D = {D:.4e}    R = {R:+.6f}");

fig, ax = plt.subplots(figsize=(8.5, 5.2));

if well is None:
    # no well: nothing to measure from, so only the potential itself is drawn
    print("no well: I(phi) has no zero with a barrier on both sides");
    phi_values = np.linspace(-phi0, phi0, 1200);
    if color == c2:
        ax.plot(phi_values, get_U(phi_values, uniform(N), n, b, wire) * E0, color=grey, lw=1.4, ls="--", label="symmetric positions");
    ax.plot(phi_values, get_U(phi_values, x, n, b, wire) * E0, color=color, lw=2.4, label=r"$U(\phi)$, full");
    ax.text(0.5, 0.5, "no well", transform=ax.transAxes, ha="center", fontsize=16, color="#a6402a");
else:
    phi_left, phi_min, phi_right = well;
    barrier = get_barrier(x, n, b, wire, E0);
    print(f"bottom of the well at phi = {phi_min:+.4f}");
    print(f"left barrier  = {get_height(phi_left, x, n, b, wire, E0):.3f} GHz");
    print(f"right barrier = {get_height(phi_right, x, n, b, wire, E0):.3f} GHz");

    # only the levels below the lower barrier are really bound
    E_list = [];
    for E in get_levels(x, n, b, wire, Ec, E0):
        if E < barrier:
            E_list.append(E);

    # step 3 -- how much of the well to show
    #   if the levels fill at least a tenth of the well, show the whole well
    #   if the well is much deeper than that, zoom in on the bottom, otherwise all the levels sit on one line
    if len(E_list) == 0 or E_list[-1] >= 0.1 * barrier:
        E_top = 1.25 * barrier;
    else:
        E_top = 1.25 * E_list[-1];

    # walk away from the bottom, to each side, until the potential is higher than E_top
    U_min = get_U(phi_min, x, n, b, wire);
    ends = [];
    for barrier_phi in [phi_left, phi_right]:
        walk = np.linspace(phi_min, phi_min + 1.3 * (barrier_phi - phi_min), 5201);
        heights = (get_U(walk, x, n, b, wire) - U_min) * E0;
        end = walk[-1];
        for k in range(len(walk)):
            if heights[k] > E_top:
                end = walk[k];
                break;
        ends.append(end);

    # step 4 -- the curves
    phi_values = np.linspace(ends[0], ends[1], 1201);
    U_values = (get_U(phi_values, x, n, b, wire) - U_min) * E0;
    parabola = 0.5 * get_curvature(x, n, b, wire) * (phi_values - phi_min)**2 * E0;
    if color == c2:
        U_symmetric = (get_U(phi_values, uniform(N), n, b, wire) - U_min) * E0;
        ax.plot(phi_values, U_symmetric, color=grey, lw=1.4, ls="--", label="symmetric positions");
    ax.plot(phi_values, parabola, color=c3, lw=1.6, ls=":", label="pure parabola (harmonic part only)");
    ax.plot(phi_values, U_values, color=color, lw=2.4, label=r"$U(\phi)$, full");
    ax.plot(phi_min, 0, "o", ms=8, color=color, mec="white", label="bottom of the well");
    first_point = True;
    for barrier_phi in [phi_left, phi_right]:
        height = get_height(barrier_phi, x, n, b, wire, E0);
        if height <= E_top:
            ax.plot(barrier_phi, height, "o", ms=8, mfc="white", mec=color, mew=1.8, label="barrier tops" if first_point else None);
            first_point = False;

    # step 5 -- the levels: a dashed line between the two turning points of each level
    for k in range(len(E_list)):
        left, right = get_turning_points(E_list[k], x, n, b, wire, E0);
        ax.plot([left, right], [E_list[k], E_list[k]], color="k", lw=1.3, ls="--", label="energy levels" if k == 0 else None);
        ax.text(right, E_list[k], f"   {k}", fontsize=9, va="center");
        print(f"level {k}:   {E_list[k]:.5f} GHz above the bottom");
    ax.set_xlim(ends[0], ends[1]);
    ax.set_ylim(-0.06 * E_top, E_top);

ax.set_xlabel(r"$\phi$");
ax.set_ylabel("U/h and E/h  [GHz]");
ax.set_title(f"Potential with its energy levels   (N = {N}, b = {b}, n = {n})");
ax.legend(fontsize=8, loc="upper center", ncol=2);
plt.tight_layout();
plt.savefig("figures/graph2_potential.png", dpi=150);
plt.show();
