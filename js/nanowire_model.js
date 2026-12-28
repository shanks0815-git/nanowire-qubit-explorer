/* nanowire_model.js -- the physics that every CPR shares   (N nanowires in parallel)

   H = -4 Ec d^2/dphi^2 + E0 * U(phi)          Ec and E0 = hbar I0/2e are both in GHz here

     step 1   positions of the wires
     step 2   a_i and c_i                      phi_i = phi + a_i + c_i
     step 3   the ten sums, then A, D and R    (Likharev CPR only)
     step 4   put the device together
     step 5   total current I(phi) and potential U(phi) of the whole device
     step 6   left barrier top, bottom of the well, right barrier top
     step 7   small helpers: heights, curvature, turning points, critical current

   What the functions want:
     x = [x_1, x_2, ..., x_N]        positions of the wires, from -0.5 to +0.5
     n = [n_1, n_2, ..., n_(N-1)]    vortex number of each loop
     b                               the normalized field, b = B/dB with dB = (pi^2/8G) * Phi0/(d*W)
                                     d = distance from the first to the last wire, W = width of the electrodes, G = 0.916
     wire                            the CPR of one wire. It comes from cpr_likharev.js, cpr_power_law.js or cpr_coated_wire.js

   The function names are the same as in code/nanowire.py, so the two files can be read side by side.
   This file draws nothing. */
"use strict";

const pi = Math.PI;


// ---------------------------------------------------------------------------
// step 1 -- symmetric positions: x_i = (2i - N - 1) / (2(N - 1)),  i = 1 ... N   (from -0.5 to +0.5)
function uniform(N) {
  const x = [];
  for (let i = 1; i <= N; i++) {
    x.push((2 * i - N - 1) / (2 * (N - 1)));
  }
  return x;
}


// ---------------------------------------------------------------------------
// step 2 -- a_i and c_i for every wire
//   a_i = 2 pi b ( x_i - (1/N) sum_{k=1}^{N} x_k )
//   c_i = 2 pi ( (1/N) sum_{p=1}^{N-1} (N-p) n_p  -  sum_{j=1}^{i-1} n_j )
function get_a_c(x_list, n_list, b) {
  const N = x_list.length;
  const x = [0].concat(x_list);      // dummy 0 in front, so that x[i] = x_i
  const n = [0].concat(n_list);      // dummy 0 in front, so that n[k] = n_k

  // sum_{k=1}^{N} x_k
  let sum_x = 0;
  for (let k = 1; k <= N; k++) {
    sum_x = sum_x + x[k];
  }

  // sum_{p=1}^{N-1} (N - p) n_p
  let sum_n = 0;
  for (let p = 1; p < N; p++) {
    sum_n = sum_n + (N - p) * n[p];
  }

  const a = [0];                     // a[i] = a_i   (a[0] is not used)
  const c = [0];                     // c[i] = c_i   (c[0] is not used)
  for (let i = 1; i <= N; i++) {
    a.push(2 * pi * b * (x[i] - sum_x / N));

    // n_1 + n_2 + ... + n_(i-1)     (for i = 1 this is an empty sum, so it stays 0)
    let partial = 0;
    for (let j = 1; j < i; j++) {
      partial = partial + n[j];
    }
    c.push(2 * pi * (sum_n / N - partial));
  }
  return { a: a, c: c };
}


// ---------------------------------------------------------------------------
// step 3 -- the ten terms of (phi + a_i + c_i)^3, each one summed over the wires
//   phi and phi^3 are left out, so terms 1, 4, 5, 6, 8, 10 are only the number in front of them
function get_ten_sums(x, n, b) {
  const N = x.length;
  const both = get_a_c(x, n, b);
  const a = both.a;
  const c = both.c;

  const s = [];                      // s[1] ... s[10]   (s[0] is not used)
  for (let k = 0; k <= 10; k++) {
    s.push(0);
  }
  for (let i = 1; i <= N; i++) {
    s[1] = s[1] + 1;                           // term 1   phi^3
    s[2] = s[2] + a[i] ** 3;                   // term 2   a_i^3
    s[3] = s[3] + c[i] ** 3;                   // term 3   c_i^3
    s[4] = s[4] + 3 * a[i];                    // term 4   3 phi^2 a_i      (always 0)
    s[5] = s[5] + 3 * c[i];                    // term 5   3 phi^2 c_i      (always 0)
    s[6] = s[6] + 3 * a[i] ** 2;               // term 6   3 a_i^2 phi
    s[7] = s[7] + 3 * a[i] ** 2 * c[i];        // term 7   3 a_i^2 c_i
    s[8] = s[8] + 3 * c[i] ** 2;               // term 8   3 c_i^2 phi
    s[9] = s[9] + 3 * c[i] ** 2 * a[i];        // term 9   3 c_i^2 a_i
    s[10] = s[10] + 6 * a[i] * c[i];           // term 10  6 phi a_i c_i
  }
  return s;
}

