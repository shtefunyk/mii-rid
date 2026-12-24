// Каркас сайту роду. Дані сюди не пишемо: вони в data/*.json, а сайт збирає build.sh або build.ps1.
(()=>{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const NOW=new Date().getFullYear(),ERR=[],bad=(t,w=0)=>ERR.push([w,t]);let DB,ST,PV;
const inl=(i,f)=>{const t=$(i)?.textContent.trim();if(!t)return null;try{return JSON.parse(t)}catch(e){throw`Файл data/${f} пошкоджено: ${e.message}`}};
try{DB=inl('d-people','people.json');ST=inl('d-story','story.json');PV=inl('d-private','private.json');if(!DB?.people?.length||!ST)throw'База ще порожня. Попроси Claude додати першу людину.'}
catch(e){$('wait').textContent=String(e);document.documentElement.dataset.errors='1';console.error(e);return}
$('wait').remove();

/* ---------- збирання й перевірка бази ---------- */
const FULL=!!PV,CFG=ST.config||{};PV=PV||{};DB.families=DB.families||[];DB.sources=DB.sources||{};
for(const k of['chron','eras','facts','houses','hyps','log','places','stories'])ST[k]=ST[k]||[];ST.pop=ST.pop||{};
const old=p=>!p.dy&&!p.d&&p.by>=NOW-100,OPEN=new Set(['id','n','s','f','m','st','liv','nk','rel']);
/* у відкритих файлах про живих дозволено лише ім’я та місце в роду */
DB.people.forEach(p=>{const x=Object.keys(p).filter(k=>!OPEN.has(k));if(p.liv&&x.length)bad(`${p.n} (${p.id}): жива людина, а у people.json є ${x.join(', ')}. Перенеси в private.json`);if(!p.liv&&old(p))bad(`${p.n} (${p.id}): рік народження ${p.by}, смерті не записано. Познач liv і перенеси дані в private.json або впиши смерть у поле d`)});
{const L=new Set(DB.people.filter(p=>p.liv).map(p=>p.id));DB.families.forEach(f=>{if((L.has(f.h)||L.has(f.w))&&Object.keys(f).some(k=>k!=='h'&&k!=='w'))bad(`Шлюб ${f.h} і ${f.w}: є жива людина, подробиці перенеси в private.json`)});
 const at={chron:x=>[x.p],facts:x=>[x[4]],log:x=>[x[2]],hyps:x=>[x[2]],houses:x=>x.p||[],stories:x=>[...JSON.stringify(x).matchAll(/\[\[([^|\]]+)\|/g)].map(m=>m[1])};
 for(const k in at)ST[k].forEach(x=>at[k](x).forEach(i=>{if(L.has(i))bad(`story.json, ${k}: запис про живу людину ${i}. Перенеси в private.json`)}));
 /* справжнє ім’я живої людини не має прозвучати у відкритих текстах */
 const raw=JSON.stringify([DB,ST]);DB.people.forEach(p=>{const n=PV.people?.[p.id]?.n;if(p.liv&&n&&n!==p.n&&n.includes(' ')&&raw.includes(n))bad(`${p.id}: повне ім’я живої людини є у відкритих файлах (people.json або story.json). Прибери або заміни`)});
 /* без дат і без позначки liv: чи точно людина давно померла */
 const K={};DB.people.forEach(p=>[p.f,p.m].forEach(i=>i&&(K[i]=K[i]||[]).push(p)));const Y=NOW-85,ID=Object.fromEntries(DB.people.map(p=>[p.id,p])),
 past=(p,w=[])=>!w.includes(p.id)&&((K[p.id]||[]).some(c=>c.by<=Y||past(c,[...w,p.id]))||(p.ev||[]).some(e=>e[0]<=Y-15)||[p.f,p.m].some(i=>ID[i]?.by<=NOW-150)||DB.families.some(f=>(f.h===p.id||f.w===p.id)&&(f.y<=Y-15||ID[f.h===p.id?f.w:f.h]?.by<=NOW-115)));
 DB.people.forEach(p=>{if(!p.liv&&!p.by&&!p.dy&&!p.d&&!past(p))bad(`${p.n} (${p.id}): не видно, чи людина жива. Познач liv або впиши смерть у поле d, хоч «дата невідома»`)})}
{const B={};DB.people.forEach(p=>{if(B[p.id])bad('Повторюється id '+p.id);B[p.id]=p});
 for(const i in PV.people||{})B[i]?Object.assign(B[i],PV.people[i]):bad(`private.json: немає людини ${i} у people.json`);
 (PV.families||[]).forEach(f=>{const o=DB.families.find(x=>x.h===f.h&&x.w===f.w);o?Object.assign(o,f):DB.families.push(f)});
 Object.assign(DB.sources,PV.sources);for(const k of['chron','facts','log','hyps','houses','places','stories'])ST[k]=ST[k].concat(PV[k]||[]);ST.chron.sort((x,y)=>x.k-y.k);
 DB.people=Object.values(B);DB.people.forEach(p=>{if(p.liv&&!FULL)p.hid=1});
 const who=p=>`${p.n} (${p.id})`,S=DB.sources;
 DB.people.forEach(p=>{if(!p.n||!/^[mf]$/.test(p.s))bad(`${p.id}: потрібні n (ім’я) і s (m або f)`);if(!/^(doc|mem|hyp)$/.test(p.st))bad(`${who(p)}: st має бути doc, mem або hyp`);p.n=p.n||p.id;
  for(const[k,s]of[['f','m'],['m','f']])if(p[k]){const q=B[p[k]];if(!q){bad(`${who(p)}: немає людини ${p[k]}`);delete p[k];continue}if(q.s!==s)bad(`${who(p)}: ${k==='f'?'батько':'мати'} ${q.n} має стать ${q.s}`);if(p.by&&q.by){const d=p.by-q.by;if(d<13)bad(`${who(p)}: ${q.n} старший чи старша лише на ${d} р.`);else if(d>(k==='f'?75:52))bad(`${who(p)}: різниця з ${q.n} ${d} р., перевір`,1)}if(p.by&&q.dy&&p.by>q.dy+(k==='f'?1:0))bad(`${who(p)}: ${q.n} на той час уже не було в живих`)}
  if(p.by&&p.dy&&(p.dy<p.by||p.dy-p.by>110))bad(`${who(p)}: роки ${p.by}–${p.dy} неможливі`);
  if(p.st==='doc'&&!p.hid&&!(p.ev||[]).some(e=>e[2])&&!(p.im||[]).length)bad(`${who(p)}: стоїть «є документ», але жодна подія не має джерела`,1);
  p.ev=(p.ev||[]).filter(e=>Array.isArray(e));for(const e of[...p.ev.map(e=>e[2]),...(p.men||[]).map(e=>e[1]),...(p.im||[]).map(e=>e[4])])if(e&&!S[e])bad(`${who(p)}: немає джерела ${e}`)});
 const done={},walk=(i,way)=>{if(way.includes(i)){const c=B[way[way.length-1]];bad(`Коло в батьках: ${[...way,i].join(' → ')}`);delete c.f;delete c.m;return}if(done[i])return;[B[i].f,B[i].m].forEach(x=>x&&B[x]&&walk(x,[...way,i]));done[i]=1};DB.people.forEach(p=>walk(p.id,[]));
 const seen=new Set;DB.families=DB.families.filter(f=>{const k=f.h+'+'+f.w;if(!B[f.h]||!B[f.w]){bad(`Шлюб ${k}: немає такої людини`);return false}if(seen.has(k)){bad(`Шлюб ${k} записано двічі`);return false}seen.add(k);if(f.src&&!S[f.src])bad(`Шлюб ${k}: немає джерела ${f.src}`);return true});
 const ref=(t,i)=>{if(i&&!B[i]){bad(`story.json, ${t}: немає людини ${i}`);return false}return true};
 ST.chron.forEach(c=>{if(!ref('chron',c.p))delete c.p});ST.facts.forEach(c=>ref('facts',c[4]));ST.log.forEach(c=>{if(!ref('log',c[2]))c.length=2});ST.hyps=ST.hyps.filter(h=>ref('hyps',h[2]));ST.houses.forEach(h=>h.p=(h.p||[]).filter(i=>ref('houses',i)));
 const PL=new Set(ST.places.map(p=>p.id));ST.places.forEach(p=>{if(!(Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180&&p.n))bad(`Місце ${p.id}: потрібні n, lat, lon`);if(p.to&&!PL.has(p.to)){bad(`Місце ${p.id}: немає місця ${p.to}`);delete p.to}});ST.places=ST.places.filter(p=>p.n&&p.lat!=null&&p.lon!=null);
 if(!B[CFG.me])bad('story.json, config.me: вкажи id людини, від якої будуємо дерево')}
document.documentElement.dataset.errors=ERR.filter(e=>!e[0]).length;ERR.forEach(e=>console[e[0]?'warn':'error']('База: '+e[1]));

/* ---------- люди ---------- */
const ALL=DB.people,P=Object.fromEntries(ALL.map(p=>[p.id,p])),F=DB.families,S=DB.sources,ME=P[CFG.me]?CFG.me:ALL[0].id;
const COL={},cl=p=>'c'+(COL[p.id]??4)+(p.st==='hyp'?' hyp':p.st==='doc'?' doc':'');
const yrs=p=>{if(p.hid)return'';const a=p.by?(p.ap?'бл. ':'')+p.by:'';return p.dy?(a||'?')+'–'+(p.dap?'бл. ':'')+p.dy:p.d&&a?a+'–?':a||'роки невідомі'};
const base=n=>n.replace(/\s*\(.*?\)/g,'').split(', ')[0];
const maiden=p=>{const m=p.s==='f'&&p.n.match(/^\S+ .*\S \(([^)?]+)\)$/);return m?m[1]:base(p.n).split(' ').pop()};
const nm=p=>{const w=base(p.n).split(' ');return w.length>1?[w[0],maiden(p)]:[w[0],'']};
const short=p=>nm(p).join(' ').trim();
const maybe=p=>!p.dy&&p.by>=NOW-100; // міг дожити до сьогодні: про смерть не пишемо
const byY=(a,b)=>(a.by||9999)-(b.by||9999);
const KD={};ALL.forEach(p=>['f','m'].forEach(k=>p[k]&&(KD[p[k]]=KD[p[k]]||[]).push(p)));Object.values(KD).forEach(a=>a.sort(byY));
const kids=i=>KD[i]||[],sibs=p=>[...new Set([...(p.f?kids(p.f):[]),...(p.m?kids(p.m):[])])].filter(x=>x!==p).sort(byY);
const fams=i=>F.filter(f=>f.h===i||f.w===i),mate=(f,i)=>P[f.h===i?f.w:f.h];
/* предки: номер за системою Соси, 1 — я, 2n — батько, 2n+1 — мати */
const N={},NUM={};(function w(i,n){if(!P[i])return;N[n]=P[i];NUM[i]=NUM[i]||n;w(P[i].f,2*n);w(P[i].m,2*n+1)})(ME,1);
const gen=n=>Math.floor(Math.log2(n)),DIRECT=Object.keys(N).map(Number).sort((a,b)=>a-b);
/* спорідненість зі мною */
const ORD=['','рідний','двоюрідний','троюрідний','чотириюрідний','п’ятиюрідний','шестиюрідний','семиюрідний'];
const adj=(d,f)=>ORD[d]?ORD[d].replace(/ий$/,f?'а':'ий'):f?'далека':'далекий';
const pra=(k,f)=>'пра'.repeat(Math.max(0,k))+(f?'баба':'дід');
const cap=s=>s[0].toUpperCase()+s.slice(1);
function kin(p){
 const f=p.s==='f';if(p.id===ME)return'Це ти';
 let best=null;const seen=new Set;let q=[[p.id,0]];
 while(q.length&&!best){const nx=[];for(const[i,b]of q){if(!P[i]||seen.has(i))continue;seen.add(i);if(NUM[i]){const a=gen(NUM[i]);if(!best||a<best[0])best=[a,b]}nx.push([P[i].f,b+1],[P[i].m,b+1])}q=nx.filter(x=>x[0])}
 if(!best)return'';const[a,b]=best,d=a-b;
 if(b===0)return a===1?(f?'Мати':'Батько'):cap(pra(a-2,f));
 if(a===0)return f?'Донька':'Син';
 if(d===0)return cap(adj(b,f)+(f?' сестра':' брат'));
 if(d===1)return cap(adj(b,f)+(f?' тітка':' дядько'));
 if(d>1)return cap(adj(b+1,f)+' '+pra(d-2,f));
 if(d===-1)return cap(adj(a,f)+(f?' племінниця':' племінник'));
 return cap(adj(a,f)+' внучат'+(f?'а племінниця':'ий племінник'))}
const REL={};ALL.forEach(p=>REL[p.id]=kin(p));
function rel(p){if(REL[p.id])return REL[p.id];const f=fams(p.id).find(f=>REL[mate(f,p.id).id]);if(f){const o=mate(f,p.id);return(p.s==='f'?'Дружина: ':'Чоловік: ')+short(o)+', '+REL[o.id].toLowerCase()}
 if(p.nk)return'Однофамільці, зв’язок не з’ясовано';
 return p.rel||'Близьке коло родини'}
/* шлях до мене: найближчий прямий предок людини (або вона сама) і ланцюжок до нього */
const up=i=>{let q=[[i]],best=null;const seen=new Set;while(q.length&&!best){const nx=[];for(const c of q){const j=c[c.length-1];if(seen.has(j))continue;seen.add(j);if(NUM[j]&&(!best||gen(NUM[j])<gen(NUM[best[best.length-1]])))best=c;[P[j].f,P[j].m].forEach(x=>x&&P[x]&&nx.push([...c,x]))}q=nx}return best};
const TOP={},VIA={};ALL.forEach(p=>{let c=up(p.id);if(!c){const f=fams(p.id).find(f=>up(mate(f,p.id).id));if(f){VIA[p.id]=mate(f,p.id).id;c=up(VIA[p.id])}}if(c)TOP[p.id]=c});
const top=i=>TOP[i]&&TOP[i][TOP[i].length-1],side=i=>{const n=NUM[top(i)]||0,g=gen(n||1);return g<2?'':(n>>(g-1))===2?'татова лінія':'мамина лінія'};
/* колір гілки: 0–3 — роди чотирьох дідів і баб, 5 — я, брати, сестри й нащадки, 4 — зв’язок невідомий */
ALL.forEach(p=>{const c=TOP[p.id];if(!c)return;const n=NUM[c[c.length-1]],g=gen(n);COL[p.id]=g===0||g===1&&c.length>1?5:g===1?(n===2?0:2):(n>>(g-2))-4});
function way(p){const c=TOP[p.id];if(!c||p.id===ME)return'';const t=c[c.length-1],a=[];for(let n=NUM[t];n>=1;n>>=1)a.unshift(N[n]);
 const dn=c.slice(0,-1).reverse().map(i=>P[i]),mid=dn.length&&t!==ME,st=(x,cls,ex)=>`<span class="st ${cls||''}">${x.id===ME?'<b>Ти</b>':lk(x.id,short(x))}<small>${esc(ex||(x.id===ME?'':(REL[x.id]||'').toLowerCase()))}</small></span>`;
 const steps=[...a.map((x,k)=>st(x,mid&&k===a.length-1?'cm':'',mid&&k===a.length-1?'спільний предок':'')),...dn.map(x=>st(x)),...(VIA[p.id]?[st(p,'',p.s==='f'?'дружина':'чоловік')]:[])];
 return`<div class="kin">${steps.join('<i aria-hidden="true">→</i>')}</div>${mid&&!NUM[p.id]?`<button class="btn" data-go="${t}">Показати спільного предка в дереві</button>`:''}`}
const pill=(p,ex='',c='')=>!p?'':`<button class="pill ${cl(p)} ${c}" data-p="${p.id}">${esc(short(p))} <small>${esc(ex||yrs(p))}</small></button>`;
const lk=(i,t)=>!P[i]?esc(t||''):`<button class="lk" data-p="${i}">${esc(t||short(P[i]))}</button>`;
const src=k=>{const s=S[k];return!s?'':s.u?`<small><a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a></small>`:`<small>${esc(s.t)}</small>`};
const rich=s=>esc(s).replace(/\[\[(\w+)\|(.+?)\]\]/g,(_,i,x)=>!P[i]?x:`<button class="lk" data-p="${i}">${x}</button>`);
const LV=['','дуже низька','низька','середня','висока','майже певно'],m5=n=>`<div class="m5">${[1,2,3,4,5].map(i=>`<i class="${i<=n?'y':''}"></i>`).join('')} впевненість ${LV[n]}</div>`;
const bar=(l,v,m,t,c='')=>`<div class="br ${c}"><span>${l}</span><span class="bt"><b style="width:${v/m*100}%"></b></span><span>${t}</span></div>`;

const pic=f=>(window.__IMG&&window.__IMG[f])||'img/'+f;
/* ---------- картка ---------- */
let sel=null,back=null;
function card(i,focus=true){const p=P[i],c=$('card'),ff=fams(i),kk=kids(i),ss=sibs(p);if(!p)return;sel=i;
 const st={doc:'Є запис у книзі чи документі',mem:'Зі слів родини',hyp:'Гіпотеза, ще не доведено'}[p.st];
 const dl=[p.hid?['Дати','приховано у відкритій версії']:['Народження',p.b||'ще не знаємо'],p.d?['Смерть',p.d]:p.liv||maybe(p)?0:['Смерть','ще не знаємо'],p.pl||p.h?['Місце',[p.pl,p.h&&(/^\d/.test(p.h)?'двір № ':'')+p.h].filter(Boolean).join(', ')]:0,p.alt?['У записах',p.alt]:0,['Звідки знаємо',st]].filter(Boolean);
 const ev=(p.ev||[]).slice().sort((a,b)=>a[0]-b[0]),sec=(t,h)=>h?`<section><h3>${t}</h3>${h}</section>`:'',pl=a=>a.length?`<div class="pills">${a.join('')}</div>`:'';
 c.className=cl(p);c.hidden=false;
 c.innerHTML=`<div class="h"><div><small>${esc(rel(p))}${side(i)?' · '+side(i):''}</small><h2>${esc(p.n)}</h2><p>${esc(yrs(p))}${p.dy&&p.by&&p.dy>p.by?`, прожито ${p.ap||p.dap?'близько ':''}${p.dy-p.by} р.`:''}</p></div><button class="x" aria-label="Закрити картку">×</button></div>${p.ph?`<button class="zm foto" data-img="${esc(p.ph)}" aria-label="Збільшити фото"><img src="${esc(pic(p.ph))}" alt="${esc(p.n)}"></button>`:''}
 <div class="cb"><div class="pills"><a class="btn" href="#family-${i}">Уся родина</a>${NUM[i]?`<button class="btn" data-go="${i}">Показати в дереві</button>`:''}</div>
 ${p.bio?`<p>${esc(p.bio)}</p>`:''}<dl>${dl.map(x=>`<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl>
 ${sec('Як ми споріднені',way(p))}
 ${sec('Батьки',pl([p.f,p.m].filter(Boolean).map(x=>pill(P[x])))||(p.liv?'':'<p class="lead">Ще не знайдені</p>'))}
 ${sec('Шлюб',ff.map(f=>`<div class="mn">${pill(mate(f,i),f.date||'')}<small>${[f.ah?`Йому ${f.ah}, їй ${f.aw}`:'',esc(f.n||''),esc(f.gap||'')].filter(Boolean).join('. ')}</small></div>`).join(''))}
 ${sec(`Діти, ${kk.length}`,pl(kk.map(k=>pill(k))))}${sec('Брати й сестри',pl(ss.map(k=>pill(k))))}
 ${sec('Події життя',ev.map(e=>`<div class="tl"><b>${e[0]}</b><span>${esc(e[1])}${src(e[2])}</span></div>`).join(''))}
 ${sec('Знімок запису',(p.im||[]).map(m=>`<figure class="rec"><button class="zm" data-img="${esc(m[0])}" aria-label="Збільшити знімок"><img src="${esc(pic(m[0]))}" alt="${esc(m[1])}" loading="lazy"></button><figcaption><small>${esc(m[1])}. Натисни, щоб збільшити.</small>${m[2]?`<p lang="la"><i>${esc(m[2])}</i></p>`:''}<p>${esc(m[3])}</p>${src(m[4])}</figcaption></figure>`).join(''))}
 ${sec('На тлі історії',epoch(p))}
 ${sec('Згадки та уточнення',(p.men||[]).map(e=>`<div class="mn">${esc(e[0])}${src(e[1])}</div>`).join(''))}
 ${sec('Що ще з’ясувати',(p.q||[]).map(e=>`<div class="qq">${esc(e)}</div>`).join(''))}</div>`;
 c.scrollTop=0;document.body.classList.add('open');mark();if(view==='tree'){sized();reveal(i)}if(focus)c.focus({preventScroll:true})}
function hide(){sel=null;$('card').hidden=true;document.body.classList.remove('open');mark();if(view==='tree')sized();if(back&&back.isConnected)back.focus({preventScroll:true})}
const mark=()=>{const on=new Set;for(let n=NUM[sel]||NUM[top(sel)]||0;n>1;n>>=1)on.add(n);document.querySelectorAll('#world [data-p]').forEach(e=>e.classList.toggle('sel',e.dataset.p===sel));document.querySelectorAll('#world .ln').forEach(e=>e.classList.toggle('on',on.has(+e.dataset.l)))};

/* ---------- дерево ---------- */
const stage=$('stage'),world=$('world'),V={k:.72,x:0,y:0,mode:'tree',fit:'all',b:[0,0,0,0]};let sw=0,sh=0;
const PY=78,PX0=206;let PX=PX0,pos={},VT=false; // VT — вертикальне дерево на телефоні: тато вгорі, мама внизу
function layout(){VT=phone();pos={1:[0,0]};for(const r of[2,3]){if(!N[r])continue;let row=0;const t={};(function lay(n){const ks=[2*n,2*n+1].filter(k=>N[k]);const y=ks.length?ks.map(lay).reduce((a,b)=>a+b)/ks.length:row++*(VT?130:PY);t[n]=y;return y})(r);const s=r===2?-1:1,mid=VT?(Math.min(...Object.values(t))+Math.max(...Object.values(t)))/2:t[r];for(const n in t)pos[n]=VT?[t[n]-mid,s*(gen(n)*112+14)]:[s*gen(n)*PX,t[n]-t[r]]}
 PX=PX0;if(!VT){ // розтягуємо дерево під форму екрана: на широкому вшир, на вертикальному iPad угору
  const q=Object.values(pos),c=a=>Math.max(...a)-Math.min(...a),cols=c(q.map(a=>a[0]))/PX0+1,rows=c(q.map(a=>a[1]))+80,w=stage.clientWidth,h=stage.clientHeight-150;
  PX=Math.max(PX0,Math.min(300,Math.floor(w/(h/rows)/cols)-4));const sy=Math.max(1,Math.min(1.5,h/(w/(cols*PX0))/rows));for(const n in pos){pos[n][0]*=PX/PX0;pos[n][1]*=sy}}
 const q=Object.values(pos),mx=VT?70:PX/2+10,my=VT?84:40;V.b=[Math.min(...q.map(a=>a[0]))-mx,Math.min(...q.map(a=>a[1]))-my,Math.max(...q.map(a=>a[0]))+mx,Math.max(...q.map(a=>a[1]))+my]}
function drawTree(){layout();let l='',h='';for(const k in pos){const n=+k,p=N[n],[x,y]=pos[n],s=(VT?y:x)<0?-1:1,W=VT?61:PX/2-12;if(n===1)continue;
 const[a,b]=nm(p),par=n>>1,[u,v]=pos[par],x1=par===1?s*54:u+s*W,x2=x-s*W,m=(x1+x2)/2;const v1=par===1?s*54:v+s*33,v2=y-s*33,vm=(v1+v2)/2;l+=`<path class="ln c${COL[p.id]??4}" data-l="${n}" d="${VT?`M${u} ${v1}C${u} ${vm} ${x} ${vm} ${x} ${v2}`:`M${x1} ${v}C${m} ${v} ${m} ${y} ${x2} ${y}`}"/>`;
 h+=`<button class="nd ${cl(p)}${(b||a).length>6?' lo':''}" data-p="${p.id}" data-n="${n}" style="left:${x-W}px;top:${y-33}px;width:${2*W}px;--fs:${Math.max(VT?9:16,Math.min(VT?24:36,Math.floor((2*W-14)/(b||a).length/.67)))}px" aria-label="${esc(p.n+', '+yrs(p))}"><i>${p.ph?`<img src="${esc(pic(p.ph))}" alt="">`:esc(a[0])}</i><span class="near"><b>${esc(a)}</b>${b?`<b>${esc(b)}</b>`:''}<small>${esc(yrs(p))}</small></span><b class="far">${esc(b||a)}</b></button>`;}
 world.classList.toggle('vt',VT);$('v-tree').classList.toggle('vt',VT);world.innerHTML=`<svg width="2" height="2" aria-hidden="true">${l}</svg>${h}${meB()}`;mark();put()}
const meB=(s='')=>{const n=nm(P[ME])[0];return`<button class="me" style="${s}--mf:${Math.min(1,6/n.length).toFixed(2)}" data-p="${ME}"><span>${esc(n)}</span><br><small>${P[ME].by||''}</small></button>`};
/* коло предків */
function drawKolo(){V.b=[-594,-594,594,594];const R=[86,176,272,374,480,588],T=Math.PI/180,pt=(r,a)=>(r*Math.cos(a*T)).toFixed(1)+' '+(r*Math.sin(a*T)).toFixed(1);let s='';
 for(let g=1;g<=5;g++){const c=1<<g,da=360/c,r=R[g-1],r2=R[g];for(let k=0;k<c;k++){const n=c+k,a=90+k*da,b=a+da,m=(a+b)/2,mm=m%360,rm=(r+r2)/2,d=`M${pt(r,a)}A${r} ${r} 0 0 1 ${pt(r,b)}L${pt(r2,b)}A${r2} ${r2} 0 0 0 ${pt(r2,a)}Z`,p=N[n];
  if(!p){s+=`<path class="gapp" d="${d}"/>`;continue}
  const[w,u]=nm(p),t=(y,z,x,c='')=>`<text y="${y}" class="${c}" ${c?'':`font-size="${z}"`}>${esc(x)}</text>`;let o,rot;
  if(g<4){rot=(m+270)%360-180;if(g===1)rot=mm<270&&mm>90?-90:90;else if(Math.abs(rot)>90)rot+=180;o=t(-9,17-g,w)+t(9,17-g,u)+(p.by?t(26,0,yrs(p),'y'):'')}
  else{rot=mm<90||mm>270?m:m+180;o=g===4?t(-3,13,w)+t(12,13,u):t(4,12,u?w[0]+'. '+u:w)}
  s+=`<g class="sec ${cl(p)}" data-p="${p.id}" tabindex="0" role="button" aria-label="${esc(p.n+', '+yrs(p))}"><path d="${d}"/><g transform="translate(${pt(rm,m)}) rotate(${rot.toFixed(1)})">${o}</g></g>`}}
 world.classList.remove('vt');$('v-tree').classList.remove('vt');world.innerHTML=`<svg width="2" height="2">${s}</svg>${meB('transform:scale(1.45);')}`;mark();put()}
const put=()=>{const[a,b,c,d]=V.b;V.x=Math.max(-c*V.k,Math.min(-a*V.k,V.x));V.y=Math.max(-d*V.k,Math.min(-b*V.k,V.y)); // дерево не можна загубити за краєм
 world.style.transform=`translate(${V.x}px,${V.y}px) scale(${V.k})`;world.classList.toggle('far',V.k<.62);world.classList.toggle('tiny',V.k<.34)};
const glide=()=>{world.classList.add('go');put();setTimeout(()=>world.classList.remove('go'),380)};
function zoom(f,cx=0,cy=0){V.fit='';const k=Math.min(2.4,Math.max(.1,V.k*f)),r=k/V.k;V.x=cx-(cx-V.x)*r;V.y=cy-(cy-V.y)*r;V.k=k}
const phone=()=>innerWidth<700;
/* V.fit пам’ятає, що саме вміщено в екран: 'all', 'l' (тато), 'r' (мама) або '' після ручного руху */
function fit(s='all'){const w=stage.clientWidth,h=stage.clientHeight;if(!w)return;sw=w;sh=h;let b=V.b;
 if(s!=='all'&&V.mode==='tree'){const r=s==='l'?2:3,q=Object.keys(pos).map(Number).filter(n=>n>1&&n>>(gen(n)-1)===r).map(n=>pos[n]),f=(k,g)=>g(...q.map(a=>a[k]));b=VT?[f(0,Math.min)-70,f(1,Math.min)-50,f(0,Math.max)+70,f(1,Math.max)+50]:[Math.min(f(0,Math.min)-PX/2,r===2?0:-60),f(1,Math.min)-40,Math.max(f(0,Math.max)+PX/2,r===2?60:0),f(1,Math.max)+40]}
 const lg=document.querySelector('.legend'),top=phone()?(VT&&V.mode==='tree'?60:100):72,bot=phone()?(sel?70:VT&&V.mode==='tree'?194:118):(sel?52:(lg.offsetHeight||44)+8)+18;
 V.k=Math.min((w-16)/(b[2]-b[0]),Math.max(80,h-top-bot)/(b[3]-b[1]),1);V.x=-(b[0]+b[2])/2*V.k;V.y=-(b[1]+b[3])/2*V.k+(top-bot)/2;V.fit=s;
 if(s!=='all'&&V.k<.3&&V.mode==='tree'){const p=pos[s==='l'?2:3];V.k=.45;V.x=-p[0]*V.k;V.y=-(p[1]+(VT?(s==='l'?-1:1)*260:0))*V.k;V.fit=''}}
/* полотно змінило розмір (відкрилась картка, повернули iPad): те, що видно, лишається на місці, а вміщене вміщується знову */
function sized(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||w===sw&&h===sh)return;V.x-=(w-sw)/2;V.y-=(h-sh)/2;sw=w;sh=h;put();void world.offsetWidth;if(V.fit){const{k,x,y}=V;fit(V.fit);if(sel&&V.k<.2&&k>V.k)Object.assign(V,{k,x,y});glide()}} // коли картка лишає мало місця, масштаб не зменшуємо до нечитабельного
function reveal(i){const n=NUM[i];if(!n||V.mode==='kolo'||!pos[n])return;const w=stage.clientWidth,h=stage.clientHeight,x=w/2+V.x+pos[n][0]*V.k,y=h/2+V.y+pos[n][1]*V.k,mx=(VT?61:PX/2-12)*V.k+8,nx=Math.max(mx,Math.min(w-mx,x)),ny=Math.max(78+33*V.k,Math.min(h-66-33*V.k,y));if(nx!==x||ny!==y){V.x+=nx-x;V.y+=ny-y;glide()}}
function home(){fit();if(V.mode==='tree'){V.k=Math.max(V.k,phone()?.62:.8);V.x=V.y=0;V.fit=''}}
function center(i){const n=NUM[i];if(!n||V.mode==='kolo')return;V.fit='';V.k=Math.max(V.k,.8);V.x=-pos[n][0]*V.k;V.y=-pos[n][1]*V.k;glide()}
function mode(m){V.mode=m;$('m-tree').setAttribute('aria-pressed',m==='tree');$('m-kolo').setAttribute('aria-pressed',m==='kolo');m==='tree'?drawTree():drawKolo();fit();put()}
$('m-tree').onclick=()=>mode('tree');$('m-kolo').onclick=()=>mode('kolo');
$('z-in').onclick=()=>{zoom(1.35);glide()};$('z-out').onclick=()=>{zoom(1/1.35);glide()};
$('z-me').onclick=()=>{home();glide()};
for(const[b,s]of[['z-all','all'],['s-l','l'],['s-r','r']])$(b).onclick=()=>{if(s!=='all'&&V.mode!=='tree')mode('tree');fit(s);glide()};
const at=e=>{const r=stage.getBoundingClientRect();return[e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2]};
/* тачпад: два пальці рухають, щипок наближає; коліщатко миші наближає */
stage.addEventListener('wheel',e=>{e.preventDefault();const pad=!e.ctrlKey&&(e.deltaX||(e.wheelDeltaY?e.wheelDeltaY===-3*e.deltaY:!e.deltaMode));
 if(pad){V.fit='';V.x-=e.deltaX;V.y-=e.deltaY}else{const d=e.deltaY*(e.deltaMode?18:1);zoom(Math.exp(-Math.max(-160,Math.min(160,d))*(e.ctrlKey?.008:.0022)),...at(e))}put()},{passive:false});
stage.addEventListener('dblclick',e=>{if(!e.target.closest('[data-p]')){zoom(1.7,...at(e));glide()}});
for(const g of['gesturestart','gesturechange'])$('v-tree').addEventListener(g,e=>e.preventDefault());
stage.addEventListener('scroll',()=>{stage.scrollTop=stage.scrollLeft=0});
const pts=new Map;let moved=false,start=null;
stage.addEventListener('pointerdown',e=>{if(e.button)return;if(!pts.size)moved=false;pts.set(e.pointerId,at(e));start=at(e)});
addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;const a=pts.get(e.pointerId),b=at(e);
 if(pts.size===1){if(!moved&&Math.hypot(b[0]-start[0],b[1]-start[1])<6)return;if(!moved){moved=true;V.fit='';world.classList.remove('go');stage.classList.add('drag');pts.set(e.pointerId,b);return}V.x+=b[0]-a[0];V.y+=b[1]-a[1]}
 else if(pts.size===2){moved=true;const o=[...pts].find(x=>x[0]!==e.pointerId)[1],d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])||1;const m0=[(a[0]+o[0])/2,(a[1]+o[1])/2],m1=[(b[0]+o[0])/2,(b[1]+o[1])/2];zoom(d(b,o)/d(a,o),...m0);V.x+=m1[0]-m0[0];V.y+=m1[1]-m0[1]}
 pts.set(e.pointerId,b);put()});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{pts.delete(e.pointerId);if(!pts.size){stage.classList.remove('drag');setTimeout(()=>moved=false,0)}});
world.addEventListener('focusin',e=>{const n=e.target.dataset.n;if(n&&e.target.matches(':focus-visible')&&pos[n])reveal(e.target.dataset.p)});

/* ---------- родина ---------- */
const desc=(i,s=new Set)=>{kids(i).forEach(k=>{if(!s.has(k.id)){s.add(k.id);desc(k.id,s)}});return s};
const ROOTS=DIRECT.map(n=>N[n]).filter((p,i,a)=>p.s==='m'&&!p.f&&a.indexOf(p)===i&&desc(p.id).size>=5).sort((a,b)=>desc(b.id).size-desc(a.id).size).slice(0,8).sort((a,b)=>COL[a.id]-COL[b.id]);
function family(i){const p=P[i]||P[ME];i=p.id;const pa=[p.f,p.m].filter(Boolean).map(x=>P[x]),gp=pa.flatMap(x=>[x.f,x.m]).filter(Boolean).map(x=>P[x]);
 const row=(t,a)=>a.length?`<div class="row"><h2>${t}</h2><div class="pills">${a.map(x=>famPill(x)).join('')}</div></div>`:'';
 const famPill=(x,c='',ex='')=>`<a class="pill ${cl(x)} ${c}" style="text-decoration:none;color:inherit" href="#family-${x.id}">${esc(short(x))} <small>${esc(ex||yrs(x))}</small></a>`;
 const seen=new Set,li=x=>{if(seen.has(x.id))return'';seen.add(x.id);const k=kids(x.id);return`<li><div class="pills">${famPill(x)}${fams(x.id).map(f=>famPill(mate(f,x.id),'th')).join('')}</div>${k.length?`<ul>${k.map(li).join('')}</ul>`:''}</li>`};
 const kk=kids(i),deep=kk.some(k=>kids(k.id).length);
 $('fam').innerHTML=row('Діди й баби',gp)+row('Батьки',pa)+`<div class="core"><div class="who ${cl(p)}"><h1>${esc(p.n)}</h1><p>${esc(yrs(p))}</p></div>${fams(i).map(f=>`<span><small>${esc(f.date?'шлюб '+f.date:'шлюб')}</small></span>${famPill(mate(f,i))}`).join('')}</div>
 <p class="lead">${esc(rel(p))}${p.bio&&i!==ME?'. '+esc(p.bio):''}</p><button class="btn" data-p="${i}">Відкрити картку</button>`+
 row('Брати й сестри',sibs(p))+(kk.length?deep?`<div class="row"><h2>Нащадки, ${desc(i).size}</h2><ul class="desc">${kk.map(li).join('')}</ul></div>`:row('Діти',kk):'')+
 (!ROOTS.length?'':`<div class="row roots"><h2>Гілки роду від найдавніших предків</h2><div class="pills">${ROOTS.map(x=>famPill(x,x===p?'cur':'',desc(x.id).size+' нащадків')).join('')}</div></div>`)}

/* ---------- історія ---------- */
const tabs=(el,a,on)=>$(el).innerHTML=a.map(t=>`<a href="#${t[0]}"${t[0]===on?' aria-current="page"':''}>${t[1]}</a>`).join('');
const TB={family:['ft',[['family','Навколо людини'],['people','Усі люди']]],numbers:['nt',[['numbers','Рід у числах'],['facts','Цікаві факти']]],history:['ht',[['history','Хронологія'],['lives','Лінії життя'],['today','Цей день'],...ST.stories.map(s=>['stories-'+s.id,esc(s.t)])]]};
const GN=['Я','Батьки','Діди й баби','Прадіди','Прапрадіди','3× прадіди','4× прадіди','5× прадіди'];
let hf='a';
function chron(){let e=-1,h='';for(const r of ST.chron){while(ST.eras[e+1]&&r.k>=ST.eras[e+1][0]){e++;h+=`<div class="era" id="era${e}"><h2>${ST.eras[e][1]}</h2><span class="lead">${ST.eras[e][2]}</span></div>`}
  if(hf==='h'&&r.s!=='h'||(hf==='f'||hf==='m')&&r.s!==hf&&r.s!=='x')continue;h+=`<div class="ev ${r.s==='h'?'h':r.s==='f'?'c0':r.s==='m'?'c2':'c5'}"><b>${esc(r.t)}</b><span>${esc(r.x)} ${r.p?lk(r.p):''}</span></div>`}
 $('hist').innerHTML=`<h1>Рід на тлі історії</h1><p class="lead">${hf==='a'?'Ліворуч — що діялося довкола, праворуч — що в цей час було в родині.':''}</p><div class="tabs" id="hf" style="margin:18px 0 0">${[['a','Усе'],['f','Татова лінія'],['m','Мамина лінія'],['h','Лише епоха']].map(b=>`<button data-h="${b[0]}" aria-pressed="${hf===b[0]}">${b[1]}</button>`).join('')}</div>${ST.eras.length?`<p class="jump">Перейти до: ${ST.eras.map((e,i)=>`<button class="lk" data-era="${i}">${e[1]}</button>`).join('')}</p>`:''}<div class="${hf==='a'?'duo':''}">${h||'<p class="lead">Хронологія з’явиться, щойно Claude внесе перші події.</p>'}</div>`}
/* окрема історія: гілка, війна, еміграція */
function story(k){const s=ST.stories.find(x=>x.id===k);if(!s)return chron();$('hist').innerHTML=`<div class="stack"><div class="box"><h1>${esc(s.t)}</h1><p style="max-width:72ch">${rich(s.lead)}</p></div>${(s.people||[]).length?`<div class="grid">${s.people.map(l=>`<div class="hy"><h3>${esc(l[0])}</h3>${l[1].map(x=>`<p>${rich(x)}</p>`).join('')}</div>`).join('')}</div>`:''}${(s.time||[]).length?`<div><h2>Що було і коли</h2>${s.time.map(e=>`<div class="ev"><b>${esc(e[0])}</b><span>${rich(e[1])}${e[2]?'<br>'+src(e[2]):''}</span></div>`).join('')}</div>`:''}${(s.next||[]).length?`<div class="box"><h2>Що ще з’ясувати</h2><ul>${s.next.map(x=>`<li>${rich(x)}</li>`).join('')}</ul></div>`:''}</div>`}
/* цей день у роду */
const MON=['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'],DAYS={};
const addD=(s,o)=>{const m=/^(\d{1,2})\.(\d{2})\.(\d{4})$/.exec(s||'');if(m)(DAYS[+m[2]+'-'+ +m[1]]=DAYS[+m[2]+'-'+ +m[1]]||[]).push({y:+m[3],...o})};
ALL.forEach(p=>{addD(p.b,{p,k:'b'});addD(p.d,{p,k:'d'})});F.forEach(f=>addD(f.date,{f,k:'m'}));ST.chron.forEach(c=>c.s==='h'&&addD(c.t,{c,k:'h'}));
const rk=n=>{const a=n%10,b=n%100;return n+' '+(a===1&&b!==11?'рік':a>=2&&a<=4&&(b<10||b>=20)?'роки':'років')};
const dayEv=d=>(DAYS[d.getMonth()+1+'-'+d.getDate()]||[]).slice().sort((a,b)=>a.y-b.y),dayNm=d=>d.getDate()+' '+MON[d.getMonth()];
const dayRow=(e,Y)=>{const n=Y-e.y,p=e.p,fm=p&&p.s==='f',ago=n>0?rk(n)+' тому':'цього року';let x,c='h';
 if(e.k==='h')x=esc(e.c.x)+`<small>${ago}</small>`;
 else if(e.k==='m'){c=cl(P[e.f.h]);x=`Шлюб: ${lk(e.f.h)} і ${lk(e.f.w)}<small>${ago}</small>`}
 else{c=cl(p);const alive=e.k==='b'&&p.liv&&!p.dy;x=`${lk(p.id,p.n)}<small>${e.k==='b'?(alive?`день народження, ${rk(n)}`:`${fm?'народилася':'народився'}, ${ago}`):`${fm?'померла':'помер'}, ${ago}${p.by?', у '+rk(e.y-p.by).replace(/ рік$/,' рік').replace(/(\d+) .*/,'$1 р.'):''}`} · ${esc(rel(p).toLowerCase())}</small>`}
 return`<div class="tl ${c}"><b>${e.y}</b><span>${x}</span></div>`};
const nextDays=(from,k)=>{const r=[];for(let i=1;i<367&&r.length<k;i++){const d=new Date(from.getFullYear(),from.getMonth(),from.getDate()+i);if(dayEv(d).length)r.push(d)}return r};
let td=new Date;
function today(){const ev=dayEv(td),now=new Date,is=td.toDateString()===now.toDateString();
 $('hist').innerHTML=`<div class="stack"><div class="box"><h1>Цей день у роду</h1><p class="lead">${dayNm(td)}${is?', сьогодні':''}. Тут лише події, для яких відомий точний день: народження, смерті, шлюби й дати з історії краю.</p>
 <div class="tabs" style="margin:0"><button data-day="-1">← день раніше</button>${is?'':'<button data-day="0">Сьогодні</button>'}<button data-day="1">день пізніше →</button></div></div>
 <div class="box day">${ev.length?ev.map(e=>dayRow(e,td.getFullYear())).join(''):'<p class="lead">На цей день записаних подій немає.</p>'}</div>
 <div class="box"><h2>Найближчі дати</h2>${nextDays(td,5).map(d=>`<div class="day"><h3>${dayNm(d)}</h3>${dayEv(d).map(e=>dayRow(e,d.getFullYear())).join('')}</div>`).join('')}</div></div>`}
(()=>{const c=$('td-chip');if(!c)return;const n=new Date,e=dayEv(n),nx=nextDays(n,1)[0];c.textContent=e.length?`Сьогодні в роду: ${e.length===1?'1 подія':e.length+' події'}`:nx?`Найближча дата в роду: ${dayNm(nx)}`:'';c.hidden=!c.textContent})();
/* історія за життя людини */
const HIST=ST.chron.filter(c=>c.s==='h').map(c=>[Math.floor(c.k/10000),c.x]);
function epoch(p){const end=p.dy||(p.liv&&!p.hid?new Date().getFullYear():0);if(!p.by||!end)return'';const a=HIST.filter(h=>h[0]>=p.by&&h[0]<=end);if(!a.length)return'';
 return`<details><summary>${a.length===1?'1 подія':a.length+' подій'} довкола за ${p.s==='f'?'її':'його'} життя</summary>${a.map(h=>`<div class="tl"><b>${h[0]}</b><span>${esc(h[1])}<small>${h[0]===p.by?'у рік народження':(p.s==='f'?'їй ':'йому ')+(p.ap?'близько ':'')+(h[0]-p.by)}</small></span></div>`).join('')}</details>`}
function lives(){const ys=DIRECT.map(n=>N[n].by).filter(Boolean);if(!ys.length){$('hist').innerHTML='<h1>Лінії життя</h1><p class="lead">Потрібен рік народження хоча б одного предка.</p>';return}
 const A=Math.floor((Math.min(...ys)-5)/10)*10,B=NOW+4,X=y=>(y-A)/(B-A)*100,seen=p=>Math.max(p.by,...(p.ev||[]).map(e=>e[0]),...fams(p.id).map(f=>f.y||0),...kids(p.id).map(k=>k.by||0));
 let h=`<div class="eras">${ST.eras.map((e,i,a)=>[Math.max(A,Math.floor(e[0]/10000)),e[1],a[i+1]?Math.floor(a[i+1][0]/10000):B]).filter(e=>e[2]>A).map(e=>`<span style="left:${X(e[0])}%">${(e[2]-e[0])/(B-A)<.075?'':esc(e[1])}</span>`).join('')}</div>`;
 for(let g=0;g<8;g++){const a=DIRECT.filter(n=>gen(n)===g&&N[n].by).map(n=>N[n]);if(!a.length)continue;h+=`<h3>${GN[g]}</h3>`+a.map(p=>{const e=p.dy||(p.liv||p.by>=NOW-80?NOW:seen(p));return`<button class="lr ${cl(p)}" data-p="${p.id}"><span>${esc(short(p))}</span><span class="tr" title="${esc(yrs(p))}"><b style="left:${X(p.by)}%;width:${Math.max(.5,X(e)-X(p.by))}%"></b>${p.dy?`<i style="left:${X(p.dy)}%"></i>`:p.liv||p.by>=NOW-80?'':`<u style="left:${X(e)}%;width:${Math.min(8,X(NOW)-X(e))}%"></u>`}</span></button>`}).join('')}
 $('hist').innerHTML=`<div class="stack"><div class="box"><h1>Лінії життя</h1><p class="lead">Суцільна смуга — роки, засвідчені записами. Риска — смерть. Бліда смуга — що було далі, ще невідомо.</p></div><div class="life">${h}</div></div>`}
const nf=x=>x.toFixed(1).replace('.',','),two=(a,b)=>`<p class="key"><i class="c0"></i>${a}<i class="c2"></i>${b}</p>`;
const CAUSE=[['Сухоти (туберкульоз)',/сухот|tubercul/],['Тиф',/тиф/],['Кашель',/кашел|кашлюк/],['Хвороби горла',/горл|ангін/],['Дифтерит',/дифтер/],['Холера',/холер/],['Старість',/старість|старече/],['Запалення легень',/запалення легень/],['Дизентерія',/дизентер/]];
function numbers(){const D=DIRECT.filter(n=>n>1),dir=D.map(n=>N[n]),side=n=>n>>(gen(n)-1)===2,fig=(t,b,n='',c='')=>!b?'':`<div class="fig ${c}"><h2>${t}</h2>${b}${n?`<p class="lead">${n}</p>`:''}</div>`;
 const age=p=>p.dy-p.by,dd=[...new Set(dir)].filter(p=>p.dy&&p.by).sort((a,b)=>age(b)-age(a));
 const M=F.filter(f=>f.ah&&NUM[f.h]&&NUM[f.w]).sort((a,b)=>a.y-b.y),av=k=>nf(M.reduce((s,f)=>s+f[k],0)/(M.length||1)),ax=a=>(a-15)/27*100;
 const same=CFG.sameNames||{},nmf=s=>{const c={};dir.filter(p=>p.s===s).forEach(p=>{let a=nm(p)[0];a=same[a]||a;c[a]=(c[a]||0)+1});return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,6)},nb=(s,c)=>nmf(s).map(x=>bar(x[0],x[1],Math.max(...[...nmf('m'),...nmf('f')].map(z=>z[1])),x[1],c)).join('');
 const cp=[...new Set(D.filter(n=>n%2===0).map(n=>n/2))].map(n=>[N[2*n],N[2*n+1]]).filter(c=>c[0]&&c[1]).map(c=>[...c,ALL.filter(p=>p.f===c[0].id&&p.m===c[1].id).sort(byY)]).filter((c,i,a)=>c[2].length>2&&a.findIndex(x=>x[0]===c[0]&&x[1]===c[1])===i).sort((a,b)=>b[2].length-a[2].length);
 const dead=ALL.filter(p=>p.dy&&p.by&&age(p)>=0),AG=[['до 1 року',0,1],['1–4 роки',1,5],['5–14',5,15],['15–39',15,40],['40–59',40,60],['60–79',60,80],['80 і більше',80,999]].map(a=>[a[0],dead.filter(p=>age(p)>=a[1]&&age(p)<a[2]).length]),am=Math.max(...AG.map(a=>a[1])),young=dead.filter(p=>age(p)<5).length;
 const why={};let wn=0;ALL.forEach(p=>{if(!p.dy)return;const x=(p.ev||[]).filter(e=>e[0]===p.dy&&/^(Помер|Померла|\d+ \S+ помер)/.test(e[1])).map(e=>e[1]).join(' '),c=CAUSE.find(c=>c[1].test(x));if(c){why[c[0]]=(why[c[0]]||0)+1;wn++}});const wy=Object.entries(why).sort((a,b)=>b[1]-a[1]);
 const mo=Array(12).fill(0);let mt=0;ALL.forEach(p=>{const x=/^\d{1,2}\.(\d\d)\.\d{4}/.exec(p.b||'');if(x){mo[x[1]-1]++;mt++}});const MN=['січень','лютий','березень','квітень','травень','червень','липень','серпень','вересень','жовтень','листопад','грудень'],mm=Math.max(...mo);
 const doc=dir.filter(p=>p.st==='doc').length,old=dir.filter(p=>p.by).sort(byY)[0],mg=Math.max(0,...D.map(gen)),by=(a,f)=>a.reduce((x,y)=>f(y)>f(x)?y:x),rec=[],sn=Object.entries(same).map(x=>x.join(' і ')).join(', '),snt=sn&&'Пораховано разом: '+sn+'.';
 if(old)rec.push([old.by,'найдавніший предок',old.id,old.ap?'приблизний рік народження':'рік народження']);
 if(dd.length)rec.push([age(dd[0]),'найдовше життя',dd[0].id,'років, за відомими датами']);
 if(cp.length)rec.push([cp[0][2].length,'найбільше дітей',cp[0][1].id,`разом із чоловіком: ${short(cp[0][0])}`]);
 if(M.length){const yb=by(M,f=>-f.aw),ob=by(M,f=>f.ah),gap=by(M,f=>Math.abs(f.ah-f.aw));rec.push([yb.aw,'наймолодша наречена',yb.w,`вийшла заміж ${yb.y} року`],[ob.ah,'найстарший наречений',ob.h,`одружився ${ob.y} року`],[Math.abs(gap.ah-gap.aw),'найбільша різниця у шлюбі',gap.h,`років, наречена: ${short(P[gap.w])}`])}
 $('num').innerHTML=`<div class="stack"><h1>Рід у числах</h1><div class="tiles">${[[D.length,'прямих предків на ім’я'],[mg,'поколінь углиб від тебе'],[ALL.length,'людей у базі'],[Math.round(doc/(dir.length||1)*100)+'%','предків мають документ'],[Object.keys(S).length,'записів і джерел']].map(x=>`<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div>
 ${rec.length?'<h2>Рекорди серед прямих предків</h2>':''}<div class="tiles rec">${rec.map(x=>`<button class="${cl(P[x[2]])}" data-p="${x[2]}"><small>${x[1]}</small><b>${x[0]}</b><strong>${esc(short(P[x[2]]))}</strong><small>${esc(x[3])}</small></button>`).join('')}</div>
 <div class="cols">`+
 fig('Скільки предків знайдено',two('татова сторона','мамина сторона')+[1,2,3,4,5,6,7].filter(g=>g<=mg).map(g=>{const a=D.filter(n=>gen(n)===g),l=a.filter(side).length,m=a.length-l,q=100/(1<<g);return`<div class="br" title="${GN[g]}: татова сторона ${l}, мамина ${m}"><span>${GN[g]||g+' покоління'}</span><span class="bt two"><b class="c0" style="width:${l*q}%"></b><b class="c2" style="width:${m*q}%"></b></span><span>${a.length} з ${1<<g}</span></div>`}).join(''),'Повна смуга означала б, що відомі всі предки цього покоління.')+
 fig('Скільки прожили предки',dd.map(p=>bar(lk(p.id),age(p),100,age(p),cl(p))).join(''),'Лише ті, чиї роки відомі. Частина приблизна: вік узято із запису про смерть.')+
 fig('У якому віці брали шлюб',M.length&&'<p class="key"><i class="c0"></i>наречений<i class="c2"></i>наречена</p>'+M.map(f=>`<div class="br" title="${f.y}: йому ${f.ah}, їй ${f.aw}"><span>${f.y} ${lk(f.h,maiden(P[f.h]))}</span><span class="db"><u style="left:${ax(Math.min(f.ah,f.aw))}%;width:${ax(Math.max(f.ah,f.aw))-ax(Math.min(f.ah,f.aw))}%"></u><i class="c2" style="left:${ax(f.aw)}%"></i><i class="c0" style="left:${ax(f.ah)}%"></i></span><span>${f.ah} і ${f.aw}</span></div>`).join(''),`У середньому йому ${av('ah')}, їй ${av('aw')}.`)+
 fig('Діти в родинах предків',cp.map(c=>`<div class="${cl(c[0])} fk"><p>${lk(c[0].id)} і ${lk(c[1].id)}: ${c[2].length}</p><div class="sq">${c[2].map(k=>`<button data-p="${k.id}" class="${k.dy&&k.by&&age(k)<13||k.d==='малою'?'x':''}" title="${esc(k.n+', '+yrs(k))}">${k.by||'?'}</button>`).join('')}</div></div>`).join(''),'Пунктир: дитина померла до 13 років або народилася мертвою. Дітей могло бути більше, бо прочитано не всі роки.','long')+
 fig('У якому віці помирали',dead.length>4&&AG.map(a=>bar(a[0],a[1],am,a[1])).join(''),`Усі люди бази, чиї роки відомі: ${dead.length}. ${young} із них не дожили до п’яти років.`)+
 fig('Від чого помирали',wy.map(a=>bar(a[0],a[1],wy[0][1],a[1])).join(''),`Причину вдалося визначити для ${wn} людей. Назви хвороб такі, як у церковних книгах.`)+
 fig('Імена чоловіків',nb('m','c4'),snt)+
 fig('Імена жінок',nb('f','c4'),snt)+
 fig('У якому місяці народжувалися',mt>11&&`<div class="mo">${mo.map((v,i)=>`<div title="${MN[i]}: ${v}"><small>${v}</small><b style="height:${v/mm*110}px"></b><small>${MN[i].slice(0,3)}</small></div>`).join('')}</div>`,`Для ${mt} людей із точною датою. Найбільше народжень припало на ${MN[mo.indexOf(mm)]}.`)+`</div></div>`}
function facts(){const G=[...new Set(ST.facts.map(f=>f[3]))];$('num').innerHTML=`<div class="stack"><div class="box"><h1>Цікаві факти</h1><p class="lead">${G.length?'Що вдалося помітити, коли записи лягли поруч.':'Тут з’являться збіги й несподіванки, які Claude помітить у записах.'}</p></div>${G.map(g=>`<div class="box"><h2>${esc(g)}</h2><div class="facts">${ST.facts.filter(f=>f[3]===g).map(f=>{const p=P[f[4]];return`<div class="fact ${p?cl(p):'c5'}"><b>${esc(f[0])}</b><h3>${esc(f[1])}</h3><p>${esc(f[2])}</p>${p?lk(p.id):''}</div>`}).join('')}</div></div>`).join('')}</div>`}

/* ---------- місця ---------- */
const PLC=Object.fromEntries(ST.places.map(p=>[p.id,p])),PT=[['places','Карта'],...ST.places.map(p=>['places-'+p.id,esc(p.n)])];
const km=(a,b)=>Math.hypot((a.lat-b.lat)*111.2,(a.lon-b.lon)*111.3*Math.cos((a.lat+b.lat)/2*Math.PI/180));
const inPl=v=>ALL.filter(p=>(p.pl||'').split(/[,;]\s*/).includes(v));
const topSur=v=>{const c={};inPl(v).forEach(p=>{const s=maiden(p);c[s]=(c[s]||0)+1});return Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]).join(', ')};
const house=h=>`<div class="house ${h.p[0]?cl(P[h.p[0]]):'c4'}"><b>${/^\d/.test(h.no)?'№ ':''}${esc(h.no)}</b><div class="box"><p><strong>${esc(h.who)}</strong><br><small>${esc(h.y)}</small></p><div class="pills">${h.p.map(i=>pill(P[i])).join('')}</div></div></div>`;
const hyp=h=>`<div class="hy"><h3>${esc(h[0])}</h3>${m5(h[1])}<ul>${h[3].map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div>${pill(P[h[2]])}</div></div>`;
function mapSvg(){const W=1060,H=480,A=ST.places,la=A.map(p=>p.lat),lo=A.map(p=>p.lon),c=Math.cos((Math.min(...la)+Math.max(...la))/2*Math.PI/180),kx=p=>p.lon*111.3*c,ky=p=>p.lat*111.2,x0=(Math.min(...A.map(kx))+Math.max(...A.map(kx)))/2,y0=(Math.min(...A.map(ky))+Math.max(...A.map(ky)))/2,dx=Math.max(...A.map(kx))-Math.min(...A.map(kx)),dy=Math.max(...A.map(ky))-Math.min(...A.map(ky)),k=Math.min((W-300)/(dx||.1),(H-170)/(dy||.1),40);
 const XY=Object.fromEntries(A.map(p=>[p.id,[W/2+(kx(p)-x0)*k,H/2-10-(ky(p)-y0)*k]])),box=[];A.forEach(p=>{const[x,y]=XY[p.id];box.push([x-15,y-15,x+15,y+15])});
 const ways=A.filter(p=>p.to).map(p=>{const[a,b]=XY[p.id],[u,v]=XY[p.to];return`<path class="way c${p.c||0}" d="M${a} ${b}Q${(a+u)/2+(v-b)*.13} ${(b+v)/2-(u-a)*.13} ${u} ${v}"/>`}).join('');
 /* підпис стає з того боку, де найменше накладань */
 const dots=A.map(p=>{const[x,y]=XY[p.id],nt=p.ap?'місце приблизне':p.note||topSur(p.n),w=Math.max(p.n.length*10.5,nt.length*8)+4,h=nt?42:22,cs=[[x+22,y-14,'start'],[x-22,y-14,'end'],[x,y-22-h+16,'middle'],[x,y+36,'middle']].map(([tx,ty,an])=>{const l=an==='start'?tx:an==='end'?tx-w:tx-w/2,b=[l,ty-16,l+w,ty-16+h];let q=(b[0]<6||b[2]>W-6||b[1]<6||b[3]>H-34)?5e4:0;for(const o of box)q+=Math.max(0,Math.min(b[2],o[2])-Math.max(b[0],o[0]))*Math.max(0,Math.min(b[3],o[3])-Math.max(b[1],o[1]));return[q,tx,ty,an,b]}).sort((a,b)=>a[0]-b[0])[0];box.push(cs[4]);
  return`<a href="#places-${p.id}" class="c${p.c||0}"><circle cx="${x}" cy="${y}" r="13"/><text x="${cs[1]}" y="${cs[2]}" text-anchor="${cs[3]}">${esc(p.n)}</text>${nt?`<text class="s" x="${cs[1]}" y="${cs[2]+22}" text-anchor="${cs[3]}">${esc(nt)}</text>`:''}</a>`}).join('');
 const sc=[1,2,5,10,20,50,100,200,500,1000,2000].find(s=>s*k>=70)||5000;
 return`<div class="map"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Схема місць: ${esc(A.map(p=>p.n).join(', '))}">${ways}${dots}<g class="c4"><path class="way" d="M${W-30-sc*k} ${H-18}h${sc*k}"/><text class="s" x="${W-30-sc*k/2}" y="${H-26}" text-anchor="middle">${sc} км</text></g></svg></div>`}
function places(k){const v=PLC[k];
 if(v){const pop=ST.pop[v.n],m=pop&&Math.max(...pop.map(x=>x[1])),hs=ST.houses.filter(h=>h.v===v.n),pp=inPl(v.n).sort(byY);$('plc').innerHTML=`<div class="stack"><div class="box"><h1>${esc(v.n)}</h1><p class="lead">${esc(v.x||'')}</p></div><div class="grid">${hs.length?`<div><h2>Двори роду</h2>${hs.map(house).join('')}</div>`:''}${pop?`<div class="box c${v.c||0}"><h2>Скільки тут жило людей</h2>${pop.map(x=>bar(x[0],x[1],m,x[1].toLocaleString('uk-UA'),'c'+(v.c||0))).join('')}</div>`:''}</div>${pp.length?`<div class="box"><h2>Люди цього місця, ${pp.length}</h2><div class="pills">${pp.map(p=>pill(p)).join('')}</div></div>`:''}</div>`;return}
 if(!ST.places.length){$('plc').innerHTML='<h1>Місця роду</h1><p class="lead">Карта з’явиться, щойно Claude додасть перше село чи місто.</p>';return}
 const ds=ST.places.filter(p=>p.to).slice(0,6).map(p=>`${esc(p.n)} — ${esc(PLC[p.to].n)}: ${Math.max(1,Math.round(km(p,PLC[p.to])))} км`);
 $('plc').innerHTML=`<div class="stack"><div class="box"><h1>Місця, з яких ти походиш</h1>${ds.length?`<p class="lead">Лінії показують, куди перебиралися роди. ${ds.join('; ')}. Відстані по прямій.</p>`:''}</div>${ST.places.length>1?mapSvg():''}<div class="grid">${ST.places.map(v=>`<div class="box c${v.c||0}"><h2 style="color:var(--c)">${esc(v.n)}</h2><p>${esc(v.x||'')}</p><a class="btn" style="justify-self:start" href="#places-${v.id}">Двори й люди</a></div>`).join('')}</div></div>`}

/* ---------- дослідження ---------- */
const RT=[['research','Кого шукаємо'],['hypotheses','Гіпотези'],['log','Журнал'],['sources','Джерела'],...(FULL||ERR.some(e=>!e[0])?[['check','Перевірка бази']]:[])];let pf='dir';
const LAST=[['dir','Прямі предки'],['f','Татова сторона'],['m','Мамина сторона'],['gap','Де найбільше прогалин'],['liv','Живі родичі'],['all','Усі']];
function research(k){const R=$('res');
 if(k==='research'){const g=DIRECT.filter(n=>n>1&&!N[2*n]&&!N[2*n+1]&&gen(n)<7).map(n=>N[n]),half=DIRECT.filter(n=>!!N[2*n]!==!!N[2*n+1]).map(n=>N[n]),qd=ST.log.filter(l=>/черзі|Потрібна/.test(l[0])),qs=DIRECT.map(n=>N[n]).filter(p=>p.q);
  R.innerHTML=`<div class="stack"><h1>Кого і що шукаємо далі</h1><div class="grid"><div class="stack">${[['У черзі','Книги, які ще треба прочитати.'],['Потрібна родина','Ці документи можуть отримати лише родичі.']].map(q=>`<div class="box"><h2>${q[0]}</h2><p class="lead">${q[1]}</p><ul>${qd.filter(l=>l[0]===q[0]).map(l=>`<li>${esc(l[1])} ${l[2]?lk(l[2]):''}</li>`).join('')}</ul></div>`).join('')}</div><div class="stack"><div class="box"><h2>Тут дерево уривається</h2><p class="lead">Батьків цих предків ще не знайдено. Найближчі до тебе — першими.</p><div class="pills">${g.map(p=>pill(p)).join('')}</div></div>${half.length?`<div class="box"><h2>Відомий лише один із батьків</h2><div class="pills">${half.map(p=>pill(p)).join('')}</div></div>`:''}</div></div><h2>Відкриті питання про прямих предків</h2><div class="grid dt">${qs.map(p=>`<details class="${cl(p)}"><summary><strong>${esc(short(p))}</strong> <small>${esc(yrs(p))}, питань: ${p.q.length}</small></summary><ul>${p.q.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${lk(p.id,'Картка')}</details>`).join('')}</div></div>`}
 else if(k==='hypotheses')R.innerHTML=`<div class="stack"><h1>Гіпотези і що їх вирішить</h1>${ST.hyps.length?`<div class="grid">${ST.hyps.slice().sort((a,b)=>b[1]-a[1]).map(hyp).join('')}</div>`:'<p class="lead">Поки що гіпотез немає.</p>'}</div>`;
 else if(k==='check')R.innerHTML=`<div class="stack"><div class="box"><h1>Перевірка бази</h1><p class="lead">${ERR.length?'Скопіюй цей список Claude, він виправить.':'Помилок немає.'}</p></div>${[[0,'Треба виправити'],[1,'Варто перевірити']].map(([w,t])=>{const e=ERR.filter(x=>x[0]===w);return e.length?`<div class="box"><h2>${t}, ${e.length}</h2><ul>${e.map(x=>`<li>${esc(x[1])}</li>`).join('')}</ul></div>`:''}).join('')}</div>`;
 else if(k==='log')R.innerHTML=`<div class="stack"><div class="box"><h1>Журнал дослідження</h1><p class="lead">Що вже прочитано й знайдено. Наступні кроки зібрано у «Кого шукаємо».</p></div><div>${ST.log.filter(l=>!/черзі|Потрібна/.test(l[0])).map(l=>`<div class="lg"><b>${esc(l[0])}</b><span>${esc(l[1])} ${l[2]?lk(l[2]):''}</span></div>`).join('')}</div></div>`;
 else if(k==='sources')R.innerHTML=`<div class="stack"><div class="box"><h1>Джерела</h1><p class="lead">Частина записів відкривається лише після входу на сайт архіву чи бази. Непевні прочитання позначено (?).</p></div><ul class="box">${Object.keys(S).map(i=>`<li>${src(i)}</li>`).join('')}</ul></div>`;
}
const ZN=['народження','шлюб','смерть','батьки','двір'],has=p=>[!!(p.by&&!p.ap),fams(p.id).some(f=>f.y||f.date),!!p.dy,!!(p.f||p.m),!!p.h];
function people(){const sd=p=>side(p.id).slice(0,1),r=ALL.filter(p=>pf==='all'||(pf==='dir'?NUM[p.id]:pf==='gap'?NUM[p.id]>1&&!p.liv&&has(p).filter(Boolean).length<3:pf==='liv'?p.liv:sd(p)===(pf==='m'?'м':'т'))).sort((a,b)=>pf==='dir'||pf==='gap'?NUM[a.id]-NUM[b.id]:a.n.localeCompare(b.n,'uk'));
 $('ppl').innerHTML=`<div class="stack"><div class="box"><h1>Усі люди</h1><p class="lead">П’ять позначок показують, що вже відомо: ${ZN.join(', ')}.</p></div><div class="tabs" style="margin:0">${LAST.map(b=>`<button data-f="${b[0]}" aria-pressed="${pf===b[0]}">${b[1]}</button>`).join('')}</div><table><thead><tr><th>Людина, ${r.length}</th><th>Роки</th><th class="wide">Місце</th><th>Відомо</th><th class="wide">Звідки знаємо</th></tr></thead><tbody id="rows">${r.map(p=>{const h=has(p);return`<tr><td>${lk(p.id,p.n)}<small>${esc(rel(p))}</small></td><td>${esc(yrs(p))}</td><td class="wide">${esc(p.pl||'')}${p.h?', № '+esc(p.h):''}</td><td><span class="ev5" role="img" aria-label="${h.map((v,i)=>ZN[i]+(v?': є':': немає')).join(', ')}">${h.map((v,i)=>`<i class="${v?'y':''}" title="${ZN[i]}"></i>`).join('')}</span></td><td class="wide ${p.st==='doc'?'ok':'no'}">${{doc:'документ',mem:'родина',hyp:'гіпотеза'}[p.st]}</td></tr>`}).join('')}</tbody></table></div>`}

/* ---------- пошук ---------- */
const norm=s=>s.toLowerCase().replace(/[’']/g,'');
$('q').oninput=()=>{const w=norm($('q').value).split(/\s+/).filter(Boolean),r=w.length?ALL.filter(p=>{const t=norm([p.n,p.alt,p.b,p.h].join(' '));return w.every(x=>t.includes(x))}).sort((a,b)=>(NUM[a.id]||999)-(NUM[b.id]||999)).slice(0,12):[];$('hits').hidden=!w.length;$('hits').innerHTML=r.map(p=>`<button data-hit="${p.id}">${esc(p.n)}<br><small>${esc(yrs(p)+', '+rel(p))}</small></button>`).join('')||'<p>Нікого не знайдено</p>'};
function goTo(i){$('hits').hidden=true;$('q').value='';if(NUM[i]){if(view!=='tree')location.hash='tree';setTimeout(()=>{if(V.mode!=='tree')mode('tree');card(i);center(i)},30)}else location.hash='family-'+i}

/* ---------- маршрути й події ---------- */
const NAV=[['tree','Дерево'],['family','Родина'],['numbers','Числа'],['history','Історія'],['places','Місця'],['research','Дослідження']];let view='';
function route(){const[a,...b]=location.hash.slice(1).split('-'),k=b.join('-');const v=(Object.keys(TB).find(g=>TB[g][1].some(t=>t[0].split('-')[0]===a)))||(RT.some(t=>t[0]===a)?'research':NAV.some(t=>t[0]===a)?a:'tree');
 const was=view;view=v;document.querySelectorAll('.view').forEach(e=>e.classList.toggle('on',e.id==='v-'+v));
 $('nav').innerHTML=NAV.map(n=>`<a href="#${n[0]}"${n[0]===v?' aria-current="page"':''}>${n[1]}</a>`).join('');hh();
 if(v==='tree'){if(was!=='tree'){if(!world.innerHTML||V.mode==='tree'&&VT!==phone())drawTree();fit();put();mark()}}else{hide();scrollTo(0,0)}
 if(TB[v])tabs(TB[v][0],TB[v][1],a==='stories'?a+'-'+k:a);
 if(v==='family'){$('fam').hidden=a==='people';$('ppl').hidden=a!=='people';a==='people'?people():family(k||ME)}
 if(v==='numbers')a==='facts'?facts():numbers();
 if(v==='history')a==='lives'?lives():a==='today'?today():a==='stories'?story(k):chron();
 if(v==='places'){tabs('pt',PT,k?'places-'+k:'places');places(k)}
 if(v==='research'){tabs('rt',RT,a);research(a)}}
document.addEventListener('click',e=>{const q=s=>e.target.closest(s);let t;
 if(stage.contains(e.target)&&moved)return;
 if(t=q('[data-hit]'))return goTo(t.dataset.hit);
 if(!q('.find'))$('hits').hidden=true;
 if(q('#lb'))return void q('#lb').remove();
 if(t=q('[data-img]')){const l=document.createElement('div');l.id='lb';l.innerHTML=`<img src="${esc(pic(t.dataset.img))}" alt=""><small>Натисни будь-де, щоб закрити</small>`;return void document.body.append(l)}
 if(q('.x'))return hide();
 if(t=q('[data-go]'))return goTo(t.dataset.go);
 if(t=q('[data-h]')){hf=t.dataset.h;return chron()}
 if(t=q('[data-day]')){const s=+t.dataset.day;td=s?new Date(td.getFullYear(),td.getMonth(),td.getDate()+s):new Date;return today()}
 if(t=q('[data-f]')){pf=t.dataset.f;return people()}
 if(t=q('[data-era]'))return void $('era'+t.dataset.era)?.scrollIntoView({behavior:'smooth'});
 if(t=q('[data-p]')){if(!$('card').contains(t))back=t;card(t.dataset.p)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('lb'))return void $('lb').remove();$('hits').hidden=true;if(!$('card').hidden)hide()}if((e.key==='Enter'||e.key===' ')&&e.target.matches('g[data-p]')){e.preventDefault();back=e.target;card(e.target.dataset.p)}});
addEventListener('hashchange',route);const HD=document.querySelector('header'),hh=()=>document.documentElement.style.setProperty('--hh',HD.offsetHeight+'px');
const refit=()=>{hh();if(view!=='tree')return;if(V.mode==='tree'){const o=[PX,VT];if(V.fit||VT!==phone())drawTree();if(VT!==o[1])V.fit='all'}if(V.fit){fit(V.fit);put()}else{sized();if(sel)reveal(sel)}};
let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(refit,60)});new ResizeObserver(()=>{const o=stage.clientHeight;hh();if(stage.clientHeight!==o)refit()}).observe(HD);
addEventListener('claude:export',e=>e.detail.setRows('#rows',ALL.map(p=>({'Людина':p.n,'Хто мені':rel(p),'Народження':p.b||'','Смерть':p.d||'','Місце':p.pl||'','Опис':p.bio||''}))));
/* назва, легенда, позначки */
if(CFG.title){document.title=CFG.title;document.querySelector('.logo').textContent=CFG.title}
document.querySelector('.legend').insertAdjacentHTML('afterbegin',[4,5,6,7].map((n,i)=>N[n]?`<span class="c${i}">${esc((CFG.branches||[])[i]||maiden(N[n]))}</span>`:'').join(''));
$('s-l').hidden=!N[2];$('s-r').hidden=!N[3];
{const t=CFG.demo?'Приклад: люди вигадані':FULL?'Повна версія, лише для себе':'';if(t)document.querySelector('.logo').insertAdjacentHTML('beforeend',`<small class="tag">${t}</small>`)}
route();
})();
