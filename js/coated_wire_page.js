/* coated_wire_page.js -- what only the coated wire page has: the material controls and the section "CPR and material"
   The physics is in coated_wire.js and cpr_coated_wire.js.
   Python versions: code/graph5_coated_cpr.py, graph6_coated_shape.py, graph7_coated_depth.py, table2_coated_device.py */
"use strict";

let solved_bare = null;              // the same superconductor without the metal
let drawn_cpr = "";                  // the wire that the three CPR graphs show now, so that they are not drawn again for nothing


// ---------------------------------------------------------------------------
// the material controls
function start_coated_page() {
  let html = "";
  for (const key in superconductors) {
    html = html + '<option value="' + key + '">' + superconductors[key].name + "</option>";
  }
  get("sc_box").innerHTML = html;
  html = "";
  for (const key in metals) {
    const name = metals[key].name;
    html = html + '<option value="' + key + '">' + name[0].toUpperCase() + name.slice(1) + "</option>";
  }
  get("metal_box").innerHTML = html;

  get("sc_box").addEventListener("change", function () { settings.coat.sc = get("sc_box").value; material_changed(); });
  get("metal_box").addEventListener("change", function () { settings.coat.metal = get("metal_box").value; material_changed(); });
  const boxes = [["dS_box", "d_S"], ["dN_box", "d_N"], ["T_box", "T"]];
  for (let k = 0; k < boxes.length; k++) {
    const box = get(boxes[k][0]);
    const name = boxes[k][1];
    box.addEventListener("change", function () {
      const value = parseFloat(box.value);
      if (isFinite(value)) {
        settings.coat[name] = value;
      }
      material_changed();
    });
  }
  let timer = null;
  get("dN_slider").addEventListener("input", function () {
    settings.coat.d_N = Number(get("dN_slider").value);
    get("dN_box").value = settings.coat.d_N;
    clearTimeout(timer);
    timer = setTimeout(material_changed, 60);          // the equations take a moment, so wait until the slider rests
  });
  get("cold_button").addEventListener("click", function () { set_material(0.02); });
  get("fig2_button").addEventListener("click", function () { set_material(1.8); });

  // coming from another CPR, or with no b in the link: a coated wire needs a smaller field
  const link = new URLSearchParams(location.search);
  const wire = make_wire();
  if (!wire.dead) {
    const field = get_field_limit(settings.x, settings.n, wire.crip);
    if (!link.has("b")) {
      settings.b_before = settings.b;
      settings.b = Number(field.b_safe.toFixed(3));
      settings.b_lowered_to = settings.b;
    } else if (link.has("from") && field.limit !== null && field.get_biggest(settings.b) > wire.crip) {
      settings.b_before = settings.b;
      settings.b = Number(field.b_safe.toFixed(3));
      settings.b_lowered_to = settings.b;
      show_message("b is now " + settings.b + ". The coated wire has a smaller critical phase, so it needs a smaller field.");
    }
  }
  fill_material_controls();
}

function material_changed() {
  check_material(settings.coat);
  fill_material_controls();
  update();
}

// the two buttons: NbN with silver, cold or at the temperature of Fig. 2
function set_material(T) {
  settings.coat = { sc: "nbn", metal: "ag", d_S: 13, d_N: 6.5, T: T };
  const wire = make_wire();
  const field = get_field_limit(settings.x, settings.n, wire.crip);
  if (field.limit !== null && field.get_biggest(settings.b) > wire.crip) {
    set_b(field.b_safe);
  }
  material_changed();
}

