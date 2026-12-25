/* Coated wire: controls, graphs and tables. The physics is in coated_wire.js; the device state S, the helpers $, fmt, sfmt, baseLayout, PL,
   makeModel, stationary, levels and get_a_c are in index.html. */
'use strict';
const METAL='#e3b04b';

// ------------------------------------------------------------------ materials
// Resistivities in microohm cm. "paper" = Vodolazov et al., arXiv:1803.01169, Appendix B and Section III.
const CW_SC={
  nbn:{name:'NbN', rhoS:300, Tc0:9,   xi:6.5, note:'paper: 260 to 380 µΩ·cm at 10 K, T<sub>c0</sub> = 9 K, ξ<sub>c</sub> = 6.5 nm'},
  mon:{name:'MoN', rhoS:200, Tc0:7.5, xi:6.4, note:'paper: 200 µΩ·cm at 10 K, T<sub>c0</sub> = 7.5 K, ξ<sub>c</sub> = 6.4 nm'},
  own:{name:'My own values'}
};
const CW_ME={
  ag:{name:'silver',    rhoN:1.5,  note:'paper: 90 nm film at room temperature'},
  al:{name:'aluminium', rhoN:2.9,  note:'paper: 70 nm film at room temperature'},
  au:{name:'gold',      rhoN:2.21, note:'handbook value for bulk gold at 293 K, not from the paper'},
  cu:{name:'copper',    rhoN:1.68, note:'handbook value for bulk copper at 293 K, not from the paper'},
  own:{name:'My own values'}
};
const cwCap=(s)=>s.charAt(0).toUpperCase()+s.slice(1);
const cwName=()=>`${S.cw.sc==='own'?'own superconductor':CW_SC[S.cw.sc].name} + ${S.cw.dN>0?(S.cw.me==='own'?'own metal':CW_ME[S.cw.me].name):'no metal'}, ρS/ρN = ${+(S.cw.rhoS/S.cw.rhoN).toPrecision(3)}`;

// the four numbers the equations need
function cwRatios(){
  const c=S.cw, lim=(v,a,b)=>Math.max(a,Math.min(b,v));
  const raw={dS:c.dS/c.xi, dN:c.dN/c.xi, r:c.rhoS/c.rhoN, T:c.T/c.Tc0};
  const use={dS:lim(raw.dS,0.5,8), dN:lim(raw.dN,0,8), r:lim(raw.r,1,1000), T:lim(raw.T,0.002,0.95)};
  if(use.dN>0 && use.dN<0.05) use.dN=0.05;
  return {raw,use};
}
function solveCw(){ S.cwr=CoatedWire.coatedWire(cwRatios().use); S.cwBare=CoatedWire.coatedWire(Object.assign({},cwRatios().use,{dN:0,r:1})); }

