/* page_layout.js -- the parts of a simulation page: controls on the left, qubit and results on the right
   The Likharev, 2m+1 and hybrid pages are built from the same parts. What is different for one CPR is written with   if (PAGE === ...) */
"use strict";

function get_python_link(file) {
  return '<a href="' + ROOT + 'python/#' + file + '">Python code</a>';
}

// ---------------------------------------------------------------------------
// the controls on the left
function get_controls_html() {
  let html = "";

  if (PAGE === "power") {
    html = html + `
    <div>
      <h2>Current-phase relation</h2>
      <label>m <input type="number" id="m_box" min="1" max="8" step="1"></label>
      <label>a <input type="number" id="a_box" min="0.05" step="0.05"></label>
      <div class="small">m = 1 with a = 1 is the Likharev CPR.</div>
    </div>`;
  }

  if (PAGE === "coated") {
    html = html + `
    <div>
      <h2>Material</h2>
      <label>Superconductor <select id="sc_box"></select></label>
      <label>Metal layer <select id="metal_box"></select></label>
      <label><span>Thickness d<sub>S</sub> [nm]</span> <input type="number" id="dS_box" min="11" max="19" step="0.5"></label>
      <label><span>Metal d<sub>N</sub> [nm]</span> <input type="number" id="dN_box" min="0" step="0.5"></label>
      <input type="range" id="dN_slider" min="0" max="30" step="0.5" aria-label="Metal thickness">
      <label><span>Temperature [K]</span> <input type="number" id="T_box" min="0" step="0.1"></label>
      <div class="button-row"><button class="button" id="cold_button" type="button">Cold, for a qubit</button><button class="button" id="fig2_button" type="button">Fig. 2 of the paper</button></div>
      <div class="small" id="material_warning"></div>
      <details class="more"><summary>What the equations use</summary><div id="material_note"></div></details>
    </div>`;
  }

  html = html + `
    <div>
      <h2>Wires</h2>
      <label>Number of wires N <input type="number" id="N_box" min="2" max="10" step="1"></label>
      <input type="range" id="N_slider" min="2" max="10" step="1" aria-label="Number of wires">
      <h3>Positions</h3>
      <div class="choice" id="positions_choice"><button type="button" data-choice="symmetric">Symmetric</button><button type="button" data-choice="asymmetric">Asymmetric</button></div>
      <div id="position_list"></div>
      <div class="button-row" id="position_buttons"><button class="button" id="random_button" type="button">Random</button><button class="button" id="uniform_button" type="button">Back to uniform</button></div>
    </div>
    <div>
      <h2>Field and vortices</h2>
      <label>b = 0.742 BLW/Φ₀ <input type="number" id="b_box" step="0.05"></label>
      <input type="range" id="b_slider" min="0" max="8" step="0.01" aria-label="Field b">
      <details class="more" id="b_about">
        <summary>What is b?</summary>
        <p>The magnetic field, as a number without units. At b = 1 the field puts a phase difference of 2π between the first and the last wire.</p>
        <p>B = magnetic field, perpendicular to the device<br>L = distance from the first to the last wire (<b>not</b> the length of a wire)<br>W = width of the electrodes<br>Φ₀ = h/2e, the flux quantum<br>0.742 = 8G/π², with G = 0.916 (Catalan’s constant)</p>
        <p>The phase comes from the screening currents in the electrodes, so the length of the wires is not in it. This holds for W much larger than L. It is b = B/ΔB of <a href="https://doi.org/10.1088/2632-959X/adfe5c">Sun and Bezryadin 2025</a>, Appendix A, where L is called d.</p>
      </details>
      <h3>Vortices in each loop</h3>
      <div class="vortex-list" id="vortex_list"></div>
      <div class="button-row"><button class="button" id="no_vortex_button" type="button">All zero</button></div>
    </div>
    <details>
      <summary>Constants</summary>
      <label>φ₀ <input type="number" id="phi0_box" step="0.1"></label>
      <label><span>E<sub>C</sub>/h [GHz]</span> <input type="number" id="Ec_box" step="0.001"></label>
      <label><span>ħI₀/2e /h [GHz]</span> <input type="number" id="E0_box" step="0.1"></label>
      <div class="small">At the start: φ₀ = 10π, I₀ = 1 µA and E<sub>C</sub>/h = 0.0497 GHz, the value that reproduces Table I of the Dayem loop paper.</div>`;
  if (PAGE === "coated") {
    html = html + `
      <div class="small">Here φ₀ and I₀ describe the same wire <i>without</i> the metal: critical phase φ₀/√3, critical current 0.385 I₀. The metal then changes both.</div>`;
  }
  html = html + `
    </details>`;
  return html;
}

