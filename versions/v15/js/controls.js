/* controls.js -- the settings of the device and the controls on the left

   settings holds everything you can change. Every control changes one thing in settings and then calls update() in simulation.js */
"use strict";

const settings = {
  cpr: PAGE,                         // "likharev", "power" or "coated"
  N: 3,
  positions: "symmetric",
  x: uniform(3),                     // wire positions, from -0.5 to +0.5
  n: [0, 0],                         // vortex number of each loop
  b: 6.95,                           // normalized field
  m: 2,                              // for the 2m+1 CPR
  a: 1,
  coat: { sc: "nbn", metal: "ag", d_S: 13, d_N: 6.5, T: 0.02 },        // for the coated wire: nm and K
  phi0: 10 * pi,
  Ec: 0.0497,                        // [GHz]
  E0: 496.68,                        // hbar I0/2e [GHz], this is I0 = 1 microamp
  phi_eval: 0,                       // the phase in the section "Wire currents"
  phi_at_bottom: true,               // true: phi_eval follows the bottom of the well
  b_before: null,                    // b before the coated wire page lowered it
  b_lowered_to: null
};
const asymmetric_b = 5.7;            // choosing Asymmetric from a larger b lowers b to this, where the well survives moving a wire


// ---------------------------------------------------------------------------
// the settings in the link:   ?N=3&b=6.95&x=-0.5,0.2,0.5&n=0,1

// a number from the link, or the old value if it is missing or makes no sense
function read_number(link, name, old, smallest, largest) {
  if (!link.has(name)) {
    return old;
  }
  const value = parseFloat(link.get(name));
  if (!isFinite(value)) {
    return old;
  }
  return Math.max(smallest, Math.min(largest, value));
}

function read_link() {
  const link = new URLSearchParams(location.search);
  settings.N = Math.round(read_number(link, "N", settings.N, 2, 10));
  settings.x = uniform(settings.N);
  settings.n = [];
  for (let k = 0; k < settings.N - 1; k++) {
    settings.n.push(0);
  }

  // positions: N numbers that go up, from -0.5 to 0.5
  if (link.has("x")) {
    const words = link.get("x").split(",");
    const x = [];
    let valid = words.length === settings.N;
    for (let i = 0; i < words.length; i++) {
      x.push(parseFloat(words[i]));
      if (!isFinite(x[i]) || (i > 0 && x[i] <= x[i - 1])) {
        valid = false;
      }
    }
    if (valid && x[0] === -0.5 && x[x.length - 1] === 0.5) {
      settings.x = x;
      settings.positions = "asymmetric";
    }
  }

  // vortices: N - 1 whole numbers
  if (link.has("n")) {
    const words = link.get("n").split(",");
    for (let k = 0; k < settings.N - 1 && k < words.length; k++) {
      const value = parseInt(words[k]);
      if (isFinite(value)) {
        settings.n[k] = Math.max(-5, Math.min(5, value));
      }
    }
  }

  settings.b = read_number(link, "b", settings.b, -100, 100);
  settings.phi0 = read_number(link, "phi0", settings.phi0, 0.01, 1e5);
  settings.Ec = read_number(link, "Ec", settings.Ec, 1e-6, 1e3);
  settings.E0 = read_number(link, "E0", settings.E0, 1e-3, 1e7);
  settings.m = Math.round(read_number(link, "m", settings.m, 1, 8));
  settings.a = read_number(link, "a", settings.a, 0.01, 1e3);
  if (superconductors[link.get("sc")]) {
    settings.coat.sc = link.get("sc");
  }
  if (metals[link.get("metal")]) {
    settings.coat.metal = link.get("metal");
  }
  settings.coat.d_S = read_number(link, "dS", settings.coat.d_S, 0, 100);
  settings.coat.d_N = read_number(link, "dN", settings.coat.d_N, 0, 100);
  settings.coat.T = read_number(link, "T", settings.coat.T, 0, 100);
  check_material(settings.coat);

  // the other pages remember values that this page does not show, for example the material while you are on the Likharev page
  const old = load_device();
  if (old !== null && old.coat && link.has("from")) {
    if (PAGE !== "coated") {
      settings.coat = old.coat;
    }
    if (PAGE !== "power") {
      settings.m = old.m;
      settings.a = old.a;
    }
  }
}

