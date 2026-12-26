/* site.js -- what every page shares: the top bar, the dark and light theme, the device that is remembered, small helpers

   Every page sets these two before it loads this file:
     ROOT = how to get to the main folder of this website, for example "../"
     PAGE = the name of the page, for example "likharev" */
"use strict";

// where the main site is. A saved version in versions/v15/ has "../../" added here by tools/save_version.py,
// because the pictures of the derivations and the list of versions are stored only once
const MAIN_SITE = ROOT + "../../";


// ---------------------------------------------------------------------------
// small helpers
function get(id) {
  return document.getElementById(id);
}

// a number with a few digits. Very small and very large numbers are written like 1.234e-5
function show(value, digits) {
  if (!isFinite(value)) {
    return "—";
  }
  if (value !== 0 && (Math.abs(value) < 1e-3 || Math.abs(value) >= 1e5)) {
    return value.toExponential(3);
  }
  return value.toFixed(digits);
}

// the same, with a plus sign in front of positive numbers
function show_signed(value, digits) {
  if (value >= 0) {
    return "+" + show(value, digits);
  }
  return show(value, digits);
}

// 12 -> ₁₂
function subscript(number) {
  const digits = "₀₁₂₃₄₅₆₇₈₉";
  const text = String(number);
  let out = "";
  for (let k = 0; k < text.length; k++) {
    out = out + digits[Number(text[k])];
  }
  return out;
}

// text that is safe to put inside a page
function safe_text(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// a message at the bottom of the screen that goes away by itself
let message_timer = null;
function show_message(text) {
  get("message").textContent = text;
  get("message").classList.add("on");
  clearTimeout(message_timer);
  message_timer = setTimeout(function () { get("message").classList.remove("on"); }, 3200);
}

async function copy_text(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    show_message(done);
  } catch (error) {
    show_message("The browser did not allow copying. Select the text and copy it instead.");
  }
}

// formulas are drawn by MathJax
window.MathJax = {
  tex: { inlineMath: [["\\(", "\\)"]], displayMath: [["\\[", "\\]"]] },
  svg: { fontCache: "global" },
  startup: { typeset: false }
};
function draw_math(element) {
  if (window.MathJax && MathJax.typesetPromise) {
    MathJax.typesetPromise([element]).catch(function () {});
  }
}


// ---------------------------------------------------------------------------
// the device is remembered, so that the Python code page and the derivations page know what you set,
// and so that switching to another CPR keeps the same wires
function save_device(device) {
  try {
    localStorage.setItem("nanowire_device", JSON.stringify(device));
  } catch (error) {
    // private windows may not allow this. Then the pages just start with the first device
  }
}
function load_device() {
  try {
    return JSON.parse(localStorage.getItem("nanowire_device"));
  } catch (error) {
    return null;
  }
}

// the settings as the end of a link:  N=3&b=6.95&n=0,1
function get_device_link(device) {
  const parts = [];
  parts.push("N=" + device.N);
  if (device.positions === "asymmetric") {
    const x_list = [];
    for (let i = 0; i < device.x.length; i++) {
      x_list.push(Number(device.x[i].toFixed(4)));
    }
    parts.push("x=" + x_list.join(","));
  }
  parts.push("b=" + device.b);

  let has_vortices = false;
  for (let k = 0; k < device.n.length; k++) {
    if (device.n[k] !== 0) {
      has_vortices = true;
    }
  }
  if (has_vortices) {
    parts.push("n=" + device.n.join(","));
  }
  if (device.phi0 !== 31.41592653589793) {
    parts.push("phi0=" + device.phi0);
  }
  if (device.Ec !== 0.0497) {
    parts.push("Ec=" + device.Ec);
  }
  if (device.E0 !== 496.68) {
    parts.push("E0=" + device.E0);
  }
  return parts.join("&");
}


// ---------------------------------------------------------------------------
// top bar and bottom
const page_list = [
  { page: "likharev", name: "Likharev", folder: "likharev/", kind: "cpr likharev" },
  { page: "power", name: "2m+1", folder: "power-law/", kind: "cpr power" },
  { page: "coated", name: "Coated wire", folder: "coated-wire/", kind: "cpr coated" },
  { page: "", name: "", folder: "", kind: "gap" },
  { page: "derivations", name: "Derivations", folder: "derivations/", kind: "" },
  { page: "python", name: "Python code", folder: "python/", kind: "" },
  { page: "method", name: "Method", folder: "method/", kind: "" },
  { page: "versions", name: "Versions", folder: "versions/", kind: "" }
];

