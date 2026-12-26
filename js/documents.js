/* documents.js -- the list of all derivations, in the order they were done. The last one is shown on the hybrid website

   title, file, about      what it is
   key                     the most important formulas (LaTeX)
   handwritten             pictures in the folder  hw/NAME/
   typed                   pictures in the folder  tex/NAME/ ,  the LaTeX source is  tex/NAME.tex.txt

   To add a derivation: put its pictures in the two folders and add a block here. */
"use strict";

const documents = {
  n3_sym: {
    group: "Three nanowires",
    title: "3-Nanowire Qubit Hamiltonian (symmetric, x₂ = 0)",
    file: "3 Nanowire Qubit Hamiltonian 6.pdf",
    about: "Geometry, Meissner phases, characteristic phase, Likharev CPR summed over three equally spaced wires, Hamiltonian.",
    key: "Wires at \\(x=-\\tfrac12,0,\\tfrac12\\): \\(\\varphi_1=\\varphi-\\pi b,\\ \\varphi_2=\\varphi,\\ \\varphi_3=\\varphi+\\pi b\\)\\[A=\\frac{3\\varphi_0^2-6\\pi^2b^2}{\\varphi_0^3},\\qquad D=\\frac{3}{\\varphi_0^3},\\qquad R=0\\]\\[\\hat H=-4E_C\\,\\partial_\\varphi^2+\\frac{\\hbar I_0}{2e}\\Big(\\tfrac12A\\varphi^2-\\tfrac14D\\varphi^4-R\\varphi\\Big)\\]",
    handwritten: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg", "p-5.jpg", "p-6.jpg"],
    typed: ["p-1.jpg", "p-2.jpg", "p-3.jpg"]
  },
  n3_asym: {
    group: "Three nanowires",
    title: "3-Nanowire Hamiltonian, asymmetric (x₂ ≠ 0)",
    file: "3 Nanowire Qubit Hamiltonian Asymmetrical 5.pdf",
    about: "Middle wire moved off centre, breaking parity; a new tilt term R(x₂) appears.",
    key: "\\[A=\\frac{3\\varphi_0^2-8\\pi^2b^2x_2^2-6\\pi^2b^2}{\\varphi_0^3},\\qquad D=\\frac{3}{\\varphi_0^3},\\qquad R=\\frac{4\\pi^3b^3x_2\\,(4x_2^2-9)}{9\\varphi_0^3}\\]\\[\\hat H=-4E_C\\,\\partial_\\varphi^2+\\frac{\\hbar I_0}{2e}\\Big(\\tfrac12A\\varphi^2-\\tfrac14D\\varphi^4-R\\varphi\\Big)\\]",
    handwritten: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg", "p-5.jpg", "p-6.jpg", "p-7.jpg", "p-8.jpg"],
    typed: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg"]
  },
  n3_sym_pl: {
    group: "Three nanowires",
    title: "New Hamiltonian using the realistic 2m+1 CPR (3 wires, symmetric)",
    file: "New Hamiltonian Using The NEW CPR.pdf",
    about: "Replaces the Likharev cubic by the power-law CPR I/I₀ = φ/φ₀ − a(φ/φ₀)^{2m+1}, binomial expansion for three symmetric wires.",
    key: "\\[\\frac{I}{I_0}=\\sum_{i=1}^{3}\\Big[\\frac{\\varphi_i}{\\varphi_0}-a\\Big(\\frac{\\varphi_i}{\\varphi_0}\\Big)^{2m+1}\\Big],\\qquad \\varphi_{1,3}=\\varphi\\mp\\pi b,\\ \\varphi_2=\\varphi\\]",
    handwritten: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg", "p-5.jpg"],
    typed: ["p-1.jpg", "p-2.jpg", "p-3.jpg"]
  },
  n3_asym_pl: {
    group: "Three nanowires",
    title: "New Hamiltonian for the asymmetric case (2m+1 CPR, 3 wires)",
    file: "New Hamiltonian For Asymmetrical Case.pdf",
    about: "2m+1 CPR with the middle wire at x₂ ≠ 0; power sums of the three phase offsets via Newton’s identities.",
    key: "\\[\\frac{I}{I_0}=\\sum_{i=1}^{3}\\Big[\\frac{\\varphi+z_i}{\\varphi_0}-a\\Big(\\frac{\\varphi+z_i}{\\varphi_0}\\Big)^{2m+1}\\Big],\\qquad M_k=\\sum_i z_i^k,\\ \\ M_k=-e_2M_{k-2}+e_3M_{k-3}\\]",
    handwritten: ["p-01.jpg", "p-02.jpg", "p-03.jpg", "p-04.jpg", "p-05.jpg", "p-06.jpg", "p-07.jpg", "p-08.jpg", "p-09.jpg", "p-10.jpg", "p-11.jpg"],
    typed: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg"]
  },
  n3_sym_vort: {
    group: "Three nanowires",
    title: "Vortices: 3 nanowires, symmetric",
    file: "Vortices 3 Nanowire Symmetrical.pdf",
    about: "One vorticity per loop (n₁₂, n₂₃) in the symmetric three-wire device, Likharev CPR.",
    key: "\\[A=\\frac{3\\varphi_0^2-6\\pi^2b^2+12\\pi^2b(n_{12}+n_{23})-8\\pi^2(n_{12}^2+n_{12}n_{23}+n_{23}^2)}{\\varphi_0^3},\\quad D=\\frac{3}{\\varphi_0^3}\\]\\[R=\\frac{2\\pi^3}{\\varphi_0^3}(n_{12}-n_{23})\\Big[b^2-2b(n_{12}+n_{23})+\\tfrac49(2n_{12}^2+5n_{12}n_{23}+2n_{23}^2)\\Big]\\]\\[\\hat H=-4E_C\\,\\partial_\\varphi^2+\\frac{\\hbar I_0}{2e}\\Big(\\tfrac12A\\varphi^2-\\tfrac14D\\varphi^4-R\\varphi\\Big)\\]",
    handwritten: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg", "p-5.jpg", "p-6.jpg"],
    typed: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg"]
  },
  n3_asym_vort: {
    group: "Three nanowires",
    title: "Vortices: 3 nanowires, asymmetric",
    file: "Vortices 3 Nanowire Asymmetrical 3.pdf",
    about: "Vortices plus a displaced middle wire x₂; tilt R factorises into three linear factors.",
    key: "\\[R=\\frac{2\\pi^3}{9\\varphi_0^3}(2bx_2-n_{12}+n_{23})(2bx_2-3b+2n_{12}+4n_{23})(2bx_2+3b-4n_{12}-2n_{23})\\]\\[A=\\frac{3\\varphi_0^2-3\\pi^2\\big(2b^2+\\frac83b^2x_2^2-4b(n_{12}+n_{23})-\\frac83bx_2(n_{12}-n_{23})+\\frac83(n_{12}^2+n_{12}n_{23}+n_{23}^2)\\big)}{\\varphi_0^3},\\quad D=\\frac{3}{\\varphi_0^3}\\]\\[\\hat H=-4E_C\\,\\partial_\\varphi^2+\\frac{\\hbar I_0}{2e}\\Big(\\tfrac12A\\varphi^2-\\tfrac14D\\varphi^4-R\\varphi\\Big)\\]",
    handwritten: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg", "p-5.jpg", "p-6.jpg", "p-7.jpg", "p-8.jpg"],
    typed: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg"]
  },
  nN_sym: {
    group: "N nanowires",
    title: "Generalizing to N nanowires (symmetric)",
    file: "N Nanowire.pdf",
    about: "Uniform spacing d = 1/(N−1); φ₁ = φ − πb for every N; Σxᵢ² = N(N+1)/(12(N−1)).",
    key: "\\[x_i=\\frac{2i-N-1}{2(N-1)},\\qquad \\varphi_i=\\varphi+2\\pi b\\,x_i,\\qquad \\sum_i x_i^2=\\frac{N(N+1)}{12(N-1)}\\]\\[A=\\frac{N}{\\varphi_0^3}\\Big[\\varphi_0^2-\\frac{(N+1)\\pi^2b^2}{N-1}\\Big],\\qquad D=\\frac{N}{\\varphi_0^3},\\qquad R=0\\]\\[\\hat H=-4E_C\\,\\partial_\\varphi^2+\\frac{\\hbar I_0}{2e}\\Big(\\tfrac12A\\varphi^2-\\tfrac14D\\varphi^4-R\\varphi\\Big)\\]",
    handwritten: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg", "p-5.jpg", "p-6.jpg", "p-7.jpg", "p-8.jpg"],
    typed: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg"]
  },
  nN_asym: {
    group: "N nanowires",
    title: "N nanowires, asymmetric",
    file: "N Nanowire Asymmetrical.pdf",
    about: "Arbitrary interior positions, carried as explicit sums Σxᵢ, Σxᵢ², Σxᵢ³.",
    key: "\\[\\varphi_i=\\varphi+2\\pi b\\Big(x_i-\\frac1N\\sum_k x_k\\Big)\\]\\[A=\\frac{1}{\\varphi_0^3}\\Big\\{N\\varphi_0^2-12\\pi^2b^2\\Big[\\sum_i x_i^2-\\frac1N\\Big(\\sum_k x_k\\Big)^2\\Big]\\Big\\},\\quad D=\\frac{N}{\\varphi_0^3}\\]\\[R=\\frac{8\\pi^3b^3}{\\varphi_0^3}\\Big[\\sum_i x_i^3-\\frac3N\\Big(\\sum_k x_k\\Big)\\Big(\\sum_i x_i^2\\Big)+\\frac{2}{N^2}\\Big(\\sum_k x_k\\Big)^3\\Big]\\]\\[\\hat H=-4E_C\\,\\partial_\\varphi^2+\\frac{\\hbar I_0}{2e}\\Big(\\tfrac12A\\varphi^2-\\tfrac14D\\varphi^4-R\\varphi\\Big)\\]",
    handwritten: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg", "p-5.jpg", "p-6.jpg", "p-7.jpg", "p-8.jpg"],
    typed: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg"]
  },
  nN_asym_pl: {
    group: "N nanowires",
    title: "N nanowires, asymmetric, 2m+1 CPR",
    file: "N Nanowire Asymmetrical New CPR 3.pdf",
    about: "General positions with the power-law CPR; binomial expansion of (φ + aᵢ)^{2m+1} summed over the wires.",
    key: "\\[\\frac{I}{I_0}=\\sum_{i=1}^{N}\\Big[\\frac{\\varphi+a_i}{\\varphi_0}-a\\Big(\\frac{\\varphi+a_i}{\\varphi_0}\\Big)^{2m+1}\\Big],\\qquad a_i=2\\pi b\\Big(x_i-\\frac1N\\sum_kx_k\\Big)\\]",
    handwritten: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg", "p-5.jpg"],
    typed: ["p-1.jpg", "p-2.jpg", "p-3.jpg"]
  },
  nN_sym_vort: {
    group: "N nanowires",
    title: "N nanowires with vortices, symmetric",
    file: "N Nanowire Symmetrical Vortices.pdf",
    about: "Uniform spacing with one vorticity nⱼ per loop; A, D, R as explicit sums over the loops.",
    key: "\\[A=\\frac{1}{\\varphi_0^3}\\Big[N\\varphi_0^2-\\frac{\\pi^2N(N+1)b^2}{N-1}+\\frac{12\\pi^2b}{N-1}\\sum_j j(N-j)n_j-\\frac{12\\pi^2}{N}\\sum_{j,k}\\min(j,k)\\big(N-\\max(j,k)\\big)n_jn_k\\Big]\\]\\[D=\\frac{N}{\\varphi_0^3},\\qquad R=\\frac{1}{\\varphi_0^3}\\sum_i z_i^3,\\quad z_i=2\\pi(bx_i+T_i)\\]\\[\\hat H=-4E_C\\,\\partial_\\varphi^2+\\frac{\\hbar I_0}{2e}\\Big(\\tfrac12A\\varphi^2-\\tfrac14D\\varphi^4-R\\varphi\\Big)\\]",
    handwritten: ["p-01.jpg", "p-02.jpg", "p-03.jpg", "p-04.jpg", "p-05.jpg", "p-06.jpg", "p-07.jpg", "p-08.jpg", "p-09.jpg", "p-10.jpg", "p-11.jpg", "p-12.jpg", "p-13.jpg", "p-14.jpg", "p-15.jpg"],
    typed: ["p-1.jpg", "p-2.jpg", "p-3.jpg", "p-4.jpg", "p-5.jpg", "p-6.jpg"]
  },
  nN_asym_vort: {
    group: "N nanowires",
    title: "N nanowires with vortices, asymmetric",
    file: "N Nanowire Asymmetrical Vortices 2.pdf",
    about: "Fully general positions and vortex numbers; the ten term-by-term sums of the cubic expansion.",
    key: "\\[\\varphi_i=\\varphi+a_i+c_i,\\quad a_i=2\\pi b\\Big(x_i-\\frac1N\\sum_kx_k\\Big),\\quad c_i=2\\pi\\Big(\\frac1N\\sum_{p=1}^{N-1}(N-p)n_p-\\sum_{j=1}^{i-1}n_j\\Big)\\]\\[A=\\frac{N\\varphi_0^2-3\\sum_i(a_i+c_i)^2}{\\varphi_0^3},\\qquad D=\\frac{N}{\\varphi_0^3},\\qquad R=\\frac{\\sum_i(a_i+c_i)^3}{\\varphi_0^3}\\]\\[\\hat H=-4E_C\\,\\partial_\\varphi^2+\\frac{\\hbar I_0}{2e}\\Big(\\tfrac12A\\varphi^2-\\tfrac14D\\varphi^4-R\\varphi\\Big)\\]",
    handwritten: ["p-01.jpg", "p-02.jpg", "p-03.jpg", "p-04.jpg", "p-05.jpg", "p-06.jpg", "p-07.jpg", "p-08.jpg", "p-09.jpg", "p-10.jpg", "p-11.jpg"],
    typed: ["p-01.jpg", "p-02.jpg", "p-03.jpg", "p-04.jpg", "p-05.jpg", "p-06.jpg", "p-07.jpg", "p-08.jpg", "p-09.jpg", "p-10.jpg", "p-11.jpg", "p-12.jpg", "p-13.jpg", "p-14.jpg", "p-15.jpg", "p-16.jpg", "p-17.jpg", "p-18.jpg", "p-19.jpg", "p-20.jpg", "p-21.jpg", "p-22.jpg", "p-23.jpg", "p-24.jpg", "p-25.jpg"]
  },
  cw_cpr: {
    group: "Hybrid nanowire",
    title: "Hybrid nanowire: the CPR from the two materials",
    file: "cw_cpr.tex",
    about: "Superconductor with a normal metal layer: from the Usadel equations to the CPR, then into the N-wire Hamiltonian. All steps, figures, assumptions and checks.",
    key: "Phase per length \\(q=\\Phi/L\\), then solve for \\(\\Theta(y)\\) and \\(\\Delta\\), and add up the current: \\[J(q)=\\frac{2\\pi k_BT}{e}\\,q\\int_0^{d_S+d_N}\\frac{1}{\\rho(y)}\\sum_{n\\ge0}\\sin^2\\Theta_n(y)\\,dy\\] \\[\\Phi_c=\\frac{\\varphi_0}{\\sqrt3}\\,\\frac{q_c}{q_{c,S}},\\qquad I_c=\\frac{2I_0}{3\\sqrt3}\\,\\frac{J_c}{J_{c,S}},\\qquad \\frac{I}{I_0}=\\sum_{i=1}^{N}\\frac{I_c}{I_0}\\,F\\Big(\\frac{\\varphi+a_i+c_i}{\\Phi_c}\\Big)\\]",
    handwritten: [],
    typed: ["p-01.jpg", "p-02.jpg", "p-03.jpg", "p-04.jpg", "p-05.jpg", "p-06.jpg", "p-07.jpg", "p-08.jpg", "p-09.jpg", "p-10.jpg", "p-11.jpg"]
  }
};
