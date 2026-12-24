# %% [markdown]
# graph 6 -- the shape of the coated wire CPR against our two formulas
#
# Every curve is divided by its own peak, so only the shape is compared:
#   black   Likharev CPR
#   aqua    2m+1 CPR
#   dots    coated wire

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
m = 2;                       # the 2m+1 curve to compare with

# %%
# step 2 -- the 2m+1 CPR divided by its own peak      (m = 1 is Likharev, and the constant a drops out)
#   I/cric = ( (2m+1) X - X^(2m+1) ) / (2m)      with   X = phi/crip
def get_shape(X, m):
    return ((2*m + 1) * X - X**(2*m + 1)) / (2*m);

def get_coated_shape(X):
    return get_I_wire(X * wire["crip"], wire) / wire["cric"];

# %%
# step 3 -- the largest gap between the coated wire and a 2m+1 curve
def get_gap(m):
    gap_max = 0;
    for X in np.linspace(0.01, 1, 100):
        gap = abs(float(get_coated_shape(X)) - get_shape(X, m));
        if gap > gap_max:
            gap_max = gap;
    return gap_max;

# try every m from 0.05 to 8 and keep the best one
m_best = 1;
for m_now in np.arange(0.05, 8.01, 0.01):
    if get_gap(m_now) < get_gap(m_best):
        m_best = m_now;
print(f"largest gap to Likharev     = {get_gap(1)*100:.2f} % of the critical current");
print(f"largest gap to 2m+1, m = {m}  = {get_gap(m)*100:.2f} %");
print(f"closest 2m+1 curve: m = {m_best:.2f}, largest gap = {get_gap(m_best)*100:.2f} %");

# %%
# step 4 -- the graph
X_values = np.linspace(0, 1, 101);
plt.figure(figsize=(7.5, 5));
plt.plot(X_values, get_shape(X_values, 1), color="k", lw=2, label="Likharev (m = 1)");
plt.plot(X_values, get_shape(X_values, m), color=c3, lw=2, ls="--", label=f"2m+1, m = {m}");
plt.plot(X_values[::5], get_coated_shape(X_values[::5]), "o", ms=7, color=c2, mec="white", label="coated wire" if wire["dN"] > 0 else "superconductor alone");
plt.xlim(0, 1.03);
plt.ylim(0, 1.06);
plt.xlabel("phase / critical phase");
plt.ylabel("current / critical current");
plt.title("The shape against our two formulas");
plt.legend(fontsize=9);
plt.tight_layout();
plt.savefig("figures/graph6_coated_shape.png", dpi=150);
plt.show();
