# nanowire-qubit-explorer

Interactive explorer for the N-nanowire Dayem loop qubit (open `index.html`, or the GitHub Pages site), with the handwritten and typed derivations in `hw/` and `tex/`.

Python code for the four graphs on the site (potential, bottom of the well with levels, energy levels, wire-by-wire current): [`code/`](code/README.md).

## The three current-phase relations

| CPR | formula | where |
|---|---|---|
| Likharev cubic | I/I0 = q - q^3 | `index.html` |
| 2m+1 law | I/I0 = q - a q^(2m+1) | `index.html` |
| Coated wire | no formula: solved from the Usadel equations for a superconductor with a normal metal layer on top ([arXiv:1803.01169](https://arxiv.org/abs/1803.01169)) | `js/coated_wire.js` (the physics), `js/coated_wire_page.js` (the controls and graphs) |

The third one is derived step by step in `tex/cw_cpr.tex.txt`, shown on the site under Derivation. `code/Coated_Wire_CPR.py` is a separate Python version of it.
To check the solver without a browser: `node tests/coated_wire_check.js`.
