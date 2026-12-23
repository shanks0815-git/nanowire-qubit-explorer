/* Checks js/coated_wire.js without a browser:   node tests/coated_wire_check.js
   1  against three wires solved separately by code/Coated_Wire_CPR.py
   2  against the points of Fig. 2 of Vodolazov et al., arXiv:1803.01169 (code/paper_fig2_points.json)
   3  the current is the slope of the potential, and the fast CPR used by the page agrees with the full solution */
'use strict';
const fs=require('fs'), path=require('path');
const CW=require('../js/coated_wire.js');
let bad=0; const line=(ok,t)=>{ if(!ok) bad++; console.log((ok?'ok    ':'WRONG ')+t); };

// 1: dS, dN, rhoS/rhoN, T | q_c, I_c/I_c(bare), first and cubic coefficient of the CPR
const page=fs.readFileSync(path.join(__dirname,'../js/coated_wire_page.js'),'utf8'), ref=JSON.parse(/const CW_REF=(\[[\s\S]*?\]);/.exec(page)[1]);
for(const [dS,dN,r,T,qc,ic,k1,k3] of ref){
  const w=CW.coatedWire({dS,dN,r,T}), e=Math.max(Math.abs(w.qc/qc-1),Math.abs(w.ratioI/ic-1),Math.abs(w.k1/k1-1),Math.abs(w.k3/k3-1));
  line(e<0.01,`dS ${dS}, dN ${dN}, ratio ${r}, T ${T}: page and Python differ by at most ${(100*e).toFixed(2)}%`);
}

// 2
const fig=JSON.parse(fs.readFileSync(path.join(__dirname,'../code/paper_fig2_points.json'),'utf8')), bare=CW.coatedWire({dS:2,dN:0,r:1,T:0.2});
for(const [name,dN] of [['no metal',0],['dN = 0.5',0.5],['dN = 1',1],['dN = 2',2],['dN = 4',4]]){
  const s=new CW.Sample(dN>0?{dS:2,dN,r:200,T:0.2}:{dS:2,dN:0,r:1,T:0.2}); let e=0, at=0, sum=0, n=0;
  for(const [q,y] of fig[name]){ if(q<=0) continue; const d=s.J(q)/bare.Jc-y; sum+=d*d; n++; if(Math.abs(d)>Math.abs(e)){ e=d; at=q; } }
  line(Math.abs(e)<0.09,`Fig. 2, ${name}: typical difference ${Math.sqrt(sum/n).toFixed(3)}, largest ${e.toFixed(3)} at q = ${at} (in units of the critical current without metal)`);
}

// 3
for(const u of [{dS:2,dN:1,r:200,T:0.002},{dS:2,dN:1,r:200,T:0.2},{dS:4,dN:4,r:20,T:0.05},{dS:2,dN:0,r:1,T:0.02}]){
  const w=CW.coatedWire(u), f=CW.makeF(w.seg), s=new CW.Sample(u); let a=0, b=0;
  for(let k=1;k<=20;k++){ const x=k/20; a=Math.max(a,Math.abs(s.J(x*w.qc)/w.Jc-f.F(x))); const z=1.6*x-0.8, h=1e-4; b=Math.max(b,Math.abs((f.G(z+h)-f.G(z-h))/(2*h)-f.F(z))); }
  line(a<1e-4&&b<1e-6,`dS ${u.dS}, dN ${u.dN}, ratio ${u.r}, T ${u.T}: fast CPR differs from the full solution by ${a.toExponential(1)}, slope of U from I by ${b.toExponential(1)}`);
}
console.log(bad?`${bad} check(s) failed`:'all checks passed'); process.exit(bad?1:0);