function fill_material_controls() {
  const coat = settings.coat;
  const sc = superconductors[coat.sc];
  const metal = metals[coat.metal];
  get("sc_box").value = coat.sc;
  get("metal_box").value = coat.metal;
  get("metal_box").querySelector("[value=al]").disabled = coat.sc === "mon";
  get("dS_box").value = coat.d_S;
  get("dN_box").value = coat.d_N;
  get("dN_box").max = metal.thickest;
  get("dN_slider").max = metal.thickest;
  get("dN_slider").value = coat.d_N;
  get("T_box").value = coat.T;

  // the slider of b only goes a little past the largest field that makes sense
  const field = get_field_limit(settings.x, settings.n, make_wire().crip);
  if (field.b_max < 2) {
    get("b_slider").step = 0.001;
    get("b_box").step = 0.01;
  } else {
    get("b_slider").step = 0.01;
    get("b_box").step = 0.05;
  }
  get("b_slider").max = field.b_max.toFixed(2);
  show_b();

  // the four numbers of the equations
  const numbers = get_four_numbers(coat);
  const raw = numbers.raw;
  const use = numbers.use;
  function short(value) {
    return Number(value.toPrecision(3));
  }
  let html = "<p>ρ<sub>S</sub>/ρ<sub>N</sub> = " + short(use.r) + "<br>T/T<sub>c0</sub> = " + short(use.T) + "<br>d<sub>S</sub>/ξ<sub>c</sub> = " + short(use.dS) + "<br>d<sub>N</sub>/ξ<sub>c</sub> = " + short(use.dN) + "</p>";
  html = html + "<p>" + sc.name + ": " + sc.note + ".</p>";
  if (coat.d_N > 0) {
    html = html + "<p>" + metal.name[0].toUpperCase() + metal.name.slice(1) + ": " + metal.note + ".</p>";
  }
  html = html + "<p>Only the materials of the paper are offered (Vodolazov et al., <a href=\"https://arxiv.org/abs/1803.01169\">arXiv:1803.01169</a>).</p>";
  get("material_note").innerHTML = html;

  let warning = "";
  if (coat.sc === "mon") {
    warning = warning + "The paper made no MoN and aluminium bilayer, so MoN comes with silver only. ";
  }
  const names = [["r", "ρ<sub>S</sub>/ρ<sub>N</sub>"], ["dS", "d<sub>S</sub>/ξ<sub>c</sub>"], ["dN", "d<sub>N</sub>/ξ<sub>c</sub>"], ["T", "T/T<sub>c0</sub>"]];
  for (let k = 0; k < names.length; k++) {
    const key = names[k][0];
    if (key === "T" && raw.T < 0.002) {
      continue;                      // that cold, nothing changes any more
    }
    if (Math.abs(raw[key] - use[key]) > 1e-9) {
      warning = warning + names[k][1] + " = " + short(raw[key]) + " is outside the range of this page, so " + short(use[key]) + " is used. ";
    }
  }
  get("material_warning").innerHTML = warning;
}

function get_material_name() {
  const coat = settings.coat;
  let metal = metals[coat.metal].name;
  if (!(coat.d_N > 0)) {
    metal = "no metal";
  }
  const ratio = superconductors[coat.sc].rho_S / metals[coat.metal].rho_N;
  return superconductors[coat.sc].name + " + " + metal + ", ρ<sub>S</sub>/ρ<sub>N</sub> = " + Number(ratio.toPrecision(3));
}


// ---------------------------------------------------------------------------
// is this field allowed for a coated wire?
function write_coated_well_note(id) {
  const wire = now.wire;
  const well = now.well;
  let html = "";

  if (wire.dead) {
    html = '<div class="note warn"><b>No superconductivity.</b> With this much metal the wire is no longer superconducting at this temperature. Use less metal, a thicker superconductor or a lower temperature.</div>';
    get(id).innerHTML = html;
    return;
  }

  const field = get_field_limit(settings.x, settings.n, wire.crip);
  let no_field = "With these vortices no field keeps every wire below its critical phase, " + wire.crip.toFixed(2) + ". Change the vortex numbers, or use a longer wire (larger φ₀).";
  if (field.reversed) {
    no_field = "These vortices need a field in the opposite direction, around b = " + field.b_best.toFixed(2) + ". Reverse the signs of the vortices to use a positive field.";
  }

  if (well === null) {
    html = '<div class="note warn"><b>No well at this field.</b> ';
    if (field.limit !== null) {
      let button_text = "Set b to half of that";
      if (field.has_vortices) {
        button_text = "Set b to " + field.b_safe.toFixed(3) + ", where the vortices are best balanced";
      }
      html = html + "The critical phase of one coated wire is " + wire.crip.toFixed(2) + ", and the first wire reaches it at b = " + field.limit.toFixed(3) + '. <button class="button" type="button">' + button_text + "</button>";
    } else {
      html = html + no_field;
    }
    get(id).innerHTML = html + "</div>";
    const button = get(id).querySelector("button");
    if (button !== null) {
      button.addEventListener("click", function () { set_b(field.b_safe); update(); });
    }
    return;
  }

  // the largest phase of a wire at the bottom of the well, compared to the critical phase
  let biggest = 0;
  for (let i = 1; i <= now.device.N; i++) {
    biggest = Math.max(biggest, Math.abs(well.min + now.device.z[i]) / wire.crip);
  }
  if (biggest > 1) {
    html = '<div class="note warn"><b>Past the critical phase.</b> At the bottom of the well one wire has ' + biggest.toFixed(2) + " times its critical phase. A real wire would have switched, so do not use this setting. ";
    if (field.limit !== null) {
      html = html + "Keep b below " + field.limit.toFixed(3) + ".</div>";
    } else {
      html = html + no_field + "</div>";
    }
  } else {
    html = '<div class="note">Every wire is below its critical phase: the largest is at ' + (100 * biggest).toFixed(0) + "% of φ<sub>c</sub>.";
    if (field.limit !== null) {
      html = html + " The first wire reaches φ<sub>c</sub> at b = " + field.limit.toFixed(3) + ".";
    }
    html = html + "</div>";
  }
  get(id).innerHTML = html;
}


