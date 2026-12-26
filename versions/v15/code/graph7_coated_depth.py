# %% [markdown]
# graph 7 -- where the current flows inside the coated wire
#
# The current at every depth, for a small phase and at the first peak.
# It is divided by the phase and by the value of the superconductor alone, so 1 means "same as without the metal".

# %%
import os
import matplotlib.pyplot as plt
from nanowire import *
from coated_wire import *

os.makedirs("figures", exist_ok=True);
plt.rcParams.update({"font.size": 10, "axes.grid": True, "grid.alpha": 0.3});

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

# %%
# step 2 -- the superconductor alone at a very small phase. Everything is divided by this number
bare = make_layers(wire["dS"], 0, 1, wire["t"]);
strength_bare = get_strength(bare, 0.01)[0];

# %%
# step 3 -- the current at every depth, for the two phases
plt.figure(figsize=(8, 5));
biggest = 0;
for q, color, style, name in [(0.02 * wire["qc"], c1, "-", "small phase"), (wire["qc"], c2, "--", "at the peak")]:
    layers = make_layers(wire["dS"], wire["dN"], wire["r"], wire["t"]);
    strength = get_strength(layers, q);

    depth_list = [];
    current_list = [];
    total = 0;
    in_metal = 0;
    depth = 0;
    for i in range(layers["cells"]):
        h = layers["h"][i];
        # one point in the middle of each cell. The first and last cell of a layer also get a point at the face,
        # so the jump between the two layers is sharp
        points = [depth + h/2];
        if i == 0 or i == layers["nS"]:
            points = [depth] + points;
        if i == layers["nS"] - 1 or i == layers["cells"] - 1:
            points = points + [depth + h];
        for point in points:
            depth_list.append(point * xi_c);
            current_list.append(strength[i] / strength_bare);
        depth = depth + h;

        total = total + strength[i] * h;
        if i >= layers["nS"]:
            in_metal = in_metal + strength[i] * h;

    share = in_metal / total * 100;
    biggest = max(biggest, max(current_list));
    print(f"{name}:   {share:.1f} % of the current flows in the metal");
    plt.plot(depth_list, current_list, color=color, lw=2.6, ls=style, label=f"{name}: {share:.0f}% in the metal");

# %%
# step 4 -- the two layers in the background, and the labels
edge = wire["dS"] * xi_c;
end = (wire["dS"] + wire["dN"]) * xi_c;
plt.axvspan(0, edge, color="#16325c", alpha=0.08, lw=0);
plt.text(edge / 2, 1.13 * biggest, "superconductor", ha="center", color="#16325c");
if wire["dN"] > 0:
    plt.axvspan(edge, end, color="#e3b04b", alpha=0.22, lw=0);
    plt.text((edge + end) / 2, 1.13 * biggest, "metal", ha="center", color="#7a5514");
plt.xlim(0, end);
plt.ylim(0, 1.22 * biggest);
plt.xlabel("depth [nm]");
plt.ylabel("current per phase (no metal = 1)");
plt.title("Where the current flows inside the wire");
plt.legend(fontsize=9, loc="center left");
plt.tight_layout();
plt.savefig("figures/graph7_coated_depth.png", dpi=150);
plt.show();
