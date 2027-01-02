/* tables_and_notes.js -- the numbers, tables and explanations of a simulation page
   Every function here fills one part of the page. The numbers come from nanowire_model.js and energy_levels.js. */
"use strict";

// one fact: a small name with a number under it
function get_fact(name, value) {
  return "<div><span>" + name + "</span><b>" + value + "</b></div>";
}

// a percentage with a sensible number of digits
function show_percent(value) {
  if (value < 0.01) {
    return value.toExponential(1);
  }
  if (value < 1) {
    return value.toFixed(3);
  }
  return value.toFixed(1);
}


// ---------------------------------------------------------------------------
// the four big numbers under the drawing
function write_main_numbers(well, levels) {
  let E01 = "—";
  let alpha_r = "—";
  let alpha = "—";
  let barrier = "no well";
  if (well !== null && levels !== null) {
    barrier = show(levels.barrier, levels.barrier < 100 ? 2 : 0) + " <small>GHz</small>";
    if (levels.valid) {
      E01 = show(levels.E01, 4) + " <small>GHz</small>";
      alpha_r = show_signed(levels.alpha_r, 4) + " <small>%</small>";
      alpha = show_signed(levels.alpha * 1e3, 3) + " <small>MHz</small>";
    }
  }
  get("main_numbers").innerHTML =
    '<div class="first"><span>Qubit frequency E₀₁</span><b>' + E01 + "</b></div>" +
    "<div><span>Relative anharmonicity α<sub>r</sub></span><b>" + alpha_r + "</b></div>" +
    "<div><span>Anharmonicity α</span><b>" + alpha + "</b></div>" +
    "<div><span>Lower barrier</span><b>" + barrier + "</b></div>";
}


// ---------------------------------------------------------------------------
// section "Potential"
function write_hamiltonian(device, settings) {
  const wire = device.wire;
  const start = "\\[\\hat H=-4E_C\\,\\partial_\\varphi^2+\\frac{\\hbar I_0}{2e}";
  let text = "";
  if (wire.cpr === "likharev") {
    text = start + "\\Big(\\tfrac12 A\\varphi^2-\\tfrac14 D\\varphi^4-R\\varphi\\Big)\\]";
  } else if (wire.cpr === "power") {
    const power = 2 * wire.m + 2;
    text = start + "\\sum_{i=1}^{" + device.N + "}\\Big[\\frac{(\\varphi+a_i+c_i)^2}{2\\varphi_0}-\\frac{" + wire.a + "\\,\\varphi_0}{" + power + "}\\Big(\\frac{\\varphi+a_i+c_i}{\\varphi_0}\\Big)^{" + power + "}\\Big]\\]";
  } else if (wire.dead) {
    text = "The metal has removed the superconductivity at this temperature, so there is no supercurrent and no Hamiltonian to write.";
  } else {
    // the CPR near phi = 0 written as a number times phi, plus a number times phi^3
    const first = wire.cric * wire.solved.k1 / wire.crip;
    const third = wire.cric * wire.solved.k3 / wire.crip ** 3;
    let sign = "+";
    if (third < 0) {
      sign = "-";
    }
    text = start + "\\sum_{i=1}^{" + device.N + "}\\int_{a_i+c_i}^{\\varphi+a_i+c_i}\\frac{I_w(\\varphi')}{I_0}\\,d\\varphi',\\qquad \\frac{I_w(\\varphi)}{I_0}\\approx " +
      first.toPrecision(4) + "\\,\\varphi " + sign + " " + get_tex_number(Math.abs(third)) + "\\,\\varphi^3\\ \\text{ at small }\\varphi\\]";
  }
  get("hamiltonian").innerHTML = text;
  draw_math(get("hamiltonian"));
}

// 0.0000123 -> 1.230 x 10^-5, for a formula
function get_tex_number(value) {
  if (value >= 1e-3 && value < 1e4) {
    return String(Number(value.toPrecision(4)));
  }
  const power = Math.floor(Math.log10(value));
  return (value / 10 ** power).toFixed(3) + "\\times10^{" + power + "}";
}

