/* graphs.js -- the graphs of the device: potential, levels vs b, wire currents
   They are drawn with Plotly. The colors come from css/style.css, so they follow the dark and light theme.

   Python versions of the same graphs: code/graph2_potential.py, graph3_energy_levels.py, graph4_wire_currents.py */
"use strict";

const plot_options = { displaylogo: false, displayModeBar: "hover", responsive: true, modeBarButtonsToRemove: ["lasso2d", "select2d", "autoScale2d"] };
const alpha_target = 1;              // working target of the relative anharmonicity, in percent

// one color for each wire
function get_wire_colors() {
  if (get_theme() === "light") {
    return ["#1166c4", "#c24a16", "#0c7a52", "#6b3fd4", "#b93227", "#0a7285", "#8f6200", "#b03275", "#3f6d26", "#7a4d22"];
  }
  return ["#45a8ff", "#ff8a5c", "#3ddba0", "#ab85ff", "#ff7b72", "#4fd3e8", "#f3c34f", "#ff8fc7", "#9bd66f", "#d6a77a"];
}

// what all graphs have in common
function get_layout(x_title, y_title) {
  const ink = get_color("ink-2");
  const grid = get_color("grid");
  const zero = get_color("line");
  let space_below = 100;             // room for the name of the axis and the legend
  if (window.innerWidth <= 640) {
    space_below = 150;               // on a phone the legend needs more rows
  }
  return {
    margin: { l: 66, r: 16, t: 12, b: space_below },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { family: "Inter, sans-serif", size: 13, color: ink },
    xaxis: { title: { text: x_title }, gridcolor: grid, zerolinecolor: zero, linecolor: zero },
    yaxis: { title: { text: y_title }, gridcolor: grid, zerolinecolor: zero, linecolor: zero },
    legend: { orientation: "h", x: 0, yref: "container", y: 0, yanchor: "bottom" },
    hoverlabel: { bgcolor: get_color("panel-2"), bordercolor: get_color("line"), font: { color: get_color("ink") } },
    modebar: { bgcolor: "rgba(0,0,0,0)", color: get_color("ink-3"), activecolor: get_color("ink") }
  };
}


// ---------------------------------------------------------------------------
// graph 2 -- the potential U(phi) with its energy levels, in GHz above the bottom of the well

// how much of the well to show
//   if the levels fill at least a tenth of the well, show the whole well
//   if the well is much deeper than that, zoom in on the bottom, otherwise all the levels sit on one line
function get_potential_window(device, well, levels, E0) {
  const lower_barrier = Math.min(get_height(well.left, device, well, E0), get_height(well.right, device, well, E0));
  let E_top_level = 0;
  if (levels !== null && levels.bound.length > 0) {
    E_top_level = levels.bound[levels.bound.length - 1];
  }
  const whole_well = E_top_level === 0 || E_top_level >= 0.1 * lower_barrier;
  let top = 1.25 * E_top_level;
  if (whole_well) {
    top = 1.25 * lower_barrier;
  }

  // walk away from the bottom, to each side, until the potential is higher than top
  const ends = [];
  for (let side = -1; side <= 1; side = side + 2) {
    let to_barrier = well.right - well.min;
    if (side < 0) {
      to_barrier = well.min - well.left;
    }
    const step = to_barrier / 4000;
    let distance = 0;
    while (distance < 1.3 * to_barrier) {
      distance = distance + step;
      if (get_height(well.min + side * distance, device, well, E0) > top) {
        break;
      }
    }
    ends.push(well.min + side * distance);
  }
  return { whole_well: whole_well, top: top, phi_a: ends[0], phi_b: ends[1] };
}