// ---------------------------------------------------------------------------
// section "CPR and material"
function forget_cpr_graphs() {
  drawn_cpr = "";
}

function draw_cpr_section() {
  get("material_name").innerHTML = get_material_name();
  write_coated_well_note("dead_note");
  get("cpr_results").hidden = now.wire.dead;
  if (now.wire.dead) {
    drawn_cpr = "";
    return;
  }

  const use = get_four_numbers(settings.coat).use;
  solved_bare = solve_coated_wire(use.dS, 0, 1, use.T);
  const key = [use.dS, use.dN, use.r, use.T, settings.phi0, settings.E0, settings.m].join(" ");
  if (key !== drawn_cpr) {
    drawn_cpr = key;
    draw_cpr_graph(use);
    draw_shape_graph(use);
    draw_depth_graph(use);
    write_cpr_facts(use);
  }
  write_metal_table();
  write_cpr_limits(use);
  if (get("cpr_check").innerHTML === "") {
    get("cpr_check").textContent = "Checking the solver…";
    setTimeout(write_cpr_check, 30);
  }
}

// I0 in microamp, from  E0 = hbar I0 / 2e  in GHz
function get_I0_microamp() {
  return settings.E0 * 1e9 * 4 * pi * 1.602176634e-19 * 1e6;
}

// the 2m+1 CPR divided by its own peak. The constant a drops out, and m = 1 is Likharev
function get_power_shape(X, m) {
  return ((2 * m + 1) * X - X ** (2 * m + 1)) / (2 * m);
}

// largest gap between the shape of this wire and the 2m+1 shape
function get_shape_gap(solved, m) {
  let gap = 0;
  for (let k = 1; k <= 100; k++) {
    gap = Math.max(gap, Math.abs(solved.curve.F(k / 100) - get_power_shape(k / 100, m)));
  }
  return gap;
}

// compare the shape with Likharev, and find the m of the closest 2m+1 curve
function get_shape(solved) {
  if (solved.shape) {
    return solved.shape;
  }
  let best_m = 1;
  let best_gap = get_shape_gap(solved, 1);
  for (let m = 0.05; m <= 8.001; m = m + 0.05) {
    const gap = get_shape_gap(solved, m);
    if (gap < best_gap) {
      best_gap = gap;
      best_m = m;
    }
  }
  // look closer around the best one
  let low = Math.max(0.01, best_m - 0.05);
  let high = best_m + 0.05;
  for (let attempt = 0; attempt < 30; attempt++) {
    const m1 = low + 0.382 * (high - low);
    const m2 = low + 0.618 * (high - low);
    if (get_shape_gap(solved, m1) < get_shape_gap(solved, m2)) {
      high = m2;
    } else {
      low = m1;
    }
  }
  best_m = (low + high) / 2;
  solved.shape = { likharev_gap: get_shape_gap(solved, 1), best_m: best_m, best_gap: get_shape_gap(solved, best_m) };
  return solved.shape;
}

