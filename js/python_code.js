/* python_code.js -- the page with the Python code: one file for every graph and table, read from the folder code/
   A file is shown as it is, or with the device you set on a CPR page written into its "# step 1 --". */
"use strict";

const code_on_github = "https://github.com/shanks0815-git/nanowire-qubit-explorer/blob/main/code/";
const all_files = [
  { group: "Graphs of the device", file: "graph1_qubit_model", title: "Graph 1: qubit model", about: "The drawing at the top of every CPR page: the wires, the vortices and the current of every wire at the bottom of the well." },
  { group: "Graphs of the device", file: "graph2_potential", title: "Graph 2: potential U(φ) with its energy levels", about: "The full potential, the pure parabola, the barrier tops and the levels, in GHz above the bottom of the well." },
  { group: "Graphs of the device", file: "graph3_energy_levels", title: "Graph 3: energy levels vs b", about: "The table of levels for one field, then E₀₁ and the relative anharmonicity as b changes." },
  { group: "Graphs of the device", file: "graph4_wire_currents", title: "Graph 4: total current, wire by wire", about: "The current of every wire and their sum, and the critical current of the whole device." },
  { group: "Graphs of the hybrid wire", file: "graph5_coated_cpr", title: "Graph 5: CPR of the hybrid wire", about: "The current-phase relation with and without the metal, on the axes of Fig. 2 of the paper." },
  { group: "Graphs of the hybrid wire", file: "graph6_coated_shape", title: "Graph 6: shape against our two formulas", about: "The hybrid wire, the Likharev and the 2m+1 CPR, each divided by its own peak." },
  { group: "Graphs of the hybrid wire", file: "graph7_coated_depth", title: "Graph 7: where the current flows", about: "The current at every depth of the wire, in the superconductor and in the metal." },
  { group: "Tables", file: "table1_wire_numbers", title: "Table 1: wire-by-wire numbers", about: "a, c and the current of every wire, and the ten sums that make A, D and R." },
  { group: "Tables", file: "table2_coated_device", title: "Table 2: without and with the metal", about: "The same device made of plain and of hybrid wires." },
  { group: "Steps that every graph uses", file: "nanowire", title: "nanowire.py", about: "The phases of the wires, A, D, R, the three CPRs, U(φ), the well and the energy levels. Every graph file imports it." },
  { group: "Steps that every graph uses", file: "coated_wire", title: "coated_wire.py", about: "Solves the equations of the hybrid wire. Every graph file imports it." },
  { group: "Steps that every graph uses", file: "checks", title: "checks.py", about: "Seven short checks, against the handwritten derivations, perturbation theory and a second solution of the hybrid wire." }
];

// the files about the metal are only on the hybrid website
const python_files = [];
for (let k = 0; k < all_files.length; k++) {
  const about_metal = all_files[k].group === "Graphs of the hybrid wire" || all_files[k].file === "table2_coated_device";
  if (SITE === "hybrid" || !about_metal) {
    python_files.push(all_files[k]);
  }
}

const device = load_device();        // the device set on a CPR page, or null
let open_file = python_files[1];
if (SITE === "hybrid") {
  open_file = python_files[4];       // the CPR of the hybrid wire
}
let use_device = device !== null;    // write the device into step 1?
let shown_text = "";
const loaded = {};                   // files that were already read


async function read_file(name) {
  if (!loaded[name]) {
    const answer = await fetch(ROOT + "code/" + name + ".py");
    if (!answer.ok) {
      throw new Error("not found");
    }
    loaded[name] = await answer.text();
  }
  return loaded[name];
}

function is_graph(name) {
  return name.startsWith("graph");
}
function has_device(name) {
  return is_graph(name) || name.startsWith("table");
}


// ---------------------------------------------------------------------------
// the device as Python values
function get_python_list(values) {
  const words = [];
  for (let i = 0; i < values.length; i++) {
    words.push(String(Number(values[i].toFixed(4))));
  }
  return "[" + words.join(", ") + "]";
}

