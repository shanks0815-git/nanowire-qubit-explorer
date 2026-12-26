/* coated_wire.js -- solves the CPR of a superconducting wire with a normal metal layer on top

   Theory: D. Yu. Vodolazov et al., arXiv:1803.01169, Appendix A (the equation numbers are from there)

     (A1)   D Theta'' - ( 2 w + D q^2 cos(Theta) ) sin(Theta) + 2 Delta cos(Theta) = 0      for every w = pi T (2k+1)
     (A2)   Delta ln(T) + 2 pi T * sum over k of ( Delta/w - sin(Theta) ) = 0               in the superconductor (Delta = 0 in the metal)
     (A4)   J(q) = 2 pi T q * integral over the depth of (1/rho) * sum over k of sin^2(Theta)        <-- this is the CPR
     (A5)   Theta and D Theta' are continuous where the two layers touch, Theta' = 0 at the two outer faces

   Units: length in xi_c, temperature and energy in kB Tc0, D_S = 1, D_N = rho_S / rho_N.   The phase of a wire of length L is q L.
   Theta is the pair angle: sin(Theta) = 0 is a normal metal, sin(Theta) = 1 is a full superconductor.

     step 1   cut the depth of the wire into cells and list the frequencies
     step 2   solve (A1) for Theta
     step 3   find the gap Delta that agrees with (A2)
     step 4   the current J(q), equation (A4)
     step 5   the first peak of J(q)
     step 6   a smooth curve F(X) through a few points of J(q)
     step 7   the finished wire
     step 8   extra curves for the graphs

   The same steps in Python are in code/coated_wire.py.
   This file draws nothing, so it runs in the browser and also in node (see tests/). */
"use strict";


// ---------------------------------------------------------------------------
// step 1 -- cut the depth into cells and list the frequencies      (dS, dN in xi_c,  r = rho_S/rho_N,  T in Tc0)

// points and weights of a Gauss-Legendre integral from -1 to 1
function get_gauss_points(how_many) {
  const x = [];
  const weight = [];
  for (let i = 0; i < how_many; i++) {
    let z = Math.cos(Math.PI * (i + 0.75) / (how_many + 0.5));      // first guess of the zero of the polynomial
    let slope = 1;
    for (let attempt = 0; attempt < 100; attempt++) {
      let p0 = 1;
      let p1 = z;
      for (let k = 2; k <= how_many; k++) {
        const p2 = ((2 * k - 1) * z * p1 - (k - 1) * p0) / k;
        p0 = p1;
        p1 = p2;
      }
      slope = how_many * (z * p1 - p0) / (z * z - 1);
      const step = p1 / slope;
      z = z - step;
      if (Math.abs(step) < 1e-15) {
        break;
      }
    }
    x.push(z);
    weight.push(2 / ((1 - z * z) * slope * slope));
  }
  return { x: x, weight: weight };
}
const gauss = get_gauss_points(16);

// frequencies w = pi T (2k+1) up to w = 201 * 0.2 * pi, like the paper.   A cold wire has thousands of them.
// The first 14 are used one by one. The rest changes slowly, so 16 points of an integral over ln(k) replace it.
function get_frequencies(T) {
  const w_max = 201 * 0.2 * Math.PI;
  const k_max = Math.max(14, Math.ceil((w_max / (Math.PI * T) - 1) / 2));
  const w = [];
  const weight = [];
  for (let k = 0; k < 14; k++) {
    w.push(Math.PI * T * (2 * k + 1));
    weight.push(1);
  }
  const low = Math.log(14);
  const high = Math.log(k_max + 1);
  if (high > low + 1e-12) {
    for (let j = 0; j < 16; j++) {
      const k_half = Math.exp((low + high) / 2 + (high - low) / 2 * gauss.x[j]);        // this is k + 1/2
      w.push(2 * Math.PI * T * k_half);
      weight.push(gauss.weight[j] * (high - low) / 2 * k_half);
    }
  }
  return { w: w, weight: weight };
}

