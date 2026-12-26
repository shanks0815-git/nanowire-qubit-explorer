/* home.js -- the first page: the drawing with three wires, one for each CPR, and a small CPR curve on every card */
"use strict";

// links to the old one-page website had these names at the end. Send them to the new pages
const old_links = {
  "#explore": "likharev/",
  "#coated": "coated-wire/",
  "#derivation": "derivations/",
  "#library": "derivations/",
  "#python": "python/",
  "#about": "method/"
};
if (old_links[location.hash]) {
  location.replace(old_links[location.hash]);
}


// two electrodes and three glowing wires. Click a wire to open its CPR
function draw_hero() {
  const wires = [
    { x: 130, color: "var(--blue)", name: "Likharev", link: "likharev/" },
    { x: 310, color: "var(--violet)", name: "2m+1", link: "power-law/" },
    { x: 490, color: "var(--gold)", name: "Coated wire", link: "coated-wire/" }
  ];
  const top = 70;
  const bottom = 340;
  let svg = '<svg viewBox="0 0 620 440" role="group" aria-label="Three nanowires between two electrodes, one for each CPR" font-family="var(--display)">';
  svg = svg + '<defs><filter id="glow" x="-900%" y="-10%" width="1900%" height="120%"><feGaussianBlur stdDeviation="13"/></filter></defs>';

  // the field: dots in the two loops
  for (let x = 160; x <= 460; x = x + 25) {
    for (let y = top + 22; y < bottom; y = y + 25) {
      if (Math.abs(x - 310) > 14) {
        svg = svg + '<circle cx="' + x + '" cy="' + y + '" r="1.7" fill="var(--ink-3)" opacity=".45"/>';
      }
    }
  }
  svg = svg + '<rect x="50" y="' + (top - 34) + '" width="520" height="34" rx="6" fill="var(--electrode)"/>';
  svg = svg + '<rect x="50" y="' + bottom + '" width="520" height="34" rx="6" fill="var(--electrode)"/>';

  for (let i = 0; i < wires.length; i++) {
    const w = wires[i];
    const line = 'x1="' + w.x + '" x2="' + w.x + '" y1="' + bottom + '" y2="' + top + '"';
    svg = svg + '<a href="' + w.link + '" aria-label="' + w.name + '">';
    svg = svg + '<rect x="' + (w.x - 40) + '" y="' + top + '" width="80" height="' + (bottom - top + 80) + '" fill="transparent"/>';
    svg = svg + '<rect x="' + (w.x - 7) + '" y="' + top + '" width="14" height="' + (bottom - top) + '" fill="' + w.color + '" opacity=".75" filter="url(#glow)"/>';
    svg = svg + "<line " + line + ' stroke="' + w.color + '" stroke-width="9"/>';
    svg = svg + "<line " + line + ' stroke="var(--wire)" stroke-width="3.5" stroke-dasharray="14 10" style="animation: flow-up ' + (0.9 + 0.35 * i) + 's linear infinite"/>';
    svg = svg + '<text x="' + w.x + '" y="' + (bottom + 66) + '" text-anchor="middle" font-size="20" font-weight="600" fill="' + w.color + '">' + w.name + "</text></a>";
  }
  get("hero_drawing").innerHTML = svg + "</svg>";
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

draw_hero();

// the versions are stored only once, in the main site (a saved copy of this page is in versions/v15/)
const version_links = document.querySelectorAll('a[href^="versions/"]');
for (let k = 0; k < version_links.length; k++) {
  version_links[k].href = MAIN_SITE + version_links[k].getAttribute("href");
}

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

// coated wire:  NbN with silver (gold line) and NbN alone (silver line), up to the first peak, solved by coated_wire.js
const with_metal = solve_coated_wire(2, 1, 200, 0.2);
const without_metal = solve_coated_wire(2, 0, 1, 0.2);
draw_card_curve("curve_coated", [
  { X_max: without_metal.qc, color: "var(--silver)", get_I: function (q) { return 0.95 * without_metal.curve.F(q / without_metal.qc); } },
  { X_max: with_metal.qc, color: "var(--gold)", get_I: function (q) { return 0.95 * with_metal.ratio_I * with_metal.curve.F(q / with_metal.qc); } }
]);
