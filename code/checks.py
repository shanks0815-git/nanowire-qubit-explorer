# %% [markdown]
# checks.py -- simple checks of nanowire.py and coated_wire.py      (prints only, takes a few seconds)

# %%
from nanowire import *
from coated_wire import *

phi0 = 10 * pi;
Ec = 0.0497;              # [GHz]
E0 = 496.68;              # [GHz]
x = [-0.5, -0.2, 0.3, 0.5];
n = [1, 0, -1];
b = 3.3;

# %%
# check 1: sum a_i = 0 and sum c_i = 0      (this is why there is no phi^3 term in U)
a, c = get_a_c(x, n, b);
print("check 1:   sum a_i =", round(sum(a), 12), "   sum c_i =", round(sum(c), 12));

# %%
# check 2: add up the Likharev currents of the wires and compare with  A phi - D phi^3 - R
wire = likharev_wire(phi0);
total = 0;
for i in range(1, 5):
    total = total + get_I_wire(7 + a[i] + c[i], wire);
print(f"check 2:   sum of the wires = {total:.10f}   A phi - D phi^3 - R = {get_I(7, x, n, b, wire):.10f}");

# %%
# check 3: the 2m+1 CPR with m = 1 and a = 1 has to be the Likharev CPR
U1 = get_U(7, x, n, b, wire);
U2 = get_U(7, x, n, b, power_wire(phi0, 1, 1));
print(f"check 3:   U Likharev = {U1:.10f}   U 2m+1 = {U2:.10f}");

# %%
# check 4: N = 3 with the middle wire at x_2 = 0.2, against the A and R of the handwritten derivation
b, x2 = 5.7, 0.2;
A, D, R = get_ADR([-0.5, x2, 0.5], [0, 0], b, phi0);
A_notes = (3*phi0**2 - 8*pi**2*b**2*x2**2 - 6*pi**2*b**2) / phi0**3;
R_notes = 4*pi**3*b**3*x2*(4*x2**2 - 9) / (9*phi0**3);
print(f"check 4:   A = {A:.10f}   notes {A_notes:.10f}      R = {R:.10f}   notes {R_notes:.10f}");

# %%
# check 5: N = 3 symmetric, b = 2, energy levels against perturbation theory (Appendix E)
#   beta1 = A/2,  gamma = -D/4,   E_j = 4 sqrt(beta1 Ec) (j + 1/2) + (Ec gamma / beta1) (6 j^2 + 6 j + 3)      (energies in units of E0)
A, D, R = get_ADR(uniform(3), [0, 0], 2, phi0);
E = get_levels(uniform(3), [0, 0], 2, wire, Ec, E0);
beta1 = 0.5 * A;
gamma = -0.25 * D;
for j in range(3):
    E_notes = (4*math.sqrt(beta1*Ec/E0)*(j + 0.5) + (Ec/E0*gamma/beta1)*(6*j**2 + 6*j + 3)) * E0;
    print(f"check 5:   level {j}:   finite difference {E[j]:.6f} GHz   perturbation theory {E_notes:.6f} GHz");

# %%
# check 6: the current has to be the slope of the potential, also for the coated wire
wire = coated_wire(phi0, rho_S=300, rho_N=1.5, d_S=13, d_N=6.5, T=1.8, Tc0=9, xi_c=6.5);
h = 1e-4;
slope = (get_U(0.4 + h, uniform(3), [0, 0], 0.2, wire) - get_U(0.4 - h, uniform(3), [0, 0], 0.2, wire)) / (2*h);
print(f"check 6:   dU/dphi = {slope:.8f}   I = {float(get_I(0.4, uniform(3), [0, 0], 0.2, wire)):.8f}");

# %%
# check 7: the same wire solved by Coated_Wire_CPR.py, with every frequency one by one:   q_c = 0.06735   J_c / J_c(bare) = 0.89376
print(f"check 7:   q_c = {wire['qc']:.5f}   J_c / J_c(bare) = {wire['Jc']/wire['Jc_bare']:.5f}");