function make_layers(dS, dN, r, T) {
  const step = Math.max(0.05, (dS + dN) / 100);

  // number of cells in the superconductor and in the metal
  let nS = 1;                        // without metal every depth is the same, so one cell is enough
  let nN = 0;
  if (dN > 0) {
    nS = Math.max(8, Math.round(dS / step));
    nN = Math.max(6, Math.round(dN / step));
  }
  const cells = nS + nN;

  const h = new Float64Array(cells);           // size of each cell
  const D = new Float64Array(cells);           // diffusion constant of each cell (also 1/rho)
  for (let i = 0; i < cells; i++) {
    if (i < nS) {
      h[i] = dS / nS;
      D[i] = 1;
    } else {
      h[i] = dN / nN;
      D[i] = r;
    }
  }

  // coupling between cell i and cell i+1. This form keeps Theta and D Theta' continuous, also where the layers touch (A5)
  const g = new Float64Array(cells);
  for (let i = 0; i < cells - 1; i++) {
    g[i] = 1 / (h[i] / (2 * D[i]) + h[i + 1] / (2 * D[i + 1]));
  }

  const frequencies = get_frequencies(T);
  const w = frequencies.w;
  const weight = frequencies.weight;

  // first guess: one row of Theta for each frequency, and the same gap everywhere in the superconductor
  const Theta = [];
  for (let k = 0; k < w.length; k++) {
    Theta.push(new Float64Array(cells).fill(Math.atan(1.76 / w[k])));
  }
  const Delta = new Float64Array(cells);
  for (let i = 0; i < nS; i++) {
    Delta[i] = 1.76;
  }

  // ln(T) + 2 pi T sum of 1/w,  the bottom of the fraction in step 3
  let bottom = Math.log(T);
  for (let k = 0; k < w.length; k++) {
    bottom = bottom + 2 * Math.PI * T * weight[k] / w[k];
  }

  return {
    dS: dS, dN: dN, r: r, T: T,
    nS: nS, cells: cells, h: h, D: D, g: g,
    w: w, weight: weight, Theta: Theta, Delta: Delta, bottom: bottom,
    sum_sin: new Float64Array(cells),          // sum over the frequencies of sin(Theta)
    sum_sin2: new Float64Array(cells)          // sum over the frequencies of sin^2(Theta)
  };
}


// ---------------------------------------------------------------------------
// step 2 -- solve (A1) for Theta when Delta and q are known, by Newton's method, one frequency at a time
//   every Newton step is a set of equations  low * d[i-1] + mid * d[i] + up * d[i+1] = -F[i],  solved from left to right and back
function solve_theta(layers, q) {
  const cells = layers.cells;
  const h = layers.h;
  const D = layers.D;
  const g = layers.g;
  const Delta = layers.Delta;
  const cc = new Float64Array(cells);
  const dd = new Float64Array(cells);
  layers.sum_sin.fill(0);
  layers.sum_sin2.fill(0);

  for (let k = 0; k < layers.w.length; k++) {
    const w = layers.w[k];
    const Theta = layers.Theta[k];

    for (let attempt = 0; attempt < 200; attempt++) {
      // from left to right
      for (let i = 0; i < cells; i++) {
        const s = Math.sin(Theta[i]);
        const c = Math.cos(Theta[i]);
        const Dqq = D[i] * q * q;

        // slope of the last two terms of (A1). If it is negative use a safe slope, which keeps Newton away from false solutions
        let slope = 2 * w * c + Dqq * (c * c - s * s) + 2 * Delta[i] * s;
        if (slope < 0) {
          slope = 2 * w * c + Dqq * c * s / Theta[i] + 2 * Delta[i] * s;
        }

        let F = (-(2 * w + Dqq * c) * s + 2 * Delta[i] * c) * h[i];
        let mid = -slope * h[i];
        let low = 0;
        let up = 0;

        // the first term of (A1): exchange with the neighbour cells
        if (i > 0) {
          F = F - g[i - 1] * (Theta[i] - Theta[i - 1]);
          mid = mid - g[i - 1];
          low = g[i - 1];
        }
        if (i < cells - 1) {
          F = F + g[i] * (Theta[i + 1] - Theta[i]);
          mid = mid - g[i];
          up = g[i];
        }

        if (i === 0) {
          cc[i] = up / mid;
          dd[i] = -F / mid;
        } else {
          const m = mid - low * cc[i - 1];
          cc[i] = up / m;
          dd[i] = (-F - low * dd[i - 1]) / m;
        }
      }

      // and back
      let biggest = 0;
      let d = 0;
      for (let i = cells - 1; i >= 0; i--) {
        d = dd[i] - cc[i] * d;
        const step = Math.max(-0.5, Math.min(0.5, d));       // never step further than 0.5
        dd[i] = step;
        if (Math.abs(step) > biggest) {
          biggest = Math.abs(step);
        }
      }

      // the real solution lies between 0 and pi/2
      for (let i = 0; i < cells; i++) {
        Theta[i] = Math.max(0, Math.min(Math.PI / 2, Theta[i] + dd[i]));
      }
      if (biggest < 1e-10) {
        break;
      }
    }

    for (let i = 0; i < cells; i++) {
      const s = Math.sin(Theta[i]);
      layers.sum_sin[i] = layers.sum_sin[i] + layers.weight[k] * s;
      layers.sum_sin2[i] = layers.sum_sin2[i] + layers.weight[k] * s * s;
    }
  }
}