function get_python_values() {
  const coat = device.coat;
  const sc = superconductors[coat.sc];
  const metal = metals[coat.metal];
  const values = {};

  values.x = get_python_list(device.x);
  if (device.positions === "symmetric") {
    values.x = "uniform(" + device.N + ")";
  }
  values.n = get_python_list(device.n);
  values.b = String(device.b);
  values.phi0 = String(device.phi0);
  if (Math.abs(device.phi0 - 10 * pi) < 1e-3) {
    values.phi0 = "10 * pi";
  }
  values.Ec = String(device.Ec);
  values.E0 = String(device.E0);

  values.wire = "likharev_wire(phi0)";
  if (device.cpr === "power") {
    values.wire = "power_wire(phi0, m=" + device.m + ", a=" + device.a + ")";
  }
  if (device.cpr === "coated") {
    values.wire = "coated_wire(phi0, rho_S=" + sc.rho_S + ", rho_N=" + metal.rho_N + ", d_S=" + coat.d_S + ", d_N=" + coat.d_N + ", T=" + coat.T + ", Tc0=" + sc.Tc0 + ", xi_c=" + sc.xi_c + ")";
  }

  values.phi_eval = String(Number(device.phi_eval.toFixed(6)));
  if (device.phi_at_bottom) {
    values.phi_eval = "None";
  }
  values.rho_S = String(sc.rho_S);
  values.rho_N = String(metal.rho_N);
  values.d_S = String(coat.d_S);
  values.d_N = String(coat.d_N);
  values.T = String(coat.T);
  values.Tc0 = String(sc.Tc0);
  values.xi_c = String(sc.xi_c);
  values.m = String(device.m);
  if (device.m === 1) {
    values.m = "2";                  // m = 1 would be the Likharev curve again
  }
  return values;
}

