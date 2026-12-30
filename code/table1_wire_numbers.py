# %% [markdown]
# table 1 -- wire-by-wire numbers
#
# a_i, c_i and the current of every wire at the bottom of the well, and the ten sums that make A, D and R.

# %%
from nanowire import *
from coated_wire import *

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
# step 2 -- the numbers of every wire
a, c = get_a_c(x, n, b);
well = get_well(x, n, b, wire);
print("wire      x_i        a_i        c_i    phi_i - phi     I_i/I0");
for i in range(1, len(x) + 1):
    line = f"{i:>4}  {x[i-1]:>+7.3f}  {a[i]:>+9.4f}  {c[i]:>+9.4f}  {a[i] + c[i]:>+13.4f}";
    if well is not None:
        line = line + f"  {float(get_I_wire(well[1] + a[i] + c[i], wire)):>+9.4f}";
    print(line);
if well is None:
    print("no well for this device, so no currents");

# %%
# step 3 -- the ten sums      (only the Likharev CPR has them)
if wire["cpr"] == "likharev":
    names = ["", "phi^3 (coef.)", "a^3", "c^3", "3 phi^2 a (coef.)", "3 phi^2 c (coef.)", "3 a^2 phi (coef.)", "3 a^2 c", "3 c^2 phi (coef.)", "3 c^2 a", "6 phi a c (coef.)"];
    goes_into = ["", "D", "R", "R", "0", "0", "A", "R", "A", "R", "A"];
    s = get_ten_sums(x, n, b);
    print("\nterm                        sum over the wires    goes into");
    for k in range(1, 11):
        print(f"{k:>4}  {names[k]:<20}  {s[k]:>18.6f}    {goes_into[k]}");
    A, D, R = get_ADR(x, n, b, phi0);
    print(f"\nA = {A:.6f}    D = {D:.4e}    R = {R:+.6f}");
