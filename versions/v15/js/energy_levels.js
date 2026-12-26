/* energy_levels.js -- the energy levels in the well, in GHz above its bottom

   Second-order finite difference:   -4 Ec psi''  ->  -4 Ec (psi[i+1] - 2 psi[i] + psi[i-1]) / dphi^2
   so the Hamiltonian matrix is tridiagonal:
     diagonal     = U[i] + 8 Ec / dphi^2
     off-diagonal = -4 Ec / dphi^2

   The levels are solved on a grid of 1500 points and again on 3000 points.
   The error goes like dphi^2, so  E = (4 E_fine - E_coarse) / 3  removes most of it (Richardson extrapolation).

   Needs nanowire_model.js. */
"use strict";


// how many levels lie below the energy E?   (Sturm sequence: count the negative numbers)
function count_levels_below(E, diagonal, off) {
  const points = diagonal.length;
  let q = diagonal[0] - E;
  let count = 0;
  if (q < 0) {
    count = 1;
  }
  for (let j = 1; j < points; j++) {
    if (q === 0) {
      q = 1e-300;                    // never divide by zero
    }
    q = diagonal[j] - E - off * off / q;
    if (q < 0) {
      count = count + 1;
    }
  }
  return count;
}


// the lowest levels on one grid. The wave function is zero at phi_a and phi_b.
function solve_on_grid(points, phi_a, phi_b, highest, n_levels, device, well, Ec, E0) {
  const dphi = (phi_b - phi_a) / (points + 1);
  const off = -4 * Ec / (dphi * dphi);
  const U_min = get_U(well.min, device);

  const diagonal = new Float64Array(points);
  let smallest = Infinity;
  for (let j = 0; j < points; j++) {
    const phi = phi_a + (j + 1) * dphi;
    diagonal[j] = 8 * Ec / (dphi * dphi) + E0 * (get_U(phi, device) - U_min);
    if (diagonal[j] < smallest) {
      smallest = diagonal[j];
    }
  }

  // find level 0, 1, 2, ... one at a time, by cutting the energy interval in half 56 times
  const E_list = [];
  for (let k = 0; k < n_levels; k++) {
    let low = smallest - 2 * Math.abs(off);
    let high = highest;
    if (count_levels_below(high, diagonal, off) <= k) {
      break;                         // there is no level k below "highest"
    }
    for (let attempt = 0; attempt < 56; attempt++) {
      const middle = (low + high) / 2;
      if (count_levels_below(middle, diagonal, off) > k) {
        high = middle;
      } else {
        low = middle;
      }
    }
    E_list.push((low + high) / 2);
  }
  return E_list;
}


// everything about the levels of one device      (or null if there is no well)
function get_levels(device, well, Ec, E0, n_levels) {
  if (well === null) {
    return null;
  }
  const curvature = get_curvature(device, well);
  if (!(curvature > 0)) {
    return null;
  }
  const spacing = Math.sqrt(8 * Ec * E0 * curvature);          // harmonic estimate [GHz]

  const left_barrier = get_height(well.left, device, well, E0);
  const right_barrier = get_height(well.right, device, well, E0);
  const barrier = Math.min(left_barrier, right_barrier);

  // the grid goes up to 25 level spacings above the bottom, or up to the lower barrier if that comes first
  const top = Math.min(barrier, 25 * spacing);
  const phi_a = well.min - get_turning_distance(top, -1, device, well, E0);
  const phi_b = well.min + get_turning_distance(top, 1, device, well, E0);

  const highest = top * 1.2 + 10 * spacing;
  const E_coarse = solve_on_grid(1500, phi_a, phi_b, highest, n_levels, device, well, Ec, E0);
  const E_fine = solve_on_grid(3000, phi_a, phi_b, highest, n_levels, device, well, Ec, E0);

  const E_list = [];
  for (let k = 0; k < Math.min(E_coarse.length, E_fine.length); k++) {
    E_list.push((4 * E_fine[k] - E_coarse[k]) / 3);
  }

  const levels = { E: E_list, spacing: spacing, barrier: barrier, left_barrier: left_barrier, right_barrier: right_barrier };

  // E01, alpha and the relative anharmonicity need three levels
  levels.valid = E_list.length >= 3;
  if (E_list.length >= 2) {
    levels.E01 = E_list[1] - E_list[0];
  }
  if (levels.valid) {
    levels.alpha = (E_list[2] - E_list[1]) - levels.E01;       // [GHz]
    levels.alpha_r = levels.alpha / levels.E01 * 100;          // [%]
  }

  // only the levels below the lower barrier are really bound
  levels.bound = [];
  for (let k = 0; k < E_list.length; k++) {
    if (E_list[k] < barrier) {
      levels.bound.push(E_list[k]);
    }
  }
  return levels;
}


// E01 and |alpha_r| while b goes from 0 to b_max      (fields without three bound levels are skipped)
function get_levels_vs_b(x, n, wire, Ec, E0, b_max) {
  const blist = [];
  const E01_list = [];
  const alpha_r_list = [];
  for (let k = 0; k <= 80; k++) {
    const b = b_max * k / 80;
    const device = make_device(x, n, b, wire);
    const well = get_well(device);
    if (well === null) {
      continue;
    }
    const levels = get_levels(device, well, Ec, E0, 3);
    if (levels === null || !levels.valid) {
      continue;
    }
    if (levels.E[2] > levels.barrier) {
      continue;                      // level 2 is not bound, so the anharmonicity means nothing here
    }
    blist.push(b);
    E01_list.push(levels.E01);
    alpha_r_list.push(Math.abs(levels.alpha_r));
  }
  return { blist: blist, E01_list: E01_list, alpha_r_list: alpha_r_list };
}