function write_potential_facts(device, well) {
  let html = "";
  if (device.wire.cpr === "likharev") {
    html = html + get_fact("A", show(device.A, 5)) + get_fact("D", show(device.D, 7)) + get_fact("R", show_signed(device.R, 5));
  }
  if (device.wire.cpr === "coated" && !device.wire.dead) {
    html = html + get_fact("critical phase φ<sub>c</sub>", show(device.wire.crip, 3)) + get_fact("one wire I<sub>c</sub>/I₀", show(device.wire.cric, 4));
  }
  if (well !== null) {
    const U_min = get_U(well.min, device);
    html = html + get_fact("φ at the bottom", show_signed(clean(well.min), 3));
    html = html + get_fact("left barrier ΔU", show(get_U(well.left, device) - U_min, 4));
    html = html + get_fact("right barrier ΔU", show(get_U(well.right, device) - U_min, 4));
  }
  get("potential_facts").innerHTML = html;
}

// is there a well, and is anything special about it?     (the coated wire has its own version in coated_wire_page.js)
function write_well_note(device, well) {
  let html = "";
  if (well === null) {
    html = '<div class="note warn"><b>No well.</b> The current I(φ) has only one zero, so U(φ) has no local minimum. ' +
      "For the Likharev CPR a well needs A &gt; 0 and |R| &lt; (2A/3)√(A/3D). A smaller b usually brings the well back.</div>";
  } else if (device.wire.cpr === "likharev" && Math.abs(device.R) < 1e-12) {
    html = '<div class="note"><b>R = 0:</b> the well is centred and both barriers are equal.<details class="more"><summary>When does this happen?</summary><p>For mirror-symmetric positions with a mirror-symmetric vortex pattern, n<sub>k</sub> = n<sub>N−k</sub>.</p></details></div>';
  }
  get("well_note").innerHTML = html;
}

// how far the potential is from a pure parabola at phi, in percent
function get_departure(phi, device, well, curvature) {
  const parabola = 0.5 * curvature * (phi - well.min) ** 2;
  if (parabola <= 0) {
    return 0;
  }
  return Math.abs(get_U(phi, device) - get_U(well.min, device) - parabola) / parabola * 100;
}