function write_link() {
  let text = get_device_link(settings);
  if (PAGE === "power") {
    text = text + "&m=" + settings.m + "&a=" + settings.a;
  }
  if (PAGE === "coated") {
    const c = settings.coat;
    text = text + "&sc=" + c.sc + "&metal=" + c.metal + "&dS=" + c.d_S + "&dN=" + c.d_N + "&T=" + c.T;
  }
  history.replaceState(null, "", location.pathname + "?" + text + location.hash);
  save_device(settings);
  update_cpr_links();
}


// ---------------------------------------------------------------------------
// drawing the controls
function fill_controls() {
  get("N_box").value = settings.N;
  get("N_slider").value = settings.N;
  get("phi0_box").value = Number(settings.phi0.toFixed(4));
  get("Ec_box").value = settings.Ec;
  get("E0_box").value = settings.E0;
  if (PAGE === "power") {
    get("m_box").value = settings.m;
    get("a_box").value = settings.a;
  }
  show_b();
  draw_position_list();
  draw_vortex_list();
}

function show_b() {
  get("b_box").value = settings.b;
  get("b_slider").value = settings.b;
}

function set_b(b) {
  settings.b = Number(b.toFixed(3));
  show_b();
}

function draw_position_list() {
  const symmetric = settings.positions === "symmetric";
  const buttons = document.querySelectorAll("#positions_choice button");
  for (let k = 0; k < buttons.length; k++) {
    const chosen = buttons[k].dataset.choice === settings.positions;
    buttons[k].classList.toggle("on", chosen);
    buttons[k].setAttribute("aria-pressed", chosen);
  }
  get("position_buttons").hidden = symmetric;
  const list = get("position_list");
  list.innerHTML = "";

  if (symmetric) {
    const words = [];
    for (let i = 0; i < settings.N; i++) {
      words.push(settings.x[i].toFixed(3));
    }
    list.innerHTML = '<div class="small mono">x = ' + words.join(", ") + "</div>";
    return;
  }

  // one slider for every wire between the two outer ones
  for (let i = 0; i < settings.N; i++) {
    const row = document.createElement("div");
    row.className = "position";
    if (i === 0 || i === settings.N - 1) {
      row.innerHTML = "<span>x" + subscript(i + 1) + '</span><span class="small">fixed</span><span>' + settings.x[i].toFixed(3) + "</span>";
    } else {
      row.innerHTML = "<span>x" + subscript(i + 1) + '</span><input type="range" min="-0.5" max="0.5" step="0.005" aria-label="Position of wire ' + (i + 1) + '"><span>' + settings.x[i].toFixed(3) + "</span>";
      const slider = row.querySelector("input");
      slider.value = settings.x[i];
      slider.addEventListener("input", function () {
        // a wire cannot pass its neighbours
        const lowest = settings.x[i - 1] + 0.01;
        const highest = settings.x[i + 1] - 0.01;
        settings.x[i] = Math.max(lowest, Math.min(highest, Number(slider.value)));
        slider.value = settings.x[i];
        row.lastChild.textContent = settings.x[i].toFixed(3);
        update();
      });
    }
    list.appendChild(row);
  }
}

function draw_vortex_list() {
  const list = get("vortex_list");
  list.innerHTML = "";
  for (let k = 0; k < settings.N - 1; k++) {
    const name = "n" + subscript(k + 1);
    const box = document.createElement("div");
    box.className = "stepper";
    box.innerHTML = '<button type="button" aria-label="One vortex less in loop ' + (k + 1) + '">−</button><span></span><button type="button" aria-label="One vortex more in loop ' + (k + 1) + '">+</button>';
    const label = box.querySelector("span");
    const buttons = box.querySelectorAll("button");
    label.textContent = name + " = " + settings.n[k];

    function change(step) {
      settings.n[k] = Math.max(-5, Math.min(5, settings.n[k] + step));
      label.textContent = name + " = " + settings.n[k];
      update();
    }
    buttons[0].addEventListener("click", function () { change(-1); });
    buttons[1].addEventListener("click", function () { change(1); });
    list.appendChild(box);
  }
}