function show_gap(gap) {
  if (gap < 0.0005) {
    return "less than 0.05%";
  }
  if (gap < 0.01) {
    return (100 * gap).toFixed(2) + "%";
  }
  return (100 * gap).toFixed(1) + "%";
}


// graph 5 -- the CPR on the axes of Fig. 2:  solid up to the first peak, dotted after it
function get_cpr_traces(solved, dS, dN, r, T, color, name) {
  const q_list = [];
  const J_list = [];
  for (let k = 0; k <= 80; k++) {
    q_list.push(solved.qc * k / 80);
    J_list.push(solved.ratio_I * solved.curve.F(k / 80));
  }
  if (!solved.whole_curve) {
    solved.whole_curve = get_whole_curve(dS, dN, r, T, solved.Jc_bare);
  }
  const q_after = [solved.qc];
  const J_after = [solved.ratio_I];
  for (let k = 0; k < solved.whole_curve.q_list.length; k++) {
    if (solved.whole_curve.q_list[k] > solved.qc) {
      q_after.push(solved.whole_curve.q_list[k]);
      J_after.push(solved.whole_curve.J_list[k]);
    }
  }
  return [
    { x: q_list, y: J_list, mode: "lines", line: { color: color, width: 3.4 }, name: name, legendgroup: name },
    { x: q_after, y: J_after, mode: "lines", line: { color: color, width: 2, dash: "dot" }, name: "past the peak", legendgroup: name, showlegend: false }
  ];
}

function draw_cpr_graph(use) {
  const solved = now.wire.solved;
  const accent = get_color("accent");
  const silver = get_color("silver");
  let traces = get_cpr_traces(solved_bare, use.dS, 0, 1, use.T, silver, "superconductor alone");
  let color = silver;
  if (use.dN > 0) {
    traces = traces.concat(get_cpr_traces(solved, use.dS, use.dN, use.r, use.T, accent, "coated wire"));
    color = accent;
  }
  traces.push({ x: [solved.qc], y: [solved.ratio_I], mode: "markers", marker: { size: 11, color: get_color("panel"), line: { color: color, width: 2.8 } }, name: "first peak" });
  const layout = get_layout("phase per length, q ξ<sub>c</sub>", "current (peak without metal = 1)");
  layout.xaxis.range = [0, 1.1];
  layout.yaxis.rangemode = "tozero";
  Plotly.react("plot_cpr", traces, layout, plot_options);
}

// graph 6 -- the shape against our two formulas
function draw_shape_graph(use) {
  let m = settings.m;
  if (m === 1) {
    m = 2;                           // m = 1 would be the Likharev curve again
  }
  const X_list = [];
  const likharev_list = [];
  const power_list = [];
  const X_points = [];
  const F_points = [];
  for (let k = 0; k <= 100; k++) {
    X_list.push(k / 100);
    likharev_list.push(get_power_shape(k / 100, 1));
    power_list.push(get_power_shape(k / 100, m));
    if (k % 5 === 0) {
      X_points.push(k / 100);
      F_points.push(now.wire.solved.curve.F(k / 100));
    }
  }
  let name = "coated wire";
  if (!(use.dN > 0)) {
    name = "superconductor alone";
  }
  const layout = get_layout("phase / critical phase", "current / critical current");
  layout.xaxis.range = [0, 1.03];
  layout.yaxis.range = [0, 1.06];
  Plotly.react("plot_shape", [
    { x: X_list, y: likharev_list, mode: "lines", line: { color: get_color("blue"), width: 2.6 }, name: "Likharev (m = 1)" },
    { x: X_list, y: power_list, mode: "lines", line: { color: get_color("violet"), width: 2.6, dash: "dash" }, name: "2m+1, m = " + m },
    { x: X_points, y: F_points, mode: "markers", marker: { size: 9, color: get_color("accent") }, name: name }
  ], layout, plot_options);
}