function write_potential_note(device, well, levels, E0) {
  if (well === null || levels === null || levels.E.length === 0) {
    get("potential_note").innerHTML = "";
    return;
  }
  const all = levels.E.length;
  const bound = levels.bound.length;
  const above = all - bound;

  if (bound === 0) {
    get("potential_note").innerHTML = '<div class="note warn"><b>No level below the barrier.</b> The lower barrier is ' + levels.barrier.toFixed(2) + " GHz above the bottom of the well, and the lowest level the calculation finds is at " + levels.E[0].toFixed(2) +
      " GHz, above it. At best the ground state is only marginally held, so no dashed lines are drawn, and the levels and α should not be trusted for this setting (those numbers come from a numerical box, not from bound states). A smaller b makes the well deeper.</div>";
    return;
  }

  // how much the potential differs from a parabola: up to the top level, and at the lower barrier
  const curvature = get_curvature(device, well);
  const view = get_potential_window(device, well, levels, E0);
  const E_top = levels.bound[bound - 1];
  const phi_right = well.min + get_turning_distance(E_top, 1, device, well, E0);
  const phi_left = well.min - get_turning_distance(E_top, -1, device, well, E0);
  const departure_levels = Math.max(get_departure(phi_right, device, well, curvature), get_departure(phi_left, device, well, curvature));
  let lower_side = well.right;
  if (get_U(well.left, device) < get_U(well.right, device)) {
    lower_side = well.left;
  }
  const departure_barrier = get_departure(lower_side, device, well, curvature);
  const part = E_top / levels.barrier * 100;

  let spacing_words = "";
  if (above > 0 && bound < 3) {
    spacing_words = " With fewer than three levels below the barrier there is no meaningful anharmonicity here.";
  }
  if (bound >= 3) {
    spacing_words = " The same nonlinearity shows up in the level spacing: it changes by α = " + (levels.alpha * 1e3).toFixed(3) + " MHz per step (α<sub>r</sub> = " + levels.alpha_r.toFixed(4) + "% of E₀₁).";
  }

  let short = "";
  let long = "";
  if (view.whole_well) {
    short = "The whole well is shown. Its " + bound + (bound === 1 ? " bound level reaches " : " bound levels reach ") + show_percent(part) + "% of the way to the lower barrier.";
    long = "The solid curve is the full potential U(φ), quartic term included. The dotted curve is the pure parabola that the harmonic part alone would give, so the gap between them is the part of U beyond the parabola (the φ⁴ term, plus a cubic term when R ≠ 0). ";
    if (above > 0) {
      long = long + "The calculation finds " + all + " levels, and " + above + (above === 1 ? " is" : " are") + " above the lower barrier, so " + (above === 1 ? "it is" : "they are") + " not bound and not drawn. ";
    }
    long = long + "The dashed lines go across the stretch of the well where each level is allowed. They span " + E_top.toFixed(2) + " GHz, and the lower barrier is at " + levels.barrier.toFixed(1) + " GHz. Up to the top level the potential departs from a pure parabola by at most " +
      show_percent(departure_levels) + "%, and at the barrier top by " + departure_barrier.toFixed(1) + "%." + spacing_words;
  } else {
    short = "This graph is zoomed in on the bottom of a deep well. The lower barrier is far above it, at " + levels.barrier.toFixed(0) + " GHz.";
    long = "The " + bound + " levels span only " + E_top.toFixed(2) + " GHz, " + show_percent(part) + "% of the depth. At full scale they would all sit on the bottom edge, so the graph shows 0 to " + view.top.toFixed(1) + " GHz. Over that range the potential departs from a pure parabola by at most " + show_percent(departure_levels) + "%, ";
    if (departure_levels < 1) {
      long = long + "too little to see, which is why the solid curve and the dotted parabola lie on top of each other. ";
    } else {
      long = long + "so the solid curve stays close to the dotted parabola. ";
    }
    long = long + "The quartic term is still in the curve. It only becomes visible near the barrier top, where the departure is " + departure_barrier.toFixed(1) + "%. A smaller well (larger b) shows the quartic shape and the levels together." + spacing_words;
  }

  // keep "Read more" open if it was open before
  const old = document.querySelector("#potential_note details");
  const open = old !== null && old.open ? " open" : "";
  get("potential_note").innerHTML = '<div class="note">' + short + '<details class="more"' + open + "><summary>Read more</summary><p>" + long + "</p></details></div>";
}


// ---------------------------------------------------------------------------
// section "Level spacing"
function write_level_table(levels) {
  if (levels === null || levels.E.length === 0) {
    get("level_table").innerHTML = "<tr><td>No well, no bound levels</td></tr>";
    get("level_note").textContent = "";
    return;
  }
  let html = "<tr><th>level k</th><th>E − U<sub>min</sub> [GHz]</th><th>gap E<sub>k,k+1</sub> [GHz]</th><th>(E<sub>k,k+1</sub> − E₀₁)/E₀₁ [%]</th></tr>";
  for (let k = 0; k < levels.E.length; k++) {
    let gap = "";
    let change = "";
    if (k < levels.E.length - 1) {
      const difference = levels.E[k + 1] - levels.E[k];
      gap = difference.toFixed(5);
      change = show_signed((difference - levels.E01) / levels.E01 * 100, 4);
    }
    html = html + "<tr><td>" + k + "</td><td>" + levels.E[k].toFixed(5) + "</td><td>" + gap + "</td><td>" + change + "</td></tr>";
  }
  get("level_table").innerHTML = html;

  let text = "Harmonic estimate ħω/h = " + levels.spacing.toFixed(4) + " GHz. Lower barrier = " + levels.barrier.toFixed(2) + " GHz.";
  if (levels.bound.length < levels.E.length) {
    text = text + " Some of these levels are above the barrier and are not bound.";
  }
  get("level_note").textContent = text;
}

