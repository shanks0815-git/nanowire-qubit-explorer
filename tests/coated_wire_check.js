/* Checks js/coated_wire.js without a browser:   node tests/coated_wire_check.js
     check 1   against three wires solved separately by code/Coated_Wire_CPR.py
     check 2   against the points of Fig. 2 of Vodolazov et al., arXiv:1803.01169 (code/paper_fig2_points.json)
     check 3   the current is the slope of the potential, and the fast curve agrees with the full solution */
"use strict";
const fs = require("fs");
const path = require("path");
const cw = require("../js/coated_wire.js");

let failed = 0;
function report(valid, text) {
  if (valid) {
    console.log("ok      " + text);
  } else {
    console.log("WRONG   " + text);
    failed = failed + 1;
  }
}

// ---------------------------------------------------------------------------
// check 1      dS, dN, rho_S/rho_N, T   then from Python: qc, Ic/Ic without metal, k1, k3
const python_wires = [
  [2, 1, 200, 0.2,   0.06735, 0.89376, 1.7256, -0.9923],
  [2, 1, 100, 0.02,  0.09474, 1.04676, 1.4912, -0.4961],
  [2, 2, 50, 0.1,    0.10625, 0.51883, 1.7592, -1.0499]
];
for (let k = 0; k < python_wires.length; k++) {
  const p = python_wires[k];
  const wire = cw.solve_coated_wire(p[0], p[1], p[2], p[3]);
  const numbers = [wire.qc, wire.ratio_I, wire.k1, wire.k3];
  let worst = 0;
  for (let j = 0; j < 4; j++) {
    worst = Math.max(worst, Math.abs(numbers[j] / p[4 + j] - 1));
  }
  report(worst < 0.01, "dS " + p[0] + ", dN " + p[1] + ", ratio " + p[2] + ", T " + p[3] + ": website and Python differ by at most " + (100 * worst).toFixed(2) + "%");
}

// ---------------------------------------------------------------------------
// check 2
const figure = JSON.parse(fs.readFileSync(path.join(__dirname, "../code/paper_fig2_points.json"), "utf8"));
const bare = cw.solve_coated_wire(2, 0, 1, 0.2);
const names = ["no metal", "dN = 0.5", "dN = 1", "dN = 2", "dN = 4"];
const dN_list = [0, 0.5, 1, 2, 4];
for (let k = 0; k < names.length; k++) {
  let ratio = 200;
  if (dN_list[k] === 0) {
    ratio = 1;
  }
  const layers = cw.make_layers(2, dN_list[k], ratio, 0.2);
  const points = figure[names[k]];
  let worst = 0;
  let q_worst = 0;
  let sum = 0;
  let count = 0;
  for (let j = 0; j < points.length; j++) {
    const q = points[j][0];
    if (q <= 0) {
      continue;
    }
    const difference = cw.get_J(layers, q) / bare.Jc - points[j][1];
    sum = sum + difference * difference;
    count = count + 1;
    if (Math.abs(difference) > Math.abs(worst)) {
      worst = difference;
      q_worst = q;
    }
  }
  report(Math.abs(worst) < 0.09, "Fig. 2, " + names[k] + ": typical difference " + Math.sqrt(sum / count).toFixed(3) + ", largest " + worst.toFixed(3) + " at q = " + q_worst);
}

// ---------------------------------------------------------------------------
// check 3
const wires = [[2, 1, 200, 0.002], [2, 1, 200, 0.2], [4, 4, 20, 0.05], [2, 0, 1, 0.02]];
for (let k = 0; k < wires.length; k++) {
  const p = wires[k];
  const wire = cw.solve_coated_wire(p[0], p[1], p[2], p[3]);
  const layers = cw.make_layers(p[0], p[1], p[2], p[3]);
  const h = 1e-4;
  let worst_curve = 0;
  let worst_slope = 0;
  for (let j = 1; j <= 20; j++) {
    const X = j / 20;
    const full = cw.get_J(layers, X * wire.qc) / wire.Jc;
    worst_curve = Math.max(worst_curve, Math.abs(full - wire.curve.F(X)));
    const X2 = 1.6 * X - 0.8;
    const slope = (wire.curve.integral(X2 + h) - wire.curve.integral(X2 - h)) / (2 * h);
    worst_slope = Math.max(worst_slope, Math.abs(slope - wire.curve.F(X2)));
  }
  report(worst_curve < 1e-4 && worst_slope < 1e-6, "dS " + p[0] + ", dN " + p[1] + ", ratio " + p[2] + ", T " + p[3] + ": fast curve differs by " + worst_curve.toExponential(1) + ", slope of U from I by " + worst_slope.toExponential(1));
}

if (failed > 0) {
  console.log(failed + " check(s) failed");
  process.exit(1);
}
console.log("all checks passed");
