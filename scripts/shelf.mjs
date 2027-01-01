// Adds daily Blinkit, Zepto and Instamart readings from a CSV file or link.
// Columns: date,app,city,area,search,brand,stock,price,position,sponsored   stock is in, out or unlisted (not among the results).
// This script does not visit the quick commerce apps.
import fs from 'node:fs';
const src=process.env.SHELF_CSV_URL,file='data/shelf.json',APPS=['Blinkit','Zepto','Instamart'];
if(!src){console.log('No shelf data link is set, so the shelf numbers were left as they were.');process.exit(0)}
const text=src.startsWith('http')?await fetch(src,{signal:AbortSignal.timeout(30000)}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.text()}):fs.readFileSync(src,'utf8');
const split=l=>(l.match(/("([^"]|"")*"|[^,]*)(,|$)/g)||[]).slice(0,10).map(c=>c.replace(/,$/,'').replace(/^"|"$/g,'').replace(/""/g,'"').trim());
const [head,...lines]=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean);
if(split(head).join().toLowerCase()!=='date,app,city,area,search,brand,stock,price,position,sponsored')throw Error('The first row must be: date,app,city,area,search,brand,stock,price,position,sponsored');
const C=JSON.parse(fs.readFileSync('data/companies.json','utf8')),id=b=>Object.keys(C).find(k=>k===b.toLowerCase()||C[k].n.toLowerCase()===b.toLowerCase());
const today=new Date(Date.now()+5.5*36e5).toISOString().slice(0,10),old=JSON.parse(fs.readFileSync(file,'utf8')),m=new Map(),key=r=>[r.d,r.app,r.city,r.area,r.q,r.b].join('|');old.rows.forEach(r=>m.set(key(r),r));let bad=0,n=0;
for(const l of lines){const [d,a,city,area,q,b,s,p,pos,ad]=split(l),app=APPS.find(x=>x.toLowerCase()===a?.toLowerCase().replace('swiggy ','')),k=id(b||''),st=s?.toLowerCase();
  if(!/^\d{4}-\d\d-\d\d$/.test(d)||isNaN(Date.parse(d))||d>today||!app||!city||!area||!q||!k||!['in','out','unlisted'].includes(st)||(p&&!(+p>0))||(pos&&!(+pos>0))){bad++;continue}
  const r={d,app,city,area,q:q.toLowerCase(),b:k,s:st,p:p?+p:null,r:pos?+pos:null,ad:/^(yes|1|true)$/i.test(ad||'')?1:0};m.set(key(r),r);n++}
if(!n&&lines.length)throw Error('None of the rows could be used. Check the columns against the README.');
const rows=[...m.values()].sort((a,b)=>a.d.localeCompare(b.d)),last=rows.at(-1)?.d||null;
fs.writeFileSync(file,JSON.stringify({updated:last,rows})+'\n');console.log(`Read ${n} rows and skipped ${bad}.`);