// ------------------------------------------------------------------ field limits
// The largest wire phase at field b is G(b) = max |2 pi b (x_i - mean x) + c_i|. It is lowest at b0 (b0 = 0 without vortices) and it grows on both sides.
// lim is the field above b0 where G reaches the critical phase; ok is false when no field b >= 0 keeps every wire below it.
function cwField(phic){
  if(phic==null) phic=S.phi0/Math.sqrt(3)*(S.cwr&&S.cwr.ok?S.cwr.ratioPhi:1);
  const N=S.N, m=S.x.reduce((p,v)=>p+v,0)/N, X=S.x.map(v=>2*Math.PI*(v-m)), c=get_a_c(N,S.x,0,S.n).c.slice(1);
  const big=Math.max(...X.map(Math.abs)), cBig=Math.max(...c.map(Math.abs)), G=(b)=>Math.max(...X.map((v,i)=>Math.abs(b*v+c[i])));
  const vortices=S.n.some(v=>v!==0); let b0=0;
  if(vortices){ let p=-2*cBig/big, q=-p; for(let k=0;k<90;k++){ const u=p+0.382*(q-p), v=p+0.618*(q-p); if(G(u)<G(v)) q=v; else p=u; } b0=(p+q)/2; }
  let lim=null; if(G(b0)<phic){ let p=b0, q=(phic+cBig)/big+1e-9; for(let k=0;k<60;k++){ const u=(p+q)/2; if(G(u)<phic) p=u; else q=u; } lim=(p+q)/2; }
  const ok=lim!=null&&lim>0;
  return {b0,lim:ok?lim:null,ok,reversed:lim!=null&&!ok,phic,G,vortices,db:phic/big};
}
const cwBmax=()=>{ const f=cwField(); return Math.max(0.05, Math.max(0,f.b0)+1.3*f.db); };
function setB(b){ S.b=+b.toFixed(3); $('inB').value=S.b; $('rgB').value=S.b; }
function cwSafeB(){ const f=cwField(); return f.vortices?Math.max(0,f.b0):0.5*f.db; }      // half the limit, or the field that balances the vortices best
const cwTooFar=()=>{ const f=cwField(); return f.ok&&f.G(S.b)>f.phic; };
function cwFieldSlider(){
  const r=$('rgB');
  if(S.cpr==='cw'){ const m=cwBmax(); r.step=m<2?0.001:0.01; r.max=m.toFixed(2); $('inB').step=m<2?0.01:0.05; } else { r.max=8; r.step=0.01; $('inB').step=0.05; }
  r.value=S.b;
}

// ------------------------------------------------------------------ switching the CPR
function setCpr(c){
  const was=S.cpr; S.cpr=c;
  document.querySelectorAll('#segCPR button').forEach(e=>e.classList.toggle('on',e.dataset.c===c));
  $('plbox').style.display=c==='pl'?'block':'none'; $('cwbox').style.display=c==='cw'?'block':'none'; $('cwConst').style.display=c==='cw'?'block':'none';
  if(c==='cw' && was!=='cw'){
    solveCw(); S.cwOldB=S.b;
    if(S.cwr.ok && cwTooFar()){ const b=cwSafeB(); S.cwAutoB=+b.toFixed(3); setB(b); toast(`b set to ${S.cwAutoB}: the coated wire has a smaller critical phase, so it needs a smaller field`); }
  } else if(c!=='cw' && was==='cw'){
    if(S.cwAutoB!=null && S.b===S.cwAutoB) setB(S.cwOldB);
    S.cwAutoB=null;
  }
  cwFieldSlider(); update();
}