// ---------------------------------------------------------------------------
// step 3 -- find the gap Delta that agrees with (A2)
//   (A2) can be written as   Delta = 2 pi T sum sin(Theta) / ( ln T + 2 pi T sum 1/w )
//   put Delta in, solve Theta, compute the new Delta, repeat.   Mixing the last few tries (Anderson) only makes it faster.

// numbers y_j that make  f - y_0 columns[0] - y_1 columns[1] - ...  as small as possible   (Gram-Schmidt, newest column first)
function least_squares(columns, f) {
  const size = f.length;
  const Q = [];                      // the columns made perpendicular to each other
  const R = [];
  const keep = [];                   // which columns were used
  const Qf = [];
  const rest = Float64Array.from(f);
  const y = [];
  for (let j = 0; j < columns.length; j++) {
    y.push(0);
  }

  for (let j = columns.length - 1; j >= 0; j--) {
    const v = Float64Array.from(columns[j]);
    let length_before = 0;
    for (let i = 0; i < size; i++) {
      length_before = length_before + v[i] * v[i];
    }

    // take away the part that points along the earlier columns
    const R_column = [];
    for (let e = 0; e < Q.length; e++) {
      let dot = 0;
      for (let i = 0; i < size; i++) {
        dot = dot + Q[e][i] * v[i];
      }
      R_column.push(dot);
      for (let i = 0; i < size; i++) {
        v[i] = v[i] - dot * Q[e][i];
      }
    }
    let length_after = 0;
    for (let i = 0; i < size; i++) {
      length_after = length_after + v[i] * v[i];
    }
    if (length_before === 0 || !(length_after > 1e-16 * length_before)) {
      continue;                      // this column adds nothing new
    }

    const norm = Math.sqrt(length_after);
    for (let i = 0; i < size; i++) {
      v[i] = v[i] / norm;
    }
    R_column.push(norm);
    R.push(R_column);
    Q.push(v);
    keep.push(j);

    let dot = 0;
    for (let i = 0; i < size; i++) {
      dot = dot + v[i] * rest[i];
    }
    Qf.push(dot);
    for (let i = 0; i < size; i++) {
      rest[i] = rest[i] - dot * v[i];
    }
  }

  // solve R y = Qf from the last row up
  for (let row = keep.length - 1; row >= 0; row--) {
    let sum = Qf[row];
    for (let e = row + 1; e < keep.length; e++) {
      sum = sum - R[e][row] * y[keep[e]];
    }
    y[keep[row]] = sum / R[row][row];
  }
  return y;
}

