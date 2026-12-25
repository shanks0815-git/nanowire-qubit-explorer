/* cpr_power_law.js -- the 2m+1 CPR of one wire

     I/I0 = q - a q^(2m+1)        with   q = phi_i / phi0        (m = 1 and a = 1 is the Likharev CPR)

     crip = critical phase of the wire
     cric = critical current of the wire, in units of I0 */
"use strict";

function power_wire(phi0, m, a) {
  const power = 2 * m + 1;
  const wire = { cpr: "power", phi0: phi0, phi_scale: phi0, m: m, a: a, dead: false };

  // the slope 1 - a (2m+1) q^(2m) is zero at q_top
  const q_top = (1 / (a * power)) ** (1 / (2 * m));
  wire.crip = phi0 * q_top;
  wire.cric = q_top - a * q_top ** power;

  // current of the wire, in units of I0
  wire.get_I_wire = function (phi_i) {
    const q = phi_i / phi0;
    return q - a * q ** power;
  };

  // potential of the wire = integral of the current from 0 to phi_i, in units of E0
  wire.get_U_wire = function (phi_i) {
    const q = phi_i / phi0;
    return phi0 * (q * q / 2 - a * q ** (power + 1) / (power + 1));
  };

  // the two parts of the current, for the table "wire by wire"
  wire.get_parts = function (phi_i) {
    const q = phi_i / phi0;
    return { q: q, linear: q, rest: -a * q ** power };
  };
  return wire;
}
