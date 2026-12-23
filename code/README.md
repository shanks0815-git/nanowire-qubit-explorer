# Python code for the graphs on the website

There are two programs. Both are plain step-by-step Python.

| program | what it does |
|---|---|
| `N_Nanowire_Website_Graphs.py` | the four graphs of the explorer page, with the Likharev CPR |
| `Coated_Wire_CPR.py` | the CPR of a wire with a normal metal layer on top ("Coated wire" on the website), and the qubit made from such wires |

# 1. The four graphs of the explorer page

`N_Nanowire_Website_Graphs.py` draws the same four graphs as the explorer page, in plain step-by-step Python
(for loops, a dummy 0 in front of the lists, short comments above every function).

| graph | what it shows | website plot |
|---|---|---|
| 1 | the potential U(phi) with the energy levels drawn on it, a pure parabola for comparison, and the same energy scale in GHz | "Potential U(phi)", left |
| 2 | the bottom of the well with the levels, in GHz above the bottom | "Bottom of the well with levels" |
| 3 | the table of levels (gaps, alpha, relative anharmonicity alpha_r), and E01 and \|alpha_r\| versus b | "Energy levels in the well" |
| 4 | the current in every wire and their sum (the total current) | "Total current, wire by wire" |

## Run it

You need Python 3 with `numpy`, `scipy` and `matplotlib`.

```
cd code
python N_Nanowire_Website_Graphs.py
```

It takes about 10 seconds, prints the checks and the tables, opens each graph and saves it in `code/figures/`.
Every `# %%` block is also one notebook cell, so you can paste the blocks into a notebook and run them one at a time.

## Look at another device

In the cell "step 1" change three lines:

```
x = uniform(3);          # wire positions, from -0.5 to +0.5   (for example [-0.5, 0.2, 0.5])
n = [0, 0];              # one vortex number per loop, so N - 1 numbers
b = 2;                   # the normalized field
```

The last cell of the file does the same for any device you type in, and saves its figures as `my_graph1...` to `my_graph4...`.

## Notes

- The code uses the Likharev cubic CPR (the A, D, R of the notes). The coated wire CPR is in `Coated_Wire_CPR.py` (below). The 2m+1 CPR is only on the website.
- `get_a_c` and `get_ADR` are the same functions as in `N_Nanowire_Potential_Plots.py`.
- The energy levels come from the second-order finite-difference solver with `eigh_tridiagonal`.
  The numbers agree with the website to four or five digits (checked on seven devices from N = 3 to N = 5, with and without vortices).
- A wire's current is I/I0 = q - q^3 with q = phi_i/phi0. Plus and minus only mean the two opposite directions through the wires.

## The graphs it makes (N = 3, symmetric, b = 2)

![graph 1](figures/graph1_potential.png)
![graph 2](figures/graph2_well_bottom.png)
![graph 3](figures/graph3_energy_levels.png)
![graph 4](figures/graph4_wire_currents.png)

For an asymmetric device (the middle wire at x_2 = 0.2, b = 5.7) the well is tilted and the two critical currents differ:

![asymmetric potential](figures/asym_graph1_potential.png)
![asymmetric wire currents](figures/asym_graph4_wire_currents.png)

# 2. The coated wire

`Coated_Wire_CPR.py` solves the equations of Vodolazov et al., [arXiv:1803.01169](https://arxiv.org/abs/1803.01169), Appendix A,
for a superconducting wire with a normal metal layer on top. The equation numbers are in the comments.

```
cd code
python Coated_Wire_CPR.py
```

It takes about three minutes, prints the numbers and saves three graphs in `code/figures/`.

| graph | what it shows |
|---|---|
| coated 1 | the CPR for four metal thicknesses, on top of the points of Fig. 2 of the paper |
| coated 2 | the shape of the CPR, warm and cold, against the Likharev and 2m+1 CPRs |
| coated 3 | the potential and the energy levels of an N wire device, without and with the metal |

To look at another material or device, change the lines in "step 1":

```
rho_S = 300;      # resistivity of the superconductor [microohm cm]
rho_N = 1.5;      # resistivity of the metal          [microohm cm]
d_S = 13;         # thickness of the superconductor   [nm]
d_N = 6.5;        # thickness of the metal            [nm]
T_K = 0.18;       # temperature                       [K]
```

- `phi0` and `I0` describe the wire **without** the metal. The metal then changes the critical phase and the critical current.
- The website solves the same equations separately in [`js/coated_wire.js`](../js/coated_wire.js). The last lines that this program prints
  are the reference numbers for the website's own check.
- `paper_fig2_points.json` holds the points of Fig. 2, read from the PDF of the paper.
- Not included: energy loss in the metal, and a contact between the layers that is not perfect. The effect of a short wire is only an estimate.

![coated 1](figures/coated1_cpr_vs_paper.png)
![coated 2](figures/coated2_shape.png)
![coated 3](figures/coated3_potential.png)