// ---------------------------------------------------------------------------
// what every control does
function set_N(value) {
  const N = Math.max(2, Math.min(10, Math.round(value) || 2));
  settings.N = N;
  settings.x = uniform(N);
  settings.n = [];
  for (let k = 0; k < N - 1; k++) {
    settings.n.push(0);
  }
  fill_controls();
  update();
}

function set_positions(choice) {
  const before = settings.positions;
  settings.positions = choice;
  if (choice === "symmetric") {
    settings.x = uniform(settings.N);
  } else if (before === "symmetric" && settings.b > asymmetric_b) {
    set_b(asymmetric_b);
    show_message("b is now " + asymmetric_b + ". Closer to the critical field, a small shift of a wire removes the well.");
  }
  draw_position_list();
  update();
}

// random places for the inner wires, at least 0.07 apart
function set_random_positions() {
  const inner = [];
  for (let i = 0; i < settings.N - 2; i++) {
    inner.push(-0.42 + 0.84 * Math.random());
  }
  inner.sort(function (p, q) { return p - q; });
  for (let i = 1; i < inner.length; i++) {
    if (inner[i] - inner[i - 1] < 0.07) {
      inner[i] = inner[i - 1] + 0.07;
    }
  }
  // moving wires apart may have pushed the last ones over the edge, so walk back from the right
  let highest = 0.43;
  for (let i = inner.length - 1; i >= 0; i--) {
    inner[i] = Number(Math.min(highest, inner[i]).toFixed(3));
    highest = inner[i] - 0.07;
  }
  settings.x = [-0.5].concat(inner, [0.5]);
  draw_position_list();
  update();
}

// a box with a number. If the number makes no sense, the old one comes back
function connect_number(id, name, smallest) {
  get(id).addEventListener("change", function () {
    const value = parseFloat(get(id).value);
    if (isFinite(value) && value >= smallest) {
      settings[name] = value;
    }
    get(id).value = settings[name];
    update();
  });
}

function connect_controls() {
  get("N_box").addEventListener("change", function () { set_N(Number(get("N_box").value)); });
  get("N_slider").addEventListener("input", function () { set_N(Number(get("N_slider").value)); });

  get("b_slider").addEventListener("input", function () {
    settings.b = Number(get("b_slider").value);
    get("b_box").value = settings.b;
    update();
  });
  get("b_box").addEventListener("change", function () {
    settings.b = Number(get("b_box").value) || 0;
    show_b();
    update();
  });

  const choices = document.querySelectorAll("#positions_choice button");
  for (let k = 0; k < choices.length; k++) {
    choices[k].addEventListener("click", function () { set_positions(choices[k].dataset.choice); });
  }
  get("random_button").addEventListener("click", set_random_positions);
  get("uniform_button").addEventListener("click", function () {
    settings.x = uniform(settings.N);
    draw_position_list();
    update();
  });
  get("no_vortex_button").addEventListener("click", function () {
    for (let k = 0; k < settings.n.length; k++) {
      settings.n[k] = 0;
    }
    draw_vortex_list();
    update();
  });

  connect_number("phi0_box", "phi0", 0.01);
  connect_number("Ec_box", "Ec", 1e-6);
  connect_number("E0_box", "E0", 1e-3);
  if (PAGE === "power") {
    get("m_box").addEventListener("change", function () {
      settings.m = Math.max(1, Math.min(8, parseInt(get("m_box").value) || 1));
      get("m_box").value = settings.m;
      update();
    });
    connect_number("a_box", "a", 0.01);
  }

  // the phase in the section "Wire currents"
  get("phi_slider").addEventListener("input", function () { set_phi(Number(get("phi_slider").value), false); });
  get("phi_box").addEventListener("change", function () { set_phi(Number(get("phi_box").value) || 0, false); });
  get("phi_bottom_button").addEventListener("click", function () {
    if (now.well !== null) {
      set_phi(now.well.min, true);
    }
  });
  get("phi_peak_button").addEventListener("click", function () {
    if (now.well !== null) {
      set_phi(get_device_critical_current(now.device, now.well).phi_plus, false);
    }
  });

  // buttons at the top of the page
  get("link_button").addEventListener("click", function () { copy_text(location.href, "Link to this device copied"); });
  get("start_button").addEventListener("click", function () { location.href = location.pathname + location.hash; if (location.hash) { location.reload(); } });
}
