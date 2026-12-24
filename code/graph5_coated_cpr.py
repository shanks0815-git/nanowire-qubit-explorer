# %% [markdown]
# graph 5 -- the CPR of the coated wire
#
# Same axes as Fig. 2 of Vodolazov et al., arXiv:1803.01169.
#   navy     the superconductor alone
#   orange   the superconductor with the metal on top
#   solid    up to the first peak, the part the qubit uses.    dotted   past the peak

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
# step 2 -- what the metal does to one wire
print(f"critical phase:     {wire['crip']:.3f}      ({phi0/math.sqrt(3):.3f} without the metal)");
print(f"critical current:   {wire['cric']:.4f} I0   ({2/(3*math.sqrt(3)):.4f} I0 without the metal)");

# %%
# step 3 -- trace through q and calculate the current J(q) for both wires
def plot_cpr(layers, qc, Jc, color, name):
    # up to the peak
    q_list = [];
    j_list = [];
    for q in np.linspace(0, qc, 31):
        q_list.append(q);
        j_list.append(get_J(layers, q) / wire["Jc_bare"]);
    plt.plot(q_list, j_list, color=color, lw=3, label=name);

    # past the peak      (small steps up to q = 0.2, because the current drops fast there)
    q_list = [qc];
    j_list = [Jc / wire["Jc_bare"]];
    for q in np.concatenate([np.arange(0.01, 0.2, 0.01), np.arange(0.2, 1.11, 0.025)]):
        if q > qc:
            q_list.append(q);
            j_list.append(get_J(layers, q) / wire["Jc_bare"]);
    plt.plot(q_list, j_list, color=color, lw=1.6, ls=":");

plt.figure(figsize=(8, 5));
if wire["dN"] > 0:
    plot_cpr(make_layers(wire["dS"], wire["dN"], wire["r"], wire["t"]), wire["qc"], wire["Jc"], c2, "coated wire");
plot_cpr(make_layers(wire["dS"], 0, 1, wire["t"]), wire["qc_bare"], wire["Jc_bare"], "#16325c", "superconductor alone");
plt.plot(wire["qc"], wire["Jc"] / wire["Jc_bare"], "o", ms=9, mfc="white", mec=c2, mew=2.2, label="first peak (critical phase, critical current)");
plt.xlim(0, 1.1);
plt.ylim(bottom=0);
plt.xlabel(r"phase per length, $q\,\xi_c$");
plt.ylabel("current / critical current without metal");
plt.title("The CPR of one wire");
plt.legend(fontsize=9);
plt.tight_layout();
plt.savefig("figures/graph5_coated_cpr.png", dpi=150);
plt.show();