// what the relative anharmonicity is, and where this device sits
function write_alpha_note(device, well, levels, Ec) {
  if (levels === null || !levels.valid) {
    get("alpha_verdict").innerHTML = "";
    get("alpha_note").innerHTML = "";
    return;
  }
  const alpha = levels.alpha * 1e3;            // [MHz]
  const unbound = levels.E[2] > levels.barrier;
  const top_part = levels.E[levels.E.length - 1] / levels.barrier;

  let verdict = "";
  let kind = "bad";
  if (unbound) {
    verdict = "Level 2 is above the barrier, so this gap is a resonance and not a bound level. Read α with care.";
  } else if (Math.abs(levels.alpha_r) >= alpha_target) {
    verdict = "Reaches the " + alpha_target + "% target";
    kind = "good";
  } else {
    verdict = "Below the " + alpha_target + "% target";
  }
  get("alpha_verdict").innerHTML = '<div class="note"><b>α<sub>r</sub> = α/E₀₁ = ' + show_signed(levels.alpha_r, 4) + '%</b> &nbsp;<span class="tag ' + kind + '">' + verdict + "</span></div>";

  // the estimate from perturbation theory
  let estimate = "";
  if (device.wire.cpr === "likharev") {
    const from_formula = -6 * device.D * Ec / device.A * 1e3;
    if (Math.abs(device.R) < 1e-12) {
      estimate = "<p>First-order perturbation theory on the φ⁴ term gives α ≈ −6DE<sub>C</sub>/A = " + from_formula.toFixed(3) + " MHz, which is where the number above comes from.</p>";
    } else {
      estimate = "<p>The φ⁴ term alone would give α ≈ −6DE<sub>C</sub>/A = " + from_formula.toFixed(3) + " MHz. The solved " + alpha.toFixed(3) + " MHz is " + Math.abs(alpha / from_formula).toFixed(1) +
        " times that, because R ≠ 0 tilts the well: expanding about a minimum that is off centre brings back a cubic term, and that is extra anharmonicity the symmetric case does not have.</p>";
    }
  }
  if (device.wire.cpr === "coated") {
    // alpha = Ec U''''/U'' at the bottom of the well
    let U2 = 0;
    let U4 = 0;
    for (let i = 1; i <= device.N; i++) {
      U2 = U2 + device.wire.get_U2_wire(well.min + device.z[i]);
      U4 = U4 + device.wire.get_U4_wire(well.min + device.z[i]);
    }
    const factor = get_finite_length_factor(device.wire.crip);
    estimate = "<p>First-order perturbation theory on the φ⁴ term, α ≈ E<sub>C</sub>U⁗/U″ at the bottom of the well, gives " + (Ec * U4 / U2 * 1e3).toFixed(3) + " MHz.</p>" +
      "<p><b>Length of the wire.</b> The number above uses φ = qL, which is exact for a long wire. With a critical phase of " + device.wire.crip.toFixed(2) + ", a Ginzburg–Landau estimate keeps about " + (factor * 100).toFixed(0) + "% of it, so α ≈ " + (factor * alpha).toFixed(2) + " MHz.</p>";
  }
  let shallow = "";
  if (!unbound && top_part > 0.5) {
    shallow = '<div class="note warn"><b>Shallow well.</b> The highest level sits at ' + (top_part * 100).toFixed(0) + "% of the barrier, so the upper levels are only weakly bound and will leak by tunnelling. Treat α here as the trend, not a number to design to.</div>";
  }

  const old = document.querySelector("#alpha_note details");
  const open = old !== null && old.open ? " open" : "";
  get("alpha_note").innerHTML = shallow + '<details class="more"' + open + "><summary>What α<sub>r</sub> means, and where it comes from</summary>" +
    "<p>α = E₁₂ − E₀₁ = " + show_signed(alpha, 3) + " MHz. α<sub>r</sub> decides whether the two lowest levels can be addressed on their own: it is the fraction by which the second rung of the ladder differs from the first. The project notes take about " + alpha_target + "% as the working target for driving 0→1 without leaking into level 2. Below that the ladder is almost evenly spaced, so a pulse on 0→1 would also drive 1→2.</p>" + estimate + "</details>";
}


// ---------------------------------------------------------------------------
// section "Wire currents"

