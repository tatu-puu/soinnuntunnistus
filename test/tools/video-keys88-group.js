// Kysymykset: korostettujen koskettimien ryhmät, joita erottaa ≥3.5 s hiljaisuus; sävelet = ryhmän unioni.
// Saman unionin peräkkäiset ryhmät (<25 s) yhdistetään (vastauksen jälkeinen toisto).
const fs=require('fs');const L=fs.readFileSync(process.argv[2],'utf8').trim().split('\n').map(l=>{const [t,k]=l.split(' ');return {t:+t,k:k?k.split(',').map(Number):[]}});
const cl=[];let cur=null;
for(const f of L){if(!f.k.length)continue;if(cur&&f.t-cur.e<3.5){cur.e=f.t;f.k.forEach(x=>cur.u.add(x));cur.maxSim=Math.max(cur.maxSim,f.k.length)}else{cur={s:f.t,e:f.t,u:new Set(f.k),maxSim:f.k.length};cl.push(cur);}}
const qs=[];for(const c of cl){const k=[...c.u].sort((a,b)=>a-b).join(',');const q=qs[qs.length-1];if(q&&q.k===k&&c.s-q.e<25){q.e=c.e}else qs.push({k,s:c.s,e:c.e,maxSim:c.maxSim,n:c.u.size});}
const good=qs.filter(q=>q.n>=2&&q.n<=6&&q.e-q.s>=2);
console.error('ryhmiä',cl.length,'kysymyksiä',qs.length,'kelpaa',good.length);
for(const q of qs.filter(q=>!good.includes(q)))console.error('hylätty',q.s,q.e,q.k);
const out=good.map(q=>({from:+(q.s-0.3).toFixed(1),to:+(q.e+2).toFixed(1),notes:q.k.split(',').map(x=>+x+24)}));
fs.writeFileSync(process.argv[3],JSON.stringify(out));
