/* derivations.js -- the page with the derivations: the list on the left, the open one on the right
   The derivations that belong to the device you set on a CPR page are marked in the list.
   The hybrid website has one derivation, cw_cpr, so it has no list. */
"use strict";

let open_name = "";                  // the derivation that is open
let view = "handwritten";            // handwritten, typed, both or source


// which derivations belong to this device?
function get_fitting(device) {
  let has_vortices = false;
  for (let k = 0; k < device.n.length; k++) {
    if (device.n[k] !== 0) {
      has_vortices = true;
    }
  }
  let kind = "_sym";
  if (device.positions === "asymmetric") {
    kind = "_asym";
  }
  let end = "";
  if (has_vortices) {
    end = "_vort";
  }

  const list = [];
  let words = "";
  if (device.cpr === "power") {
    if (has_vortices) {
      words = "The 2m+1 CPR with vortices has not been derived yet. The simulation is still exact, because it sums the CPR wire by wire. The closest derivations are marked.";
      if (device.N === 3) {
        list.push("n3" + kind + "_vort");
      } else {
        list.push("nN" + kind + "_vort");
      }
    } else if (device.N === 3) {
      list.push("n3" + kind + "_pl");
    }
    list.push("nN_asym_pl");
  } else {
    if (device.N === 3) {
      list.push("n3" + kind + end);
    }
    list.push("nN" + kind + end);
  }
  if (device.N === 2) {
    words = "N = 2 is the Dayem loop of the reference paper. It is the N = 2 limit of the general derivations. " + words;
  }

  const cpr_names = { likharev: "Likharev CPR", power: "2m+1 CPR" };
  let about = "Your device: <b>N = " + device.N + ", " + device.positions + ", ";
  if (has_vortices) {
    about = about + "with vortices, ";
  } else {
    about = about + "no vortices, ";
  }
  about = about + cpr_names[device.cpr] + ".</b> " + words;
  return { list: list, about: about };
}


// the list on the left
function build_list(fitting) {
  let html = "";
  let group = "";
  for (const name in documents) {
    if (documents[name].group === "Hybrid nanowire") {
      continue;                      // this one is on the hybrid website
    }
    if (documents[name].group !== group) {
      group = documents[name].group;
      html = html + "<h2>" + group + "</h2>";
    }
    let kind = "";
    if (fitting.includes(name)) {
      kind = ' class="fits"';
    }
    html = html + '<a href="#' + name + '" data-name="' + name + '"' + kind + ">" + documents[name].title + "</a>";
  }
  get("document_list").innerHTML = html;
}


// open one derivation
function open_document(name) {
  open_name = name;
  const d = documents[name];
  const links = document.querySelectorAll("#document_list a");
  for (let k = 0; k < links.length; k++) {
    links[k].classList.toggle("on", links[k].dataset.name === name);
  }

  get("document_title").textContent = d.title;
  get("document_about").textContent = d.about;
  let pages = "";
  if (d.handwritten.length > 0) {
    pages = d.handwritten.length + " handwritten pages, ";
  }
  get("document_pages").textContent = pages + d.typed.length + " typed pages. File: " + d.file;
  get("document_key").innerHTML = d.key;
  draw_math(get("document_key"));

  // the hybrid nanowire was only typed
  const only_typed = d.handwritten.length === 0;
  if (only_typed && (view === "handwritten" || view === "both")) {
    show_pages("typed");
  } else {
    show_pages(view);
  }
}

function get_pictures(folder, files) {
  let html = "";
  for (let k = 0; k < files.length; k++) {
    html = html + '<img loading="lazy" src="' + MAIN_SITE + folder + "/" + open_name + "/" + files[k] + '" alt="Page ' + (k + 1) + '">';
  }
  return html;
}

async function get_source(name) {
  const answer = await fetch(MAIN_SITE + "tex/" + name + ".tex.txt");
  if (!answer.ok) {
    throw new Error("not found");
  }
  return answer.text();
}

async function show_pages(kind) {
  const d = documents[open_name];
  const buttons = document.querySelectorAll("#view_choice button");
  for (let k = 0; k < buttons.length; k++) {
    const choice = buttons[k].dataset.choice;
    buttons[k].classList.toggle("on", choice === kind);
    buttons[k].setAttribute("aria-pressed", choice === kind);
    buttons[k].disabled = d.handwritten.length === 0 && (choice === "handwritten" || choice === "both");
  }

  const box = get("document_pictures");
  if (kind === "handwritten") {
    box.innerHTML = '<div class="pages">' + get_pictures("hw", d.handwritten) + "</div>";
  }
  if (kind === "typed") {
    box.innerHTML = '<div class="pages">' + get_pictures("tex", d.typed) + "</div>";
  }
  if (kind === "both") {
    box.innerHTML = '<div class="pages both"><div>' + get_pictures("hw", d.handwritten) + "</div><div>" + get_pictures("tex", d.typed) + "</div></div>";
  }
  if (kind === "source") {
    const name = open_name;
    box.innerHTML = "<pre>Loading…</pre>";
    let text = "The LaTeX source could not be loaded.";
    try {
      text = await get_source(name);
    } catch (error) {
      // the message above is shown
    }
    if (name === open_name && box.querySelector("pre")) {
      box.querySelector("pre").textContent = text;
    }
  }
}


// ---------------------------------------------------------------------------
// start
const device = load_device();
let fitting = [];
if (SITE === "many" && location.hash === "#cw_cpr") {
  location.replace(ROOT + "hybrid/derivation/");          // old link
}
if (SITE === "hybrid") {
  get("device_about").hidden = true;
  get("document_list").hidden = true;
  fitting = ["cw_cpr"];
} else if (device !== null) {
  const answer = get_fitting(device);
  fitting = answer.list;
  get("device_about").innerHTML = answer.about;
} else {
  get("device_about").hidden = true;
}
if (SITE === "many") {
  build_list(fitting);
}

const view_buttons = document.querySelectorAll("#view_choice button");
for (let k = 0; k < view_buttons.length; k++) {
  view_buttons[k].addEventListener("click", function () {
    view = view_buttons[k].dataset.choice;
    show_pages(view);
  });
}
get("copy_button").addEventListener("click", async function () {
  try {
    copy_text(await get_source(open_name), "LaTeX source copied");
  } catch (error) {
    show_message("The LaTeX source could not be loaded.");
  }
});

// the name of the derivation is at the end of the link, so every derivation has its own link
function open_from_link() {
  const name = location.hash.slice(1);
  if (SITE === "many" && documents[name]) {
    open_document(name);
  } else if (fitting.length > 0) {
    open_document(fitting[0]);
  } else {
    open_document("n3_sym");
  }
}
window.addEventListener("hashchange", function () {
  open_from_link();
  if (window.innerWidth <= 900) {
    get("document_title").scrollIntoView();         // on a phone the list is above the open one
  } else {
    window.scrollTo(0, 0);
  }
});
open_from_link();
