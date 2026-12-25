/* The "Python code" tab: one Python file for every graph and table of the Explorer, read from the folder code/.
   The files are shown as they are, or with the device that is set in the Explorer written into their "step 1".
   The device state S, the helper $, toast, showView and isSym are in index.html. */
'use strict';
const PY_GROUPS=[
  ['Graphs of the device',[
    ['graph1_qubit_model','Graph 1: qubit model','The drawing at the top of the Explorer: the wires, the vortices and the current of every wire at the bottom of the well.'],
    ['graph2_potential','Graph 2: potential U(φ) with its energy levels','The full potential, the pure parabola, the barrier tops and the levels, in GHz above the bottom of the well.'],
    ['graph3_energy_levels','Graph 3: energy levels vs b','The table of levels for one field, then E₀₁ and the relative anharmonicity as b changes.'],
    ['graph4_wire_currents','Graph 4: total current, wire by wire','The current of every wire and their sum, and the critical current of the whole device.']]],
  ['Graphs of the coated wire',[
    ['graph5_coated_cpr','Graph 5: CPR of the coated wire','The current-phase relation with and without the metal, on the axes of Fig. 2 of the paper.'],
    ['graph6_coated_shape','Graph 6: shape against our two formulas','The coated wire, the Likharev and the 2m+1 CPR, each divided by its own peak.'],
    ['graph7_coated_depth','Graph 7: where the current flows','The current at every depth of the wire, in the superconductor and in the metal.']]],
  ['Tables',[
    ['table1_wire_numbers','Table 1: wire-by-wire numbers','a, c and the current of every wire, and the ten sums that make A, D and R.'],
    ['table2_coated_device','Table 2: without and with the metal','The same device made of plain and of coated wires.']]],
  ['Steps that every graph uses',[
    ['nanowire','nanowire.py','The phases of the wires, A, D, R, the three CPRs, U(φ), the well and the energy levels. Every graph file imports it.'],
    ['coated_wire','coated_wire.py','Solves the equations of the coated wire. Every graph file imports it, in case the wires are coated.'],
    ['checks','checks.py','Seven short checks, against the handwritten derivations, perturbation theory and a second solution of the coated wire.']]]
];
const PY_ALL=PY_GROUPS.flatMap(g=>g[1]), PY_REPO='https://github.com/shanks0815-git/nanowire-qubit-explorer/blob/main/code/';
let pyNow='graph2_potential', pyMine=true, pyShown='';
const pyCache={};
async function pyFile(k){ if(!pyCache[k]){ const r=await fetch(`code/${k}.py?v=1`); if(!r.ok) throw new Error(r.status); pyCache[k]=await r.text(); } return pyCache[k]; }
const pyHasPicture=(k)=>k.startsWith('graph'), pyHasDevice=(k)=>pyHasPicture(k)||k.startsWith('table');

