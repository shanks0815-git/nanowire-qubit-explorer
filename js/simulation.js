/* simulation.js -- runs a simulation page

     1   read the settings from the link
     2   build the device, find the well, solve the levels          (every time something changes)
     3   draw the qubit and the four main numbers
     4   draw the section that is open                              (the others are drawn when you open them) */
"use strict";

// the device that is on the page right now
const now = { device: null, well: null, levels: null, wire: null };
let open_section = "potential";


// the CPR of this page
function make_wire() {
  if (PAGE === "power") {
    return power_wire(settings.phi0, settings.m, settings.a);
  }
  if (PAGE === "coated") {
    const use = get_four_numbers(settings.coat).use;
    return coated_wire(settings.phi0, use.dS, use.dN, use.r, use.T);
  }
  return likharev_wire(settings.phi0);
}

function update() {
  now.wire = make_wire();
  now.device = make_device(settings.x, settings.n, settings.b, now.wire);
  now.well = get_well(now.device);
  now.levels = get_levels(now.device, now.well, settings.Ec, settings.E0, 5);

  draw_qubit(now.device, now.well, settings);
  write_main_numbers(now.well, now.levels);
  draw_section();
  write_link();
}


// ---------------------------------------------------------------------------
// one function for every section
function draw_section() {
  if (open_section === "cpr") {
    draw_cpr_section();
  }
  if (open_section === "potential") {
    draw_potential_section();
  }
  if (open_section === "levels") {
    draw_levels_section();
  }
  if (open_section === "currents") {
    draw_currents_section();
  }
  if (open_section === "numbers") {
    write_wire_tables(now.device, now.well);
  }
}

function draw_potential_section() {
  // the same device with evenly spaced wires, to compare
  let symmetric_device = null;
  if (settings.positions === "asymmetric") {
    symmetric_device = make_device(uniform(settings.N), settings.n, settings.b, now.wire);
  }
  draw_potential(now.device, now.well, now.levels, symmetric_device, settings.E0);
  write_hamiltonian(now.device, settings);
  write_potential_facts(now.device, now.well);
  if (PAGE === "coated") {
    write_coated_well_note("well_note");
  } else {
    write_well_note(now.device, now.well);
  }
  write_potential_note(now.device, now.well, now.levels, settings.E0);
}

function draw_levels_section() {
  write_level_table(now.levels);
  write_alpha_note(now.device, now.well, now.levels, settings.Ec);

  // how far b goes in the graph. A hybrid nanowire: up to the field where a wire reaches its critical phase
  let b_max = Math.max(8, settings.b);
  if (PAGE === "coated") {
    const field = get_field_limit(settings.x, settings.n, now.wire.crip);
    b_max = Math.max(field.limit || field.b_max, settings.b);
  }
  draw_levels_vs_b(settings, now.wire, b_max);
}

function draw_currents_section() {
  if (now.well !== null && settings.phi_at_bottom) {
    settings.phi_eval = now.well.min;
  }
  // stay inside the graph
  const span = get_currents_span(now.device, now.well);
  settings.phi_eval = Math.max(-span, Math.min(span, settings.phi_eval));

  write_current_values(now.device, settings.phi_eval);
  write_current_table(now.device, now.well, settings.phi_eval);
  draw_currents(now.device, now.well, settings.phi_eval);
}

// a new phase for the same device: the curves stay, only the numbers and the circles change
function set_phi(phi, at_bottom) {
  const span = get_currents_span(now.device, now.well);
  settings.phi_eval = Math.max(-span, Math.min(span, phi));
  settings.phi_at_bottom = at_bottom;
  write_current_values(now.device, settings.phi_eval);
  write_current_table(now.device, now.well, settings.phi_eval);
  move_current_circles(now.device, settings.phi_eval);
  save_device(settings);
}

// read the currents where the pointer is
function connect_current_pointer() {
  const plot = get("plot_currents");
  let pointer_x = 0;
  let waiting = false;

  function read_pointer() {
    waiting = false;
    if (!plot._fullLayout) {
      return;
    }
    // from the place on the screen to the phase on the x axis
    const axis = plot._fullLayout.xaxis;
    const distance = pointer_x - plot.getBoundingClientRect().left - axis._offset;
    if (distance >= 0 && distance <= axis._length) {
      set_phi(axis.p2d(distance), false);
    }
  }
  function pointer_moved(event) {
    // only over the curves, not over the legend or the buttons of the graph
    const axis = plot._fullLayout ? plot._fullLayout.yaxis : null;
    if (axis === null) {
      return;
    }
    const height = event.clientY - plot.getBoundingClientRect().top - axis._offset;
    if (height < 0 || height > axis._length || event.target.closest(".modebar")) {
      return;
    }
    pointer_x = event.clientX;
    if (!waiting) {
      waiting = true;
      requestAnimationFrame(read_pointer);      // at most once for every picture on the screen
    }
  }
  // "true": listen before the graph itself does. A tap on a phone is a pointerdown
  plot.addEventListener("pointermove", pointer_moved, true);
  plot.addEventListener("pointerdown", pointer_moved, true);

  // without a pointer: the arrow keys
  plot.addEventListener("keydown", function (event) {
    const step = get_currents_span(now.device, now.well) / 100;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      set_phi(settings.phi_eval - step, false);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      set_phi(settings.phi_eval + step, false);
    }
  });
}


// ---------------------------------------------------------------------------
// the tabs
function show_section(name) {
  const section_list = get_section_list();
  open_section = section_list[0][0];
  for (let k = 0; k < section_list.length; k++) {
    if (section_list[k][0] === name) {
      open_section = name;
    }
  }
  for (let k = 0; k < section_list.length; k++) {
    get("section_" + section_list[k][0]).hidden = section_list[k][0] !== open_section;
  }
  const tabs = document.querySelectorAll(".tabs a");
  for (let k = 0; k < tabs.length; k++) {
    tabs[k].classList.toggle("on", tabs[k].dataset.section === open_section);
    if (tabs[k].dataset.section === open_section) {
      tabs[k].setAttribute("aria-current", "true");
    } else {
      tabs[k].removeAttribute("aria-current");
    }
  }
}

function connect_tabs() {
  const tabs = document.querySelectorAll(".tabs a");
  for (let k = 0; k < tabs.length; k++) {
    tabs[k].addEventListener("click", function (event) {
      // change the link without jumping down the page
      event.preventDefault();
      history.replaceState(null, "", location.pathname + location.search + "#" + tabs[k].dataset.section);
      show_section(tabs[k].dataset.section);
      draw_section();
    });
  }
  window.addEventListener("hashchange", function () {
    show_section(location.hash.slice(1));
    draw_section();
  });
}

// called by site.js when the theme changes
function redraw_after_theme() {
  if (now.device !== null) {
    if (PAGE === "coated") {
      forget_cpr_graphs();
    }
    draw_section();
  }
}


// ---------------------------------------------------------------------------
// start
build_page();
read_link();
if (PAGE === "coated") {
  start_coated_page();
}
fill_controls();
connect_controls();
connect_tabs();
write_self_check();
show_section(location.hash.slice(1));
update();