// a current with its sign and 5 digits. A sum that is zero can come out as 1e-16, so write it as 0
function show_current(I) {
  if (Math.abs(I) < 5e-6) {
    return "0.00000";
  }
  if (I > 0) {
    return "+" + I.toFixed(5);
  }
  return I.toFixed(5);
}

// the boxes above the graph: the phase, the total, and the current of every wire.
// Every box has the color of its curve in the graph
function write_current_values(device, phi_eval) {
  const colors = get_wire_colors();
  let boxes = "";
  let total = 0;
  for (let i = 1; i <= device.N; i++) {
    const I = get_I_of_wire(i, phi_eval, device);
    total = total + I;
    boxes = boxes + '<div style="border-left-color: ' + colors[i - 1] + '"><span>Wire ' + i + ": I" + subscript(i) + "/I₀</span><b>" + show_current(I) + "</b></div>";
  }
  let phase = show_signed(phi_eval, 4);
  if (Math.abs(phi_eval) < 5e-5) {
    phase = "0.0000";
  }
  get("current_values").innerHTML = '<div class="current-top"><div><span>Phase φ</span><b>' + phase + "</b></div><div><span>Total: I/I₀</span><b>" + show_current(total) + "</b></div></div>" +
    '<div class="current-boxes">' + boxes + "</div>";

  let names = "I₁ is the current in wire 1, I₂ in wire 2";
  if (device.N > 2) {
    names = names + ", and so on up to I" + subscript(device.N);
  }
  get("current_names").innerHTML = names + ".";
}

function write_current_table(device, well, phi_eval) {
  const wire = device.wire;
  let q_name = "q<sub>i</sub> = φ<sub>i</sub>/φ₀";
  let linear_name = "linear: q<sub>i</sub>";
  let rest_name = "−q<sub>i</sub>³";
  if (wire.cpr === "power") {
    rest_name = "−a·q<sub>i</sub><sup>" + (2 * wire.m + 1) + "</sup>";
  }
  if (wire.cpr === "coated") {
    q_name = "φ<sub>i</sub>/φ<sub>c</sub>";
    linear_name = "linear part";
    rest_name = "rest of the CPR";
  }

  let html = "<tr><th>wire i</th><th>x<sub>i</sub></th><th>z<sub>i</sub> = φ<sub>i</sub>−φ</th><th>φ<sub>i</sub></th><th>" + q_name + "</th><th>" + linear_name + "</th><th>" + rest_name + "</th><th>I<sub>i</sub>/I₀</th></tr>";
  let sum_z = 0;
  let sum_linear = 0;
  let sum_rest = 0;
  let sum_I = 0;
  for (let i = 1; i <= device.N; i++) {
    const phi_i = phi_eval + device.z[i];
    const parts = wire.get_parts(phi_i);
    const I = parts.linear + parts.rest;
    sum_z = sum_z + device.z[i];
    sum_linear = sum_linear + parts.linear;
    sum_rest = sum_rest + parts.rest;
    sum_I = sum_I + I;
    html = html + "<tr><td>" + i + "</td><td>" + device.x[i - 1].toFixed(3) + "</td><td>" + show_signed(clean(device.z[i]), 4) + "</td><td>" + show_signed(clean(phi_i), 4) + "</td><td>" + show_signed(clean(parts.q), 5) + "</td><td>" + show_signed(clean(parts.linear), 5) + "</td><td>" + show_signed(clean(parts.rest), 5) + "</td><td>" + show_signed(clean(I), 6) + "</td></tr>";
  }
  html = html + '<tr class="sum"><td>sum</td><td></td><td>' + show_signed(clean(sum_z), 4) + "</td><td></td><td></td><td>" + show_signed(clean(sum_linear), 5) + "</td><td>" + show_signed(clean(sum_rest), 5) + "</td><td>" + show_signed(clean(sum_I), 6) + "</td></tr>";
  get("current_table").innerHTML = html;

  // what the numbers say
  let words = "";
  if (well !== null) {
    if (Math.abs(phi_eval - well.min) < 1e-9) {
      words = "<p><b>φ is at the bottom of the well,</b> so the total current is zero.</p>";
    } else {
      words = "<p><b>φ is " + show_signed(phi_eval - well.min, 4) + " away from the bottom of the well,</b> so a net current of " + show_signed(sum_I, 5) + " I₀ flows.</p>";
    }
    const critical = get_device_critical_current(device, well);
    words = words + "<p>Critical current of the device: I<sub>c</sub><sup>+</sup>/I₀ = " + critical.cric_plus.toFixed(5) + " at φ = " + show_signed(critical.phi_plus, 3) + " and I<sub>c</sub><sup>−</sup>/I₀ = " + critical.cric_minus.toFixed(5) + " at φ = " + show_signed(critical.phi_minus, 3) + ".";
    if (Math.abs(critical.cric_plus - critical.cric_minus) > 1e-6 * Math.max(1, critical.cric_plus)) {
      words = words + " They differ because the well is tilted.";
    }
    words = words + "</p>";
    get("current_note").innerHTML = '<div class="note">' + words + "</div>";
  } else {
    get("current_note").innerHTML = "";
  }

  // the checks
  let checks = "<p>Σ<sub>i</sub> z<sub>i</sub> = " + sum_z.toExponential(1) + " " + get_check_tag(Math.abs(sum_z) < 1e-9) + " This is what removes the φ³ term from U(φ).</p>";
  if (wire.cpr === "likharev") {
    const formula = get_I(phi_eval, device);
    checks = checks + "<p>Σ<sub>i</sub> I<sub>i</sub>/I₀ = " + show_signed(clean(sum_I), 6) + " and Aφ − Dφ³ − R = " + show_signed(clean(formula), 6) + ", difference " + Math.abs(sum_I - formula).toExponential(1) + " " + get_check_tag(Math.abs(sum_I - formula) < 1e-9) + "</p>";
  } else if (wire.cpr === "coated") {
    checks = checks + "<p>Each wire is read from the computed CPR. I₀ is the current scale of the wire without the metal.</p>";
  } else {
    checks = checks + "<p>The 2m+1 CPR is summed wire by wire. There is no short form with A, D and R here.</p>";
  }
  get("current_checks").innerHTML = checks;
}