// ------------------------------------------------------------------ the device of the Explorer, as Python values
function pyDevice(){
  const list=(v)=>`[${v.map(t=>+t.toFixed(4)).join(', ')}]`, c=S.cw, phi0=Math.abs(S.phi0-10*Math.PI)<1e-3?'10 * pi':String(S.phi0);
  const coated=`coated_wire(phi0, rho_S=${c.rhoS}, rho_N=${c.rhoN}, d_S=${c.dS}, d_N=${c.dN}, T=${c.T}, Tc0=${c.Tc0}, xi_c=${c.xi})`;
  return {x:isSym()?`uniform(${S.N})`:list(S.x), n:list(S.n), b:String(S.b), phi0, Ec:String(S.EC), E0:String(S.E0),
    wire:S.cpr==='lik'?'likharev_wire(phi0)':S.cpr==='pl'?`power_wire(phi0, m=${S.m}, a=${S.a})`:coated,
    phi_eval:S.phiAuto?'None':String(+S.phiEval.toFixed(6)),
    rho_S:String(c.rhoS), rho_N:String(c.rhoN), d_S:String(c.dS), d_N:String(c.dN), T:String(c.T), Tc0:String(c.Tc0), xi_c:String(c.xi), m:String(S.m===1?2:S.m)};
}
// write these values into the lines "name = value;" of step 1, and leave everything else alone
function pyFill(text){
  const from=text.indexOf('# step 1 --'); let to=text.indexOf('\n# %%',from); if(from<0) return text; if(to<0) to=text.length;
  const v=pyDevice(), ownMaterial=/^rho_S = /m.test(text.slice(from,to));
  const lines=text.slice(from,to).split('\n').map(l=>{
    const m=/^(\w+) = ([^;]*);( *)(#.*)?$/.exec(l); if(!m||!(m[1] in v)||(m[1]==='wire'&&ownMaterial)||(m[1]==='b'&&ownMaterial&&S.cpr!=='cw')) return l;      // a coated wire needs a small b, so keep it unless the Explorer shows coated wires
    const code=`${m[1]} = ${v[m[1]]};`; return m[4]?code.padEnd(28)+' '+m[4]:code; });
  lines[0]=lines[0].replace(/ {2,}\(these are.*$/,'      (this is the device that is set in the Explorer)');
  return text.slice(0,from)+lines.join('\n')+text.slice(to);
}
async function pyText(k){ const t=await pyFile(k); return pyMine&&pyHasDevice(k)?pyFill(t):t; }
// the two shared files written out in place of the import lines, so that one notebook cell is enough
async function pyOneCell(k){
  let t=await pyText(k);
  for(const f of ['nanowire','coated_wire']){ const s=await pyFile(f); t=t.replace(`from ${f} import *\n`,()=>`\n# ---------------- ${f}.py ----------------\n${s.trim()}\n# ---------------- end of ${f}.py ----------------\n\n`); }
  return t;
}

// ------------------------------------------------------------------ the page
const pyEsc=(t)=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function pyColor(t){          // comments, strings, numbers and Python words
  const re=/(#.*)|((?:\b[rf]{1,2})?"[^"\n]*")|\b(import|from|as|def|return|for|in|if|elif|else|while|break|continue|and|or|not|is|raise|lambda|None|True|False)\b|\b(\d+\.?\d*(?:e-?\d+)?)\b/g;
  let out='', at=0, m; while((m=re.exec(t))){ out+=pyEsc(t.slice(at,m.index)); const c=m[1]?'c':m[2]?'s':m[3]?'k':'d'; out+=`<span class="py-${c}">${pyEsc(m[0])}</span>`; at=re.lastIndex; }
  return out+pyEsc(t.slice(at));
}
async function openPy(k){
  if(k) pyNow=k; const [,title,desc]=PY_ALL.find(f=>f[0]===pyNow), key=pyNow;
  document.querySelectorAll('#pyList a').forEach(a=>a.classList.toggle('on',a.dataset.k===key));
  $('pyTitle').textContent=title; $('pyDesc').textContent=desc; $('pyFileName').textContent=`code/${key}.py`; $('pyGit').href=PY_REPO+key+'.py';
  const dev=pyHasDevice(key); $('segPy').style.display=dev?'flex':'none'; $('pyCell').style.display=dev?'':'none';
  document.querySelectorAll('#segPy button').forEach(b=>b.classList.toggle('on',(b.dataset.m==='mine')===pyMine));
  $('pyPic').innerHTML=pyHasPicture(key)?`<img src="code/figures/${key}.png?v=1" alt="${title}" loading="lazy"><div class="small">What this file draws for the starting values.</div>`:'';
  try{ const t=await pyText(key); if(key!==pyNow) return; pyShown=t; $('pyCode').innerHTML=pyColor(t); }
  catch(e){ if(key===pyNow){ pyShown=''; $('pyCode').textContent='Could not load the file. It is in the folder code/ of the repository.'; } }
}
async function pyCopy(text){ try{ await navigator.clipboard.writeText(text); toast('Python code copied'); }catch(e){ toast('Copy blocked: select the code instead'); } }
function initPy(){
  $('pyList').innerHTML=PY_GROUPS.map(([g,fs])=>`<h3>${g}</h3>`+fs.map(([k,t])=>`<a href="#python" data-k="${k}">${t}</a>`).join('')).join('');
  document.querySelectorAll('#pyList a').forEach(a=>a.onclick=(e)=>{ e.preventDefault(); openPy(a.dataset.k); if(window.innerWidth<=1000) $('pyTitle').scrollIntoView({behavior:'smooth'}); });
  document.querySelectorAll('#segPy button').forEach(b=>b.onclick=()=>{ pyMine=b.dataset.m==='mine'; openPy(); });
  $('pyCopy').onclick=()=>pyCopy(pyShown);
  $('pyCell').onclick=async()=>{ try{ await pyCopy(await pyOneCell(pyNow)); }catch(e){ toast('Could not load the file'); } };
  $('pyDown').onclick=()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([pyShown],{type:'text/x-python'})); a.download=pyNow+'.py'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000); };
  // the "Python code" links next to the graphs of the Explorer
  document.addEventListener('click',e=>{ const a=e.target.closest('a.pylink'); if(!a) return; e.preventDefault(); pyMine=true; pyNow=a.dataset.k; if(location.hash==='#python') showView('python'); else location.hash='python'; window.scrollTo(0,0); });
}