const logo = '<svg viewBox="0 0 30 30" aria-hidden="true"><g fill="none" stroke-linecap="round">' +
  '<path d="M3 6H27M3 24H27" stroke="var(--ink-3)" stroke-width="3.4"/>' +
  '<path d="M7 7V23" stroke="var(--blue)" stroke-width="2.4"/><path d="M15 7V23" stroke="var(--violet)" stroke-width="2.4"/>' +
  '<path d="M23 7V23" stroke="var(--gold)" stroke-width="2.4"/></g></svg>';

function build_top() {
  let html = '<div class="bar"><a class="brand" href="' + (ROOT || "./") + '" aria-label="Home">' + logo + '<span>Nanowire Qubit</span></a><nav class="links">';
  for (let k = 0; k < page_list.length; k++) {
    const p = page_list[k];
    if (p.kind === "gap") {
      html = html + '<span class="gap"></span>';
      continue;
    }
    let folder = ROOT + p.folder;
    if (p.page === "versions") {
      folder = MAIN_SITE + p.folder;
    }
    let here = "";
    if (p.page === PAGE) {
      here = ' aria-current="page"';
    }
    html = html + '<a class="' + p.kind + '" data-page="' + p.page + '" href="' + folder + '"' + here + '>' + p.name + '</a>';
  }
  html = html + '</nav><button class="button" id="theme_button" type="button"></button></div>';
  get("top").innerHTML = html;

  get("bottom").innerHTML = "<div>N-nanowire qubit project · Shashank Satish, with Cliff Sun and Prof. Alexey Bezryadin · Department of Physics, University of Illinois Urbana-Champaign</div>";
  const message = document.createElement("div");
  message.id = "message";
  message.setAttribute("role", "status");
  document.body.appendChild(message);

  // on a narrow screen the links scroll sideways, so bring the open page into view
  const open_link = document.querySelector(".links [aria-current]");
  if (open_link) {
    const links = document.querySelector(".links");
    links.scrollLeft = open_link.offsetLeft - links.offsetLeft - 20;
  }
}

// the links to the three CPR pages take the device along
function update_cpr_links() {
  const device = load_device();
  if (device === null || PAGE === "home" || PAGE === "versions") {
    return;
  }
  const links = document.querySelectorAll(".links .cpr");
  for (let k = 0; k < links.length; k++) {
    const page = links[k].dataset.page;
    const copy = Object.assign({}, device);
    // the coated wire page may have lowered b by itself. The other two pages get the old b back
    if (page !== "coated" && device.cpr === "coated" && device.b === device.b_lowered_to) {
      copy.b = device.b_before;
    }
    let extra = "";
    if (page !== device.cpr) {
      extra = "&from=" + device.cpr;
    }
    if (page === "power") {
      extra = extra + "&m=" + device.m + "&a=" + device.a;
    }
    if (page === "coated") {
      const c = device.coat;
      extra = extra + "&sc=" + c.sc + "&metal=" + c.metal + "&dS=" + c.d_S + "&dN=" + c.d_N + "&T=" + c.T;
    }
    links[k].href = links[k].href.split("?")[0] + "?" + get_device_link(copy) + extra;
  }
}


// ---------------------------------------------------------------------------
// dark and light theme
function get_theme() {
  return document.documentElement.dataset.theme || "dark";
}
function set_theme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("nanowire_theme", theme);
  } catch (error) {
    // not allowed in a private window, so the theme is only kept for this page
  }
  if (get("theme_button")) {
    if (theme === "dark") {
      get("theme_button").textContent = "Light";
    } else {
      get("theme_button").textContent = "Dark";
    }
    get("theme_button").setAttribute("aria-label", "Switch to the " + get("theme_button").textContent.toLowerCase() + " theme");
  }
  // the graphs have to be drawn again with the new colors
  if (typeof redraw_after_theme === "function") {
    redraw_after_theme();
  }
}

// a color from css/style.css, for the graphs
function get_color(name) {
  return getComputedStyle(document.body).getPropertyValue("--" + name).trim();
}

build_top();
update_cpr_links();
set_theme(get_theme());
get("theme_button").addEventListener("click", function () {
  if (get_theme() === "dark") {
    set_theme("light");
  } else {
    set_theme("dark");
  }
});
