/* qubit_drawing.js -- the drawing of the device: electrodes, wires, vortices, and the current of every wire at the bottom of the well
   Blue current flows up, orange current flows down. A stronger current is thicker and moves faster. */
"use strict";

function draw_qubit(device, well, settings) {
  let width = 980;
  let left = 110;                    // where x = -0.5 is
  if (window.innerWidth <= 640) {
    width = 520;                     // a phone
    left = 62;
  }
  const height = 306;
  const right = width - 100;         // where x = +0.5 is
  const top = 74;
  const bottom = 224;
  const thick = 20;                  // thickness of the electrodes
  const N = device.N;

  // position on the screen of every wire      (X[i] for wire i, X[0] is not used)
  const X = [0];
  for (let i = 1; i <= N; i++) {
    X.push(left + (device.x[i - 1] + 0.5) * (right - left));
  }

  let svg = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Drawing of ' + N + ' nanowires between two electrodes" font-family="var(--sans)">';
  svg = svg + '<defs><pattern id="field_dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="9" cy="9" r="1.4" fill="var(--accent)" opacity=".5"/></pattern>' +
    '<filter id="glow" x="-300%" y="-10%" width="700%" height="120%"><feGaussianBlur stdDeviation="5"/></filter></defs>';

  // ---------------------------------------------------------------- the loops and their vortices
  for (let k = 1; k < N; k++) {
    const middle = (X[k] + X[k + 1]) / 2;
    const n_k = device.n[k - 1];
    if (device.b !== 0) {
      svg = svg + '<rect x="' + X[k] + '" y="' + top + '" width="' + (X[k + 1] - X[k]) + '" height="' + (bottom - top) + '" fill="url(#field_dots)"/>';
    }
    let color = "var(--gold)";       // vortex
    if (n_k < 0) {
      color = "var(--violet)";       // antivortex
    }
    const how_many = Math.min(Math.abs(n_k), 5);
    for (let v = 0; v < how_many; v++) {
      const y = (top + bottom) / 2 - 8 + (v - (how_many - 1) / 2) * 24;
      svg = svg + '<circle cx="' + middle + '" cy="' + y + '" r="10" fill="var(--panel)" stroke="' + color + '" stroke-width="2.2"/>';
      if (n_k > 0) {
        svg = svg + '<circle cx="' + middle + '" cy="' + y + '" r="3" fill="' + color + '"/>';
      } else {
        svg = svg + '<path d="M' + (middle - 4) + ' ' + (y - 4) + 'l8 8m0 -8l-8 8" stroke="' + color + '" stroke-width="2"/>';
      }
    }
    svg = svg + '<text x="' + middle + '" y="' + (bottom - 8) + '" text-anchor="middle" font-size="12.5" fill="var(--ink-2)" stroke="var(--panel)" stroke-width="7" paint-order="stroke">n = ' + n_k + '</text>';
  }

  // ---------------------------------------------------------------- the two electrodes
  svg = svg + '<rect x="' + (left - 44) + '" y="' + (top - thick) + '" width="' + (right - left + 88) + '" height="' + thick + '" rx="4" fill="var(--electrode)"/>';
  svg = svg + '<rect x="' + (left - 44) + '" y="' + bottom + '" width="' + (right - left + 88) + '" height="' + thick + '" rx="4" fill="var(--electrode)"/>';

  // ---------------------------------------------------------------- the wires with their current
  const I_list = [0];
  let biggest = 1e-9;
  for (let i = 1; i <= N; i++) {
    let I = 0;
    if (well !== null) {
      I = get_I_of_wire(i, well.min, device);
    }
    I_list.push(I);
    biggest = Math.max(biggest, Math.abs(I));
  }

  let raised_before = false;         // was the label of the wire before this one moved up?
  for (let i = 1; i <= N; i++) {
    const x = X[i];
    const I = I_list[i];
    const part = Math.abs(I) / biggest;
    const flows = well !== null && Math.abs(I) > 1e-9;
    let color = "var(--up)";
    let motion = "flow-up";
    if (I < 0) {
      color = "var(--down)";
      motion = "flow-down";
    }

    if (flows) {
      svg = svg + '<rect x="' + (x - 4) + '" y="' + top + '" width="8" height="' + (bottom - top) + '" fill="' + color + '" opacity="' + (0.25 + 0.6 * part).toFixed(2) + '" filter="url(#glow)"/>';
    }
    svg = svg + '<line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + bottom + '" stroke="var(--wire)" stroke-width="6"/>';

    // the metal layer on the side of the wire
    if (settings.cpr === "coated" && settings.coat.d_N > 0) {
      const metal_width = Math.max(2, Math.min(9, 3 + settings.coat.d_N / settings.coat.d_S * 4));
      svg = svg + '<rect x="' + (x + 3) + '" y="' + top + '" width="' + metal_width.toFixed(1) + '" height="' + (bottom - top) + '" fill="var(--gold)"/>';
    }

    if (flows) {
      const seconds = (2.4 - 1.9 * part).toFixed(2);
      svg = svg + '<line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + bottom + '" stroke="' + color + '" stroke-width="' + (2.4 + 2.6 * part) + '" stroke-dasharray="9 3" style="animation:' + motion + ' ' + seconds + 's linear infinite"/>';
      // arrow head
      let direction = 1;
      if (I > 0) {
        direction = -1;
      }
      const y = (top + bottom) / 2;
      svg = svg + '<path d="M' + (x - 9) + ' ' + (y - 6 * direction) + 'L' + x + ' ' + (y + 8 * direction) + 'L' + (x + 9) + ' ' + (y - 6 * direction) + '" fill="none" stroke="' + color + '" stroke-width="2.8"/>';
    }

    // labels. If two wires are close, every second label moves away so that they do not overlap
    let raised = false;
    if (i > 1 && X[i] - X[i - 1] < 96 && !raised_before) {
      raised = true;
    }
    raised_before = raised;
    let away = 0;
    if (raised) {
      away = 17;
    }
    svg = svg + '<text x="' + x + '" y="' + (top - thick - 9 - away) + '" text-anchor="middle" font-size="12.5" fill="var(--ink-2)">φ' + subscript(i) + '−φ = ' + device.z[i].toFixed(2) + '</text>';
    if (raised) {
      away = 30;
    }
    svg = svg + '<text x="' + x + '" y="' + (bottom + thick + 17 + away) + '" text-anchor="middle" font-size="12.5" fill="var(--ink-2)">x = ' + device.x[i - 1].toFixed(3) + '</text>';
    if (well !== null) {
      svg = svg + '<text x="' + x + '" y="' + (bottom + thick + 32 + away) + '" text-anchor="middle" font-size="12.5" fill="' + color + '">I/I₀ = ' + I.toFixed(3) + '</text>';
    }
  }

  // ---------------------------------------------------------------- the field
  svg = svg + '<text x="' + (width - 36) + '" y="' + ((top + bottom) / 2 - 4) + '" text-anchor="middle" font-size="15" fill="var(--accent)">B ⊙</text>';
  svg = svg + '<text x="' + (width - 36) + '" y="' + ((top + bottom) / 2 + 15) + '" text-anchor="middle" font-size="12.5" fill="var(--ink-2)">b = ' + Number(device.b.toFixed(3)) + '</text>';
  svg = svg + '</svg>';
  get("drawing").innerHTML = svg;
}
