/* cpr_coated_wire.js -- the coated wire as the CPR of one wire, and the materials the paper used

     I/I0 = cric * F(X)        with   X = phi_i / crip        F is solved by coated_wire.js

   phi0 and I0 describe the wire WITHOUT the metal:
     crip = phi0/sqrt(3)  * (qc / qc without metal)
     cric = 2/(3 sqrt(3)) * (Jc / Jc without metal) */
"use strict";

// Only what Vodolazov et al., arXiv:1803.01169, used: the bilayers NbN/Al, NbN/Ag and MoN/Ag, their resistivities (in microohm cm)
// and their range of thicknesses (in nm; Section III and Appendix B).
const superconductors = {
  nbn: { name: "NbN", rho_S: 300, Tc0: 9, xi_c: 6.5, note: "ρ<sub>S</sub> = 300 µΩ·cm (films: 260 to 380 at 10 K), T<sub>c0</sub> = 9 K, ξ<sub>c</sub> = 6.5 nm" },
  mon: { name: "MoN", rho_S: 200, Tc0: 7.5, xi_c: 6.4, note: "ρ<sub>S</sub> = 200 µΩ·cm at 10 K, T<sub>c0</sub> = 7.5 K, ξ<sub>c</sub> = 6.4 nm" }
};
const metals = {
  ag: { name: "silver", rho_N: 1.5, thickest: 30, note: "ρ<sub>N</sub> = 1.5 µΩ·cm (90 nm film, room temperature), 2 to 30 nm thick" },
  al: { name: "aluminium", rho_N: 2.9, thickest: 25, note: "ρ<sub>N</sub> = 2.9 µΩ·cm (70 nm film, room temperature), 2 to 25 nm thick" }
};
const thinnest_dS = 11;              // superconductor thickness, nm
const thickest_dS = 19;

// keep the choices inside what the paper made
function check_material(coat) {
  if (coat.sc === "mon") {
    coat.metal = "ag";               // the paper made no MoN/Al bilayer
  }
  coat.d_S = Math.min(thickest_dS, Math.max(thinnest_dS, coat.d_S));
  coat.d_N = Math.min(metals[coat.metal].thickest, Math.max(0, coat.d_N));
  coat.T = Math.max(0, coat.T);
}

// the four numbers the equations need.   raw = what was asked for, use = kept inside the range where the solver works
function get_four_numbers(coat) {
  const sc = superconductors[coat.sc];
  const metal = metals[coat.metal];
  const raw = { dS: coat.d_S / sc.xi_c, dN: coat.d_N / sc.xi_c, r: sc.rho_S / metal.rho_N, T: coat.T / sc.Tc0 };
  const use = {
    dS: Math.max(0.5, Math.min(8, raw.dS)),
    dN: Math.max(0, Math.min(8, raw.dN)),
    r: Math.max(1, Math.min(1000, raw.r)),
    T: Math.max(0.002, Math.min(0.95, raw.T))
  };
  if (use.dN > 0 && use.dN < 0.05) {
    use.dN = 0.05;
  }
  return { raw: raw, use: use };
}

function coated_wire(phi0, dS, dN, r, T) {
  const solved = solve_coated_wire(dS, dN, r, T);
  const wire = { cpr: "coated", phi0: phi0, solved: solved, dead: !solved.ok };

  if (wire.dead) {
    wire.crip = phi0 / Math.sqrt(3);
    wire.cric = 0;
    wire.phi_scale = phi0;
    wire.get_I_wire = function () { return 0; };
    wire.get_U_wire = function () { return 0; };
    wire.get_parts = function () { return { q: 0, linear: 0, rest: 0 }; };
    return wire;
  }

  const crip = phi0 / Math.sqrt(3) * solved.ratio_phi;
  const cric = 2 / (3 * Math.sqrt(3)) * solved.ratio_I;
  wire.crip = crip;
  wire.cric = cric;
  wire.phi_scale = Math.sqrt(3) * crip;        // plays the role of phi0

  // current of the wire, in units of I0
  wire.get_I_wire = function (phi_i) {
    return cric * solved.curve.F(phi_i / crip);
  };

  // potential of the wire = integral of the current from 0 to phi_i, in units of E0
  wire.get_U_wire = function (phi_i) {
    return cric * crip * solved.curve.integral(phi_i / crip);
  };

  // the two parts of the current, for the table "wire by wire"
  wire.get_parts = function (phi_i) {
    const X = phi_i / crip;
    const linear = cric * solved.k1 * X;
    return { q: X, linear: linear, rest: cric * solved.curve.F(X) - linear };
  };

  // second and fourth derivative of the potential of one wire, for the perturbation theory estimate
  wire.get_U2_wire = function (phi_i) {
    return cric / crip * solved.curve.slope(phi_i / crip);
  };
  wire.get_U4_wire = function (phi_i) {
    return cric / crip ** 3 * solved.curve.third(phi_i / crip);
  };
  return wire;
}


// ---------------------------------------------------------------------------
// which fields are allowed?   A coated wire has a small critical phase, so b has to stay small.
//   biggest(b) = largest |a_i + c_i| at the field b.   It is smallest at b_best and grows on both sides
//   limit      = the field above b_best where the first wire reaches crip      (null if there is none)
function get_field_limit(x, n, crip) {
  const N = x.length;
  const slope = get_a_c(x, n, 1).a;            // a_i at b = 1 is the slope of a_i
  const c = get_a_c(x, n, 0).c;
  let biggest_slope = 0;
  let biggest_c = 0;
  let has_vortices = false;
  for (let i = 1; i <= N; i++) {
    biggest_slope = Math.max(biggest_slope, Math.abs(slope[i]));
    biggest_c = Math.max(biggest_c, Math.abs(c[i]));
  }
  for (let k = 0; k < n.length; k++) {
    if (n[k] !== 0) {
      has_vortices = true;
    }
  }

  function get_biggest(b) {
    let biggest = 0;
    for (let i = 1; i <= N; i++) {
      biggest = Math.max(biggest, Math.abs(b * slope[i] + c[i]));
    }
    return biggest;
  }

  // the field that balances the vortices best (0 without vortices)
  let b_best = 0;
  if (has_vortices) {
    let low = -2 * biggest_c / biggest_slope;
    let high = -low;
    for (let attempt = 0; attempt < 90; attempt++) {
      const b1 = low + 0.382 * (high - low);
      const b2 = low + 0.618 * (high - low);
      if (get_biggest(b1) < get_biggest(b2)) {
        high = b2;
      } else {
        low = b1;
      }
    }
    b_best = (low + high) / 2;
  }

  // walk up from there until a wire reaches its critical phase
  let limit = null;
  if (get_biggest(b_best) < crip) {
    let low = b_best;
    let high = (crip + biggest_c) / biggest_slope + 1e-9;
    for (let attempt = 0; attempt < 60; attempt++) {
      const middle = (low + high) / 2;
      if (get_biggest(middle) < crip) {
        low = middle;
      } else {
        high = middle;
      }
    }
    limit = (low + high) / 2;
  }

  const field = { b_best: b_best, has_vortices: has_vortices, reversed: false, limit: limit, get_biggest: get_biggest };
  if (limit !== null && limit <= 0) {
    field.reversed = true;           // these vortices would need a field in the opposite direction
    field.limit = null;
  }

  // a safe field: half of the limit, or the field that balances the vortices best
  const width = crip / biggest_slope;
  field.b_safe = 0.5 * width;
  if (has_vortices) {
    field.b_safe = Math.max(0, b_best);
  }
  field.b_max = Math.max(0.05, Math.max(0, b_best) + 1.3 * width);        // end of the slider
  return field;
}
