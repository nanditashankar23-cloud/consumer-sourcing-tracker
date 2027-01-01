/* Renders data/cases/<id>.json, opened as case.html#<id>.
   Anything in {braces} in a case is an expression, recalculated whenever an assumption moves. */
{
const $=i=>document.getElementById(i),app=$('app'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const num=(v,d=0)=>(Math.round(v*10**d)/10**d||0).toLocaleString('en-IN',{minimumFractionDigits:d,maximumFractionDigits:d});
const FN={min:Math.min,max:Math.max,abs:Math.abs,round:Math.round,pow:Math.pow,sqrt:Math.sqrt};
function calc(src,V){const t=src.match(/\d+\.?\d*|[a-z_]\w*|[-+*/(),<>]/gi)||[];let i=0;
const atom=()=>{const a=t[i++];if(a==='-')return -atom();if(a==='('){const v=cmp();i++;return v}if(/^\d/.test(a))return +a;if(t[i]==='('){i++;const r=[];while(t[i]!==')'){r.push(cmp());if(t[i]===',')i++}i++;return FN[a](...r)}if(!(a in V))throw Error('unknown '+a+' in '+src);return V[a]};
const mul=()=>{let v=atom();while(t[i]==='*'||t[i]==='/')v=t[i++]==='*'?v*atom():v/atom();return v};
const add=()=>{let v=mul();while(t[i]==='+'||t[i]==='-')v=t[i++]==='+'?v+mul():v-mul();return v};
const cmp=()=>{let v=add();while(t[i]==='<'||t[i]==='>')v=t[i++]==='<'?+(v<add()):+(v>add());return v};return cmp()}
const live=(s,V)=>s.replace(/\{\?([^:{}]+):([^:{}]*(?:\{[^}]*\}[^:{}]*)*):([^{}]*(?:\{[^}]*\}[^{}]*)*)\}/g,(m,c,a,b)=>calc(c,V)?a:b).replace(/\{([^{}|]+)(?:\|(\d))?\}/g,(m,e,d)=>num(calc(e,V),+d||0));
const val=(s,V)=>{const m=/^\{(.+)\}$/.exec(s);return m?calc(m[1],V):parseFloat(s)};
const md=s=>esc(s).replace(/\[([^\]]+)\]\((https?:[^)\s]+|#[a-z0-9-]+|[\w.-]+\.html(?:#\w+)?)\)/g,(m,a,u)=>`<a href="${u}">${a}</a>`).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');

const MODELS={
/* advertising-led: last year's sales partly return, advertising buys the rest, other costs are part variable and part fixed */
ads(P,B){const k=P.k/100,w=P.w/100,oth=B.cost-B.ad-B.mat,a0=B.ad/(B.rev-k*B.prev),vr=w*oth/B.rev,keep=1-B.mat/B.rev-vr,o={fresh:B.rev-k*B.prev,ret:k*B.prev,cac:a0*100,keep:keep*100,vr:vr*100,mt:B.mat/B.rev*100,fixed:(1-w)*oth,oth,e0:B.rev-B.cost};
if(B.adp&&B.pp!=null)o.cacp=B.adp/(B.prev-k*B.pp)*100;
let rev=B.rev,A=B.ad,a=a0,F=o.fixed,cash=0,cum=0;o.yr=0;for(let t=0;t<9;t++){cum+=keep*100*k**t;if(!o.yr&&cum>=o.cac)o.yr=t+1}
for(let t=1;t<=5;t++){A*=1+P.g/100;a*=1+P.c/100;rev=k*rev+A/a;F*=1+P.f/100;const e=rev*keep-A-F;if(e<0)cash-=e;o['r'+t]=rev;o['e'+t]=e}
return value(o,P,cash,0,B)},
/* revenue path: growth that fades, margin that moves to where it is set for year five */
path(P,B){const m0=B.e/B.rev,o={e0:B.e};let rev=B.rev,g=P.g/100,cash=0;for(let t=1;t<=5;t++){rev*=1+g;g*=P.d/100;const e=rev*(m0+(P.mg/100-m0)*t/5);if(e<0)cash-=e;o['r'+t]=rev;o['e'+t]=e}return value(o,P,cash,1,B)},
none(){return{}}};
/* base.val is the last known valuation: need = exit value it takes to return P.r times that price, after 10% dilution */
function value(o,P,cash,flat,B){const mg=o.e5/o.r5;o.cash=cash;o.m5=mg*100;o.eff=flat?P.m:P.m*Math.max(.4,Math.min(1,1-(.1-mg)*5));o.price=Math.max(0,(o.r5*o.eff-cash)*.9/P.r);if(B.val){o.need=B.val*P.r/.9+cash;o.needm=o.need/o.r5;o.needr=o.need/P.m}return o}
function solve(C,P){const V={...C.base,...P,...MODELS[C.model](P,C.base)};(C.calc||[]).forEach(([n,e])=>V[n]=calc(e,V));return V}

const fmt=(d,v)=>/^INR ./.test(d.u||'')?'INR '+num(v,v%1?1:0)+d.u.slice(3):d.u==='%'?v+'%':d.u==='x'?v+'x':d.u==='INR'?'INR '+num(v,v%1?1:0):num(v,v%1?1:0)+(d.u?' '+d.u:'');
const B={
p:(b,V)=>`<p>${md(live(b.x,V))}</p>`,h3:(b,V)=>`<h3 class="sp">${md(live(b.x,V))}</h3>`,src:(b,V)=>`<p class="m">${md(live(b.x,V))}</p>`,
in:(b,V)=>`<p class="in">${md(live(b.x,V))}</p>`,pass:(b,V)=>`<p class="pass">${md(live(b.x,V))}</p>`,
cmp:(b,V)=>`<div class="six"><h3>Against comparable companies</h3><p>${md(live(b.x,V))}</p></div>`,
big:(b,V)=>`<div class="pair">${b.i.map(([a,t,c])=>`<div><span class="big"${c?' style="color:var(--acc)"':''}>${md(live(a,V))}</span><p>${md(live(t,V))}</p></div>`).join('')}</div>`,
bars:(b,V)=>{const v=b.i.map(r=>val(r[1],V)),m=Math.max(...v.map(Math.abs),1e-9);return `<div class="bars">${b.i.map((r,i)=>`<div class="bar"><span>${md(live(r[0],V))}</span><i class="${r[2]||'c'}" style="width:${Math.abs(v[i])/m*100}%"></i><b class="num">${md(live(r[3]||r[1],V))}</b></div>`).join('')}</div>`},
stack:(b,V)=>b.i.map(r=>{const v=r.s.map(x=>Math.max(0,val(x[1],V))),t=v.reduce((a,c)=>a+c,0);return `<div class="st"><span>${md(r.l)}</span><div>${r.s.map((x,i)=>`<s class="${x[2]||'a'}" style="width:${v[i]/t*100}%"><span class="n">${esc(x[0])}&nbsp;</span>${num(v[i])}</s>`).join('')}</div></div>`}).join('')+`<p class="m ord">Left to right: ${b.i[0].s.map((x,i)=>esc(i?x[0].toLowerCase():x[0])).join(', ')}.</p>`,
dots:b=>{const m=Math.max(...b.i.flatMap(r=>[+r[1],+r[2]]))*1.06;return `<div class="key"><span style="--c:var(--mid)">${esc(b.a)}</span><span style="--c:var(--acc)">${esc(b.b)}</span></div>`+b.i.map(([n,a,c])=>`<div class="dot"><b>${esc(n)}</b><div class="tr"><i style="left:${Math.min(a,c)/m*100}%;width:${Math.abs(a-c)/m*100}%"></i><u style="left:${a/m*100}%"></u><u class="n" style="left:${c/m*100}%"></u></div><span class="num">${num(a)} to <b>${num(c)}</b></span></div>`).join('')},
cols:(b,V)=>{const v=b.i.map(r=>val(r[1],V)),m=Math.max(...v);return `<div class="col" style="grid-template:auto auto/repeat(${v.length},minmax(0,1fr))">${b.i.map((r,i)=>{const s=live(r[2]||'',V);return `<div><b class="num">${esc(r[4]?live(r[4],V):num(v[i],v[i]<10&&v[i]%1?1:0))}</b><i class="${r[3]||(/^loss/.test(s)?'l':'')}" style="height:${Math.max(3,v[i]/m*(b.h||170))}px"></i></div><div>${esc(r[0])}<br><span class="m num">${esc(s)}</span></div>`}).join('')}</div>`},
kf:(b,V)=>`<div class="kf">${b.i.map(([a,t])=>`<div><b>${md(live(a,V))}</b>${md(live(t,V))}</div>`).join('')}</div>`,
table:(b,V)=>`<div class="scroll"><table class="stack"><thead><tr>${b.h.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.r.map(r=>`<tr>${r.map((c,i)=>`<td${i?` data-l="${esc(b.h[i])}"`:''}>${md(live(c,V))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
list:(b,V)=>`<ul>${b.i.map(x=>`<li>${md(live(x,V))}</li>`).join('')}</ul>`,
swing:(b,V,C,P)=>{const k=C.swing.out,tr=C.swing.r.map(([n,a,c])=>({d:C.in[n],a,c,pa:solve(C,{...P,[n]:a})[k],pb:solve(C,{...P,[n]:c})[k]})).sort((i,j)=>Math.abs(j.pb-j.pa)-Math.abs(i.pb-i.pa)),all=[V[k],...tr.flatMap(t=>[t.pa,t.pb])],m0=Math.min(0,...all),m=Math.max(...all,m0+1e-9)-m0,X=v=>4+(v-m0)/m*90,n=v=>num(v,m<50?1:0);
return tr.map(t=>{const lo=Math.min(t.pa,t.pb),hi=Math.max(t.pa,t.pb),near=X(hi)-X(lo)<11;return `<div class="tor"><span><b style="font-weight:600">${esc(t.d.s||t.d.l)}</b><br><span class="m">${esc(fmt(t.d,t.a))} to ${esc(fmt(t.d,t.c))}</span></span><div class="tr"><i style="left:${X(lo)}%;width:${Math.max(.5,X(hi)-X(lo))}%"></i><s style="left:${X(V[k])}%"></s>${near?`<em style="left:${(X(lo)+X(hi))/2}%">${n(lo)} to ${n(hi)}</em>`:`<em style="left:${X(lo)}%">${n(lo)}</em><em style="left:${X(hi)}%">${n(hi)}</em>`}</div></div>`}).join('')+`<p class="m">${esc(C.swing.t)} The vertical mark is the current answer. The ranges are the author’s assumptions.</p>`}};

let IDX=null;const home='index.html';
const bar=id=>`<div class="top"><a href="${home}">Back to all the companies</a>${IDX?`<label style="display:flex;align-items:center;gap:10px"><span>Case</span><select id="go" style="margin:0"><option value="">All cases</option>${IDX.g.map(g=>`<optgroup label="${esc(g[1])}">${IDX.c.filter(c=>c.g===g[0]).map(c=>`<option value="${esc(c.id)}"${c.id===id?' selected':''}>${esc(c.n)}</option>`).join('')}</optgroup>`).join('')}</select></label>`:''}</div>`;
function show(C){document.title=C.n+': the investment case';const P={};for(const k in C.in)P[k]=C.in[k].v;
const secs=C.sec.map((s,i)=>`<section class="band${i%2?'':' soft'}" id="s${i+1}"><div class="wrap"><h2>${C.sec.length>1&&!s.x?`${i+1}. `:''}${esc(s.h)}</h2>${s.b.map((b,j)=>b.t==='set'?(d=>`<div class="set"><label for="in-${b.k}">${esc(d.l)}<output id="o-${b.k}"></output><input type="range" id="in-${b.k}" data-k="${b.k}" min="${d.a}" max="${d.z}" step="${d.st}" value="${d.v}"></label><p>${md(d.note||'')}</p></div>`)(C.in[b.k]):`<div data-b="${i}.${j}"></div>`).join('')}</div></section>`).join('');
app.innerHTML=`<header class="band"><div>${bar(C.id)}<div class="hd"><div class="wrap"><h1>${esc(C.n)}: the investment case</h1>${C.intro.map(p=>`<p>${md(p)}</p>`).join('')}<p class="m">${md(C.meta)}</p></div><div data-b="f"></div></div></div></header>${C.led.length?`<nav class="led" aria-label="The running answer"><ol id="led"></ol></nav>`:''}${secs}<footer class="band"><div class="wrap"><p class="m">${md(C.foot)}</p><p><a href="${home}">Back to all the companies</a></p></div></footer>`;
const slots=[...app.querySelectorAll('[data-b]')].map(e=>{const k=e.dataset.b;if(k==='f')return[e,C.fig];const[i,j]=k.split('.');return[e,C.sec[i].b[j]]});
const draw=()=>{const V=solve(C,P);for(const[e,b]of slots)if(b){const h=B[b.t](b,V,C,P);if(e._h!==h)e.innerHTML=e._h=h}
for(const k in C.in){const o=$('o-'+k);if(o)o.textContent=fmt(C.in[k],P[k])}
if(C.led.length)$('led').innerHTML=C.led.map(a=>`<li><a href="#s${a[0]}" data-s="${a[0]}"><b>${esc(live(a[1],V))}</b>${esc(live(a[2],V))}</a></li>`).join('')};
app.oninput=e=>{const k=e.target.dataset?.k;if(k){P[k]=+e.target.value;draw()}};draw();scrollTo(0,0)}
function list(){document.title='Company cases';app.innerHTML=`<header class="band"><div>${/case\.html$/.test(location.pathname)?`<div class="top"><a href="${home}">Back to the tracker</a></div>`:''}<h1>Company cases</h1></div></header>${IDX.g.map((g,i)=>{const c=IDX.c.filter(c=>c.g===g[0]);return c.length?`<section class="band${i%2?'':' soft'}"><div><h2>${esc(g[1])}</h2><div class="list">${c.map(c=>`<a href="#${esc(c.id)}">${esc(c.n)}<small>${esc(c.q)}</small></a>`).join('')}</div></div></section>`:''}).join('')}`}
app.addEventListener('change',e=>{if(e.target.id==='go')location.hash=e.target.value});
/* section links scroll without touching the hash, which names the company */
app.addEventListener('click',e=>{const a=e.target.closest('a[data-s]');if(a){e.preventDefault();$('s'+a.dataset.s).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}});
const get=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()});
async function route(){const id=location.hash.slice(1);try{IDX=IDX||await get('data/cases/index.json');if(!id)return list();if(!IDX.c.some(c=>c.id===id)){return list()}const own=IDX.c.find(c=>c.id===id).u;if(own)return location.replace(own);show(await get('data/cases/'+id+'.json'))}catch(e){console.error(e);app.innerHTML=`<p class="band">This case didn’t load. <a href="${home}">Back to all the companies</a></p>`}}
if(typeof module==='undefined'){addEventListener('hashchange',route);route()}
}