function solve_gap(layers, q) {
  const nS = layers.nS;
  const factor = 2 * Math.PI * layers.T / layers.bottom;
  let tries = [];
  let errors = [];

  for (let attempt = 0; attempt < 300; attempt++) {
    solve_theta(layers, q);

    // old gap, and how far the new gap is from it
    const old = layers.Delta.slice(0, nS);
    const error = new Float64Array(nS);
    let biggest_gap = 0;
    let biggest_error = 0;
    for (let i = 0; i < nS; i++) {
      const gap = factor * layers.sum_sin[i];
      error[i] = gap - old[i];
      biggest_gap = Math.max(biggest_gap, gap);
      biggest_error = Math.max(biggest_error, Math.abs(error[i]));
    }
    if (biggest_error < 1e-8 * Math.max(biggest_gap, 1e-3)) {
      break;
    }

    // stuck for 60 tries: forget the earlier tries and start the mixing again
    if (attempt % 60 === 59) {
      tries = [];
      errors = [];
      for (let i = 0; i < nS; i++) {
        if (attempt % 120 === 59) {
          layers.Delta[i] = 1.76;
        } else {
          layers.Delta[i] = 0.5 * (old[i] + error[i] + old[i]);
        }
      }
      continue;
    }

    // keep the last six tries
    tries.push(old);
    errors.push(error);
    if (tries.length > 6) {
      tries.shift();
      errors.shift();
    }

    const best = new Float64Array(nS);
    for (let i = 0; i < nS; i++) {
      best[i] = old[i] + error[i];
    }
    if (tries.length > 1) {
      // how the gap and the error changed from one try to the next
      const dX_list = [];
      const dE_list = [];
      for (let j = 0; j < tries.length - 1; j++) {
        const dX = new Float64Array(nS);
        const dE = new Float64Array(nS);
        for (let i = 0; i < nS; i++) {
          dX[i] = tries[j + 1][i] - tries[j][i];
          dE[i] = errors[j + 1][i] - errors[j][i];
        }
        dX_list.push(dX);
        dE_list.push(dE);
      }
      const y = least_squares(dE_list, error);
      for (let j = 0; j < y.length; j++) {
        for (let i = 0; i < nS; i++) {
          best[i] = best[i] - y[j] * (dX_list[j][i] + dE_list[j][i]);
        }
      }
    }
    for (let i = 0; i < nS; i++) {
      layers.Delta[i] = Math.max(0, best[i]);
    }
  }
}


// ---------------------------------------------------------------------------
// step 4 -- the current for one q, equation (A4)
function get_J(layers, q) {
  solve_gap(layers, q);
  let total = 0;
  for (let i = 0; i < layers.cells; i++) {
    total = total + layers.sum_sin2[i] * layers.D[i] * layers.h[i];
  }
  return 2 * Math.PI * layers.T * q * total;
}


// ---------------------------------------------------------------------------
// step 5 -- the first peak of J(q): walk up until J falls, then close in on the top.   null if there is no peak
function get_first_peak(layers, q_start) {
  let q_before = 0;
  let q_now = q_start;
  let q_next = 0;
  let J_now = get_J(layers, q_now);
  let found = false;
  while (q_now < 1.6) {
    q_next = q_now * 1.2;
    const J_next = get_J(layers, q_next);
    if (J_next < J_now) {
      found = true;
      break;
    }
    q_before = q_now;
    q_now = q_next;
    J_now = J_next;
  }
  if (!found) {
    return null;
  }

  // golden section: throw away 38% of the interval each time
  const golden = (Math.sqrt(5) - 1) / 2;
  let left = q_before;
  let right = q_next;
  let q1 = right - golden * (right - left);
  let q2 = left + golden * (right - left);
  let J1 = get_J(layers, q1);
  let J2 = get_J(layers, q2);
  while (right - left > 2e-3 * q_now) {
    if (J1 > J2) {
      right = q2;
      q2 = q1;
      J2 = J1;
      q1 = right - golden * (right - left);
      J1 = get_J(layers, q1);
    } else {
      left = q1;
      q1 = q2;
      J1 = J2;
      q2 = left + golden * (right - left);
      J2 = get_J(layers, q2);
    }
  }

  // a parabola through three points around the top
  const qm = (left + right) / 2;
  const d = 0.02 * qm;
  const y1 = get_J(layers, qm - d);
  const y2 = get_J(layers, qm);
  const y3 = get_J(layers, qm + d);
  const qc = qm - 0.5 * d * (y3 - y1) / (y3 - 2 * y2 + y1);
  return { qc: qc, Jc: get_J(layers, qc) };
}


