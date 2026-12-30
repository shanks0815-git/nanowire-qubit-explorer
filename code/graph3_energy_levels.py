# %% [markdown]
# graph 3 -- the level spacing: qubit frequency and anharmonicity vs b
#
# First the table of levels for one field b, then the graph:
#   blue     qubit frequency E01 vs b
#   orange   relative anharmonicity |alpha_r| = |E12 - E01| / E01 vs b   (log axis on the right)
#   dotted   the 1 % target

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
# step 2 -- the table of levels at the field b
N = len(x);
E_list = get_levels(x, n, b, wire, Ec, E0);
if E_list is None:
    print("no well at this b, so no table");
else:
    barrier = get_barrier(x, n, b, wire, E0);
    E01 = E_list[1] - E_list[0];
    print("level k    E - Umin [GHz]    gap E(k,k+1) [GHz]    (gap - E01)/E01 [%]");
    for k in range(len(E_list)):
        line = f"{k:>7}    {E_list[k]:>14.5f}";
        if k < len(E_list) - 1:
            gap = E_list[k+1] - E_list[k];
            line = line + f"    {gap:>18.5f}    {(gap - E01)/E01*100:>+19.4f}";
        if E_list[k] > barrier:
            line = line + "     above the barrier, not bound";
        print(line);
    alpha = (E_list[2] - E_list[1]) - E01;
    print(f"lower barrier = {barrier:.2f} GHz");
    print(f"E01 = {E01:.4f} GHz,   alpha = E12 - E01 = {alpha*1e3:+.3f} MHz,   alpha_r = alpha/E01 = {alpha/E01*100:+.4f} %");

# %%
# step 3 -- the largest b of the sweep
#   the coated wire has a small critical phase, so its sweep stops where the first wire reaches it
b_max = max(8, b);
if wire["cpr"] == "coated":
    b_max = get_b_limit(x, n, wire);
    if b_max is None:
        print("no field keeps every wire below its critical phase with these vortices");
        b_max = 1.3 * wire["crip"] / pi;
    b_max = max(b_max, b);

# %%
# step 4 -- the loop is to trace through the magnetic field
blist = [];
E01_list = [];
alpha_list = [];
for b_now in np.linspace(0, b_max, 81):
    E = get_levels(x, n, b_now, wire, Ec, E0, n_levels=3);

    # no well at this field
    if E is None:
        continue

    # level 2 is above the barrier, so the gap E12 means nothing
    if E[2] > get_barrier(x, n, b_now, wire, E0):
        continue

    E01 = E[1] - E[0];
    E12 = E[2] - E[1];
    blist.append(b_now);
    E01_list.append(E01);
    alpha_list.append(abs(E12 - E01) / E01 * 100);

# %%
# step 5 -- the graph
fig, ax = plt.subplots(figsize=(8, 5));
line1, = ax.plot(blist, E01_list, color=c1, lw=2, label=r"$E_{01}$");
ax.axvline(b, color="#7b7f88", lw=1, ls=":");
ax.set_xlabel("b");
ax.set_ylabel(r"$E_{01}/h$  [GHz]");

ax2 = ax.twinx();
ax2.grid(False);
line2, = ax2.plot(blist, alpha_list, color=c2, lw=2, label=r"$|\alpha_r| = |\alpha|/E_{01}$");
line3 = ax2.axhline(1, color=c4, lw=1.3, ls=":", label="1 % target");
ax2.set_yscale("log");
ax2.set_ylabel(r"$|\alpha_r|$  [%]");

ax.legend(handles=[line1, line2, line3], fontsize=9, loc="center left");
ax.set_title(f"Qubit frequency and relative anharmonicity vs b   (N = {N}, n = {n})");
plt.tight_layout();
plt.savefig("figures/graph3_energy_levels.png", dpi=150);
plt.show();
