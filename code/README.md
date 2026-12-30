# Python code for the graphs on the website

One file for every graph and every table of the simulations. The same files are shown on the website under **Python code**, where they can also be
filled in with the device that you set on a CPR page.

| file | what it makes | where it is on the website |
|---|---|---|
| `graph1_qubit_model.py` | the drawing of the device with its vortices and currents | top of every CPR page |
| `graph2_potential.py` | the potential U(phi), the pure parabola and the energy levels | every CPR page, Potential |
| `graph3_energy_levels.py` | the table of levels, then E01 and \|alpha_r\| vs b | every CPR page, Level spacing |
| `graph4_wire_currents.py` | the current of every wire and their sum | every CPR page, Wire currents |
| `graph5_coated_cpr.py` | the CPR with and without the metal | Hybrid website, CPR and material |
| `graph6_coated_shape.py` | the shape of the CPR against Likharev and 2m+1 | Hybrid website, CPR and material |
| `graph7_coated_depth.py` | where the current flows inside the coated wire | Hybrid website, CPR and material |
| `table1_wire_numbers.py` | a_i, c_i, the wire currents and the ten sums | every CPR page, Wire numbers |
| `table2_coated_device.py` | the same device without and with the metal | Hybrid website, CPR and material |

The steps that they all share are in two files:

| file | what is in it |
|---|---|
| `nanowire.py` | the phases of the wires, A, D, R, the three CPRs, U(phi), the well, the energy levels |
| `coated_wire.py` | the equations of the coated wire ([arXiv:1803.01169](https://arxiv.org/abs/1803.01169), Appendix A) |

`checks.py` prints seven short checks of these two files.

## Run it

You need Python 3 with `numpy`, `scipy` and `matplotlib`.

```
cd code
python graph2_potential.py
```

The first four graphs take a few seconds, the coated wire about 15 seconds. The figures are saved in `code/figures/`.
Every `# %%` block is one notebook cell. The button "Copy as one notebook cell" on the website puts the two shared files into the code, so nothing else is needed.

## Look at another device

Change the lines in "step 1" at the top of the file:

```
x = uniform(2);              # wire positions, from -0.5 to +0.5      for example [-0.5, 0.2, 0.5]
n = [0];                     # vortex number of each loop, so N - 1 numbers
b = 5.7;                     # normalized field, b = 0.742 * B*L*W/Phi0
wire = likharev_wire(phi0);  # the CPR of the wires
```

The other two CPRs are `power_wire(phi0, m=2, a=1)` and `coated_wire(phi0, rho_S=300, rho_N=1.5, d_S=13, d_N=6.5, T=0.02, Tc0=9, xi_c=6.5)`.
The coated wire has a small critical phase, so it needs a small field, like b = 0.2.

## Do the numbers agree with the website?

The curves of the website and of these files were compared for ten devices: N = 2 to 5, symmetric and asymmetric, with and without vortices, all three CPRs,
and one device without a well. The curves agree to better than 0.1 % of the height of each graph. The energy levels agree to 0.0001 GHz.

# Two older programs

- `Coated_Wire_CPR.py` solves the coated wire with every frequency one by one. It takes about three minutes. It compares the result with the points of Fig. 2
  of the paper (`paper_fig2_points.json`), and the website uses its last lines for its own check. Graphs: `figures/coated1...` to `coated3...`.
- `older/N_Nanowire_Website_Graphs.py` is the first version of the graphs, with the Likharev CPR only, all in one file. The files above replace it.
