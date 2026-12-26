# nanowire-qubit-explorer

Two websites with simulations of the Dayem loop qubit made of nanowires. They share the code in `js/` and the look in `css/`.

**Many-Nanowire Qubit:** https://shanks0815-git.github.io/nanowire-qubit-explorer/

| page | what is there |
|---|---|
| [`likharev/`](https://shanks0815-git.github.io/nanowire-qubit-explorer/likharev/) | I/I0 = q - q^3 |
| [`power-law/`](https://shanks0815-git.github.io/nanowire-qubit-explorer/power-law/) | I/I0 = q - a q^(2m+1) |
| [`derivations/`](https://shanks0815-git.github.io/nanowire-qubit-explorer/derivations/) | the derivations, handwritten and typed |
| [`python/`](https://shanks0815-git.github.io/nanowire-qubit-explorer/python/) | one Python file for every graph and table |
| [`method/`](https://shanks0815-git.github.io/nanowire-qubit-explorer/method/) | the model and how it is solved |
| [`versions/`](https://shanks0815-git.github.io/nanowire-qubit-explorer/versions/) | every version of the website, each with its own link |

**Hybrid Nanowire Qubit:** https://shanks0815-git.github.io/nanowire-qubit-explorer/hybrid/

| page | what is there |
|---|---|
| [`hybrid/`](https://shanks0815-git.github.io/nanowire-qubit-explorer/hybrid/) | the simulation: a superconductor with a metal layer, solved from the Usadel equations ([arXiv:1803.01169](https://arxiv.org/abs/1803.01169)) |
| [`hybrid/derivation/`](https://shanks0815-git.github.io/nanowire-qubit-explorer/hybrid/derivation/) | its current-phase relation (CPR), step by step |
| [`hybrid/python/`](https://shanks0815-git.github.io/nanowire-qubit-explorer/hybrid/python/) | the Python files, with the ones for the metal layer |
| [`hybrid/method/`](https://shanks0815-git.github.io/nanowire-qubit-explorer/hybrid/method/) | the model and how it is solved |

In the code the hybrid wire is called `coated_wire`. The old link `coated-wire/` opens the hybrid website.

## Where is what in the code

The website is plain HTML, CSS and JavaScript. There is nothing to install or build.

| file | what it does |
|---|---|
| `js/nanowire_model.js` | the physics: phases, A, D, R, U(phi), the well, the critical current |
| `js/energy_levels.js` | the energy levels in the well |
| `js/cpr_likharev.js`, `js/cpr_power_law.js`, `js/cpr_coated_wire.js` | the current and energy of one wire, one file for each CPR |
| `js/coated_wire.js` | solves the equations of the hybrid wire |
| `js/page_layout.js` | the parts of a CPR page |
| `js/controls.js` | the settings, the controls on the left, the settings in the link |
| `js/simulation.js` | runs a CPR page: settings, device, well, levels, then the open section |
| `js/qubit_drawing.js`, `js/graphs.js`, `js/tables_and_notes.js` | the drawing, the graphs, the tables and explanations |
| `js/coated_wire_page.js` | what only the hybrid page has |
| `js/site.js` | what every page shares: the menu of each website, theme, small helpers |
| `js/home.js`, `js/derivations.js`, `js/python_code.js`, `js/versions.js` | the other pages. The list of derivations is in `js/documents.js` |
| `css/style.css` | the look. All colors are at the top |
| `code/` | the Python code ([list](code/README.md)) |
| `hw/`, `tex/` | pictures of the derivations and their LaTeX source |
| `versions/` | the saved versions and their list `versions.json` |
| `lib/`, `fonts/` | Plotly (graphs), MathJax (formulas) and the fonts, stored here so the site needs no other server |

To look at the website on your computer: `python -m http.server` in this folder, then open http://localhost:8000

To check the hybrid wire solver without a browser: `node tests/coated_wire_check.js`

To save a new version: [HOW_TO_ADD_A_VERSION.md](HOW_TO_ADD_A_VERSION.md)

## License

© 2026 Shashank Satish. The website, the code and the derivations are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): you may share and change them, also in a paper or a talk, if you give credit, link to the license and say what you changed. The full text is in [LICENSE](LICENSE).

Not covered, because other people made them:

- `lib/`: Plotly (MIT) and MathJax (Apache 2.0)
- `fonts/`: Inter and IBM Plex Mono (SIL Open Font License)
- `code/paper_fig2_points.json`: points read from Fig. 2 of [arXiv:1803.01169](https://arxiv.org/abs/1803.01169)