// write the values into the lines "name = value;" of step 1, and leave everything else alone
function fill_step_1(text) {
  const start = text.indexOf("# step 1 --");
  if (start < 0) {
    return text;
  }
  let end = text.indexOf("\n# %%", start);
  if (end < 0) {
    end = text.length;
  }
  const values = get_python_values();
  const lines = text.slice(start, end).split("\n");

  // graphs 5 to 7 and table 2 write out the material themselves
  let own_material = false;
  for (let k = 0; k < lines.length; k++) {
    if (lines[k].startsWith("rho_S = ")) {
      own_material = true;
    }
  }

  for (let k = 0; k < lines.length; k++) {
    const found = /^(\w+) = ([^;]*);( *)(#.*)?$/.exec(lines[k]);
    if (!found) {
      continue;
    }
    const name = found[1];
    const comment = found[4];
    if (!(name in values)) {
      continue;
    }
    if (name === "wire" && own_material) {
      continue;
    }
    lines[k] = name + " = " + values[name] + ";";
    if (comment) {
      lines[k] = lines[k].padEnd(28) + " " + comment;
    }
  }
  lines[0] = lines[0].replace(/ {2,}\(these are.*$/, "      (this is the device that is set on the website)");
  return text.slice(0, start) + lines.join("\n") + text.slice(end);
}

async function get_text(name) {
  const text = await read_file(name);
  if (use_device && has_device(name)) {
    return fill_step_1(text);
  }
  return text;
}

// the two shared files written into the code, so that one notebook cell is enough
async function get_one_cell(name) {
  let text = await get_text(name);
  const shared = ["nanowire", "coated_wire"];
  for (let k = 0; k < shared.length; k++) {
    const other = await read_file(shared[k]);
    const line = "from " + shared[k] + " import *\n";
    const block = "\n# ---------------- " + shared[k] + ".py ----------------\n" + other.trim() + "\n# ---------------- end of " + shared[k] + ".py ----------------\n\n";
    text = text.replace(line, function () { return block; });
  }
  return text;
}


// ---------------------------------------------------------------------------
// colors for comments, strings, Python words and numbers
function color_code(text) {
  const pieces = /(#.*)|((?:\b[rf]{1,2})?"[^"\n]*")|\b(import|from|as|def|return|for|in|if|elif|else|while|break|continue|and|or|not|is|raise|lambda|None|True|False)\b|\b(\d+\.?\d*(?:e-?\d+)?)\b/g;
  let html = "";
  let at = 0;
  let found = pieces.exec(text);
  while (found !== null) {
    let kind = "number";
    if (found[1]) {
      kind = "comment";
    } else if (found[2]) {
      kind = "string";
    } else if (found[3]) {
      kind = "word";
    }
    html = html + safe_text(text.slice(at, found.index)) + '<span class="py-' + kind + '">' + safe_text(found[0]) + "</span>";
    at = pieces.lastIndex;
    found = pieces.exec(text);
  }
  return html + safe_text(text.slice(at));
}


// ---------------------------------------------------------------------------
// the page
function build_list() {
  let html = "";
  let group = "";
  for (let k = 0; k < python_files.length; k++) {
    const f = python_files[k];
    if (f.group !== group) {
      group = f.group;
      html = html + "<h2>" + group + "</h2>";
    }
    html = html + '<a href="#' + f.file + '" data-file="' + f.file + '">' + f.title + "</a>";
  }
  get("file_list").innerHTML = html;
}

async function show_file() {
  const name = open_file.file;
  const links = document.querySelectorAll("#file_list a");
  for (let k = 0; k < links.length; k++) {
    links[k].classList.toggle("on", links[k].dataset.file === name);
  }
  get("file_title").textContent = open_file.title;
  get("file_about").textContent = open_file.about;
  get("file_name").textContent = "code/" + name + ".py";
  get("file_github").href = code_on_github + name + ".py";

  get("device_choice").hidden = !has_device(name) || device === null;
  get("cell_button").hidden = !has_device(name);
  const buttons = document.querySelectorAll("#device_choice button");
  for (let k = 0; k < buttons.length; k++) {
    const chosen = (buttons[k].dataset.choice === "device") === use_device;
    buttons[k].classList.toggle("on", chosen);
    buttons[k].setAttribute("aria-pressed", chosen);
  }

  get("file_picture").hidden = !is_graph(name);
  if (is_graph(name)) {
    get("file_picture").innerHTML = '<img src="' + ROOT + "code/figures/" + name + '.png" alt="' + open_file.title + '">';
    // on the hybrid website, the pictures of graphs 1 to 4 are still the ones of plain wires
    if (SITE === "hybrid" && open_file.group === "Graphs of the device") {
      get("file_picture").innerHTML += '<p class="small">Picture: three wires without metal. Run the code to draw your device.</p>';
    }
  }
  try {
    const text = await get_text(name);
    if (name === open_file.file) {
      shown_text = text;
      get("file_code").innerHTML = color_code(text);
    }
  } catch (error) {
    get("file_code").textContent = "The file could not be loaded. It is in the folder code/ on GitHub.";
  }
}

function open_from_link() {
  const name = location.hash.slice(1);
  for (let k = 0; k < python_files.length; k++) {
    if (python_files[k].file === name) {
      open_file = python_files[k];
    }
  }
  show_file();
}

build_list();
const choice_buttons = document.querySelectorAll("#device_choice button");
for (let k = 0; k < choice_buttons.length; k++) {
  choice_buttons[k].addEventListener("click", function () {
    use_device = choice_buttons[k].dataset.choice === "device";
    show_file();
  });
}
get("copy_button").addEventListener("click", function () { copy_text(shown_text, "Python code copied"); });
get("cell_button").addEventListener("click", async function () {
  try {
    copy_text(await get_one_cell(open_file.file), "Copied as one notebook cell");
  } catch (error) {
    show_message("The file could not be loaded.");
  }
});
get("download_button").addEventListener("click", function () {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([shown_text], { type: "text/x-python" }));
  link.download = open_file.file + ".py";
  link.click();
});
window.addEventListener("hashchange", function () {
  open_from_link();
  if (window.innerWidth <= 900) {
    get("file_title").scrollIntoView();         // on a phone the list is above the open one
  } else {
    window.scrollTo(0, 0);
  }
});
open_from_link();