// ---------------------------------------------------------------------------
// the sections under the qubit: name in the link, title on the tab
function get_section_list() {
  const list = [];
  if (PAGE === "coated") {
    list.push(["cpr", "CPR and material"]);
  }
  list.push(["potential", "Potential"]);
  list.push(["levels", "Level spacing"]);
  list.push(["currents", "Wire currents"]);
  list.push(["numbers", "Wire numbers"]);
  return list;
}

function get_cpr_section_html() {
  return `
  <section class="section" id="section_cpr">
    <div class="section-head"><h2>Current-phase relation of the hybrid wire</h2><span class="small" id="material_name"></span></div>
    <div id="dead_note"></div>
    <div id="cpr_results">
      <div class="block"><div class="facts" id="cpr_facts"></div></div>
      <div class="two">
        <div class="block"><h3>The CPR of one wire</h3><div class="plot short" id="plot_cpr"></div><div class="small">Axes of Fig. 2 of the paper. The qubit uses the solid part. ${get_python_link("graph5_coated_cpr")}</div></div>
        <div class="block"><h3>The shape against our two formulas</h3><div class="plot short" id="plot_shape"></div><div class="small">Each curve is divided by its own peak. ${get_python_link("graph6_coated_shape")}</div></div>
      </div>
      <div id="cpr_words"></div>
      <div class="two">
        <div class="block"><h3>This device without and with the metal</h3><div class="table-box"><table id="metal_table"></table></div><details class="more"><summary>What the two columns mean</summary><p id="metal_table_note"></p></details><div class="small">${get_python_link("table2_coated_device")}</div></div>
        <div class="block"><h3>Where the current flows inside the wire</h3><div class="plot short" id="plot_depth"></div><div class="small">${get_python_link("graph7_coated_depth")}</div></div>
      </div>
      <div id="cpr_limits"></div>
      <div class="small" id="cpr_check"></div>
    </div>
  </section>`;
}

function get_potential_section_html() {
  return `
  <section class="section" id="section_potential">
    <div class="section-head"><h2>Potential U(φ) with its energy levels</h2><span class="small">${get_python_link("graph2_potential")}</span></div>
    <div id="well_note"></div>
    <div class="block"><div class="plot" id="plot_potential"></div><div id="potential_note"></div></div>
    <div class="block"><h3>Hamiltonian</h3><div class="math" id="hamiltonian"></div><div class="facts" id="potential_facts"></div></div>
  </section>`;
}

function get_levels_section_html() {
  return `
  <section class="section" id="section_levels">
    <div class="section-head"><h2>Level spacing: qubit frequency and anharmonicity</h2><span class="small">${get_python_link("graph3_energy_levels")}</span></div>
    <div id="alpha_verdict"></div>
    <div class="two">
      <div class="block"><h3>Levels</h3><div class="table-box"><table id="level_table"></table></div><p class="small" id="level_note"></p></div>
      <div class="block"><h3>Qubit frequency and relative anharmonicity vs b</h3><div class="plot short" id="plot_levels"></div></div>
    </div>
    <div id="alpha_note"></div>
    <details class="more"><summary>How the levels are solved</summary><p>Finite-difference solution of Ĥ = −4E<sub>C</sub>∂²<sub>φ</sub> + (ħI₀/2e)U(φ) inside the well: a second-order grid with Richardson extrapolation, and walls about 25ħω above the bottom. Energies are in GHz, measured from the bottom of the well.</p></details>
  </section>`;
}

