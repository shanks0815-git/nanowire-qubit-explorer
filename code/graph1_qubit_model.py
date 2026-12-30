# %% [markdown]
# graph 1 -- the qubit model   (the drawing at the top of the Explorer)
#
# Two electrodes, N wires between them, the vortices in the loops, and the current of every wire at the bottom of the well.
#   blue arrow up       the current of this wire is positive
#   orange arrow down   the current of this wire is negative
#   circle with a dot   vortex (n > 0),    circle with a cross   antivortex (n < 0)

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
# step 2 -- the phase offset and the current of every wire at the bottom of the well
N = len(x);
a, c = get_a_c(x, n, b);
well = get_well(x, n, b, wire);
if well is None:
    print("no well for this device, so no currents are drawn");

z_list = [];                 # z_i = phi_i - phi = a_i + c_i
i_list = [];                 # I_i / I0
for i in range(1, N + 1):
    z = a[i] + c[i];
    current = 0;
    if well is not None:
        current = float(get_I_wire(well[1] + z, wire));
    z_list.append(z);
    i_list.append(current);
    print(f"wire {i}:   x = {x[i-1]:+.3f}   phi_{i} - phi = {z:+.4f}   I/I0 = {current:+.4f}");
print(f"sum of the currents = {sum(i_list):+.1e}");

# %%
# step 3 -- the drawing      (the wires go from y = 0 to y = 1)
fig, ax = plt.subplots(figsize=(11, 4.6));
ax.axis("off");

# the field: small dots inside the loops
if b != 0:
    for dot_x in np.arange(-0.48, 0.5, 0.02):
        for dot_y in np.arange(0.06, 1, 0.08):
            ax.plot(dot_x, dot_y, ".", ms=2, color=c1, alpha=0.35);

# the two electrodes
ax.add_patch(plt.Rectangle((-0.55, 1), 1.1, 0.13, fc="#c9ccd3", ec="#8b8f99"));
ax.add_patch(plt.Rectangle((-0.55, -0.13), 1.1, 0.13, fc="#c9ccd3", ec="#8b8f99"));

# the vortices: one circle for each vortex in the loop (at most 5 are drawn)
for k in range(N - 1):
    middle = (x[k] + x[k+1]) / 2;
    color = c2 if n[k] > 0 else "#7a4fd0";
    count = min(abs(n[k]), 5);
    for v in range(count):
        y = 0.5 + 0.17 * (v - (count - 1) / 2);
        ax.plot(middle, y, "o", ms=17, mfc="white", mec=color, mew=1.8);
        ax.plot(middle, y, "o" if n[k] > 0 else "x", ms=5, color=color, mew=1.8);
    ax.text(middle, 0.04, f"n = {n[k]}", ha="center", fontsize=9, color=color if n[k] != 0 else "#7b7f88", bbox=dict(fc="white", ec="none", pad=1));

# the wires, with an arrow for the current (thicker arrow = more current)
biggest = max(1e-9, max(abs(current) for current in i_list));
raise_text = False;
for i in range(N):
    ax.plot([x[i], x[i]], [0, 1], color="#2b2f38", lw=6, solid_capstyle="butt");
    if wire["cpr"] == "coated" and wire["dN"] > 0:
        ax.add_patch(plt.Rectangle((x[i] + 0.004, 0), 0.008, 1, fc="#e3b04b", ec="#a9782f", lw=0.6, zorder=3));      # the metal
    color = c1 if i_list[i] >= 0 else c2;
    if abs(i_list[i]) > 1e-9:
        start, end = (0.15, 0.85) if i_list[i] > 0 else (0.85, 0.15);
        width = 1.5 + 2 * abs(i_list[i]) / biggest;
        ax.annotate("", xy=(x[i], end), xytext=(x[i], start), arrowprops=dict(arrowstyle="-|>", color=color, lw=width, mutation_scale=18), zorder=4);

    # when two wires are close together the text of the second one moves away a little
    raise_text = i > 0 and x[i] - x[i-1] < 0.13 and not raise_text;
    far = 0.19 if raise_text else 0;
    ax.text(x[i], 1.17 + far, f"wire {i+1}\n$\\phi_{{{i+1}}}-\\phi$ = {z_list[i]:.2f}", ha="center", va="bottom", fontsize=9);
    ax.text(x[i], -0.17 - far, f"x = {x[i]:.3f}\n$I/I_0$ = {i_list[i]:.3f}", ha="center", va="top", fontsize=9, color=color);

ax.text(0.57, 0.5, f"B out of the page\nb = {b}", va="center", fontsize=9, color=c1);
ax.set_xlim(-0.6, 0.72);
ax.set_ylim(-0.4, 1.4);
if min(x[i+1] - x[i] for i in range(N - 1)) < 0.13:
    ax.set_ylim(-0.6, 1.6);          # room for the text that moved away
ax.set_title(f"Qubit model   (N = {N}, b = {b}, n = {n})");
plt.tight_layout();
plt.savefig("figures/graph1_qubit_model.png", dpi=150);
plt.show();