// ---------------------------------------------------------------------------
// step 6 -- a smooth curve F(X) = I/cric with X = phi_i/crip, from X = 0 to the peak at X = 1
//   (A1) to (A4) are solved at 12 well placed points and one polynomial goes through them:
//       F = X ( p0 + p1 X^2 + p2 X^4 + ... )         only odd powers of the phase, like the Likharev and 2m+1 CPRs
//   If the polynomial misses a test point by more than 1e-6, the interval is cut in two and each half gets its own polynomial.

// p[0] + p[1] s + p[2] s^2 + ...
function get_polynomial(p, s) {
  let value = p[p.length - 1];
  for (let k = p.length - 2; k >= 0; k--) {
    value = value * s + p[k];
  }
  return value;
}

// the polynomial that has the value y[k] at s[k]   (Newton's divided differences)
function polynomial_through(s, y) {
  const points = s.length;
  const c = y.slice();
  for (let j = 1; j < points; j++) {
    for (let i = points - 1; i >= j; i--) {
      c[i] = (c[i] - c[i - 1]) / (s[i] - s[i - j]);
    }
  }
  let p = [c[points - 1]];
  for (let k = points - 2; k >= 0; k--) {
    const longer = [];
    for (let i = 0; i <= p.length; i++) {
      longer.push(0);
    }
    for (let i = 0; i < p.length; i++) {
      longer[i + 1] = longer[i + 1] + p[i];
      longer[i] = longer[i] - p[i] * s[k];
    }
    longer[0] = longer[0] + c[k];
    p = longer;
  }
  return p;
}

// value of one piece at X
function get_piece_value(piece, X) {
  if (piece.first) {
    const t = X / piece.end;
    return X * get_polynomial(piece.p, t * t);
  }
  return get_polynomial(piece.p, (X - piece.middle) / piece.half);
}

// all the pieces between X = start and X = end.   get_ratio(X) solves the equations and gives J/Jc
function get_pieces(get_ratio, start, end, depth) {
  const piece = { start: start, end: end, first: start === 0, middle: (start + end) / 2, half: (end - start) / 2 };
  const s_list = [];
  const y_list = [];
  for (let k = 0; k < 12; k++) {
    const s = 0.5 - 0.5 * Math.cos(Math.PI * (k + 0.5) / 12);           // 12 points between 0 and 1
    if (piece.first) {
      const X = end * Math.sqrt(s);
      s_list.push(s);
      y_list.push(get_ratio(X) / X);
    } else {
      s_list.push(2 * s - 1);
      y_list.push(get_ratio(piece.middle + piece.half * (2 * s - 1)));
    }
  }
  piece.p = polynomial_through(s_list, y_list);

  if (depth < 6) {
    const tests = [0.31, 0.77, 0.97];
    for (let k = 0; k < tests.length; k++) {
      const X = start + (end - start) * tests[k];
      if (Math.abs(get_piece_value(piece, X) - get_ratio(X)) > 1e-6) {
        const middle = (start + end) / 2;
        const left_half = get_pieces(get_ratio, start, middle, depth + 1);
        const right_half = get_pieces(get_ratio, middle, end, depth + 1);
        return left_half.concat(right_half);
      }
    }
  }
  return [piece];
}