function draw_potential(device, well, levels, symmetric_device, E0) {
  const accent = get_color("accent");
  const ink = get_color("ink");
  const grey = get_color("ink-3");
  const layout = get_layout("φ", "energy above the bottom [GHz]");
  const traces = [];

  if (well === null) {
    // no well: nothing to measure from, so only the potential itself is drawn
    const span = device.wire.phi_scale;
    const phi_list = [];
    const U_list = [];
    const U_symmetric_list = [];
    for (let k = 0; k <= 1200; k++) {
      const phi = -span + 2 * span * k / 1200;
      phi_list.push(phi);
      U_list.push(get_U(phi, device) * E0);
      if (symmetric_device !== null) {
        U_symmetric_list.push(get_U(phi, symmetric_device) * E0);
      }
    }
    if (symmetric_device !== null) {
      traces.push({ x: phi_list, y: U_symmetric_list, mode: "lines", line: { color: grey, dash: "dash", width: 1.6 }, name: "symmetric positions" });
    }
    traces.push({ x: phi_list, y: U_list, mode: "lines", line: { color: accent, width: 3 }, name: "U(φ), full" });
    layout.yaxis.title.text = "U(φ)/h [GHz]";
    layout.xaxis.range = [-span, span];
    layout.annotations = [{ text: "no well", x: 0.5, y: 0.5, xref: "paper", yref: "paper", showarrow: false, font: { size: 24, color: get_color("red") } }];
    Plotly.react("plot_potential", traces, layout, plot_options);
    return;
  }

  // the curves
  const view = get_potential_window(device, well, levels, E0);
  const lowest = -0.06 * view.top;
  const curvature = get_curvature(device, well);
  const U_min = get_U(well.min, device);
  const phi_list = [];
  const U_list = [];
  const parabola_list = [];
  const U_symmetric_list = [];
  let symmetric_is_visible = false;
  for (let k = 0; k <= 1200; k++) {
    const phi = view.phi_a + (view.phi_b - view.phi_a) * k / 1200;
    phi_list.push(phi);
    U_list.push((get_U(phi, device) - U_min) * E0);
    parabola_list.push(0.5 * curvature * (phi - well.min) ** 2 * E0);
    if (symmetric_device !== null) {
      const U = (get_U(phi, symmetric_device) - U_min) * E0;
      U_symmetric_list.push(U);
      if (U >= lowest && U <= view.top) {
        symmetric_is_visible = true;
      }
    }
  }
  if (symmetric_is_visible) {
    traces.push({ x: phi_list, y: U_symmetric_list, mode: "lines", line: { color: grey, dash: "dash", width: 1.6 }, name: "symmetric positions" });
  }
  traces.push({ x: phi_list, y: parabola_list, mode: "lines", line: { color: get_color("green"), dash: "dot", width: 2 }, name: "pure parabola", hoverinfo: "skip" });
  traces.push({ x: phi_list, y: U_list, mode: "lines", line: { color: accent, width: 3 }, name: "U(φ), full" });
  traces.push({ x: [well.min], y: [0], mode: "markers", marker: { size: 10, color: accent }, name: "bottom of the well" });

  // the barrier tops, if they are inside the graph
  const barrier_phi = [];
  const barrier_E = [];
  const both_sides = [well.left, well.right];
  for (let k = 0; k < 2; k++) {
    const E = get_height(both_sides[k], device, well, E0);
    if (E <= view.top && both_sides[k] >= view.phi_a && both_sides[k] <= view.phi_b) {
      barrier_phi.push(both_sides[k]);
      barrier_E.push(E);
    }
  }
  if (barrier_phi.length > 0) {
    traces.push({ x: barrier_phi, y: barrier_E, mode: "markers", marker: { size: 10, color: get_color("panel"), line: { color: accent, width: 2.4 } }, name: "barrier tops" });
  }

  // the energy levels: a dashed line across the part of the well where each one is allowed
  let E_list = [];
  if (levels !== null) {
    E_list = levels.bound;
  }
  layout.annotations = [];
  let label_all = true;
  if (E_list.length > 1 && (E_list[1] - E_list[0]) / (view.top - lowest) < 0.03) {
    label_all = false;               // the lines are too close for a number on each
  }
  for (let k = 0; k < E_list.length; k++) {
    const phi_1 = well.min - get_turning_distance(E_list[k], -1, device, well, E0);
    const phi_2 = well.min + get_turning_distance(E_list[k], 1, device, well, E0);
    traces.push({
      x: [phi_1, phi_2], y: [E_list[k], E_list[k]], mode: "lines", line: { color: ink, width: 1.6, dash: "dash" },
      name: "energy levels", showlegend: k === 0, legendgroup: "levels",
      hovertemplate: "E" + subscript(k) + " = " + E_list[k].toFixed(4) + " GHz<extra></extra>"
    });
    if (label_all || k === 0 || k === E_list.length - 1) {
      layout.annotations.push({ x: phi_2, y: E_list[k], text: String(k), showarrow: false, xanchor: "left", xshift: 12, font: { size: 13, color: ink } });
    }
  }
  layout.xaxis.range = [view.phi_a, view.phi_b];
  layout.yaxis.range = [lowest, view.top];
  Plotly.react("plot_potential", traces, layout, plot_options);
}