// ------------------------------------------------------------------ controls
let cwTimer=null;
function cwChanged(){ clearTimeout(cwTimer); cwTimer=setTimeout(()=>{ cwFill(); solveCw(); cwFieldSlider(); update(); },60); }
function cwFill(){
  const c=S.cw, {raw,use}=cwRatios();
  $('cwSC').value=c.sc; $('cwME').value=c.me;
  for(const [id,k] of [['cwRhoS','rhoS'],['cwRhoN','rhoN'],['cwDS','dS'],['cwDN','dN'],['cwT','T'],['cwTc','Tc0'],['cwXi','xi']]) if(document.activeElement!==$(id)||+$(id).value!==c[k]) $(id).value=c[k];
  $('cwDNr').max=Math.max(26,Math.ceil(4*c.xi)); $('cwDNr').value=c.dN;
  const f=(v)=>+v.toPrecision(3);
  $('cwRatios').innerHTML=`<b>What the equations use</b><br>ρ<sub>S</sub>/ρ<sub>N</sub> = <span class="mono">${f(use.r)}</span> &nbsp; T/T<sub>c0</sub> = <span class="mono">${f(use.T)}</span><br>d<sub>S</sub>/ξ<sub>c</sub> = <span class="mono">${f(use.dS)}</span> &nbsp; d<sub>N</sub>/ξ<sub>c</sub> = <span class="mono">${f(use.dN)}</span>`;
  const out=[]; for(const [k,n] of [['r','ρ<sub>S</sub>/ρ<sub>N</sub>'],['dS','d<sub>S</sub>/ξ<sub>c</sub>'],['dN','d<sub>N</sub>/ξ<sub>c</sub>'],['T','T/T<sub>c0</sub>']]) if(Math.abs(raw[k]-use[k])>1e-9 && !(k==='T'&&raw.T<0.002)) out.push(`${n} = ${f(raw[k])} is outside the range of this page, so ${f(use[k])} is used.`);
  const s=CW_SC[c.sc].note, m=CW_ME[c.me].note;
  $('cwMsg').innerHTML=[s?`<b>${CW_SC[c.sc].name}</b>: ${s}.`:'', m&&c.dN>0?`<b>${cwCap(CW_ME[c.me].name)}</b>: ${m}. A thin cold film can differ, so type your measured value if you have it.`:'', ...out].filter(Boolean).join('<br>');
}
function initCw(){
  $('cwSC').innerHTML=Object.entries(CW_SC).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('');
  $('cwME').innerHTML=Object.entries(CW_ME).map(([k,v])=>`<option value="${k}">${cwCap(v.name)}</option>`).join('');
  $('cwSC').onchange=()=>{ const v=CW_SC[S.cw.sc=$('cwSC').value]; if(v.rhoS) Object.assign(S.cw,{rhoS:v.rhoS,Tc0:v.Tc0,xi:v.xi}); cwChanged(); };
  $('cwME').onchange=()=>{ const v=CW_ME[S.cw.me=$('cwME').value]; if(v.rhoN) S.cw.rhoN=v.rhoN; cwChanged(); };
  const num=(id,k,min,own)=>{ $(id).onchange=()=>{ const v=parseFloat($(id).value); if(isFinite(v)) S.cw[k]=Math.max(min,v); $(id).value=S.cw[k]; if(own) S.cw[own]='own'; cwChanged(); }; };
  num('cwRhoS','rhoS',0.01,'sc'); num('cwRhoN','rhoN',0.01,'me'); num('cwDS','dS',0.1); num('cwDN','dN',0); num('cwT','T',0); num('cwTc','Tc0',0.01,'sc'); num('cwXi','xi',0.1,'sc');
  $('cwDNr').oninput=()=>{ S.cw.dN=+$('cwDNr').value; $('cwDN').value=S.cw.dN; cwChanged(); };
  const preset=(T)=>{ S.cw=Object.assign({sc:'nbn',me:'ag',dS:13,dN:6.5,rhoN:1.5,T},{rhoS:300,Tc0:9,xi:6.5}); solveCw(); if(cwTooFar()){ setB(cwSafeB()); S.cwAutoB=S.b; } cwChanged(); };
  $('cwCold').onclick=()=>preset(0.02); $('cwFig2').onclick=()=>preset(1.8);
  $('wellNote').addEventListener('click',e=>{ if(e.target.id==='btnSafeB'){ setB(cwSafeB()); update(); } });
  document.querySelectorAll('#segCmp button').forEach(b=>b.onclick=()=>{ CMP.by=b.dataset.k; document.querySelectorAll('#segCmp button').forEach(c=>c.classList.toggle('on',c===b)); drawCompare(); });
  document.querySelectorAll('#segCmpT button').forEach(b=>b.onclick=()=>{ CMP.T=+b.dataset.k; document.querySelectorAll('#segCmpT button').forEach(c=>c.classList.toggle('on',c===b)); drawCompare(); });
  cwFill();
}

