# %% [markdown]
# graph 4 -- the total current, wire by wire
#
# Wire i has the phase phi_i = phi + a_i + c_i, so every wire has its own current.
# The current of the device is the sum over the wires, and it is zero at the bottom of the well.
#   dotted lines   the wires
#   black line     the sum
#   circles        the values at the chosen phi, the same numbers that are printed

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
phi_eval = None;             # the phi used for the table. None = the bottom of the well

# %%
# step 2 -- the current of every wire at one phi
N = len(x);
a, c = get_a_c(x, n, b);
well = get_well(x, n, b, wire);
if phi_eval is None:
    phi_eval = 0;
    if well is not None:
        phi_eval = well[1];

print(f"phi = {phi_eval:+.4f}");
print("wire i       x_i     z_i = a_i + c_i     phi_i = phi + z_i       I_i/I0");
total = 0;
for i in range(1, N + 1):
    z = a[i] + c[i];
    phi_i = phi_eval + z;
    current = float(get_I_wire(phi_i, wire));
    total = total + current;
    print(f"{i:>6}  {x[i-1]:>+8.3f}  {z:>+18.4f}  {phi_i:>+20.4f}  {current:>+11.6f}");
print(f"sum of the wires = {total:+.6f}");
if wire["cpr"] == "likharev":
    A, D, R = get_ADR(x, n, b, phi0);
    print(f"A phi - D phi^3 - R = {A*phi_eval - D*phi_eval**3 - R:+.6f}   (has to be the same)");

# %%
# step 3 -- the critical current of the whole device
#   positive side: the largest I between the bottom of the well and the right barrier top
#   negative side: the smallest I between the left barrier top and the bottom of the well
if well is not None:
    phi_left, phi_min, phi_right = well;
    current_max = 0;
    current_min = 0;
    for phi in np.linspace(phi_left, phi_right, 8001):
        current = float(get_I(phi, x, n, b, wire));
        # tracking both the max and min
        if current > current_max:
            current_max = current;
        if current < current_min:
            current_min = current;
    print(f"critical current:   Ic+ = {current_max:.5f} I0,   Ic- = {-current_min:.5f} I0");

# %%
# step 4 -- the graph
span = phi0;
if well is not None:
    span = 1.15 * max(abs(well[0]), abs(well[2]));
phi_values = np.linspace(-span, span, 601);

plt.figure(figsize=(8.5, 5));
for i in range(1, N + 1):
    plt.plot(phi_values, get_I_wire(phi_values + a[i] + c[i], wire), color=wire_colors[i-1], lw=1.5, ls=":", label=f"wire {i}");
plt.plot(phi_values, get_I(phi_values, x, n, b, wire), color="k", lw=2.6, label="total (sum of the wires)");
plt.axhline(0, color="k", lw=0.6);
plt.axvline(phi_eval, color="#5f6470", lw=1.3, ls="--");
for i in range(1, N + 1):
    plt.plot(phi_eval, float(get_I_wire(phi_eval + a[i] + c[i], wire)), "o", ms=7, mfc="white", mec=wire_colors[i-1], mew=2);
plt.plot(phi_eval, total, "o", ms=9, mfc="white", mec="k", mew=2.2, label=r"value at $\phi$");
plt.xlim(-span, span);
plt.xlabel(r"$\phi$");
plt.ylabel(r"$I/I_0$");
plt.title(f"Current in each wire and their sum   (N = {N}, b = {b}, n = {n})");
plt.legend(fontsize=9);
plt.tight_layout();
plt.savefig("figures/graph4_wire_currents.png", dpi=150);
plt.show();
