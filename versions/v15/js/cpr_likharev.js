/* cpr_likharev.js -- the Likharev cubic CPR of one wire

     I/I0 = q - q^3        with   q = phi_i / phi0

     crip = critical phase of the wire
     cric = critical current of the wire, in units of I0 */
"use strict";

function likharev_wire(phi0) {
  const wire = { cpr: "likharev", phi0: phi0, phi_scale: phi0, dead: false };

  // the slope 1 - 3 q^2 is zero at q = 1/sqrt(3)
  wire.crip = phi0 / Math.sqrt(3);
  wire.cric = 2 / (3 * Math.sqrt(3));

  // current of the wire, in units of I0
  wire.get_I_wire = function (phi_i) {
    const q = phi_i / phi0;
    return q - q ** 3;
  };

  // potential of the wire = integral of the current from 0 to phi_i, in units of E0
  wire.get_U_wire = function (phi_i) {
    const q = phi_i / phi0;
    return phi0 * (q ** 2 / 2 - q ** 4 / 4);
  };

  // the two parts of the current, for the table "wire by wire"
  wire.get_parts = function (phi_i) {
    const q = phi_i / phi0;
    return { q: q, linear: q, rest: -(q ** 3) };
  };
  return wire;
}