// F(X), its integral, its slope and its third derivative, for any X
//   0 to 1:  the polynomials
//   past 1:  a real wire has switched there. The curve is closed like Likharev, X (3 - X^2)/2, which meets the peak and is zero at sqrt(3)
function make_curve(pieces) {
  // slope of a polynomial in s, when s = (X - middle)/half
  function get_slope(p, half) {
    const slope = [];
    for (let k = 1; k < p.length; k++) {
      slope.push(p[k] * k / half);
    }
    return slope;
  }

  let integral = 0;                  // integral of F from 0 to the start of the piece
  for (let j = 0; j < pieces.length; j++) {
    const piece = pieces[j];
    piece.integral_before = integral;
    if (piece.first) {
      // p_k X^(2k+1):   integral p_k X^(2k+2)/(2k+2),   slope p_k (2k+1) X^(2k),   third derivative p_k (2k+1)(2k)(2k-1) X^(2k-2)
      const end2 = piece.end * piece.end;
      piece.p_integral = [];
      piece.p_slope = [];
      piece.p_third = [];
      for (let k = 0; k < piece.p.length; k++) {
        piece.p_integral.push(piece.p[k] / (2 * k + 2) * end2);
        piece.p_slope.push(piece.p[k] * (2 * k + 1));
        if (k > 0) {
          piece.p_third.push(piece.p[k] * (2 * k + 1) * (2 * k) * (2 * k - 1) / end2);
        }
      }
      integral = integral + get_polynomial(piece.p_integral, 1);
    } else {
      piece.p_integral = [0];
      for (let k = 0; k < piece.p.length; k++) {
        piece.p_integral.push(piece.p[k] / (k + 1) * piece.half);
      }
      piece.integral_start = get_polynomial(piece.p_integral, -1);
      piece.p_slope = get_slope(piece.p, piece.half);
      piece.p_third = get_slope(get_slope(piece.p_slope, piece.half), piece.half);
      integral = integral + get_polynomial(piece.p_integral, 1) - piece.integral_start;
    }
  }
  const integral_to_1 = integral;

  function find_piece(X) {
    for (let j = 0; j < pieces.length; j++) {
      if (X <= pieces[j].end) {
        return pieces[j];
      }
    }
    return pieces[pieces.length - 1];
  }

  const curve = {};

  curve.F = function (X) {
    const size = Math.abs(X);
    if (size > 1) {
      return 0.5 * X * (3 - X * X);
    }
    const value = get_piece_value(find_piece(size), size);
    if (X < 0) {
      return -value;
    }
    return value;
  };

  curve.integral = function (X) {
    const size = Math.abs(X);
    if (size > 1) {
      const X2 = size * size;
      return integral_to_1 - (0.75 - 0.125) + (0.75 * X2 - 0.125 * X2 * X2);
    }
    const piece = find_piece(size);
    if (piece.first) {
      const t = size / piece.end;
      return t * t * get_polynomial(piece.p_integral, t * t);
    }
    return piece.integral_before + get_polynomial(piece.p_integral, (size - piece.middle) / piece.half) - piece.integral_start;
  };

  curve.slope = function (X) {
    const size = Math.abs(X);
    if (size > 1) {
      return 1.5 - 1.5 * X * X;
    }
    const piece = find_piece(size);
    if (piece.first) {
      const t = size / piece.end;
      return get_polynomial(piece.p_slope, t * t);
    }
    return get_polynomial(piece.p_slope, (size - piece.middle) / piece.half);
  };

  curve.third = function (X) {
    const size = Math.abs(X);
    if (size > 1) {
      return -3;
    }
    const piece = find_piece(size);
    if (piece.first) {
      const t = size / piece.end;
      return get_polynomial(piece.p_third, t * t);
    }
    return get_polynomial(piece.p_third, (size - piece.middle) / piece.half);
  };
  return curve;
}


// ---------------------------------------------------------------------------
// step 7 -- the finished wire.   Solved wires are remembered, so going back to an earlier material is instant
const solved_wires = {};

