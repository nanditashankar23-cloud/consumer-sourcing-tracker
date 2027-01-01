// Reads public RSS feeds once a day and keeps headlines about tracked companies, plus consumer brands not tracked yet.
import fs from 'node:fs';
const FEEDS=(process.env.FEEDS||'https://entrackr.com/rss,https://inc42.com/feed/').split(',');
const C=JSON.parse(fs.readFileSync('data/companies.json','utf8')),file='data/news.json',old=JSON.parse(fs.readFileSync(file,'utf8'));
const un=s=>s.replace(/<!\[CDATA\[|\]\]>/g,'').replace(/<[^>]+>/g,'').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(+n)).replace(/&quot;/g,'"').replace(/&apos;|&#x27;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').trim();
const tag=(x,t)=>un((x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))||[])[1]||'');
const consumer=/\b(D2C|skincare|beauty|cosmetics?|haircare|personal care|snacks?|protein|nutrition|supplements?|ice cream|beverage|apparel|fashion|jewell?ery|footwear|pet ?care|baby ?care|consumer brand)\b/i,event=/\b(raises?|raised|secures?|bags|funding|seed|series [a-e]|revenue|profit|loss(es)?|acquires?|stake|launch(es)?|quick commerce)\b/i;
const sold=/Cosmix|True Elements|Go Zero|Wellbeing Nutrition|Innovist|Bare Anatomy|Minimalist|\bPlix\b|OZiva|Yoga Bar|Mother Sparsh|Dermatouch|SkinKraft|Earth Rhythm|Aminu|Pahadi Local|Forest Essentials|4700BC|AloFrut|Vedix|Simply Nam|82.?E\b|Fang Oral|Couch Commerce|Reginald Men/i; // controlled by a larger group, so left out
const seen=new Map(old.items.map(i=>[i.u,i]));let ok=0,added=0;
for(const f of FEEDS){
  try{
    const xml=f.startsWith('http')?await fetch(f,{signal:AbortSignal.timeout(30000)}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.text()}):fs.readFileSync(f,'utf8');
    const items=xml.match(/<item[\s>][\s\S]*?<\/item>/g)||[];if(!items.length)throw Error('no items found');ok++;
    for(const x of items){
      const t=tag(x,'title'),u=tag(x,'link'),d=new Date(tag(x,'pubDate'));
      if(!t||!/^https:\/\//.test(u)||isNaN(d)||seen.has(u))continue;
      const c=Object.keys(C).filter(k=>new RegExp(C[k].match).test(t));
      if(!c.length&&sold.test(t))continue;
      if(!c.length&&!(consumer.test(t)&&event.test(t)))continue;
      seen.set(u,{d:d.toISOString().slice(0,10),t:t.slice(0,220),u,c});added++;
    }
  }catch(e){console.log(`Could not read ${f}: ${e.message}`)}
}
if(!ok)throw Error('No feed could be read, so the headlines were left as they were.');
const cut=new Date(Date.now()-180*864e5).toISOString().slice(0,10);
fs.writeFileSync(file,JSON.stringify({updated:new Date().toISOString(),items:[...seen.values()].filter(i=>i.d>=cut).sort((a,b)=>b.d.localeCompare(a.d))},null,1)+'\n');
console.log(`Added ${added} headlines.`);