//   I/I0 = N phi/phi0  -  (1/phi0^3) * [ the ten sums ]  =  A phi - D phi^3 - R
function get_ADR(x, n, b, phi0) {
  const N = x.length;
  const s = get_ten_sums(x, n, b);
  const D = s[1] / phi0 ** 3;                                        // the only term with phi^3
  const A = (N * phi0 ** 2 - (s[6] + s[8] + s[10])) / phi0 ** 3;     // the terms with one phi
  const R = (s[2] + s[3] + s[7] + s[9]) / phi0 ** 3;                 // the terms without phi
  return { A: A, D: D, R: R, s: s };
}


// ---------------------------------------------------------------------------
// step 4 -- put the device together: the wires, their phases, and A, D, R if the CPR is Likharev
function make_device(x, n, b, wire) {
  const N = x.length;
  const both = get_a_c(x, n, b);

  // z_i = a_i + c_i, so that phi_i = phi + z_i          (z[0] is not used)
  const z = [0];
  for (let i = 1; i <= N; i++) {
    z.push(both.a[i] + both.c[i]);
  }

  const device = { N: N, x: x, n: n, b: b, wire: wire, a: both.a, c: both.c, z: z };

  if (wire.cpr === "likharev") {
    const numbers = get_ADR(x, n, b, wire.phi0);
    device.A = numbers.A;
    device.D = numbers.D;
    device.R = numbers.R;
    device.s = numbers.s;
  }

  // the potential has to be 0 at phi = 0, so remember what the wires add up to there
  let U_start = 0;
  for (let i = 1; i <= N; i++) {
    U_start = U_start + wire.get_U_wire(z[i]);
  }
  device.U_start = U_start;
  return device;
}


// ---------------------------------------------------------------------------
// step 5 -- the whole device
//   Likharev:       I = A phi - D phi^3 - R          U = 1/2 A phi^2 - 1/4 D phi^4 - R phi
//   the other two:  add up the wires one by one      (U is zero at phi = 0, same as above)

// current of wire i, in units of I0      (i = 1 ... N)
function get_I_of_wire(i, phi, device) {
  return device.wire.get_I_wire(phi + device.z[i]);
}

// total current, in units of I0
function get_I(phi, device) {
  if (device.wire.cpr === "likharev") {
    return device.A * phi - device.D * phi ** 3 - device.R;
  }
  let total = 0;
  for (let i = 1; i <= device.N; i++) {
    total = total + device.wire.get_I_wire(phi + device.z[i]);
  }
  return total;
}

// potential, in units of E0 = hbar I0/2e
function get_U(phi, device) {
  if (device.wire.cpr === "likharev") {
    return 0.5 * device.A * phi * phi - 0.25 * device.D * phi ** 4 - device.R * phi;
  }
  let total = 0;
  for (let i = 1; i <= device.N; i++) {
    total = total + device.wire.get_U_wire(phi + device.z[i]);
  }
  return total - device.U_start;
}


// ---------------------------------------------------------------------------
// step 6 -- the well:  I(phi) = dU/dphi = 0
//   I goes from - to +  :  bottom of a well
//   I goes from + to -  :  top of a barrier
// gives back { left, min, right }   (or null if there is no well)

// real roots of  p3 x^3 + p2 x^2 + p1 x + p0 = 0
function get_cubic_roots(p3, p2, p1, p0) {
  const b = p2 / p3;
  const c = p1 / p3;
  const d = p0 / p3;

  // shift x so that the x^2 term goes away:  t^3 + p t + q = 0
  const p = c - b * b / 3;
  const q = 2 * b * b * b / 27 - b * c / 3 + d;
  const shift = -b / 3;
  const inside = q * q / 4 + p * p * p / 27;

  if (inside > 1e-14 * Math.max(1, Math.abs(q * q))) {
    // only one real root
    const u = Math.cbrt(-q / 2 + Math.sqrt(inside));
    const v = Math.cbrt(-q / 2 - Math.sqrt(inside));
    return [u + v + shift];
  }
  if (p >= 0) {
    return [shift];
  }

  // three real roots
  const r = 2 * Math.sqrt(-p / 3);
  const cosine = Math.max(-1, Math.min(1, 3 * q / (p * r)));
  const angle = Math.acos(cosine) / 3;
  const roots = [];
  for (let k = 0; k < 3; k++) {
    roots.push(r * Math.cos(angle - 2 * pi * k / 3) + shift);
  }
  return roots;
}