// ------------------------------------------------------------------ the shape against our two formulas
const pwShape=(x,m)=>((2*m+1)*x-Math.pow(x,2*m+1))/(2*m);       // 2m+1 CPR divided by its own peak; the constant a drops out; m = 1 is Likharev
function shapeInfo(w){
  if(w.info) return w.info;
  const f=(w.fun||(w.fun=CoatedWire.makeF(w.seg))).F, xs=[]; for(let k=1;k<=100;k++) xs.push(k/100); const ys=xs.map(f);
  const miss=(m)=>{ let e=0; xs.forEach((x,i)=>{ e=Math.max(e,Math.abs(ys[i]-pwShape(x,m))); }); return e; };
  let best=1, be=miss(1); for(let m=0.05;m<=8.001;m+=0.05){ const e=miss(m); if(e<be){ be=e; best=m; } }
  let a=Math.max(0.01,best-0.05), b=best+0.05; for(let it=0;it<30;it++){ const c=a+0.382*(b-a), d=a+0.618*(b-a); if(miss(c)<miss(d)) b=d; else a=c; } best=(a+b)/2;
  return w.info={lik:miss(1), m2:miss(2), best, bestMiss:miss(best)};
}
const pct=(v)=>v<0.0005?'less than 0.05%':(100*v).toFixed(v<0.01?2:1)+'%';
const I0uA=()=>S.E0*1e9*4*Math.PI*1.602176634e-19*1e6;
const texNum=(v)=>{ if(v>=1e-3&&v<1e4) return String(+v.toPrecision(4)); const e=Math.floor(Math.log10(v)); return `${(v/10**e).toFixed(3)}\\times10^{${e}}`; };

// ------------------------------------------------------------------ notes under the potential
function cwWellNote(mdl,sp){
  if(mdl.dead) return `<div class="note"><b>No superconductivity.</b> With this much metal the wire is no longer superconducting at this temperature. Use less metal, a thicker superconductor or a lower temperature.</div>`;
  const f=cwField(), pc=mdl.phic.toFixed(2), none=f.reversed?`These vortices need a field in the opposite direction, around b = ${f.b0.toFixed(2)}. Reverse the signs of the vortices to use a positive field.`:`With these vortices no field keeps every wire below its critical phase, ${pc}. Change the vortex numbers, or use a longer wire (larger φ₀).`;
  if(!sp.ok) return `<div class="note"><b>No well at this field.</b> ${f.ok?`The critical phase of one coated wire is ${pc}, and the first wire reaches it at b = ${f.lim.toFixed(3)}. <button class="btn" id="btnSafeB">${f.vortices?`Set b to ${cwSafeB().toFixed(3)}, where the vortices are best balanced`:'Set b to half of that'}</button>`:none}</div>`;
  let big=0; mdl.s.forEach(s=>{ big=Math.max(big,Math.abs(sp.min+s)/mdl.phic); });
  if(big>1) return `<div class="note"><b>Past the critical phase.</b> At the bottom of the well one wire has ${big.toFixed(2)} times its critical phase. A real wire would have switched, so do not use this setting. ${f.ok?`Keep b below ${f.lim.toFixed(3)}.`:none}</div>`;
  return `<div class="note info">At the bottom of the well every wire is below its critical phase: the largest wire phase is ${(100*big).toFixed(0)}% of φ<sub>c</sub>.${f.ok?` The first wire reaches φ<sub>c</sub> at b = ${f.lim.toFixed(3)}.`:''}</div>`;
}