function solve_coated_wire(dS, dN, r, T) {
  const key = dS + " " + dN + " " + r + " " + T;
  if (solved_wires[key]) {
    return solved_wires[key];
  }
  const out = { dS: dS, dN: dN, r: r, T: T, ok: false };
  solved_wires[key] = out;

  // the same wire without the metal
  const bare = get_first_peak(make_layers(dS, 0, 1, T), 0.3);
  if (bare === null) {
    return out;
  }
  out.qc_bare = bare.qc;
  out.Jc_bare = bare.Jc;

  // is the wire still a superconductor?   (too much metal kills the gap)
  const layers = make_layers(dS, dN, r, T);
  const J_small = get_J(layers, 1e-3);
  let gap = 0;
  for (let i = 0; i < layers.cells; i++) {
    gap = Math.max(gap, layers.Delta[i]);
  }
  if (!(gap > 0.02 && J_small > 0)) {
    return out;
  }

  let peak = bare;
  if (dN > 0) {
    peak = get_first_peak(layers, 0.012);
  }
  if (peak === null) {
    return out;
  }
  out.qc = peak.qc;
  out.Jc = peak.Jc;
  out.ratio_phi = peak.qc / bare.qc;           // the metal changes the critical phase by this factor
  out.ratio_I = peak.Jc / bare.Jc;             // and the critical current by this one

  const fresh = make_layers(dS, dN, r, T);
  function get_ratio(X) {
    return get_J(fresh, X * peak.qc) / peak.Jc;
  }
  out.pieces = get_pieces(get_ratio, 0, 1, 0);
  out.curve = make_curve(out.pieces);

  // F = k1 X + k3 X^3 + ...  near X = 0     (Likharev: 1.5 and -0.5)
  const first = out.pieces[0];
  out.k1 = first.p[0];
  out.k3 = first.p[1] / (first.end * first.end);
  out.ok = true;
  return out;
}

// how much of the nonlinearity is left when the wire has a finite length (Ginzburg-Landau estimate, both ends held by the electrodes)
function get_finite_length_factor(crip) {
  const u = Math.sqrt(1.5) * crip;
  return 1 - Math.tanh(u) / u;
}


// ---------------------------------------------------------------------------
// step 8 -- extra curves for the graphs

// the whole curve J(q)/Jc_bare, past the peak too, drawn as in Fig. 2 of the paper
function get_whole_curve(dS, dN, r, T, Jc_bare) {
  const layers = make_layers(dS, dN, r, T);
  const q_list = [0];
  const J_list = [0];
  let q = 0;
  let dead = false;                  // true when the current has died
  while (q < 1.1 - 1e-9) {
    if (q < 0.2) {
      q = q + 0.01;
    } else {
      q = q + 0.025;
    }
    let J = 0;
    if (!dead) {
      J = get_J(layers, q);
    }
    if (q > 0.3 && J < 1e-6) {
      dead = true;
    }
    q_list.push(q);
    J_list.push(J / Jc_bare);
  }
  return { q_list: q_list, J_list: J_list };
}

// where the current flows: the current at every depth, for one q
function get_depth_profile(dS, dN, r, T, q) {
  const layers = make_layers(dS, dN, r, T);
  solve_gap(layers, q);
  const depth_list = [];
  const strength_list = [];
  let depth = 0;
  let total = 0;
  let in_metal = 0;
  for (let i = 0; i < layers.cells; i++) {
    const strength = layers.sum_sin2[i] * layers.D[i];
    // include the faces of the layers, so that the jump between them is sharp
    if (i === 0 || i === layers.nS) {
      depth_list.push(depth);
      strength_list.push(strength);
    }
    depth_list.push(depth + layers.h[i] / 2);
    strength_list.push(strength);
    depth = depth + layers.h[i];
    if (i === layers.nS - 1 || i === layers.cells - 1) {
      depth_list.push(depth);
      strength_list.push(strength);
    }
    total = total + strength * layers.h[i];
    if (i >= layers.nS) {
      in_metal = in_metal + strength * layers.h[i];
    }
  }
  return { depth_list: depth_list, strength_list: strength_list, share_in_metal: in_metal / total };
}


// so that node can load this file too (tests/coated_wire_check.js)
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    make_layers: make_layers,
    get_J: get_J,
    solve_coated_wire: solve_coated_wire,
    get_whole_curve: get_whole_curve,
    get_depth_profile: get_depth_profile,
    get_finite_length_factor: get_finite_length_factor
  };
}