// graph 7 -- where the current flows inside the wire
function draw_depth_graph(use) {
  const solved = now.wire.solved;
  const xi_c = superconductors[settings.coat.sc].xi_c;
  const small = get_depth_profile(use.dS, use.dN, use.r, use.T, 0.02 * solved.qc);
  const peak = get_depth_profile(use.dS, use.dN, use.r, use.T, solved.qc);
  const bare = get_depth_profile(use.dS, 0, 1, use.T, 0.01).strength_list[0];

  const small_x = [];
  const small_y = [];
  const peak_y = [];
  let highest = 0;
  for (let k = 0; k < small.depth_list.length; k++) {
    small_x.push(small.depth_list[k] * xi_c);
    small_y.push(small.strength_list[k] / bare);
    peak_y.push(peak.strength_list[k] / bare);
    highest = Math.max(highest, small.strength_list[k] / bare);
  }

  const dS = use.dS * xi_c;
  const total = (use.dS + use.dN) * xi_c;
  const layout = get_layout("depth [nm]", "current per phase (no metal = 1)");
  layout.xaxis.range = [0, total];
  layout.yaxis.range = [0, 1.22 * highest];
  layout.shapes = [
    { type: "rect", x0: 0, x1: dS, yref: "paper", y0: 0, y1: 1, fillcolor: get_color("silver"), opacity: 0.12, line: { width: 0 }, layer: "below" },
    { type: "rect", x0: dS, x1: total, yref: "paper", y0: 0, y1: 1, fillcolor: get_color("gold"), opacity: 0.2, line: { width: 0 }, layer: "below" }
  ];
  layout.annotations = [{ x: dS / 2, y: 0.97, yref: "paper", text: "superconductor", showarrow: false, font: { size: 13 } }];
  if (use.dN > 0) {
    layout.annotations.push({ x: (dS + total) / 2, y: 0.97, yref: "paper", text: "metal", showarrow: false, font: { size: 13 } });
  }
  Plotly.react("plot_depth", [
    { x: small_x, y: small_y, mode: "lines", line: { color: get_color("up"), width: 3 }, name: "small phase: " + (100 * small.share_in_metal).toFixed(0) + "% in the metal" },
    { x: small_x, y: peak_y, mode: "lines", line: { color: get_color("down"), width: 3, dash: "dash" }, name: "at the peak: " + (100 * peak.share_in_metal).toFixed(0) + "% in the metal" }
  ], layout, plot_options);
}


// the four facts at the top, and what they mean in words
function write_cpr_facts(use) {
  const wire = now.wire;
  const solved = wire.solved;
  const shape = get_shape(solved);
  const I0 = get_I0_microamp();
  get("cpr_facts").innerHTML =
    "<div><span>critical phase φ<sub>c</sub></span><b>" + wire.crip.toFixed(2) + "</b><small>" + (settings.phi0 / Math.sqrt(3)).toFixed(2) + " without metal</small></div>" +
    "<div><span>critical current of one wire</span><b>" + (wire.cric * I0).toFixed(3) + " µA</b><small>" + (2 / (3 * Math.sqrt(3)) * I0).toFixed(3) + " µA without metal</small></div>" +
    "<div><span>difference from Likharev shape</span><b>" + show_gap(shape.likharev_gap) + "</b><small>largest gap, in units of the peak</small></div>" +
    "<div><span>closest 2m+1 shape</span><b>m = " + shape.best_m.toFixed(2) + "</b><small>largest gap " + show_gap(shape.best_gap) + "</small></div>";

  let short = "No metal on this wire.";
  if (use.dN > 0) {
    short = "The metal multiplies the critical phase by <b>" + solved.ratio_phi.toFixed(3) + "</b> and the critical current by <b>" + solved.ratio_I.toFixed(3) + "</b>.";
  }
  let words = "";
  if (use.dN > 0) {
    words = "The metal changes the critical phase by a factor of <b>" + solved.ratio_phi.toFixed(3) + "</b> and the critical current by a factor of <b>" + solved.ratio_I.toFixed(3) + "</b>. ";
  } else {
    words = "There is no metal on the wire, so this is the CPR of the superconductor alone. ";
  }
  if (shape.likharev_gap < 0.02) {
    words = words + "The shape is the Likharev shape to within " + show_gap(shape.likharev_gap) + ". So this wire behaves like a Likharev wire with new constants: the Likharev page with φ₀ = " + wire.phi_scale.toFixed(3) + " and ħI₀/2e = " + (settings.E0 * solved.ratio_I).toFixed(1) + " GHz gives nearly the same device.";
  } else {
    words = words + "The shape is <b>not</b> the Likharev shape: the gap reaches " + show_gap(shape.likharev_gap) + " of the critical current. ";
    if (shape.best_m < 0.95) {
      words = words + "The current rises faster at small phase and then bends over earlier. ";
    } else {
      words = words + "The current stays closer to a straight line and bends over later. ";
    }
    words = words + "The closest 2m+1 curve has m = " + shape.best_m.toFixed(2) + " and still misses by " + show_gap(shape.best_gap) + ".";
  }

  // is there a second, higher peak after the first one?
  let second_peak = 0;
  for (let k = 0; k < solved.whole_curve.q_list.length; k++) {
    if (solved.whole_curve.q_list[k] > solved.qc * 1.3) {
      second_peak = Math.max(second_peak, solved.whole_curve.J_list[k]);
    }
  }
  if (use.dN > 0 && second_peak > solved.ratio_I * 1.001) {
    words = words + " After the first peak the superconductor alone carries up to " + second_peak.toFixed(2) + ", more than the peak itself, so the largest current of this wire is not the φ<sub>c</sub> used here.";
  }
  get("cpr_words").innerHTML = '<div class="note">' + short + ' <a href="' + ROOT + 'derivations/#cw_cpr">Derivation</a><details class="more"><summary>Read more</summary><p>' + words + '</p></details></div>';
}


