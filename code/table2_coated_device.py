# %% [markdown]
# table 2 -- the same device without and with the metal
#
# Both columns use the same wires, field and vortices. "Without" is the superconductor alone.

# %%
from nanowire import *
from coated_wire import *

# %%
# step 1 -- the material      (these are the values the website starts with: NbN with silver)
#   the paper used    NbN: rho_S = 300, Tc0 = 9, xi_c = 6.5       MoN: rho_S = 200, Tc0 = 7.5, xi_c = 6.4
#                     silver: rho_N = 1.5                         aluminium: rho_N = 2.9  (only on NbN)
phi0 = 10 * pi;              # phi0 of the wire WITHOUT the metal
rho_S = 300;                 # resistivity of the superconductor [microohm cm]
rho_N = 1.5;                 # resistivity of the metal          [microohm cm]
d_S = 13;                    # thickness of the superconductor   [nm]
d_N = 6.5;                   # thickness of the metal            [nm]
T = 0.02;                    # temperature                       [K]
Tc0 = 9;                     # critical temperature of the superconductor without the metal [K]
xi_c = 6.5;                  # sqrt(hbar D_S / (kB Tc0))         [nm]
wire = coated_wire(phi0, rho_S, rho_N, d_S, d_N, T, Tc0, xi_c);
x = uniform(3);              # wire positions
n = [0, 0];                  # vortex number of each loop
b = 0.212;                   # normalized field, b = 0.742 * B*L*W/Phi0      (small: the coated wire has a small critical phase)
Ec = 0.0497;                 # charging energy Ec/h [GHz]
E0 = 496.68;                 # (hbar I0/2e)/h [GHz], this is I0 = 1 microamp

# %%
# step 2 -- one column of the table
e = 1.602176634e-19;                        # electron charge [C]
I0 = E0 * 1e9 * 4 * pi * e * 1e6;           # I0 in microamp

def get_column(wire):
    nothing = float("nan");                 # printed when a number does not exist
    E01, alpha, barrier = nothing, nothing, nothing;
    if get_well(x, n, b, wire) is not None:
        E = get_levels(x, n, b, wire, Ec, E0);
        barrier = get_barrier(x, n, b, wire, E0);
        E01 = E[1] - E[0];
        if E[2] < barrier:
            alpha = ((E[2] - E[1]) - E01) * 1e3;          # [MHz]

    # a short wire keeps only a part of alpha (Ginzburg-Landau estimate)
    u = math.sqrt(1.5) * wire["crip"];
    part = 1 - math.tanh(u) / u;
    limit = get_b_limit(x, n, wire);
    if limit is None:
        limit = nothing;
    return [wire["crip"], wire["cric"] * I0, E01, alpha, alpha * part, alpha / E01 / 10, barrier, limit];

# %%
# step 3 -- the table
bare = coated_wire(phi0, rho_S, rho_N, d_S, 0, T, Tc0, xi_c);
without_metal = get_column(bare);
with_metal = get_column(wire);
names = ["critical phase", "critical current of one wire [microamp]", "qubit frequency E01 [GHz]", "alpha [MHz]", "alpha with the wire length [MHz]",
         "alpha/E01 [%]", "lower barrier [GHz]", "b where the first wire reaches crip"];
print(f"{'quantity':<42}{'without metal':>14}{'with metal':>14}{'ratio':>10}");
for k in range(len(names)):
    print(f"{names[k]:<42}{without_metal[k]:>14.4f}{with_metal[k]:>14.4f}{with_metal[k]/without_metal[k]:>10.3g}");