// ------------------------------------------------------------------ the CPR card in the explorer
let cwKey='';
function renderCw(mdl,sp,lev){
  const card=$('cwCard'); if(S.cpr!=='cw'){ card.style.display='none'; return; }
  const first=card.style.display==='none'; card.style.display='block';
  const w=S.cwr, u=cwRatios().use, b=S.cwBare;
  $('cwCase').textContent=cwName();
  const dead=!w.ok; ['cwStats','cwVerdict','cwLimits','cwTable','cwTableNote','cwChecks'].forEach(id=>{ if(dead) $(id).innerHTML=''; });
  ['plotCwFull','plotCwShape','plotCwProf'].forEach(id=>$(id).parentElement.style.visibility=dead?'hidden':'visible');
  if(dead){ $('cwVerdict').innerHTML=cwWellNote(mdl,sp); cwKey=''; return; }
  const key=JSON.stringify([u,S.phi0,S.E0,S.m,S.cw.xi]);
  if(key!==cwKey||first){ cwKey=key; drawCwCpr(mdl,w,b,u); }
  drawCwTable(mdl,sp,lev,w,b);
  drawCwLimits(mdl,sp,w,b,u);
}
function cprTraces(w,b,u,color,name,dash){
  const f=w.fun||(w.fun=CoatedWire.makeF(w.seg)), x=[], y=[]; for(let k=0;k<=80;k++){ x.push(w.qc*k/80); y.push(w.ratioI*f.F(k/80)); }
  const c=w.whole||(w.whole=CoatedWire.wholeCurve(Object.assign({},u,{JcS:b.JcS}))), x2=[w.qc], y2=[w.ratioI]; c.q.forEach((q,i)=>{ if(q>w.qc){ x2.push(q); y2.push(c.y[i]); } });
  return [{x,y,mode:'lines',line:{color,width:3,dash:dash||'solid'},name,legendgroup:name},{x:x2,y:y2,mode:'lines',line:{color,width:1.6,dash:'dot'},name:'past the peak',legendgroup:name,showlegend:false}];
}
function drawCwCpr(mdl,w,b,u){
  const inf=shapeInfo(w), tiles=[
    ['critical phase φ<sub>c</sub>',`${mdl.phic.toFixed(2)}`,`${(S.phi0/Math.sqrt(3)).toFixed(2)} without metal`],
    ['critical current of one wire',`${(mdl.kI*I0uA()).toFixed(3)} µA`,`${(I0uA()*2/(3*Math.sqrt(3))).toFixed(3)} µA without metal`],
    ['difference from Likharev shape',pct(inf.lik),'largest gap, in units of the peak'],
    ['closest 2m+1 shape',`m = ${inf.best.toFixed(2)}`,`largest gap ${pct(inf.bestMiss)}`]];
  $('cwStats').innerHTML=tiles.map(([k,v,s])=>`<div class="stat"><div class="k">${k}</div><div class="v">${v}</div><div class="k">${s}</div></div>`).join('');
  // the CPR on the axes of Fig. 2
  const tr=[], bareTr=cprTraces(b,b,Object.assign({},u,{dN:0,r:1}),'#16325c','superconductor alone');
  const own=cprTraces(w,b,u,C2,'coated wire'); if(u.dN>0) tr.push(...own);
  tr.push(...bareTr, {x:[w.qc],y:[w.ratioI],mode:'markers',marker:{size:10,color:'#fff',line:{color:u.dN>0?C2:'#16325c',width:2.5}},name:'first peak: φ<sub>c</sub>, I<sub>c</sub>'});
  let l=baseLayout('The CPR of one wire','phase per length, q ξ<sub>c</sub>','current / critical current without metal'); l.xaxis.range=[0,1.1]; l.yaxis.rangemode='tozero'; l.legend.y=-0.24;
  Plotly.react('plotCwFull',tr,l,PL);
  // the shape
  const m=S.m===1?2:S.m, xs=[]; for(let k=0;k<=100;k++) xs.push(k/100);
  const mk=xs.filter((_,i)=>i%5===0);
  l=baseLayout('The shape against our two formulas','phase / critical phase','current / critical current'); l.xaxis.range=[0,1.03]; l.yaxis.range=[0,1.06]; l.legend.y=-0.24;
  Plotly.react('plotCwShape',[
    {x:xs,y:xs.map(x=>pwShape(x,1)),mode:'lines',line:{color:'#1b1d22',width:2},name:'Likharev (m = 1)'},
    {x:xs,y:xs.map(x=>pwShape(x,m)),mode:'lines',line:{color:C3,width:2,dash:'dash'},name:`2m+1, m = ${m}`},
    {x:mk,y:mk.map(w.fun.F),mode:'markers',marker:{size:8,color:C2,line:{color:'#fff',width:1}},name:u.dN>0?'coated wire':'superconductor alone'}],l,PL);
  // what it means, in words
  const eff=mdl.phi0, E0e=S.E0*w.ratioI, c=w.whole, i2=c.q.reduce((p,q,i)=>q>w.qc*1.3&&c.y[i]>p?c.y[i]:p,0);
  let h=u.dN>0?`The metal changes the critical phase by a factor of <b>${w.ratioPhi.toFixed(3)}</b> and the critical current by a factor of <b>${w.ratioI.toFixed(3)}</b>. `:'There is no metal on the wire, so this is the CPR of the superconductor alone. ';
  if(inf.lik<0.02) h+=`The shape is the Likharev shape to within ${pct(inf.lik)}. So this wire behaves like a Likharev wire with new constants: choosing <b>Likharev cubic</b> with φ₀ = ${eff.toFixed(3)} and ħI₀/2e = ${E0e.toFixed(1)} GHz gives nearly the same device.`;
  else h+=`The shape is <b>not</b> the Likharev shape: the gap reaches ${pct(inf.lik)} of the critical current. ${inf.best<0.95?'The current rises faster at small phase and then bends over earlier.':'The current stays closer to a straight line and bends over later.'} The closest 2m+1 curve has m = ${inf.best.toFixed(2)} and still misses by ${pct(inf.bestMiss)}.`;
  if(u.dN>0 && i2>w.ratioI*1.001) h+=` After the first peak the superconductor alone carries up to ${i2.toFixed(2)}, more than the peak itself, so the largest current of this wire is not the φ<sub>c</sub> used here.`;
  $('cwVerdict').innerHTML=`<div class="note info" style="margin-top:12px">${h}</div>`;
  // where the current flows
  const xi=S.cw.xi, p0=CoatedWire.profile(u,0.02*w.qc), p1=CoatedWire.profile(u,w.qc), pb=CoatedWire.profile(Object.assign({},u,{dN:0,r:1}),0.01), n0=pb.cur[0];
  w.shareN=p0.shareN; w.shareNc=p1.shareN;
  l=baseLayout('Where the current flows inside the wire','depth [nm]','current per phase (no metal = 1)'); l.legend.y=-0.27;
  const dSn=u.dS*xi, tot=(u.dS+u.dN)*xi;
  l.xaxis.range=[0,tot]; l.yaxis.rangemode='tozero';
  l.shapes=[{type:'rect',xref:'x',yref:'paper',x0:0,x1:dSn,y0:0,y1:1,fillcolor:'#16325c',opacity:0.08,line:{width:0}},{type:'rect',xref:'x',yref:'paper',x0:dSn,x1:tot,y0:0,y1:1,fillcolor:METAL,opacity:0.22,line:{width:0}}];
  l.annotations=[{x:dSn/2,y:0.97,yref:'paper',text:'superconductor',showarrow:false,font:{size:12,color:'#16325c'}}]; if(u.dN>0) l.annotations.push({x:dSn+u.dN*xi/2,y:0.97,yref:'paper',text:'metal',showarrow:false,font:{size:12,color:'#7a5514'}});
  const mx=Math.max(...p0.cur)/n0; l.yaxis.range=[0,1.22*mx];
  Plotly.react('plotCwProf',[
    {x:p0.x.map(v=>v*xi),y:p0.cur.map(v=>v/n0),mode:'lines',line:{color:C1,width:2.6},name:`small phase: ${(100*p0.shareN).toFixed(0)}% in the metal`},
    {x:p1.x.map(v=>v*xi),y:p1.cur.map(v=>v/n0),mode:'lines',line:{color:C2,width:2.6,dash:'dash'},name:`at the peak: ${(100*p1.shareN).toFixed(0)}% in the metal`}],l,PL);
}
function drawCwTable(mdl,sp,lev,w,b){
  const row=(m,s,l)=>{ const o={phic:m.phic, ic:m.kI*I0uA()}; if(s.ok&&l&&l.E.length>=2){ o.f=l.E[1]-l.E[0]; o.bar=l.hBar; } if(o.f&&l.E.length>=3&&l.E[2]<l.hBar){ o.al=((l.E[2]-l.E[1])-o.f)*1e3; o.alL=o.al*CoatedWire.finiteLength(m.phic); o.ar=o.al/o.f/10; } return o; };
  const mb=makeModel(Object.assign({},S,{cwr:b}),S.x,S.n,S.b), sb=stationary(mb), lb=sb.ok?levels(mb,S,sb,5):null;
  const B=row(mb,sb,lb), A=row(mdl,sp,lev), limA=cwField(mdl.phic).lim, limB=cwField(mb.phic).lim; A.lim=limA; B.lim=limB;
  const R=[['critical phase φ<sub>c</sub>','phic',3],['critical current of one wire [µA]','ic',4],['qubit frequency E₀₁ [GHz]','f',3],['anharmonicity α [MHz]','al',3],['α with the wire length [MHz]','alL',3],['α/E₀₁ [%]','ar',4],['lower barrier [GHz]','bar',0],['field b where the first wire reaches φ<sub>c</sub>','lim',3]];
  $('cwTable').innerHTML='<tr><th>quantity</th><th>without metal</th><th>with metal</th><th>ratio</th></tr>'+R.map(([n,k,d])=>{ const p=B[k], q=A[k], z=(v)=>v==null?'—':v.toFixed(d); return `<tr><td style="font-family:var(--sans)">${n}</td><td>${z(p)}</td><td><b>${z(q)}</b></td><td>${p==null||q==null||!p?'—':(q/p).toPrecision(3)}</td></tr>`; }).join('');
  $('cwTableNote').innerHTML=`Both columns use the same N, positions, field b = ${S.b} and vortices. “Without metal” is the same superconductor solved with d<sub>N</sub> = 0. “With the wire length” is the Ginzburg&ndash;Landau correction explained on the <a href="#coated">Coated wire</a> tab.`;
}
function drawCwLimits(mdl,sp,w,b,u){
  const L=S.phi0/Math.sqrt(3)/b.qc, ff=CoatedWire.finiteLength(mdl.phic), li=[];
  li.push(`<b>Wire length.</b> φ₀ = ${+S.phi0.toFixed(3)} means a wire ${L.toFixed(1)} ξ<sub>c</sub> = ${(L*S.cw.xi).toFixed(0)} nm long. The formula φ = qL is exact only when φ<sub>c</sub> is much larger than 1, and here φ<sub>c</sub> = ${mdl.phic.toFixed(2)}. ${ff<0.8?`That is short: expect the real anharmonicity to be about ${(100*ff).toFixed(0)}% of the computed one. A longer wire (larger φ₀) makes the model better.`:`That changes the anharmonicity by about ${(100*(1-ff)).toFixed(0)}%.`}`);
  if(u.dN>0){
    li.push('<b>Loss in the metal.</b> Energy lost in the normal metal is not in this model. It can shorten the life of a qubit, so it has to be estimated separately.');
    if(S.cw.me==='al' && S.cw.T<1.2) li.push('<b>Aluminium</b> is itself a superconductor below about 1.2 K. The equations treat the layer as a normal metal, so this combination is outside the model at this temperature.');
    if(u.r>400) li.push('<b>Resistivity ratio.</b> The films in the paper have ρ<sub>S</sub>/ρ<sub>N</sub> between about 50 and 400. This one is higher.');
  }
  $('cwLimits').innerHTML=`<div class="note" style="margin-top:12px">${li.map(t=>`<div style="margin:3px 0">${t}</div>`).join('')}</div>`;
  if(!S.cwChecked){ S.cwChecked=true; setTimeout(cwSelfCheck,30); }
}
// three wires solved by the separate Python program code/Coated_Wire_CPR.py: q_c, I_c/I_c(bare), starting slope k1, cubic coefficient k3
const CW_REF=[
  [2,1,200,0.2, 0.06735,0.89376,1.7256,-0.9923],
  [2,1,100,0.02, 0.09474,1.04676,1.4912,-0.4961],
  [2,2,50,0.1, 0.10625,0.51883,1.7592,-1.0499]
];
function cwSelfCheck(){
  let worst=0;
  for(const [dS,dN,r,T,qc,ic,k1,k3] of CW_REF){ const o=CoatedWire.coatedWire({dS,dN,r,T}); worst=Math.max(worst,Math.abs(o.qc/qc-1),Math.abs(o.ratioI/ic-1),Math.abs(o.k1/k1-1),Math.abs(o.k3/k3-1)); }
  // U must be the integral of I
  const m=LAST.mdl; let dU=0; if(m&&m.kind==='cw'&&!m.dead) for(const t of [-1.3,-0.6,0.2,0.9,1.5]){ const p=t*m.phic, h=1e-4*m.phic; dU=Math.max(dU,Math.abs((m.U(p+h)-m.U(p-h))/(2*h)-m.I(p))/m.kI); }
  const ok=worst<0.01&&dU<1e-5;
  $('cwChecks').innerHTML=`Self-check of the coated wire: against a separate Python solution of ${CW_REF.length} wires the largest difference is ${(100*worst).toFixed(2)}%, and dU/dφ equals I(φ) to ${dU.toExponential(1)} ${ok?'<span class="pill ok">passed</span>':'<span class="pill no">check</span>'}`;
  window.__cwcheck={worst,dU,ok};
}