// table 2 -- the same device without and with the metal
function get_metal_column(wire) {
  const device = make_device(settings.x, settings.n, settings.b, wire);
  const well = get_well(device);
  const levels = get_levels(device, well, settings.Ec, settings.E0, 5);
  const column = { crip: wire.crip, cric: wire.cric * get_I0_microamp(), limit: get_field_limit(settings.x, settings.n, wire.crip).limit };
  if (levels !== null && levels.E.length >= 2) {
    column.E01 = levels.E01;
    column.barrier = levels.barrier;
  }
  if (levels !== null && levels.valid && levels.E[2] < levels.barrier) {
    column.alpha = levels.alpha * 1e3;
    column.alpha_length = column.alpha * get_finite_length_factor(wire.crip);
    column.alpha_r = levels.alpha_r;
  }
  return column;
}

function write_metal_table() {
  const use = get_four_numbers(settings.coat).use;
  const without = get_metal_column(coated_wire(settings.phi0, use.dS, 0, 1, use.T));
  const with_metal = get_metal_column(now.wire);
  const rows = [
    ["critical phase φ<sub>c</sub>", "crip", 3],
    ["critical current of one wire [µA]", "cric", 4],
    ["qubit frequency E₀₁ [GHz]", "E01", 3],
    ["anharmonicity α [MHz]", "alpha", 3],
    ["α with the wire length [MHz]", "alpha_length", 3],
    ["α/E₀₁ [%]", "alpha_r", 4],
    ["lower barrier [GHz]", "barrier", 0],
    ["b where the first wire reaches φ<sub>c</sub>", "limit", 3]
  ];
  let html = "<tr><th>quantity</th><th>without</th><th>with</th><th>ratio</th></tr>";
  for (let k = 0; k < rows.length; k++) {
    const p = without[rows[k][1]];
    const q = with_metal[rows[k][1]];
    const has_p = p !== undefined && p !== null;
    const has_q = q !== undefined && q !== null;
    let ratio = "—";
    if (has_p && has_q && p !== 0) {
      ratio = (q / p).toPrecision(3);
    }
    html = html + '<tr><td class="words">' + rows[k][0] + "</td><td>" + (has_p ? p.toFixed(rows[k][2]) : "—") + "</td><td>" + (has_q ? q.toFixed(rows[k][2]) : "—") + "</td><td>" + ratio + "</td></tr>";
  }
  get("metal_table").innerHTML = html;
  get("metal_table_note").innerHTML = "Both columns use the same N, positions, field b = " + settings.b + " and vortices. “Without” is the same superconductor solved with d<sub>N</sub> = 0. “With the wire length” is the Ginzburg–Landau correction worked out in the <a href=\"" + ROOT + "derivations/#cw_cpr\">coated wire derivation</a>.";
}