function get_well(device) {
  const wire = device.wire;
  if (wire.dead) {
    return null;                     // the metal has removed the superconductivity
  }

  // Likharev: the current is a cubic, so the three points are its three roots
  if (wire.cpr === "likharev") {
    const roots = get_cubic_roots(-device.D, 0, device.A, -device.R);
    if (roots.length < 3) {
      return null;
    }
    roots.sort(function (p, q) { return p - q; });
    return { left: roots[0], min: roots[1], right: roots[2] };
  }

  // the other CPRs: walk through phi and write down every place where the current changes sign
  let biggest = 0;
  for (let i = 1; i <= device.N; i++) {
    biggest = Math.max(biggest, Math.abs(device.z[i]));
  }
  const span = 2.5 * wire.phi_scale + biggest;
  const steps = 6000;
  const dphi = 2 * span / steps;

  const bottoms = [];
  const tops = [];
  let phi1 = -span;
  let I1 = get_I(phi1, device);
  for (let k = 1; k <= steps; k++) {
    const phi2 = -span + k * dphi;
    const I2 = get_I(phi2, device);

    if (I1 === 0 || I1 * I2 < 0) {
      // the sign changes between phi1 and phi2: cut the interval in half 60 times
      let low = phi1;
      let high = phi2;
      let I_low = I1;
      for (let attempt = 0; attempt < 60; attempt++) {
        const middle = (low + high) / 2;
        const I_middle = get_I(middle, device);
        if (I_low * I_middle <= 0) {
          high = middle;
        } else {
          low = middle;
          I_low = I_middle;
        }
      }
      const zero = (low + high) / 2;
      if (I2 > I1) {
        bottoms.push(zero);
      } else {
        tops.push(zero);
      }
    }
    phi1 = phi2;
    I1 = I2;
  }
  if (bottoms.length === 0) {
    return null;
  }

  // keep the bottom that is closest to phi = 0
  let phi_min = bottoms[0];
  for (let k = 1; k < bottoms.length; k++) {
    if (Math.abs(bottoms[k]) < Math.abs(phi_min)) {
      phi_min = bottoms[k];
    }
  }

  // and the nearest barrier on each side of it
  let left = null;
  let right = null;
  for (let k = 0; k < tops.length; k++) {
    if (tops[k] < phi_min) {
      left = tops[k];                // the tops are in order, so the last one on the left is the nearest
    }
    if (tops[k] > phi_min && right === null) {
      right = tops[k];
    }
  }
  if (left === null || right === null) {
    return null;
  }
  if (wire.cpr === "coated" && Math.abs(phi_min) < 1e-12 * wire.phi_scale) {
    phi_min = 0;
  }
  return { left: left, min: phi_min, right: right };
}


// ---------------------------------------------------------------------------
// step 7 -- small helpers

// height above the bottom of the well, in GHz
function get_height(phi, device, well, E0) {
  return (get_U(phi, device) - get_U(well.min, device)) * E0;
}

// curvature U'' at the bottom of the well.   The pure parabola is  1/2 U'' (phi - phi_min)^2
function get_curvature(device, well) {
  const h = 1e-3 * device.wire.phi_scale;
  return (get_U(well.min + h, device) - 2 * get_U(well.min, device) + get_U(well.min - h, device)) / (h * h);
}

// how far from the bottom the potential reaches the energy E (GHz above the bottom)
//   side = +1 walks to the right barrier, side = -1 to the left one
function get_turning_distance(E, side, device, well, E0) {
  const U_min = get_U(well.min, device);
  let low = 0;
  let high = well.right - well.min;
  if (side < 0) {
    high = well.min - well.left;
  }
  for (let attempt = 0; attempt < 60; attempt++) {
    const middle = (low + high) / 2;
    if ((get_U(well.min + side * middle, device) - U_min) * E0 < E) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return low;
}

// critical current of the whole device: the largest current between the bottom and the right barrier (positive side)
// and between the left barrier and the bottom (negative side)
function get_device_critical_current(device, well) {
  let largest = -Infinity;
  let phi_largest = well.min;
  let smallest = Infinity;
  let phi_smallest = well.min;
  const steps = 4000;
  for (let k = 0; k <= steps; k++) {
    const phi_r = well.min + (well.right - well.min) * k / steps;
    const I_r = get_I(phi_r, device);
    if (I_r > largest) {
      largest = I_r;
      phi_largest = phi_r;
    }
    const phi_l = well.left + (well.min - well.left) * k / steps;
    const I_l = get_I(phi_l, device);
    if (I_l < smallest) {
      smallest = I_l;
      phi_smallest = phi_l;
    }
  }
  return { cric_plus: largest, phi_plus: phi_largest, cric_minus: -smallest, phi_minus: phi_smallest };
}