// a sum that should be zero can come out as 1e-16. Write it as 0
function clean(value) {
  if (Math.abs(value) < 1e-12) {
    return 0;
  }
  return value;
}

function get_check_tag(valid) {
  if (valid) {
    return '<span class="tag good">passed</span>';
  }
  return '<span class="tag bad">check</span>';
}


// ---------------------------------------------------------------------------
// section "Wire numbers"
function write_wire_tables(device, well) {
  let html = "<tr><th>wire</th><th>x<sub>i</sub></th><th>a<sub>i</sub></th><th>c<sub>i</sub></th><th>φ<sub>i</sub>−φ</th><th>I<sub>i</sub>/I₀</th></tr>";
  for (let i = 1; i <= device.N; i++) {
    let I = "—";
    if (well !== null) {
      I = clean(get_I_of_wire(i, well.min, device)).toFixed(4);
    }
    html = html + "<tr><td>" + i + "</td><td>" + device.x[i - 1].toFixed(3) + "</td><td>" + clean(device.a[i]).toFixed(4) + "</td><td>" + clean(device.c[i]).toFixed(4) + "</td><td>" + clean(device.z[i]).toFixed(4) + "</td><td>" + I + "</td></tr>";
  }
  get("wire_table").innerHTML = html;

  if (device.wire.cpr === "likharev") {
    const names = ["", "φ³ (number in front)", "a³", "c³", "3φ²a (number in front)", "3φ²c (number in front)", "3a²φ (number in front)", "3a²c", "3c²φ (number in front)", "3c²a", "6φac (number in front)"];
    const goes_into = ["", "D", "R", "R", "0", "0", "A", "R", "A", "R", "A"];
    html = "<tr><th>term</th><th>sum over the wires</th><th>goes into</th></tr>";
    for (let k = 1; k <= 10; k++) {
      html = html + "<tr><td>" + k + ": " + names[k] + "</td><td>" + show(clean(device.s[k]), 6) + "</td><td>" + goes_into[k] + "</td></tr>";
    }
    get("ten_table").innerHTML = html;
  }
}