// what this model leaves out
function write_cpr_limits(use) {
  const crip = now.wire.crip;
  const length = settings.phi0 / Math.sqrt(3) / solved_bare.qc;          // length of the wire in xi_c
  const factor = get_finite_length_factor(crip);
  let html = "<p><b>Wire length.</b> φ₀ = " + Number(settings.phi0.toFixed(3)) + " means a wire " + length.toFixed(1) + " ξ<sub>c</sub> = " + (length * superconductors[settings.coat.sc].xi_c).toFixed(0) + " nm long. The formula φ = qL is exact only when φ<sub>c</sub> is much larger than 1, and here φ<sub>c</sub> = " + crip.toFixed(2) + ". ";
  if (factor < 0.8) {
    html = html + "That is short: expect the real anharmonicity to be about " + (100 * factor).toFixed(0) + "% of the computed one. A longer wire (larger φ₀) makes the model better.</p>";
  } else {
    html = html + "That changes the anharmonicity by about " + (100 * (1 - factor)).toFixed(0) + "%.</p>";
  }
  if (use.dN > 0) {
    html = html + "<p><b>Loss in the metal.</b> Energy lost in the normal metal is not in this model. It can shorten the life of a qubit, so it has to be estimated separately.</p>";
    if (settings.coat.metal === "al" && settings.coat.T < 1.2) {
      html = html + "<p><b>Aluminium</b> is itself a superconductor below about 1.2 K. The equations treat the layer as a normal metal, so this combination is outside the model at this temperature.</p>";
    }
  }
  // the short version is always visible, the rest opens with a click
  let short = "<b>Not in this model:</b> loss in the metal";
  if (!(use.dN > 0)) {
    short = "<b>Wire length:</b> the formula φ = qL is for long wires";
  }
  if (factor < 0.8) {
    short = short + ". This wire is short, so expect only about " + (100 * factor).toFixed(0) + "% of the computed α";
  }
  if (use.dN > 0 && settings.coat.metal === "al" && settings.coat.T < 1.2) {
    short = short + ". Aluminium is itself a superconductor this cold, which is outside the model";
  }
  get("cpr_limits").innerHTML = '<div class="note warn">' + short + '.<details class="more"><summary>Read more</summary>' + html + "</details></div>";
}


// three wires solved by the separate Python program code/Coated_Wire_CPR.py:   dS, dN, ratio, T, then qc, Ic/Ic without metal, k1, k3
const python_wires = [
  [2, 1, 200, 0.2, 0.06735, 0.89376, 1.7256, -0.9923],
  [2, 1, 100, 0.02, 0.09474, 1.04676, 1.4912, -0.4961],
  [2, 2, 50, 0.1, 0.10625, 0.51883, 1.7592, -1.0499]
];
function write_cpr_check() {
  let worst = 0;
  for (let k = 0; k < python_wires.length; k++) {
    const p = python_wires[k];
    const solved = solve_coated_wire(p[0], p[1], p[2], p[3]);
    const numbers = [solved.qc, solved.ratio_I, solved.k1, solved.k3];
    for (let j = 0; j < 4; j++) {
      worst = Math.max(worst, Math.abs(numbers[j] / p[4 + j] - 1));
    }
  }

  // the slope of U has to be I
  let slope_gap = 0;
  if (!now.wire.dead) {
    const X_list = [-1.3, -0.6, 0.2, 0.9, 1.5];
    const h = 1e-4 * now.wire.crip;
    for (let k = 0; k < X_list.length; k++) {
      const phi = X_list[k] * now.wire.crip;
      const slope = (get_U(phi + h, now.device) - get_U(phi - h, now.device)) / (2 * h);
      slope_gap = Math.max(slope_gap, Math.abs(slope - get_I(phi, now.device)) / now.wire.cric);
    }
  }
  get("cpr_check").innerHTML = "Solver check " + get_check_tag(worst < 0.01 && slope_gap < 1e-5) +
    '<details class="more"><summary>What is checked</summary><p>Against a separate Python solution of ' + python_wires.length + " wires the largest difference is " + (100 * worst).toFixed(2) + "%, and dU/dφ equals I(φ) to " + slope_gap.toExponential(1) + ".</p></details>";
}