function get_currents_section_html() {
  return `
  <section class="section" id="section_currents">
    <div class="section-head"><h2>Total current, wire by wire</h2><span class="small">${get_python_link("graph4_wire_currents")}</span></div>
    <div class="block">
      <div class="phase-row"><p><b>Move the pointer over the graph</b> (or tap it) to read the current in every wire at that phase. <span id="current_names"></span></p><button class="button" id="phi_bottom_button" type="button">Bottom of the well</button><button class="button" id="phi_peak_button" type="button">Peak of I(φ)</button></div>
      <div class="current-values" id="current_values"></div>
      <div class="plot short" id="plot_currents" tabindex="0" role="group" aria-label="Current of every wire. The left and right arrow keys move the phase"></div>
    </div>
    <div class="block"><div id="current_note"></div>
      <details class="more"><summary>How these currents are calculated</summary><div class="table-box"><table id="current_table"></table></div><p>Every wire carries its own phase φ<sub>i</sub> = φ + z<sub>i</sub> through the same CPR, so each one has its own current. The device current is the sum, I = Σ<sub>i</sub> I<sub>i</sub>. At the bottom of the well that sum is zero: the wires carry circulating current that cancels, which is what dU/dφ = 0 means.</p><div id="current_checks"></div></details></div>
  </section>`;
}

function get_numbers_section_html() {
  let ten_sums = "";
  if (PAGE === "likharev") {
    ten_sums = `<div class="block"><h3>The ten sums that make A, D and R</h3><div class="table-box"><table id="ten_table"></table></div></div>`;
  }
  return `
  <section class="section" id="section_numbers">
    <div class="section-head"><h2>Wire-by-wire numbers</h2><span class="small">${get_python_link("table1_wire_numbers")}</span></div>
    <div class="two">
      <div class="block"><h3>Phase and current of every wire</h3><div class="table-box"><table id="wire_table"></table></div><p class="small">At the bottom of the well.</p></div>
      ${ten_sums}
    </div>
    <details class="more"><summary>What a<sub>i</sub> and c<sub>i</sub> are</summary><p>φ<sub>i</sub> = φ + a<sub>i</sub> + c<sub>i</sub>, with a<sub>i</sub> = 2πb(x<sub>i</sub> − ΣX/N) and c<sub>i</sub> = 2π((1/N)Σ(N−p)n<sub>p</sub> − Σ<sub>j&lt;i</sub>n<sub>j</sub>).</p></details>
    <div class="small" id="self_check" style="margin-top:12px"></div>
  </section>`;
}

// ---------------------------------------------------------------------------
// put everything on the page
function build_page() {
  const section_list = get_section_list();
  let tabs = "";
  for (let k = 0; k < section_list.length; k++) {
    tabs = tabs + '<a href="#' + section_list[k][0] + '" data-section="' + section_list[k][0] + '">' + section_list[k][1] + "</a>";
  }

  let sections = "";
  if (PAGE === "coated") {
    sections = sections + get_cpr_section_html();
  }
  sections = sections + get_potential_section_html();
  sections = sections + get_levels_section_html();
  sections = sections + get_currents_section_html();
  sections = sections + get_numbers_section_html();

  get("simulation").innerHTML = `
  <div class="bench">
    <aside class="controls" aria-label="Device settings">${get_controls_html()}</aside>
    <div class="results">
      <div class="stage"><div id="drawing"></div><div class="strip" id="main_numbers"></div></div>
      <nav class="tabs" aria-label="Results">${tabs}</nav>
      ${sections}
    </div>
  </div>`;
}