// the page checks its own formulas once, against the closed forms in the handwritten derivations
function write_self_check() {
  const phi0 = 10 * pi;
  let worst = 0;

  // N = 2 (the Dayem loop), without and with a vortex:   A = (2 phi0^2 - 6 pi^2 (b - n)^2) / phi0^3   and   R = 0
  const two_wires = [[0.7, 0], [3.1, 1]];
  for (let k = 0; k < two_wires.length; k++) {
    const b = two_wires[k][0];
    const n1 = two_wires[k][1];
    const numbers = get_ADR([-0.5, 0.5], [n1], b, phi0);
    const A = (2 * phi0 ** 2 - 6 * pi ** 2 * (b - n1) ** 2) / phi0 ** 3;
    worst = Math.max(worst, Math.abs(numbers.A - A), Math.abs(numbers.R));
  }

  // N = 3, middle wire at x2
  const three_wires = [[2, 0.2], [5.7, -0.3]];
  for (let k = 0; k < three_wires.length; k++) {
    const b = three_wires[k][0];
    const x2 = three_wires[k][1];
    const numbers = get_ADR([-0.5, x2, 0.5], [0, 0], b, phi0);
    const A = (3 * phi0 ** 2 - 8 * pi ** 2 * b ** 2 * x2 ** 2 - 6 * pi ** 2 * b ** 2) / phi0 ** 3;
    const R = 4 * pi ** 3 * b ** 3 * x2 * (4 * x2 ** 2 - 9) / (9 * phi0 ** 3);
    worst = Math.max(worst, Math.abs(numbers.A - A), Math.abs(numbers.R - R));
  }

  // N = 3, middle wire at x2, with vortices
  const with_vortices = [[2.3, 0.17, 1, 0], [4.1, -0.22, 1, 2]];
  for (let k = 0; k < with_vortices.length; k++) {
    const b = with_vortices[k][0];
    const x2 = with_vortices[k][1];
    const n12 = with_vortices[k][2];
    const n23 = with_vortices[k][3];
    const numbers = get_ADR([-0.5, x2, 0.5], [n12, n23], b, phi0);
    const R = 2 * pi ** 3 / (9 * phi0 ** 3) * (2 * b * x2 - n12 + n23) * (2 * b * x2 - 3 * b + 2 * n12 + 4 * n23) * (2 * b * x2 + 3 * b - 4 * n12 - 2 * n23);
    worst = Math.max(worst, Math.abs(numbers.R - R));
  }

  // N = 4 to 8: adding up the wires has to give A phi - D phi^3 - R
  for (let N = 4; N <= 8; N++) {
    const x = uniform(N);
    const n = [];
    for (let i = 1; i < N - 1; i++) {
      x[i] = x[i] + 0.03 * Math.sin(7 * i);
    }
    for (let k = 0; k < N - 1; k++) {
      n.push((k * 5) % 3 - 1);
    }
    const device = make_device(x, n, 2.7, likharev_wire(phi0));
    let total = 0;
    for (let i = 1; i <= N; i++) {
      total = total + get_I_of_wire(i, 7, device);
    }
    worst = Math.max(worst, Math.abs(total - get_I(7, device)));
  }

  // the 2m+1 CPR with m = 1 and a = 1 has to be Likharev
  const x = [-0.5, -0.1, 0.3, 0.5];
  const n = [1, 0, -1];
  const device_1 = make_device(x, n, 3.3, likharev_wire(phi0));
  const device_2 = make_device(x, n, 3.3, power_wire(phi0, 1, 1));
  const phi_list = [-9, 0, 4, 11];
  for (let k = 0; k < phi_list.length; k++) {
    worst = Math.max(worst, Math.abs(get_U(phi_list[k], device_1) - get_U(phi_list[k], device_2)));
  }

  get("self_check").innerHTML = "Formula check " + get_check_tag(worst < 1e-9) +
    '<details class="more"><summary>What is checked</summary><p>The closed forms: N = 2 Dayem result, N = 3 asymmetric with and without vortices, direct wire sums for N = 4 to 8, and 2m+1 at m = 1 against Likharev. Largest difference ' + worst.toExponential(1) + ".</p></details>";
}