// ------------------------------------------------------------------ the Coated wire tab: compare materials
const CMP={by:'metal',T:0.2,done:false};
function openCoatedTab(){
  if(!CMP.done){ CMP.done=true; if(window.MathJax&&MathJax.typesetPromise) MathJax.typesetPromise([$('v-coated')]).catch(()=>{}); setTimeout(drawCompare,40); }
  else setTimeout(()=>['plotCmp','plotCmpShape'].forEach(id=>{ try{ Plotly.Plots.resize(id); }catch(e){} }),50);
}
function drawCompare(){
  const base={dS:2,dN:1,r:200,T:CMP.T};
  $('cmpTbox').style.display=CMP.by==='temp'?'none':'flex';
  const sets={ metal:[50,100,200,400].map(r=>[`ρS/ρN = ${r}`,{r}]), thick:[0.5,1,2,4].map(dN=>[`dN = ${dN} ξc`,{dN}]), temp:[0.002,0.05,0.1,0.2,0.3].map(T=>[`T = ${T} Tc0`,{T}]) }[CMP.by];
  const cols=['#9cc3ee','#4f94dd','#1f5a99','#0b2f5b','#eb6834'], dash=['solid','dash','solid','dashdot','solid'];
  const tr=[], sh=[], rows=[], xs=[]; for(let k=0;k<=60;k++) xs.push(k/60);
  let bareT=null;
  sets.forEach(([n,c],i)=>{ const u=Object.assign({},base,c), w=CoatedWire.coatedWire(u), b=CoatedWire.coatedWire(Object.assign({},u,{dN:0,r:1})); if(!w.ok) return; bareT=b;
    tr.push(...cprTraces(w,b,u,cols[i],n,dash[i])); sh.push({x:xs,y:xs.map(w.fun.F),mode:'lines',line:{color:cols[i],width:2.2,dash:dash[i]},name:n});
    const f=shapeInfo(w); rows.push([n,w.ratioPhi.toFixed(3),w.ratioI.toFixed(3),pct(f.lik),f.best.toFixed(2)]); });
  const ub=Object.assign({},base,{dN:0,r:1}); if(CMP.by!=='temp') tr.push(...cprTraces(bareT,bareT,ub,'#1b1d22','superconductor alone','longdash'));
  sh.push({x:xs,y:xs.map(x=>pwShape(x,1)),mode:'lines',line:{color:'#1b1d22',width:1.6,dash:'dot'},name:'Likharev'});
  let l=baseLayout('The CPR','phase per length, q ξ<sub>c</sub>','current / critical current without metal'); l.xaxis.range=[0,1.1]; l.yaxis.rangemode='tozero'; l.legend.y=-0.24; Plotly.react('plotCmp',tr,l,PL);
  l=baseLayout('Only the shape','phase / critical phase','current / critical current'); l.xaxis.range=[0,1.02]; l.yaxis.range=[0,1.05]; l.legend.y=-0.24; Plotly.react('plotCmpShape',sh,l,PL);
  $('cmpTable').innerHTML='<tr><th>wire</th><th>φ<sub>c</sub> multiplied by</th><th>I<sub>c</sub> multiplied by</th><th>gap to the Likharev shape</th><th>closest m in 2m+1</th></tr>'+rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('');
}