// ---------------------------------------------------------------------------
// graph 3 -- E01 and the relative anharmonicity vs b.   It solves 81 fields, so it waits until you stop moving the slider
let levels_timer = null;
function draw_levels_vs_b(settings, wire, b_max) {
  clearTimeout(levels_timer);
  levels_timer = setTimeout(function () {
    const sweep = get_levels_vs_b(settings.x, settings.n, wire, settings.Ec, settings.E0, b_max);
    const layout = get_layout("b", "E₀₁ [GHz]");
    layout.shapes = [{ type: "line", x0: settings.b, x1: settings.b, yref: "paper", y0: 0, y1: 1, line: { color: get_color("ink-3"), dash: "dot", width: 1.4 } }];
    layout.yaxis2 = { title: { text: "|α<sub>r</sub>| [%]" }, overlaying: "y", side: "right", showgrid: false, type: "log", exponentformat: "power" };
    layout.margin.r = 72;
    let first_b = 0;
    let last_b = b_max;
    if (sweep.blist.length > 0) {
      first_b = sweep.blist[0];
      last_b = sweep.blist[sweep.blist.length - 1];
    }
    Plotly.react("plot_levels", [
      { x: sweep.blist, y: sweep.E01_list, mode: "lines", line: { color: get_color("accent"), width: 3 }, name: "E₀₁" },
      { x: sweep.blist, y: sweep.alpha_r_list, mode: "lines", line: { color: get_color("down"), width: 2.4 }, name: "|α<sub>r</sub>| = |α|/E₀₁", yaxis: "y2" },
      { x: [first_b, last_b], y: [alpha_target, alpha_target], mode: "lines", line: { color: get_color("ink-3"), dash: "dash", width: 1.5 }, name: alpha_target + "% target", yaxis: "y2", hoverinfo: "skip" }
    ], layout, plot_options);
  }, 120);
}


// ---------------------------------------------------------------------------
// graph 4 -- the current of every wire and their sum

// the graph goes from -span to +span
function get_currents_span(device, well) {
  if (well !== null) {
    return 1.15 * Math.max(Math.abs(well.left), Math.abs(well.right));
  }
  return device.wire.phi_scale;
}

// the dashed line at the chosen phi
function get_phi_line(phi_eval) {
  return { type: "line", x0: phi_eval, x1: phi_eval, yref: "paper", y0: 0, y1: 1, line: { color: get_color("ink-3"), dash: "dash", width: 1.4 } };
}

function draw_currents(device, well, phi_eval) {
  const span = get_currents_span(device, well);
  const colors = get_wire_colors();
  const phi_list = [];
  for (let k = 0; k <= 600; k++) {
    phi_list.push(-span + 2 * span * k / 600);
  }

  const traces = [];
  for (let i = 1; i <= device.N; i++) {
    const I_list = [];
    for (let k = 0; k < phi_list.length; k++) {
      I_list.push(get_I_of_wire(i, phi_list[k], device));
    }
    traces.push({ x: phi_list, y: I_list, mode: "lines", line: { color: colors[i - 1], width: 1.8, dash: "dot" }, name: "I" + subscript(i) });
  }
  const total_list = [];
  for (let k = 0; k < phi_list.length; k++) {
    total_list.push(get_I(phi_list[k], device));
  }
  traces.push({ x: phi_list, y: total_list, mode: "lines", line: { color: get_color("ink"), width: 3 }, name: "total" });
  // a circle on every curve at the chosen phi. The numbers are in the boxes above the graph
  for (let i = 1; i <= device.N; i++) {
    traces.push({ x: [phi_eval], y: [get_I_of_wire(i, phi_eval, device)], mode: "markers", marker: { size: 10, color: get_color("panel"), line: { color: colors[i - 1], width: 2.4 } }, name: "I" + subscript(i) + " at φ", showlegend: false });
  }
  traces.push({ x: [phi_eval], y: [get_I(phi_eval, device)], mode: "markers", marker: { size: 12, color: get_color("panel"), line: { color: get_color("ink"), width: 2.8 } }, name: "value at φ" });

  const layout = get_layout("φ", "I/I₀");
  layout.xaxis.range = [-span, span];
  layout.shapes = [get_phi_line(phi_eval)];
  layout.hovermode = false;          // the numbers are written above the graph
  layout.dragmode = false;           // on a phone you can still scroll the page over the graph
  Plotly.react("plot_currents", traces, layout, plot_options);
}

// move the circles and the dashed line to another phi. The traces are: N wires, the total, N circles, the circle of the total
function move_current_circles(device, phi_eval) {
  const x_list = [];
  const y_list = [];
  const trace_list = [];
  for (let i = 1; i <= device.N; i++) {
    x_list.push([phi_eval]);
    y_list.push([get_I_of_wire(i, phi_eval, device)]);
    trace_list.push(device.N + i);
  }
  x_list.push([phi_eval]);
  y_list.push([get_I(phi_eval, device)]);
  trace_list.push(2 * device.N + 1);
  Plotly.update("plot_currents", { x: x_list, y: y_list }, { shapes: [get_phi_line(phi_eval)] }, trace_list);
}
