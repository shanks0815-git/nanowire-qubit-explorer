/* Coated wire: the current-phase relation (CPR) of a superconducting wire with a normal metal layer on top.

   Theory: D. Yu. Vodolazov et al., arXiv:1803.01169, Appendix A (Usadel equations).
     (A1)  D Theta'' - (2w + D q^2 cos Theta) sin Theta + 2 Delta cos Theta = 0     for every frequency w = pi T (2n+1)
     (A2)  Delta ln(T) + 2 pi T Sum_n (Delta/w - sin Theta) = 0                      in the superconductor, Delta = 0 in the metal
     (A4)  J(q) = 2 pi T q Integral dx (1/rho) Sum_n sin^2 Theta                     the CPR, with phase phi = q L
     (A5)  D Theta' is continuous where the two layers touch, Theta' = 0 at the two outer faces

   Units: length in xi_c = sqrt(hbar D_S / k_B T_c0), temperature and energy in k_B T_c0, D_S = 1, D_N = rho_S/rho_N.
   Theta(x, w) is the pair angle: sin Theta = 0 is a normal metal, sin Theta = 1 is a full superconductor.

   Nothing here touches the page, so the same file runs in the browser and in node (see tests/). */
(function(root){
'use strict';
const pi=Math.PI;

// ---------------------------------------------------------------- frequencies
// The paper sums n = 0..100 at T = 0.2, so up to w = 201*0.2*pi. The same highest frequency is kept at every temperature.
const W_MAX=201*0.2*pi, N_EXACT=14, N_GAUSS=16;
function gaussLegendre(n){            // nodes and weights on [-1, 1]
  const x=[], w=[];
  for(let i=0;i<n;i++){
    let z=Math.cos(pi*(i+0.75)/(n+0.5)), dp=1;
    for(let it=0;it<100;it++){
      let p0=1, p1=z; for(let k=2;k<=n;k++){ const p2=((2*k-1)*z*p1-(k-1)*p0)/k; p0=p1; p1=p2; }
      dp=n*(z*p1-p0)/(z*z-1); const dz=p1/dp; z-=dz; if(Math.abs(dz)<1e-15) break;
    }
    x.push(z); w.push(2/((1-z*z)*dp*dp));
  }
  return {x,w};
}
const GL=gaussLegendre(N_GAUSS);
// Sum_{n=0}^{nmax} f(w_n) = Sum_j weight_j f(w_j): the first terms one by one, the smooth rest as an integral over ln(n)
function frequencies(T){
  const nmax=Math.max(N_EXACT, Math.ceil((W_MAX/(pi*T)-1)/2)), w=[], c=[];
  for(let n=0;n<N_EXACT;n++){ w.push(pi*T*(2*n+1)); c.push(1); }
  const lo=Math.log(N_EXACT), hi=Math.log(nmax+1);           // n + 1/2 runs from N_EXACT to nmax + 1
  if(hi>lo+1e-12) for(let j=0;j<N_GAUSS;j++){ const s=Math.exp((lo+hi)/2+(hi-lo)/2*GL.x[j]); w.push(2*pi*T*s); c.push(GL.w[j]*(hi-lo)/2*s); }
  return {w,c};
}

// ---------------------------------------------------------------- one sample: layers, grid, solution
class Sample{
  // dS, dN: layer thicknesses in xi_c; r = rho_S/rho_N; T in T_c0; dx: grid step (optional)
  constructor({dS,dN,r,T,dx}){
    dx=dx||Math.max(0.05,(dS+dN)/100);                    // grid step
    this.T=T; this.dS=dS; this.dN=dN; this.r=r;
    const bare=!(dN>0);
    const nS=bare?1:Math.max(8,Math.round(dS/dx)), nN=bare?0:Math.max(6,Math.round(dN/dx)), n=nS+nN;   // a bare wire is uniform: one cell
    this.nS=nS; this.n=n;
    this.h=new Float64Array(n); this.D=new Float64Array(n);
    for(let i=0;i<n;i++){ this.h[i]=i<nS?dS/nS:dN/nN; this.D[i]=i<nS?1:r; }
    this.g=new Float64Array(n);                            // coupling between cell i and i+1; this form keeps D Theta' continuous (A5)
    for(let i=0;i<n-1;i++) this.g[i]=1/(this.h[i]/(2*this.D[i])+this.h[i+1]/(2*this.D[i+1]));
    const f=frequencies(T); this.w=f.w; this.c=f.c;
    this.th=this.w.map(w=>new Float64Array(n).fill(Math.atan(1.76/w)));
    this.Del=new Float64Array(n); for(let i=0;i<nS;i++) this.Del[i]=1.76;
    this.A=Math.log(T); for(let j=0;j<this.w.length;j++) this.A+=2*pi*T*this.c[j]/this.w[j];
    this.cp=new Float64Array(n); this.dp=new Float64Array(n);
    this.S2=new Float64Array(n); this.S1=new Float64Array(n);
  }
  // (A1) for the present gap Delta: Newton steps, each one a tridiagonal solve, one frequency at a time
  usadel(q){
    const {n,h,D,g,Del,cp,dp}=this; this.S1.fill(0); this.S2.fill(0);
    for(let j=0;j<this.w.length;j++){
      const w=this.w[j], th=this.th[j];
      for(let it=0;it<200;it++){
        let big=0;
        for(let i=0;i<n;i++){
          const s=Math.sin(th[i]), c=Math.cos(th[i]), dq=D[i]*q*q;
          let slope=2*w*c+dq*(c*c-s*s)+2*Del[i]*s;                                          // Newton slope
          if(slope<0) slope=2*w*c+dq*c*s/th[i]+2*Del[i]*s;                                  // too steep to trust: a safe slope that cannot run to a false solution
          let F=(-(2*w+dq*c)*s+2*Del[i]*c)*h[i], b=-slope*h[i], a=0, u=0;
          if(i>0){ F-=g[i-1]*(th[i]-th[i-1]); b-=g[i-1]; a=g[i-1]; }
          if(i<n-1){ F+=g[i]*(th[i+1]-th[i]); b-=g[i]; u=g[i]; }
          const m=i>0?b-a*cp[i-1]:b; cp[i]=u/m; dp[i]=(-F-(i>0?a*dp[i-1]:0))/m;
        }
        let d=0;
        for(let i=n-1;i>=0;i--){ d=dp[i]-cp[i]*d; const e=d>0.5?0.5:(d<-0.5?-0.5:d); dp[i]=e; if(Math.abs(e)>big) big=Math.abs(e); }
        for(let i=0;i<n;i++){ const v=th[i]+dp[i]; th[i]=v<0?0:(v>pi/2?pi/2:v); }               // the physical solution lies between 0 and pi/2
        if(big<1e-10) break;
      }
      for(let i=0;i<n;i++){ const s=Math.sin(th[i]); this.S1[i]+=this.c[j]*s; this.S2[i]+=this.c[j]*s*s; }
    }
  }
  // (A1) and (A2) together: repeat until Delta(x) reproduces itself (Anderson mixing of the last five steps)
  solve(q, tol=1e-8, itmax=300){
    const nS=this.nS, k=2*pi*this.T/this.A, hist=[]; let it=0, res=1;
    for(;it<itmax;it++){
      this.usadel(q);
      const x=this.Del.slice(0,nS), f=new Float64Array(nS); let mx=0; res=0;
      for(let i=0;i<nS;i++){ const nw=k*this.S1[i]; f[i]=nw-x[i]; mx=Math.max(mx,nw); res=Math.max(res,Math.abs(f[i])); }
      if(res<tol*Math.max(mx,1e-3)) break;
      if(it%60===59){ hist.length=0; for(let i=0;i<nS;i++) this.Del[i]=it%120===59?1.76:0.5*(x[i]+f[i]+x[i]); continue; }   // stuck: start the mixing again
      hist.push({x,f}); if(hist.length>6) hist.shift();
      const m=hist.length-1, up=new Float64Array(nS); for(let i=0;i<nS;i++) up[i]=x[i]+f[i];
      if(m>0){
        const dF=[], dX=[]; for(let j=0;j<m;j++){ const a=new Float64Array(nS), b=new Float64Array(nS); for(let i=0;i<nS;i++){ a[i]=hist[j+1].f[i]-hist[j].f[i]; b[i]=hist[j+1].x[i]-hist[j].x[i]; } dF.push(a); dX.push(b); }
        const y=leastSquares(dF,f); for(let j=0;j<m;j++) for(let i=0;i<nS;i++) up[i]-=y[j]*(dX[j][i]+dF[j][i]);
      }
      for(let i=0;i<nS;i++) this.Del[i]=Math.max(0,up[i]);
    }
    this.its=it; this.res=res;
    return this;
  }
  // (A4), in units where the bare superconductor has rho = 1
  J(q){ this.solve(q); let s=0; for(let i=0;i<this.n;i++) s+=this.S2[i]*this.D[i]*this.h[i]; return 2*pi*this.T*q*s; }
}
// smallest |f - Sum_j y_j F_j|, by modified Gram-Schmidt; directions that add nothing new are dropped
function leastSquares(F, f){
  const m=F.length, Q=[], R=[], keep=[], b=Float64Array.from(f), y=new Array(m).fill(0), qb=[];
  for(let j=m-1;j>=0;j--){                                  // newest step first
    const v=Float64Array.from(F[j]); let n0=0; for(const t of v) n0+=t*t;
    const rj=[]; for(const e of Q){ let d=0; for(let i=0;i<v.length;i++) d+=e[i]*v[i]; rj.push(d); for(let i=0;i<v.length;i++) v[i]-=d*e[i]; }
    let nn=0; for(const t of v) nn+=t*t;
    if(!(nn>1e-16*n0)||n0===0) continue;
    nn=Math.sqrt(nn); for(let i=0;i<v.length;i++) v[i]/=nn;
    rj.push(nn); R.push(rj); Q.push(v); keep.push(j);
    let d=0; for(let i=0;i<v.length;i++) d+=v[i]*b[i]; qb.push(d); for(let i=0;i<v.length;i++) b[i]-=d*v[i];
  }
  for(let c=keep.length-1;c>=0;c--){ let s=qb[c]; for(let e=c+1;e<keep.length;e++) s-=R[e][c]*y[keep[e]]; y[keep[c]]=s/R[c][c]; }
  return y;
}

// ---------------------------------------------------------------- first peak of J(q)
function firstPeak(smp, qa){
  let q0=0, J0=0, q1=qa, J1=smp.J(qa), q2=0, J2=0, found=false;
  while(q1<1.6){ q2=q1*1.2; J2=smp.J(q2); if(J2<J1){ found=true; break; } q0=q1; J0=J1; q1=q2; J1=J2; }
  if(!found) return null;
  // golden section on [q0, q2]
  const G=(Math.sqrt(5)-1)/2; let a=q0, b=q2, c=b-G*(b-a), d=a+G*(b-a), fc=smp.J(c), fd=smp.J(d);
  while((b-a)>2e-3*q1){ if(fc>fd){ b=d; d=c; fd=fc; c=b-G*(b-a); fc=smp.J(c); } else { a=c; c=d; fc=fd; d=a+G*(b-a); fd=smp.J(d); } }
  // parabola through three points around it, wide enough that rounding does not matter
  const qm=(a+b)/2, e=0.02*qm, f0=smp.J(qm-e), f1=smp.J(qm), f2=smp.J(qm+e), qc=qm-0.5*e*(f2-f0)/(f2-2*f1+f0);
  return {qc, Jc:smp.J(qc)};
}

// ---------------------------------------------------------------- the CPR as a smooth curve
// F(x) = I/I_c with x = phi/phi_c, from 0 to the peak at x = 1. The equations are solved at a few well placed phases (Chebyshev points) and
// a polynomial is put through them. From x = 0 it is x (p0 + p1 x^2 + p2 x^4 + ...): only odd powers of phi, like the Likharev and 2m+1 CPRs.
// If the polynomial misses a computed test point by more than TOL, the interval is cut in two and each half gets its own.
const NODES=12, TOL=1e-6;
function polyThrough(s, g){             // coefficients of the polynomial with value g[k] at s[k]
  const n=s.length, c=g.slice(); for(let j=1;j<n;j++) for(let i=n-1;i>=j;i--) c[i]=(c[i]-c[i-1])/(s[i]-s[i-j]);   // Newton's divided differences
  let p=[c[n-1]]; for(let k=n-2;k>=0;k--){ const q=new Array(p.length+1).fill(0); for(let i=0;i<p.length;i++){ q[i+1]+=p[i]; q[i]-=p[i]*s[k]; } q[0]+=c[k]; p=q; }
  return p;
}
const horner=(p,s)=>{ let v=p[p.length-1]; for(let k=p.length-2;k>=0;k--) v=v*s+p[k]; return v; };
function segments(f, a, b, depth){
  const s=[], g=[]; let odd=(a===0), p, val;
  for(let k=0;k<NODES;k++) s.push(0.5-0.5*Math.cos(pi*(k+0.5)/NODES));                // 0..1
  if(odd){ for(const t of s){ const x=b*Math.sqrt(t); g.push(f(x)/x); } p=polyThrough(s,g); val=(x)=>x*horner(p,(x/b)*(x/b)); }
  else   { const c=(a+b)/2, h=(b-a)/2, u=s.map(t=>2*t-1); for(const t of u) g.push(f(c+h*t)); p=polyThrough(u,g); val=(x)=>horner(p,(x-c)/h); }
  if(depth<6) for(const t of [0.31,0.77,0.97]){ const x=a+(b-a)*t; if(Math.abs(val(x)-f(x))>TOL){ const m=(a+b)/2; return segments(f,a,m,depth+1).concat(segments(f,m,b,depth+1)); } }
  return [{a,b,odd,p}];
}

// ---------------------------------------------------------------- everything the page needs for one coated wire
const cache=new Map();
function coatedWire({dS,dN,r,T}){
  const key=[dS,dN,r,T].join('|'); if(cache.has(key)) return cache.get(key);
  const bare=firstPeak(new Sample({dS,dN:0,r:1,T}),0.3);                           // the same wire without the metal
  const out={dS,dN,r,T,ok:false};
  if(bare){
    out.qcS=bare.qc; out.JcS=bare.Jc;
    const smp=new Sample({dS,dN,r,T}), Jt=smp.J(1e-3);
    let gap=0; for(const d of smp.Del) gap=Math.max(gap,d);
    if(gap>0.02 && Jt>0){                                                          // otherwise the metal has removed the superconductivity at this T
      out.gap0=gap;
      const pk=dN>0?firstPeak(smp,0.012):{qc:bare.qc,Jc:bare.Jc};
      if(pk){
        const s2=new Sample({dS,dN,r,T});
        out.qc=pk.qc; out.Jc=pk.Jc; out.seg=segments(x=>s2.J(x*pk.qc)/pk.Jc,0,1,0); out.ok=true;
        out.ratioPhi=pk.qc/bare.qc; out.ratioI=pk.Jc/bare.Jc;
        const g0=out.seg[0]; out.k1=g0.p[0]; out.k3=g0.p[1]/(g0.b*g0.b);              // F = k1 x + k3 x^3 + ... near x = 0 (Likharev: 1.5 and -0.5)
        out.shape=1/out.k1;                                                        // I_c/(starting slope x phi_c), 2/3 for Likharev
      }
    }
  }
  if(cache.size>60) cache.delete(cache.keys().next().value);
  cache.set(key,out); return out;
}
// the whole curve J(q)/J_c(bare), past the peak too, drawn as in Fig. 2 of the paper
function wholeCurve({dS,dN,r,T,JcS}, qmax=1.1){
  const s=new Sample({dS,dN,r,T}), q=[0], y=[0]; let v=0, dead=false;
  while(v<qmax-1e-9){ v+=v<0.2?0.01:0.025; const J=dead?0:s.J(v); if(!dead && v>0.3 && J<1e-6) dead=true; q.push(v); y.push(J/JcS); }
  return {q,y};
}
// strength of the superconductivity across the wire at phase gradient q: J per thickness (where the current flows) and the pair angle at the lowest frequency
function profile({dS,dN,r,T}, q){
  const s=new Sample({dS,dN,r,T}); s.solve(q); const x=[], cur=[], pair=[]; let at=0, tot=0, inN=0;
  for(let i=0;i<s.n;i++){
    const c=s.S2[i]*s.D[i], z=Math.sin(s.th[0][i]), put=(v)=>{ x.push(v); cur.push(c); pair.push(z); };
    if(i===0||i===s.nS) put(at); put(at+s.h[i]/2); at+=s.h[i]; if(i===s.nS-1||i===s.n-1) put(at);      // include the faces, so the jump between the layers is sharp
    tot+=c*s.h[i]; if(i>=s.nS) inN+=c*s.h[i];
  }
  return {x,cur,pair,shareN:inN/tot};
}

// ---------------------------------------------------------------- F(x) = I/I_c and its integral, for any phase
// 0..1: the computed series. Past the peak a real wire no longer sits in this state (it switches), so the page closes the curve the way
// the Likharev formula does, x(3 - x^2)/2, which meets the computed part at the peak and reaches zero at x = sqrt(3).
function makeF(seg){
  // for each piece: the function, its integral and its first and third derivative, all as polynomials
  const pc=[]; let U=0;
  for(const g of seg){
    const n=g.p.length, o={a:g.a,b:g.b,odd:g.odd,p:g.p,U0:U};
    if(g.odd){ o.ip=g.p.map((v,k)=>v/(2*k+2)*g.b*g.b); o.d1=g.p.map((v,k)=>v*(2*k+1)); o.d3=g.p.slice(1).map((v,j)=>{ const k=j+1; return v*(2*k+1)*(2*k)*(2*k-1)/(g.b*g.b); }); U+=horner(o.ip,1); }
    else { o.c=(g.a+g.b)/2; o.h=(g.b-g.a)/2; o.ip=[0].concat(g.p.map((v,k)=>v/(k+1)*o.h)); o.i0=horner(o.ip,-1); U+=horner(o.ip,1)-o.i0;
      const dif=(p)=>p.slice(1).map((v,k)=>v*(k+1)/o.h); o.d1=dif(g.p); o.d3=dif(dif(o.d1)); }
    pc.push(o);
  }
  const at=(x)=>{ for(const o of pc) if(x<=o.b) return o; return pc[pc.length-1]; };
  const tail=(s)=>0.75*s-0.125*s*s, U1=U-tail(1);
  const F=(x)=>{ const y=Math.abs(x), sg=x<0?-1:1; if(y>1) return 0.5*x*(3-x*x); const o=at(y); if(o.odd){ const t=y/o.b; return x*horner(o.p,t*t); } return sg*horner(o.p,(y-o.c)/o.h); };
  const G=(x)=>{ const y=Math.abs(x); if(y>1) return U1+tail(y*y); const o=at(y); if(o.odd){ const t=y/o.b; return t*t*horner(o.ip,t*t); } return o.U0+horner(o.ip,(y-o.c)/o.h)-o.i0; };   // integral of F from 0 to x
  const dF=(x)=>{ const y=Math.abs(x); if(y>1) return 1.5-1.5*x*x; const o=at(y); if(o.odd){ const t=y/o.b; return horner(o.d1,t*t); } return horner(o.d1,(y-o.c)/o.h); };
  const d3F=(x)=>{ const y=Math.abs(x); if(y>1) return -3; const o=at(y); if(o.odd){ const t=y/o.b; return horner(o.d3,t*t); } return horner(o.d3,(y-o.c)/o.h); };
  return {F,G,dF,d3F};
}
// how much of the wire's nonlinearity is left when the wire has a finite length (Ginzburg-Landau estimate, both ends held by the electrodes)
function finiteLength(phic){ const u=Math.sqrt(1.5)*phic; return 1-Math.tanh(u)/u; }

const api={coatedWire,wholeCurve,profile,makeF,finiteLength,Sample,firstPeak,frequencies};
if(typeof module!=='undefined'&&module.exports) module.exports=api; else root.CoatedWire=api;
})(typeof window!=='undefined'?window:globalThis);
