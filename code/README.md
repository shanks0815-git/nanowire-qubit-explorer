# Python code for the four graphs on the website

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

- The code uses the Likharev cubic CPR (the A, D, R of the notes). The 2m+1 CPR is only on the website.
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
