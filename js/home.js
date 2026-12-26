/* home.js -- the first page: the drawing with many wires, and a small CPR curve on every card */
"use strict";

// links to the old one-page website had these names at the end. Send them to the new pages
const old_links = {
  "#explore": "likharev/",
  "#coated": "https://shanks0815-git.github.io/hybrid-nanowire-qubit/",
  "#derivation": "derivations/",
  "#library": "derivations/",
  "#python": "python/",
  "#about": "method/"
};
if (old_links[location.hash]) {
  location.replace(old_links[location.hash]);
}


// two electrodes and seven glowing wires, with the current going up on the right and down on the left
function draw_home() {
  let width = 1360;
  let height = 330;
  let how_many = 7;
  if (window.innerWidth <= 640) {
    width = 560;                     // a phone
    height = 270;
    how_many = 5;
  }
  const left = 90;
  const right = width - 90;
  const top = 66;
  const bottom = height - 66;
  const step = (right - left) / (how_many - 1);

  let svg = '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Many nanowires between two electrodes">';
  svg = svg + '<defs><filter id="glow" x="-900%" y="-10%" width="1900%" height="120%"><feGaussianBlur stdDeviation="10"/></filter></defs>';

  // the field: dots in the loops
  for (let x = left + 24; x < right; x = x + 24) {
    for (let y = top + 18; y < bottom; y = y + 24) {
      const wire = Math.round((x - left) / step);
      if (Math.abs(x - left - wire * step) > 12) {
        svg = svg + '<circle cx="' + x + '" cy="' + y + '" r="1.6" fill="var(--ink-3)" opacity=".4"/>';
      }
    }
  }
  svg = svg + '<rect x="' + (left - 48) + '" y="' + (top - 28) + '" width="' + (right - left + 96) + '" height="28" rx="5" fill="var(--electrode)"/>';
  svg = svg + '<rect x="' + (left - 48) + '" y="' + bottom + '" width="' + (right - left + 96) + '" height="28" rx="5" fill="var(--electrode)"/>';

  for (let i = 0; i < how_many; i++) {
    const x = left + i * step;
    const from_middle = (i - (how_many - 1) / 2) / ((how_many - 1) / 2);       // -1 at the left wire, 0 in the middle, +1 at the right wire
    let color = "var(--blue)";
    if (i % 2 === 1) {
      color = "var(--violet)";
    }
    let motion = "flow-up";
    if (from_middle < 0) {
      motion = "flow-down";
    }
    const line = 'x1="' + x + '" x2="' + x + '" y1="' + bottom + '" y2="' + top + '"';
    svg = svg + '<rect x="' + (x - 6) + '" y="' + top + '" width="12" height="' + (bottom - top) + '" fill="' + color + '" opacity="' + (0.35 + 0.4 * Math.abs(from_middle)).toFixed(2) + '" filter="url(#glow)"/>';
    svg = svg + "<line " + line + ' stroke="' + color + '" stroke-width="8"/>';
    if (from_middle !== 0) {
      svg = svg + "<line " + line + ' stroke="var(--wire)" stroke-width="3" stroke-dasharray="14 10" style="animation: ' + motion + " " + (0.8 / Math.abs(from_middle)).toFixed(2) + 's linear infinite"/>';
    }
  }
  get("home_drawing").innerHTML = svg + "</svg>";
}


// a small graph of one CPR:   get_I(X) for X from 0 to X_max
function draw_card_curve(id, curves) {
  const width = 340;
  const height = 150;
  let svg = '<svg viewBox="0 0 ' + width + " " + height + '" aria-hidden="true"><path d="M8 6V' + (height - 10) + "H" + (width - 6) + '" fill="none" stroke="var(--line)" stroke-width="1.5"/>';
  for (let k = 0; k < curves.length; k++) {
    const curve = curves[k];
    let path = "";
    for (let step = 0; step <= 60; step++) {
      const X = curve.X_max * step / 60;
      const x = 8 + X * (width - 20);
      const y = height - 10 - curve.get_I(X) * (height - 26);
      path = path + (step === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
    }
    svg = svg + '<path d="' + path + '" fill="none" stroke="' + curve.color + '" stroke-width="3.2" stroke-linecap="round"/>';
  }
  get(id).innerHTML = svg + "</svg>";
}

draw_home();

// Likharev:  q - q^3, divided by its peak
draw_card_curve("curve_likharev", [
  { X_max: 1, color: "var(--blue)", get_I: function (q) { return (q - q ** 3) / 0.3849; } }
]);

// 2m+1:  q - q^(2m+1) for m = 2, 4 and 8
draw_card_curve("curve_power", [
  { X_max: 1, color: "color-mix(in srgb, var(--violet) 40%, transparent)", get_I: function (q) { return q - q ** 5; } },
  { X_max: 1, color: "color-mix(in srgb, var(--violet) 65%, transparent)", get_I: function (q) { return q - q ** 9; } },
  { X_max: 1, color: "var(--violet)", get_I: function (q) { return q - q ** 17; } }
]);
