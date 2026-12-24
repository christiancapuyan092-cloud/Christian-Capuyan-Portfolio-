/* Suga: the workspace around the engine. */
{
const $=i=>document.getElementById(i),E=Engine,clone=o=>JSON.parse(JSON.stringify(o)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const small=matchMedia('(pointer:coarse)').matches,LIMIT=small?2560:4096;
let photos=[],cur=null,src=null,sel=new Set,tab='edit',clip=null,looks=[],seq=0;
let hue=0,chan='m',cp=0,mask=-1,tool=null,brushR=.05,erase=false,showMask=false,spotR=.02,spot=-1,before=false,many=false;

/* ---------- attire ---------- */
let raw=null,coarse=false;const ownNames={},ownURLs={},ownURL=i=>ownURLs[i]||=URL.createObjectURL(Wear.own.get(i));
const ASL=[{k:'s',n:'Size',a:60,b:150,tr:'',st:1,f:1},{k:'w',n:'Shoulder width',a:70,b:140,tr:'',st:1,f:1},{k:'n',n:'Collar width',a:75,b:140,tr:'',st:1,f:1},{k:'r',n:'Tilt',a:-15,b:15,tr:'',st:1},{k:'lum',n:'Attire brightness',a:-100,b:100,tr:'',st:1},{k:'warm',n:'Attire warmth',a:-100,b:100,tr:'#5b8ff0,#888,#f0b040',st:1}];
const wkey=p=>p.e.attire?JSON.stringify(p.e.attire)+(p.matte?1:0):'';
const fitTo=(m,l)=>{const k=Math.min(1,l/Math.max(m.width,m.height)),c=Wear.canvas(m.width*k,m.height*k),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,c.width,c.height);return c};
const worn=p=>p.e.attire?Wear.paint(p.small,p.e.attire,p.matte):p.small;
/* the picture the engine develops: the photo as shot, or dressed; smaller while something is being dragged */
function dress(){const p=cur,k=wkey(p),a=p.e.attire;if(a&&!Wear.pics.has(a.id)){src.wear=k;prep(p).then(()=>{if(cur===p&&src){src.wear=null;draw()}thumb(p)});return}
 const b=coarse&&a?(raw.mini||=fitTo(raw,900)):raw,s=E.source(a?Wear.paint(b,a,p.matte):b,LIMIT);s.fw=p.w;s.fh=p.h;s.wear=coarse?k+'~':k;E.free(src);src=s;draw.again=coarse;if(!coarse)thumbSoon()}
async function prep(p){const a=p.e.attire;if(!a)return;try{await Wear.pic(a.id)}catch(e){p.e.attire=null;return}
 if(!p.matte&&db)await new Promise(r=>{const q=db.transaction('meta').objectStore('meta').get('matte-'+p.id);q.onerror=()=>r();q.onsuccess=async()=>{const v=q.result;if(v)try{const i=await createImageBitmap(v.blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'});p.matte={matte:fitTo(i,512),box:v.box,fit:v.fit,rot:v.rot}}catch(e){}r()}})}
async function studyPhoto(p){const rot=p.e.crop.rot;if(p.matte?.fit&&p.matte.rot===rot)return p.matte;const m=await decode(p.blob),c=Wear.turned(fitTo(m,2000),rot);m.close();const s=await Wear.study(c);if(!s)return null;p.matte={...s,rot};if(!p.sample)s.matte.toBlob(blob=>put('meta',{id:'matte-'+p.id,blob,box:s.box,fit:s.fit,rot}),'image/png');return p.matte}
/* head and shoulders, square, the way 1x1 and 2x2 pictures are framed */
function idCrop(p){const a=p.e.attire;if(!a)return;const O=E.geo(p.e,p.w,p.h).O,F=(a.s0||a.s)*O[0],x=(p.e.crop.flip?1-a.x:a.x)*O[0],y=(p.matte?.fit?.y??a.y)*O[1],z=Math.min(3.5*F,O[0],O[1]);p.e.crop.a=0;p.e.crop.ratio='1:1';setCrop([clamp(x-z/2,0,O[0]-z),clamp(y-z*.64,0,O[1]-z),z,z],p.e,p)}
let dressing=false;async function wearIt(id,again){if(dressing||!cur)return;dressing=true;const list=sel.size>1?[...sel]:[cur];let missed=0,failed=false,i=0;
 try{await Wear.pic(id);for(const p of list){say(list.length>1?`Dressing ${++i} of ${list.length}`:'Finding the face and shoulders',0);await new Promise(r=>setTimeout(r,30));const old=p.e.attire;if(old&&!again){old.id=id}
  else{let s=null;try{s=await studyPhoto(p)}catch(e){failed=true}const f=s?s.fit:{x:.5,y:.45,s:.25,w:1,n:1,r:0,lum:0,warm:0,clean:1,hair:1};if(!s){missed++;p.matte=null}const plain=p.e.crop.x===0&&p.e.crop.y===0&&p.e.crop.w===1&&p.e.crop.h===1;p.e.attire={...f,id,s0:f.s,rot:p.e.crop.rot};if(s&&plain)idCrop(p)}
  commit(p,true);if(p!==cur)thumb(p)}
 say(failed?'The face finder could not start here. Drag the attire into place and set its size.':missed?`No clear face in ${missed} ${missed>1?'photos':'photo'}. Drag the attire into place there.`:list.length>1?`${list.length} photos dressed. Check each one and adjust.`:'Drag the attire to adjust it.',5000)}catch(e){say('This attire could not be opened.')}
 dressing=false;refresh();fit()}
const frameToUp=(f0,f1,a)=>{const g=G(),O=g.O,q=f=>{const d=[f[0]-g.C[0],f[1]-g.C[1]],x=(g.C[0]+g.cs*d[0]-g.sn*d[1])/O[0],y=(g.C[1]+g.sn*d[0]+g.cs*d[1])/O[1];return[x,y]},s=q(f0),t=q(f1);let dx=t[0]-s[0],dy=t[1]-s[1];if(cur.e.crop.flip)dx=-dx;for(let k=(cur.e.crop.rot-(a.rot||0)+4)%4;k>0;k--)[dx,dy]=[dy,-dx];return[dx,dy]};
const wfile=document.createElement('input');Object.assign(wfile,{type:'file',id:'wfile',accept:'image/png,image/webp',multiple:true,className:'sr'});wfile.tabIndex=-1;document.body.append(wfile);
wfile.addEventListener('change',async()=>{let last=null;for(const f of[...wfile.files])try{const blob=await Wear.adopt(f),id='own'+Date.now().toString(36)+(seq++);Wear.own.set(id,blob);ownNames[id]=f.name.replace(/\.[^.]+$/,'').slice(0,40);await put('meta',{id:'own-'+id,name:ownNames[id],blob});last=id}catch(e){say(e.message||'That picture could not be opened.',6000)}wfile.value='';if(last&&cur)wearIt(last);else panel()});

/* ---------- keeping work: photos and edits live in this browser ---------- */
let db=null;const openDB=new Promise(r=>{try{const q=indexedDB.open('suga',1);q.onupgradeneeded=()=>{q.result.createObjectStore('photos',{keyPath:'id'});q.result.createObjectStore('edits',{keyPath:'id'});q.result.createObjectStore('meta',{keyPath:'id'})};q.onsuccess=()=>{db=q.result;r()};q.onerror=()=>r()}catch(e){r()}});
const put=(s,v)=>new Promise(r=>{if(!db)return r(false);try{const t=db.transaction(s,'readwrite');t.objectStore(s).put(v);t.oncomplete=()=>r(true);t.onerror=t.onabort=()=>r(false)}catch(e){r(false)}});
const drop=(s,k)=>{try{db?.transaction(s,'readwrite').objectStore(s).delete(k)}catch(e){}};
const all=s=>new Promise(r=>{if(!db)return r([]);const q=db.transaction(s).objectStore(s).getAll();q.onsuccess=()=>r(q.result);q.onerror=()=>r([])});
const keep=p=>{if(!p.sample)put('edits',{id:p.id,e:p.e,stars:p.stars,n:p.n})};
let msgT;const say=(t,ms=3500)=>{$('msg').textContent=t;clearTimeout(msgT);if(ms)msgT=setTimeout(()=>$('msg').textContent='',ms)};

/* ---------- opening files ---------- */
const RAW=/\.(cr2|cr3|nef|arw|dng|raf|orf|rw2|pef|srw)$/i;
/* raw files carry a finished JPEG inside; take the largest one that opens */
async function rawJpeg(f){const b=new Uint8Array(await f.arrayBuffer()),at=[];for(let i=0;i<b.length-3&&at.length<40;i++)if(b[i]===255&&b[i+1]===216&&b[i+2]===255&&[0xE0,0xE1,0xDB,0xC4,0xFE].includes(b[i+3]))at.push(i);
 let best=null,area=0;for(let i=0;i<at.length;i++){const end=b.length,bl=new Blob([b.subarray(at[i],end)],{type:'image/jpeg'});try{const m=await createImageBitmap(bl);if(m.width*m.height>area){area=m.width*m.height;best=[at[i],m.width,m.height]}m.close()}catch(e){}}
 if(!best)throw 0;const m=await createImageBitmap(new Blob([b.subarray(best[0])],{type:'image/jpeg'}));/* trim what follows the picture */let end=b.length;for(let i=best[0]+2;i<b.length-1;){if(b[i]!==255){i++;continue}const k=b[i+1];if(k===0xDA){for(i+=2;i<b.length-1;i++)if(b[i]===255&&b[i+1]!==0&&(b[i+1]<0xD0||b[i+1]>0xD7)&&b[i+1]!==255)break;if(b[i+1]===0xD9){end=i+2;break}}else if(k===0xD9){end=i+2;break}else i+=2+(b[i+2]<<8|b[i+3])}
 m.close();return new Blob([b.subarray(best[0],end)],{type:'image/jpeg'})}
/* cut-out pictures get the white backdrop a print would have */
const decode=async b=>{const m=await createImageBitmap(b,{imageOrientation:'from-image'});if(!/png|webp|gif|avif/.test(b.type))return m;const c=document.createElement('canvas');c.width=m.width;c.height=m.height;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(m,0,0);m.close();return createImageBitmap(c)};
function thumbCanvas(m){const k=Math.min(1,360/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(m.width*k));c.height=Math.max(1,Math.round(m.height*k));const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,c.width,c.height);return c}
async function addPhoto(blob,o){const m=await decode(blob),p={id:o.id,name:o.name,blob,w:m.width,h:m.height,e:Object.assign(E.fresh(),o.e||{}),stars:o.stars||0,n:o.n,sample:o.sample,hist:[],at:0,small:thumbCanvas(m),cv:document.createElement('canvas')};m.close();p.hist=[JSON.stringify(p.e)];photos.push(p);if(p.e.attire)await prep(p);thumb(p);return p}
async function addFiles(fs){fs=[...fs].filter(f=>f.type.startsWith('image/')||RAW.test(f.name));if(!fs.length)return;let bad=[],raw=0,full=false,first=null,i=0;
 for(const f of fs){say(`Adding ${++i} of ${fs.length}`,0);try{const r=RAW.test(f.name),blob=r?await rawJpeg(f):f,id=Date.now().toString(36)+'-'+(seq++)+Math.random().toString(36).slice(2,6),n=Date.now()+i/1000,p=await addPhoto(blob,{id,name:f.name,n});raw+=r;first??=p;
   if(!await put('photos',{id,name:f.name,blob:new Blob([blob],{type:blob.type}),n}))full=true;keep(p);film()}catch(e){bad.push(f.name)}}
 if(first){photos.filter(p=>p.sample).forEach(p=>photos.splice(photos.indexOf(p),1));open(first)}
 say(bad.length?`Could not open ${bad.slice(0,3).join(', ')}${bad.length>3?` and ${bad.length-3} more`:''}. HEIC opens only in Safari; save it as JPG first.`:full?'Added, but this browser has no room to remember them. Export before you close the page.':raw?`Added ${fs.length}. For raw files the app edits the JPG the camera stored inside.`:`Added ${fs.length}`,bad.length||full||raw?9000:3000)}
$('file').addEventListener('change',e=>{addFiles(e.target.files);e.target.value=''});
let dragN=0;addEventListener('dragenter',e=>{e.preventDefault();dragN++;$('drop').hidden=false});addEventListener('dragleave',()=>{if(--dragN<1)$('drop').hidden=true});addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();dragN=0;$('drop').hidden=true;addFiles(e.dataTransfer.files)});

/* a painted evening sea, so the tools have something to work on at first */
function sample(){const c=document.createElement('canvas'),w=c.width=1800,h=c.height=1200,x=c.getContext('2d');let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647,g=(a,b,st)=>{const q=x.createLinearGradient(0,a,0,b);st.forEach(([o,k])=>q.addColorStop(o,k));return q};
 x.fillStyle=g(0,720,[[0,'#3f5f8c'],[.45,'#a98a9e'],[.75,'#e8a27a'],[1,'#f8d39a']]);x.fillRect(0,0,w,720);
 x.filter='blur(16px)';for(let i=0;i<46;i++){const y=60+rnd()*470;x.fillStyle=`rgba(${rnd()>.5?'255,214,190':'104,92,128'},${.12+rnd()*.2})`;x.beginPath();x.ellipse(rnd()*w,y,120+rnd()*300,8+rnd()*26,-.05,0,7);x.fill()}x.filter='none';
 let q=x.createRadialGradient(1180,600,10,1180,600,420);q.addColorStop(0,'#fff4cf');q.addColorStop(.12,'#ffe3a0cc');q.addColorStop(1,'#ffb06000');x.fillStyle=q;x.fillRect(0,0,w,720);
 [['#8d7f97',560,60],['#6a6680',610,80],['#454a62',655,70]].forEach(([k,y,a],n)=>{x.fillStyle=k;x.beginPath();x.moveTo(0,720);for(let i=0;i<=w;i+=6)x.lineTo(i,y-a*(.5*Math.sin(i/(170-n*30)+n*2)+.3*Math.sin(i/71+n)+.12*Math.sin(i/19+n*3))*(n===2?1-i/w*.9:1));x.lineTo(w,720);x.fill()});
 x.fillStyle=g(700,1200,[[0,'#dba986'],[.3,'#7f7d92'],[1,'#27384f']]);x.fillRect(0,700,w,500);
 for(let i=0;i<2600;i++){const y=700+rnd()**1.4*500,d=(y-700)/500,L=20+d*170*rnd(),near=Math.exp(-((((i*97%w)-1180)/(90+d*260))**2));x.fillStyle=rnd()<near*.8?`rgba(255,226,170,${.25+near*.45})`:`rgba(${rnd()>.5?'20,32,52':'190,170,175'},${.05+d*.16})`;x.fillRect((i*97%w)-L/2,y,L,1+d*4)}
 x.fillStyle='#1b2130';x.beginPath();x.moveTo(420,872);x.quadraticCurveTo(640,935,860,862);x.quadraticCurveTo(800,925,740,930);x.lineTo(520,930);x.quadraticCurveTo(460,918,420,872);x.fill();
 x.strokeStyle='#1b2130';x.lineWidth=7;x.beginPath();x.moveTo(420,905);x.lineTo(860,900);x.moveTo(470,960);x.lineTo(820,957);x.moveTo(520,890);x.lineTo(510,962);x.moveTo(770,888);x.lineTo(780,960);x.moveTo(640,900);x.lineTo(640,560);x.stroke();
 x.fillStyle='#b5423c';x.beginPath();x.moveTo(632,575);x.quadraticCurveTo(480,720,470,840);x.lineTo(632,850);x.fill();x.fillStyle='#e8c9a2';x.beginPath();x.moveTo(650,590);x.quadraticCurveTo(760,720,775,835);x.lineTo(650,845);x.fill();
 const d=x.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){const n=(rnd()-.5)*9;d.data[i]+=n;d.data[i+1]+=n;d.data[i+2]+=n}x.putImageData(d,0,0);return new Promise(r=>c.toBlob(r,'image/jpeg',.94))}

/* ---------- filmstrip ---------- */
function thumb(p){if(E.lost())return;const s=E.source(worn(p),360);s.fw=p.w;s.fh=p.h;const t=E.finish(s,p.e,200,{canvas:p.cv});E.free(s);return t}
const thumbSoon=()=>{const p=cur;if(!p)return;clearTimeout(p.tt);p.tt=setTimeout(()=>photos.includes(p)&&thumb(p),220)};
const shown=()=>photos.filter(p=>p.stars>=+$('filter').value);
function film(){const f=$('film'),list=shown();f.replaceChildren(...list.map(p=>{const b=p.btn||=document.createElement('button');if(!p.cv.parentNode){b.append(p.cv,document.createElement('span'));b.addEventListener('click',e=>pick(p,e))}b.className=p===cur?'cur':'';b.setAttribute('role','option');b.setAttribute('aria-selected',sel.has(p));b.setAttribute('aria-label',p.name);b.title=p.name;b.lastChild.textContent='★'.repeat(p.stars);b.lastChild.hidden=!p.stars;return b}));
 $('count').textContent=sel.size>1?`${sel.size} selected`:cur?`${list.indexOf(cur)+1} of ${list.length}`:'No photos';
 $('stars').innerHTML=[1,2,3,4,5].map(n=>`<button data-n="${n}" aria-label="${n} ${n>1?'stars':'star'}" class="${cur&&cur.stars>=n?'on':''}">★</button>`).join('');
 $('paste').disabled=!clip||!cur;$('many').setAttribute('aria-pressed',many);for(const i of['copy','del','exp','idb','all'])$(i).disabled=!cur}
function pick(p,e){const l=shown();if(e.shiftKey&&cur){const a=l.indexOf(cur),b=l.indexOf(p);l.slice(Math.min(a,b),Math.max(a,b)+1).forEach(q=>sel.add(q));film()}
 else if(e.ctrlKey||e.metaKey||many){sel.has(p)&&p!==cur?sel.delete(p):sel.add(p);film()}else open(p)}
let job=0;async function open(p){if(!p){cur=null;E.free(src);src=null;sel.clear();film();panel();draw();return}
 const my=++job;cur=p;if(!many)sel=new Set([p]);sel.add(p);mask=-1;spot=-1;before=false;const t=E.source(worn(p),360);t.fw=p.w;t.fh=p.h;t.wear=wkey(p);E.free(src);src=t;src.rough=true;raw=null;fit();film();panel();p.btn?.scrollIntoView({block:'nearest',inline:'nearest'});
 try{const m=await decode(p.blob);if(my!==job){m.close();return}raw=fitTo(m,LIMIT);m.close();dress();if(tab==='presets')panel()}catch(e){say('This photo could not be opened again.')}}
const step=d=>{const l=shown(),i=l.indexOf(cur)+d;if(l[i])open(l[i])};
const rate=n=>{if(!cur)return;const v=cur.stars===n?0:n;for(const p of sel.size?sel:[cur]){p.stars=v;keep(p)}film()};
$('stars').addEventListener('click',e=>{const b=e.target.closest('button');if(b)rate(+b.dataset.n)});
$('filter').addEventListener('change',()=>{const l=shown();film();if(l.length&&!l.includes(cur))open(l[0])});
$('many').addEventListener('click',()=>{many=!many;if(!many&&cur)sel=new Set([cur]);film()});$('all').addEventListener('click',()=>{sel=new Set(shown());film()});
$('copy').addEventListener('click',()=>{clip=clone(cur.e);film();say('Edits copied. Choose photos, then paste.')});
/* cropping, healing and masks belong to one frame, so they stay behind */
const look=e=>{const{crop,masks,spots,attire,...r}=clone(e);return r};
function applyTo(list,e){for(const p of list){Object.assign(p.e,clone(e));commit(p,true);if(p!==cur)thumb(p)}refresh()}
$('paste').addEventListener('click',()=>{const l=sel.size?[...sel]:[cur];applyTo(l,look(clip));say(`Pasted to ${l.length} ${l.length>1?'photos':'photo'}. Crop, healing and masks stay as they were.`)});
$('del').addEventListener('click',()=>{const l=[...sel];if($('del').dataset.sure!=='1'){$('del').dataset.sure='1';$('del').textContent=`Remove ${l.length}?`;setTimeout(()=>{$('del').dataset.sure='';$('del').textContent='Remove'},3000);return}
 $('del').dataset.sure='';$('del').textContent='Remove';const i=Math.min(...l.map(p=>photos.indexOf(p)));for(const p of l){photos.splice(photos.indexOf(p),1);drop('photos',p.id);drop('edits',p.id);drop('meta','matte-'+p.id)}sel.clear();open(photos[Math.min(i,photos.length-1)])});

/* ---------- history ---------- */
function commit(p=cur,quiet){if(!p)return;const s=JSON.stringify(p.e);if(s!==p.hist[p.at]){p.hist.length=p.at+1;p.hist.push(s);if(p.hist.length>60)p.hist.shift();p.at=p.hist.length-1;keep(p)}if(!quiet){thumbSoon();hbtn()}}
function hbtn(){$('undo').disabled=!cur||cur.at<1;$('redo').disabled=!cur||cur.at>=cur.hist.length-1}
function go(d){if(!cur||!cur.hist[cur.at+d])return;cur.at+=d;cur.e=JSON.parse(cur.hist[cur.at]);mask=Math.min(mask,cur.e.masks.length-1);spot=-1;keep(cur);refresh()}
function refresh(){panel();thumbSoon();draw()}
$('undo').addEventListener('click',()=>go(-1));$('redo').addEventListener('click',()=>go(1));

/* ---------- view ---------- */
let W=1,H=1,zoom=1,cx=0,cy=0,fitted=true,raf=0;const DPR=()=>Math.min(devicePixelRatio||1,2);
const G=()=>E.geo(cur.e,cur.w,cur.h);
function fit(){fitted=true;if(!cur)return draw();const g=G(),r=tab==='crop'?[0,0,...g.O]:g.R,pad=tab==='crop'?26:14;zoom=Math.min((W-pad*2)/r[2],(H-pad*2)/r[3]);cx=r[0]+r[2]/2;cy=r[1]+r[3]/2;draw()}
function zoomAt(z,x=W/2,y=H/2){if(!cur)return;const g=G(),lo=Math.min((W-28)/g.R[2],(H-28)/g.R[3]);z=clamp(z,lo*.8,8);cx+=(x-W/2)*(1/zoom-1/z);cy+=(y-H/2)*(1/zoom-1/z);zoom=z;fitted=false;draw()}
const toF=(x,y)=>[cx+(x-W/2)/zoom,cy+(y-H/2)/zoom],toS=(fx,fy)=>[(fx-cx)*zoom+W/2,(fy-cy)*zoom+H/2];
const uvS=(u,v)=>toS(...G().toFrame(u,v)),sUV=(x,y)=>G().toUV(...toF(x,y));
const draw=()=>{raf||=requestAnimationFrame(()=>{raf=0;paint()})};
let hT=0;function paint(){const d=DPR(),c=$('gl');if(!cur||!src){c.width=c.height=1;$('ov').innerHTML='';hbtn();return}if(E.lost())return;if(raw&&src.wear!==wkey(cur)+(coarse&&cur.e.attire?'~':''))dress();
 const w=Math.round(W*d),h=Math.round(H*d);E.screen(src,cur.e,{w,h,fx:cx-W/2/zoom,fy:cy-H/2/zoom,fs:1/(zoom*d),full:tab==='crop',before,show:tab==='masks'&&showMask&&mask>=0?mask:-1});
 overlay();histogram();hbtn();$('before').setAttribute('aria-pressed',before)}
new ResizeObserver(()=>{const b=$('stage').getBoundingClientRect();W=b.width;H=b.height;fitted?fit():draw()}).observe($('stage'));
$('fit').addEventListener('click',fit);$('one').addEventListener('click',()=>zoomAt(1/DPR()));$('before').addEventListener('click',()=>{before=!before;draw()});
$('gl').addEventListener('webglcontextlost',e=>e.preventDefault());$('gl').addEventListener('webglcontextrestored',()=>{E.init($('gl'));src=null;open(cur)});
function histogram(){const c=$('hist');if(!c)return;const g=G(),k=200/Math.max(g.R[2],g.R[3]),w=Math.max(1,Math.round(g.R[2]*k)),h=Math.max(1,Math.round(g.R[3]*k)),d=E.pixels(src,cur.e,{w,h,fx:g.R[0],fy:g.R[1],fs:1/k,before}),n=[0,1,2].map(()=>new Float32Array(64));for(let i=0;i<d.length;i+=4)for(let j=0;j<3;j++)n[j][d[i+j]>>2]++;
 const x=c.getContext('2d'),q=[...n[0],...n[1],...n[2]].sort((a,b)=>b-a)[4]||1;c.width=c.clientWidth;c.height=c.clientHeight;x.globalCompositeOperation='lighter';['#d23c36','#3aa648','#3f6de0'].forEach((k,j)=>{x.fillStyle=k;x.beginPath();x.moveTo(0,c.height);n[j].forEach((v,i)=>x.lineTo(i/63*c.width,c.height*(1-Math.min(1,v/q)*.94)));x.lineTo(c.width,c.height);x.fill()})}

/* ---------- on-photo handles ---------- */
let handles=[];const RATIOS={free:'Free',orig:'Original','1:1':'1:1','4:5':'4:5','5:7':'5R','4:6':'4R','8:10':'8R','35:45':'Passport','16:9':'16:9'};
function overlay(){const o=$('ov'),e=cur.e;handles=[];let s='';const dot=(p,k,r=7)=>{handles.push({p,k});return`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="#fff" stroke="#000" stroke-width="1.5"/>`},line=(a,b,x='')=>`<path d="M${a}L${b}" stroke="#000a" stroke-width="3" fill="none"/><path d="M${a}L${b}" stroke="#fff" stroke-width="1.3" fill="none" ${x}/>`;
 if(before){o.innerHTML='';return}
 if(tab==='crop'){const R=G().R,a=toS(R[0],R[1]),b=toS(R[0]+R[2],R[1]+R[3]),w=b[0]-a[0],h=b[1]-a[1];s=`<path fill-rule="evenodd" fill="#000a" d="M0,0H${W}V${H}H0ZM${a}V${b[1]}H${b[0]}V${a[1]}Z"/>`;
  for(const t of[1/3,2/3])s+=`<path d="M${a[0]+w*t},${a[1]}V${b[1]}M${a[0]},${a[1]+h*t}H${b[0]}" stroke="#fff8" fill="none"/>`;s+=`<rect x="${a[0]}" y="${a[1]}" width="${w}" height="${h}" fill="none" stroke="#fff" stroke-width="1.5"/>`;
  for(const[i,j]of[[0,0],[1,0],[0,1],[1,1],[.5,0],[.5,1],[0,.5],[1,.5]])s+=dot([a[0]+w*i,a[1]+h*j],{crop:[i,j]},6)}
 if(tab==='heal')e.spots.forEach((q,i)=>{const r=q.r*Math.max(cur.w,cur.h)*zoom,a=uvS(q.x,q.y),b=uvS(q.sx,q.sy),on=i===spot;handles.push({p:a,k:{spot:i,to:1},r},{p:b,k:{spot:i},r});for(const[p,d]of on?[[a,''],[b,'stroke-dasharray="4 3"']]:[[a,'opacity=".7"']])s+=`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="none" stroke="#000a" stroke-width="3"/><circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="none" stroke="#fff" stroke-width="1.5" ${d}/>`;if(on)s+=line(a,b,'stroke-dasharray="3 4"')});
 if(tab==='masks'){const m=e.masks[mask];if(m&&!tool){const g=m.g;if(m.t===0){const a=uvS(g[0],g[1]),b=uvS(g[2],g[3]),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,n=[-dy/l*2000,dx/l*2000];for(const p of[a,b])s+=line([p[0]-n[0],p[1]-n[1]],[p[0]+n[0],p[1]+n[1]]);s+=line(a,b,'stroke-dasharray="4 4"')+dot(a,{g:0})+dot(b,{g:2})}
   if(m.t===1){let d='';for(let i=0;i<=60;i++){const t=i*Math.PI/30;d+=(i?'L':'M')+uvS(g[0]+g[2]*Math.cos(t),g[1]+g[3]*Math.sin(t))}s+=`<path d="${d}" fill="none" stroke="#000a" stroke-width="3"/><path d="${d}" fill="none" stroke="#fff" stroke-width="1.4"/>`+dot(uvS(g[0]+g[2],g[1]),{g:'rx'})+dot(uvS(g[0],g[1]+g[3]),{g:'ry'})+dot(uvS(g[0],g[1]),{g:'c'})}}
 }
 if(hover&&(tab==='heal'||tab==='masks'&&(tool===2||e.masks[mask]?.t===2)))s+=`<circle cx="${hover[0]}" cy="${hover[1]}" r="${(tab==='heal'?spotR:brushR)*Math.max(cur.w,cur.h)*zoom}" fill="none" stroke="#000a" stroke-width="3"/><circle cx="${hover[0]}" cy="${hover[1]}" r="${(tab==='heal'?spotR:brushR)*Math.max(cur.w,cur.h)*zoom}" fill="none" stroke="#fff" stroke-width="1.3"/>`;
 o.innerHTML=s}
let hover=null,op=null;const fingers=new Map,hit=$('hit');
const pos=e=>{const b=hit.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
const near=q=>{let b=null,d=small?26:14;for(const k of handles){const x=Math.hypot(k.p[0]-q[0],k.p[1]-q[1])-(k.r||0);if(x<d){d=x;b=k}}return b};
/* choose the calmest nearby patch of like tone to heal from */
function donor(u,v,r){const l=src.low,L=Math.max(l.w,l.h),R=Math.max(1,r*L),st=(cx,cy)=>{let n=0,a=0,b=0;for(let y=-R;y<=R;y+=Math.max(1,R/4))for(let x=-R;x<=R;x+=Math.max(1,R/4)){const X=Math.round(cx+x),Y=Math.round(cy+y);if(X<0||Y<0||X>=l.w||Y>=l.h)return null;const t=l.L[Y*l.w+X];n++;a+=t;b+=t*t}a/=n;return[a,Math.sqrt(Math.max(0,b/n-a*a))]},c=[u*l.w,v*l.h];let ring=[],best=[u+r*2.5,v],bs=1e9;const cand=[];for(const k of[2.4,3.4,4.6])for(let i=0;i<12;i++){const x=c[0]+Math.cos(i*Math.PI/6)*R*k,y=c[1]+Math.sin(i*Math.PI/6)*R*k,s=st(x,y);if(s){cand.push([x,y,...s,k]);ring.push(s[0])}}ring.sort((a,b)=>a-b);const mid=ring[ring.length>>1];for(const q of cand){const s=q[3]*3+Math.abs(q[2]-mid)*2+q[4]*.01;if(s<bs){bs=s;best=[q[0]/l.w,q[1]/l.h]}}return best}
hit.addEventListener('pointerdown',e=>{if(!cur||e.button>1)return;hit.setPointerCapture(e.pointerId);const q=pos(e);fingers.set(e.pointerId,q);
 if(fingers.size===2){if(op?.undo)op.undo();const[a,b]=[...fingers.values()];op={k:'pinch',d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:zoom,m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};return}
 if(fingers.size>2)return;const h=near(q),ed=cur.e,uv=sUV(...q),keepE=JSON.stringify(ed),undo=()=>{cur.e=JSON.parse(keepE);mask=Math.min(mask,cur.e.masks.length-1);spot=-1;draw()};
 if(e.button===1){op={k:'pan',q,c:[cx,cy]};return}
 if(tab==='attire'&&ed.attire)op={k:'wear',f:toF(...q),a:[ed.attire.x,ed.attire.y],undo};
 else if(tab==='crop'){const f=toF(...q),R=G().R,inside=f[0]>R[0]&&f[1]>R[1]&&f[0]<R[0]+R[2]&&f[1]<R[1]+R[3];op=h?{k:'crop',c:h.k.crop,R,undo}:inside?{k:'cmove',f,R,undo}:{k:'pan',q,c:[cx,cy]}}
 else if(tab==='heal'){if(h){spot=h.k.spot;op={k:'spot',h:h.k,undo};panel()}else if(ed.spots.length<E.MAXS&&uv.every(v=>v>0&&v<1)){const s=donor(...uv,spotR);ed.spots.push({x:uv[0],y:uv[1],sx:s[0],sy:s[1],r:spotR});spot=ed.spots.length-1;op={k:'spot',h:{spot},undo,idle:q};panel()}else if(ed.spots.length>=E.MAXS)say(`A photo takes up to ${E.MAXS} healed spots.`)}
 else if(tab==='masks'&&(tool!==null||ed.masks[mask]?.t===2)&&!h){
  if(tool===0||tool===1){ed.masks.push({t:tool,id:Date.now(),inv:0,g:tool?[...uv,.001,.001]:[...uv,uv[0],uv[1]+.001],a:{ex:.6,con:0,temp:0,sat:0,cla:0,soft:0}});mask=ed.masks.length-1;op={k:'mnew',t:tool,uv,undo};tool=null}
  else{if(tool===2){ed.masks.push({t:2,id:Date.now(),inv:0,s:[],a:{ex:.6,con:0,temp:0,sat:0,cla:0,soft:0}});mask=ed.masks.length-1;tool=null;erase=false}ed.masks[mask].s.push({r:brushR,er:erase?1:0,p:uv.map(v=>+v.toFixed(4))});op={k:'brush',undo,l:q}}
  panel()}
 else if(tab==='masks'&&h&&ed.masks[mask])op={k:'mg',h:h.k.g,g:[...ed.masks[mask].g],uv,undo};
 else if(picker){const l=src.low,x=clamp(Math.floor(uv[0]*l.w),0,l.w-1),y=clamp(Math.floor(uv[1]*l.h),0,l.h-1),c=[0,1,2].map(j=>{let s=0,n=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const i=(clamp(y+b,0,l.h-1)*l.w+clamp(x+a,0,l.w-1))*4;s+=E.LIN[l.d[i+j]];n++}return Math.max(s/n,.002)});neutral(c);picker=false;commit();refresh()}
 else op={k:'pan',q,c:[cx,cy],tap:true};draw()});
hit.addEventListener('pointermove',e=>{const q=pos(e);hover=e.pointerType==='touch'?null:q;if(fingers.has(e.pointerId))fingers.set(e.pointerId,q);if(!cur)return;
 if(!op){if(tab!=='edit')overlay();hit.style.cursor=picker?'crosshair':tab==='heal'||tab==='masks'&&(tool!==null||cur.e.masks[mask]?.t===2)?'crosshair':near(q)?'move':'grab';return}
 const ed=cur.e,uv=sUV(...q),k=op.k;
 if(k==='pinch'){if(fingers.size<2)return;const[a,b]=[...fingers.values()],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];cx-=(m[0]-op.m[0])/zoom;cy-=(m[1]-op.m[1])/zoom;op.m=m;zoomAt(op.z*Math.hypot(a[0]-b[0],a[1]-b[1])/op.d,...m)}
 else if(k==='pan'){if(Math.hypot(q[0]-op.q[0],q[1]-op.q[1])>4)op.tap=false;if(op.tap)return;cx=op.c[0]-(q[0]-op.q[0])/zoom;cy=op.c[1]-(q[1]-op.q[1])/zoom;fitted=false}
 else if(k==='spot'){const s=ed.spots[op.h.spot];if(op.idle&&Math.hypot(q[0]-op.idle[0],q[1]-op.idle[1])<8)return;op.idle=null;if(op.h.to){s.sx+=uv[0]-s.x;s.sy+=uv[1]-s.y;s.x=uv[0];s.y=uv[1]}else{s.sx=uv[0];s.sy=uv[1]}}
 else if(k==='mnew'){const m=ed.masks[mask];if(op.t)m.g=[op.uv[0],op.uv[1],Math.max(.01,Math.abs(uv[0]-op.uv[0])*1.4),Math.max(.01,Math.abs(uv[1]-op.uv[1])*1.4)];else m.g=[...op.uv,...uv]}
 else if(k==='mg'){const g=ed.masks[mask].g;if(op.h==='c'){g[0]=uv[0];g[1]=uv[1]}else if(op.h==='rx')g[2]=Math.max(.01,Math.abs(uv[0]-g[0]));else if(op.h==='ry')g[3]=Math.max(.01,Math.abs(uv[1]-g[1]));else{g[op.h]=uv[0];g[op.h+1]=uv[1]}}
 else if(k==='brush'){const s=ed.masks[mask].s.at(-1),gap=Math.max(2,s.r*Math.max(cur.w,cur.h)*zoom*.22),d=Math.hypot(q[0]-op.l[0],q[1]-op.l[1]),n=Math.floor(d/gap);for(let i=1;i<=n;i++){const t=i*gap/d;s.p.push(...sUV(op.l[0]+(q[0]-op.l[0])*t,op.l[1]+(q[1]-op.l[1])*t).map(v=>+v.toFixed(4)))}if(n)op.l=q}
 else if(k==='wear'){const a=ed.attire,d=frameToUp(op.f,toF(...q),a);a.x=op.a[0]+d[0];a.y=op.a[1]+d[1];coarse=true}
 else if(k==='cmove'){const f=toF(...q),g=G(),R=op.R;let r=[R[0]+f[0]-op.f[0],R[1]+f[1]-op.f[1],R[2],R[3]];/* slide along each side on its own */const now=g.R;for(const t of[[r[0],r[1]],[r[0],now[1]],[now[0],r[1]]])if(valid([...t,R[2],R[3]])){setCrop([...t,R[2],R[3]]);break}}
 else if(k==='crop')dragCrop(op,toF(...q));
 draw()});
const lift=e=>{fingers.delete(e.pointerId);if(!op)return;if(op.k==='pinch'){if(!fingers.size)op=null;return}
 if(e.type==='pointercancel'){coarse=false;op.undo?.();op=null;return}
 if(op.tap){fitted?zoomAt(1/DPR(),...op.q):fit()}else if(op.k!=='pan'){coarse=false;commit();if(op.k==='mnew'||op.k==='brush')panel()}op=null;draw()};
hit.addEventListener('pointerup',lift);hit.addEventListener('pointercancel',lift);hit.addEventListener('pointerleave',()=>{hover=null;if(cur)overlay()});
hit.addEventListener('wheel',e=>{e.preventDefault();zoomAt(zoom*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),...pos(e))},{passive:false});

/* ---------- crop ---------- */
const setCrop=(r,e=cur.e,p=cur)=>{const O=E.geo(e,p.w,p.h).O;Object.assign(e.crop,{x:r[0]/O[0],y:r[1]/O[1],w:r[2]/O[0],h:r[3]/O[1]})};
/* a crop is good if, turned about its own center, it stays on the photo */
const valid=r=>r[2]>30&&r[3]>30&&G().inside(r);
const ratio=()=>{const k=cur.e.crop.ratio,O=G().O;if(k==='free')return 0;if(k==='orig')return O[0]/O[1];const[a,b]=k.split(':').map(Number),t=a/b;return cur.e.crop.turn?1/t:t};
function biggest(){const O=G().O,t=ratio()||O[0]/O[1];let w=O[0],h=w/t;if(h>O[1]){h=O[1];w=h*t}let lo=0,hi=1;const at=k=>[(O[0]-w*k)/2,(O[1]-h*k)/2,w*k,h*k];if(valid(at(1)))lo=1;else for(let i=0;i<24;i++){const m=(lo+hi)/2;valid(at(m))?lo=m:hi=m}setCrop(at(lo))}
function dragCrop(o,f){const[i,j]=o.c,R=o.R,t=ratio();let x0=R[0],y0=R[1],x1=R[0]+R[2],y1=R[1]+R[3];if(i===0)x0=f[0];if(i===1)x1=f[0];if(j===0)y0=f[1];if(j===1)y1=f[1];
 if(t){let w=x1-x0,h=y1-y0;if(i===.5)w=h*t;else if(j===.5)h=w/t;else if(w/h>t)h=w/t;else w=h*t;if(i===0)x0=x1-w;else if(i===1)x1=x0+w;else{x0=(R[0]*2+R[2]-w)/2;x1=x0+w}if(j===0)y0=y1-h;else if(j===1)y1=y0+h;else{y0=(R[1]*2+R[3]-h)/2;y1=y0+h}}
 const to=[x0,y0,x1-x0,y1-y0],from=G().R,mix=k=>from.map((v,n)=>v+(to[n]-v)*k);if(valid(to))return setCrop(to);let lo=0,hi=1;for(let n=0;n<14;n++){const m=(lo+hi)/2;valid(mix(m))?lo=m:hi=m}if(lo>0)setCrop(mix(lo))}
function turn(d){const c=cur.e.crop,{x,y,w,h}=c;c.rot=(c.rot+(d>0?1:3))%4;Object.assign(c,d>0?{x:1-y-h,y:x,w:h,h:w}:{x:y,y:1-x-w,w:h,h:w});if(!['free','orig','1:1'].includes(c.ratio))c.turn=!c.turn;commit();fit();panel()}
function mirror(){const c=cur.e.crop;c.flip=c.flip?0:1;/* flipping happens before the turn, so keep the turn the same way round */if(c.rot%2)c.rot=(c.rot+2)%4;c.x=1-c.x-c.w;c.a=-c.a;commit();fit();panel()}

/* ---------- auto ---------- */
function neutral(c){const t=Math.log2(c[2]/c[0])/1.1,m=Math.sqrt(c[0]*c[2]),n=Math.log2(c[1]/m)/.3;cur.e.temp=Math.round(clamp(t*100,-100,100));cur.e.tint=Math.round(clamp(n*100,-100,100))}
function auto(){const L=[...src.low.L].sort((a,b)=>a-b),q=p=>L[Math.floor(p*(L.length-1))],e=cur.e,mid=q(.5);e.ex=clamp(+(Math.log2(.47/Math.max(mid,.04))*1.05).toFixed(2),-1.4,1.6);const g=2**(e.ex/2.2),lo=q(.01)*g,hi=q(.99)*g;e.bl=Math.round(clamp((.02-lo)*260,-45,30));e.wh=Math.round(clamp((.97-hi)*180,-40,45));e.hi=Math.round(clamp((.9-q(.93)*g)*160,-60,0));e.sh=Math.round(clamp((.3-q(.2)*g)*110,0,45));e.con=8;e.vib=12;commit();refresh()}
let picker=false;

/* ---------- presets ---------- */
const P=(name,o)=>({name,o});const LOOKS=[P('White studio',{ex:.1,con:10,hi:-6,sh:16,back:80,skin:22,tex:8,cla:6,vib:8,sharp:22}),P('White studio, crisp',{ex:.08,con:26,hi:-8,sh:6,bl:-12,back:95,skin:18,tex:12,cla:12,vib:14,sharp:28}),P('Clean portrait',{ex:.15,hi:-18,sh:16,skin:45,vib:8,tex:-6,cla:-4,sharp:20}),P('ID picture',{ex:.3,con:8,hi:-10,sh:22,skin:35,vib:4,sharp:30}),
P('Bright and airy',{ex:.45,con:-14,hi:-24,sh:34,wh:12,bl:16,temp:6,vib:12,sat:-6}),P('Warm studio',{ex:.1,con:12,hi:-12,temp:16,tint:4,vib:10,grade:{s:[25,18],m:[0,0],h:[45,16]}}),
P('Golden hour',{con:8,hi:-20,sh:14,temp:26,vib:18,grade:{s:[330,14],m:[35,12],h:[48,30]}}),P('Soft wedding',{ex:.25,con:-18,hi:-30,sh:22,bl:14,cla:-14,vib:-6,temp:7,grade:{s:[210,8],m:[0,0],h:[35,14]}}),
P('Cinema',{con:18,hi:-26,sh:8,sat:-8,vib:12,grade:{s:[195,34],m:[0,0],h:[36,30]},vig:-18}),P('Moody',{ex:-.3,con:22,hi:-34,sh:-8,sat:-20,cla:16,vig:-32,hsl:[0,0,0,20,0,0,0,0,0,0,0,-45,-20,-10,0,0,0,0,0,-20,0,-12,0,0]}),
P('Faded film',{con:-8,bl:10,sat:-14,grain:34,curve:{m:[[0,.1],[.28,.27],[.72,.76],[1,.95]],r:[[0,0],[1,1]],g:[[0,0],[1,1]],b:[[0,.05],[1,.94]]}}),P('Vivid',{con:16,hi:-14,sh:12,vib:36,sat:6,cla:12,deh:10}),
P('Black and white',{sat:-100,con:18,cla:10,hi:-12}),P('Deep black and white',{sat:-100,con:42,bl:-26,cla:26,vig:-24,grain:26})];
const useLook=o=>applyTo([cur],{...look(E.fresh()),...o});

/* ---------- panel ---------- */
const TABS=[['edit','Edit'],['presets','Presets'],['attire','Attire'],['crop','Crop'],['heal','Heal'],['masks','Masks']];
const SL=(k,n,a=-100,b=100,tr='',st=1)=>({k,n,a,b,tr,st});
const GROUPS=[['Light',[SL('ex','Exposure',-4,4,'',.05),SL('con','Contrast'),SL('hi','Highlights'),SL('sh','Shadows'),SL('wh','Whites'),SL('bl','Blacks')]],
['Color',[SL('temp','Temperature',-100,100,'#5b8ff0,#888,#f0b040'),SL('tint','Tint',-100,100,'#4fb55a,#888,#d45bc4'),SL('vib','Vibrance'),SL('sat','Saturation')]],
['Portrait and detail',[SL('back','White backdrop',0,100),SL('skin','Skin smoothing',0,100),SL('tex','Texture'),SL('cla','Clarity'),SL('deh','Dehaze'),SL('sharp','Sharpening',0,100),SL('nr','Noise reduction',0,100),SL('cnr','Color noise',0,100)]],
['Effects',[SL('vig','Vignette'),SL('grain','Grain',0,100)]]];
const MSL=[SL('ex','Exposure',-4,4,'',.05),SL('con','Contrast'),SL('temp','Temperature',-100,100,'#5b8ff0,#888,#f0b040'),SL('sat','Saturation'),SL('cla','Clarity'),SL('soft','Smooth',0,100)];
const DOT=['#d9423a','#e88b36','#dfcf3f','#4fae4a','#46bcb8','#416fdc','#8656d0','#cf4fae'];
const sl=(id,s,v)=>`<div class="s"><label for="${id}">${s.n}</label><input type="number" id="${id}-n" aria-label="${s.n} value" min="${s.a}" max="${s.b}" step="${s.st}" value="${v}"><input type="range" id="${id}" min="${s.a}" max="${s.b}" step="${s.st}" value="${v}" ${s.tr?`style="--tr:linear-gradient(90deg,${s.tr})"`:''}></div>`;
let binds={};const bind=(id,get,set,def=0)=>binds[id]={get,set,def};
const openG={Light:1,Color:1,'Portrait and detail':1};
function panel(){const el=$('panel'),top=el.scrollTop,same=el.dataset.tab===tab;$('tabs').innerHTML=TABS.map(([k,n])=>`<button data-t="${k}" aria-pressed="${k===tab}">${n}</button>`).join('');binds={};el.dataset.tab=tab;
 if(!cur){el.innerHTML='<h2>No photos yet</h2><p>Add a few with the button at the top, or drop them anywhere on this page. They stay on this device.</p>';hbtn();return}
 const e=cur.e;let h='';
 const sec=(n,b)=>`<details data-g="${n}" ${openG[n]?'open':''}><summary>${n}</summary><div>${b}</div></details>`;
 if(tab==='edit'){h=`<canvas id="hist" role="img" aria-label="Histogram"></canvas><div class="row"><button id="auto">Auto</button><button id="wbp" aria-pressed="${picker}">Pick white</button><button id="bw" aria-pressed="${e.sat===-100}">B&amp;W</button><button id="reset">Reset</button></div>`;
  GROUPS.forEach(([n,l],i)=>{h+=sec(n,l.map(s=>{bind(s.k,()=>cur.e[s.k],v=>cur.e[s.k]=v);return sl(s.k,s,e[s.k])}).join(''));
   if(i===1){h+=sec('Tone curve',`<div class="row" id="chan">${[['m','All'],['r','Red'],['g','Green'],['b','Blue']].map(([k,t])=>`<button data-c="${k}" aria-pressed="${k===chan}">${t}</button>`).join('')}</div><canvas id="curve" role="img" aria-label="Tone curve. Drag to bend it, double-click a point to remove it."></canvas>`);
    h+=sec('Color mixer',`<div class="dots" id="dots">${E.HUES.map((n,i)=>`<button data-h="${i}" style="--c:${DOT[i]}" aria-label="${n}" title="${n}" aria-pressed="${i===hue}"></button>`).join('')}</div>`+['Hue','Saturation','Brightness'].map((t,j)=>{const id='mx'+j;bind(id,()=>cur.e.hsl[j*8+hue],v=>cur.e.hsl[j*8+hue]=v);return sl(id,SL(id,`${E.HUES[hue]} ${t.toLowerCase()}`),e.hsl[j*8+hue])}).join(''));
    h+=sec('Color grading',`<div class="wheels">${[['s','Shadows'],['m','Midtones'],['h','Highlights']].map(([k,n])=>{const[a,b]=e.grade[k],t=a*Math.PI/180;return`<div><div class="wheel" data-w="${k}" title="Double-click to reset"><i style="left:${50+Math.cos(t)*b/2}%;top:${50+Math.sin(t)*b/2}%"></i></div>${n}</div>`}).join('')}</div>`)}})}
 if(tab==='presets'){h=`<h2>Looks</h2><div class="looks" id="looks">${LOOKS.map((l,i)=>`<button data-l="${i}"><canvas></canvas>${l.name}</button>`).join('')}</div><h2>My presets</h2>${looks.length?`<div class="looks" id="mine">${looks.map((l,i)=>`<div><button data-m="${i}" style="width:100%"><canvas></canvas>${esc(l.name)}</button><button data-x="${i}" aria-label="Delete ${esc(l.name)}" style="width:100%;margin-top:3px">Delete</button></div>`).join('')}</div>`:'<p>Save the edit you are working on to use it again on the next shoot.</p>'}<div class="item"><input id="pname" placeholder="Preset name" aria-label="Preset name" maxlength="40"><button id="psave">Save preset</button></div>`}
 if(tab==='attire'){const a=e.attire,B=(id,n)=>`<button data-a="${id}" aria-pressed="${a?.id===id}"><img alt="" src="${Wear.own.has(id)?ownURL(id):`attire/${id}.webp`}">${esc(n)}</button>`;h=`<h2>Formal attire</h2><p>Tap one and the app puts it on. Then drag it on the photo, or use the sliders, until it sits right. For clients 18 and older.</p>`;
  if(a){for(const s of ASL){bind('w-'+s.k,()=>Math.round(s.f?cur.e.attire[s.k]*100/(s.k==='s'?cur.e.attire.s0:1):cur.e.attire[s.k]),v=>cur.e.attire[s.k]=s.f?v/100*(s.k==='s'?cur.e.attire.s0:1):v,s.f?100:0);h+=sl('w-'+s.k,s,binds['w-'+s.k].get())}
   h+=`<div class="row"><button id="wc" aria-pressed="${!!a.clean}">Remove old clothes</button><button id="wh" aria-pressed="${!!a.hair}">Hair in front</button></div><div class="row"><button id="wf">Fit again</button><button id="wi">ID crop</button><button id="wx">Take off</button></div>`}
  h+=`<div class="looks wear">${Wear.LIST.map(([i,n])=>B(i,n)).join('')}</div><h2>My attire</h2>${Wear.own.size?`<div class="looks wear">${[...Wear.own.keys()].map(i=>B(i,ownNames[i])).join('')}</div>`:'<p>Have your own templates? Add a PNG with the background removed.</p>'}<div class="row"><label class="btn" for="wfile">Add attire PNG</label>${a&&Wear.own.has(a.id)?'<button id="wd">Delete this attire</button>':''}</div>`}
 if(tab==='crop'){bind('ang',()=>cur.e.crop.a,v=>{cur.e.crop.a=v;const R=G().R;if(!base)base=[...R];const at=k=>[base[0]+base[2]*(1-k)/2,base[1]+base[3]*(1-k)/2,base[2]*k,base[3]*k];let lo=0,hi=1;if(valid(at(1)))lo=1;else for(let i=0;i<20;i++){const m=(lo+hi)/2;valid(at(m))?lo=m:hi=m}lo?setCrop(at(lo)):biggest()});
  h=`<h2>Shape</h2><div class="row" id="ratios">${Object.entries(RATIOS).map(([k,n])=>`<button data-r="${k}" aria-pressed="${k===e.crop.ratio}">${n}</button>`).join('')}</div><div class="row"><button id="cturn">Swap tall and wide</button></div>${sl('ang',SL('a','Straighten',-45,45,'',.1),e.crop.a)}<div class="row"><button id="rl">Turn left</button><button id="rr">Turn right</button><button id="fl">Flip</button></div><div class="row"><button id="cx">Reset crop</button><button id="ok" class="main">Done</button></div>`}
 if(tab==='heal'){bind('sr',()=>spot>=0&&e.spots[spot]?+(e.spots[spot].r*1000).toFixed(0):spotR*1000,v=>{spotR=v/1000;if(cur.e.spots[spot])cur.e.spots[spot].r=spotR});
  h=`<h2>Heal</h2><p>Click a pimple, dust or stray hair. The app covers it with clean skin nearby. Drag the dashed circle to choose another place to copy from.</p>${sl('sr',SL('sr','Size',4,120),binds.sr.get())}<div class="row"><button id="sd" ${spot<0?'disabled':''}>Remove this spot</button><button id="sa" ${e.spots.length?'':'disabled'}>Remove all ${e.spots.length||''}</button></div>`}
 if(tab==='masks'){const m=e.masks[mask],N=['Linear','Radial','Brush'];h=`<h2>Add a mask</h2><div class="row" id="mnew">${N.map((n,i)=>`<button data-t="${i}" aria-pressed="${tool===i}" ${e.masks.length>=E.MAXM?'disabled':''}>${n}</button>`).join('')}</div>`;
  h+=tool!==null?`<p>${['Drag across the photo: the edit fades out in that direction.','Drag outward from the center of a face or subject.','Paint over the part you want to change.'][tool]}</p>`:e.masks.length?'':'<p>A mask limits an edit to one part of the photo, such as a dark face or a bright sky.</p>';
  h+=e.masks.map((q,i)=>`<div class="item"><button data-k="${i}" aria-pressed="${i===mask}">${N[q.t]} ${i+1}</button><button data-kx="${i}" aria-label="Delete mask ${i+1}">Delete</button></div>`).join('');
  if(m||tool===2){if(tool===2||m.t===2){bind('br',()=>Math.round(brushR*500),v=>{brushR=v/500});h+=sl('br',SL('br','Brush size',2,150),binds.br.get())}
   if(m){if(m.t===2)h+=`<div class="row"><button id="bp" aria-pressed="${!erase}">Paint</button><button id="be" aria-pressed="${erase}">Erase</button></div>`;h+=`<div class="row"><button id="inv" aria-pressed="${!!m.inv}">Invert</button><button id="shm" aria-pressed="${showMask}">Show mask</button></div>`+MSL.map(s=>{bind('m-'+s.k,()=>cur.e.masks[mask].a[s.k],v=>cur.e.masks[mask].a[s.k]=v);return sl('m-'+s.k,s,m.a[s.k])}).join('')}}}
 el.innerHTML=h;if(same)el.scrollTop=top;if(tab==='edit'){curveDraw();if(src)histogram()}if(tab==='presets')previews();hbtn()}
function previews(){if(!src)return;const s=E.source(worn(cur),360);s.fw=cur.w;s.fh=cur.h;const base=look(E.fresh());document.querySelectorAll('.looks button[data-l],.looks button[data-m]').forEach(b=>{const o=b.dataset.l?LOOKS[b.dataset.l].o:looks[b.dataset.m].o;E.finish(s,{...clone(cur.e),...base,...o},210,{canvas:b.querySelector('canvas')})});E.free(s)}
let base=null;
function slide(t,done){const id=t.id.replace(/-n$/,''),b=binds[id];if(!b||!cur)return;const v=clamp(+t.value||0,+$(id).min,+$(id).max);b.set(v);if(id.startsWith('w-'))coarse=!done;if(t.type==='range')$(id+'-n').value=v;else{$(id).value=v;if(done)t.value=v}
 if(id==='sat')$('bw').setAttribute('aria-pressed',v===-100);if(done){base=null;if(id!=='br')commit()}draw()}
$('panel').addEventListener('input',e=>{if(e.target.type==='range'||e.target.type==='number')slide(e.target)});
$('panel').addEventListener('change',e=>{if(e.target.type==='range'||e.target.type==='number')slide(e.target,true)});
$('panel').addEventListener('toggle',e=>{if(e.target.dataset?.g){openG[e.target.dataset.g]=e.target.open;if(e.target.open)curveDraw()}},true);
$('panel').addEventListener('dblclick',e=>{const l=e.target.closest('label'),r=e.target.type==='range'?e.target.id:l?.htmlFor,w=e.target.closest('.wheel');if(w){cur.e.grade[w.dataset.w]=[0,0];commit();refresh()}else if(binds[r]&&!['br','sr'].includes(r)){binds[r].set(binds[r].def);$(r).value=binds[r].def;$(r+'-n').value=binds[r].def;base=null;commit();draw()}});
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setTab(b.dataset.t)});
function setTab(t){const was=tab;tab=t;tool=null;picker=false;before=false;base=null;panel();if(was==='crop'||t==='crop')fit();else draw()}
$('panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!cur)return;const d=b.dataset,ed=cur.e,save=()=>{commit();refresh()};
 if(d.a){wearIt(d.a)}else if(d.c){chan=d.c;panel()}else if(d.h){hue=+d.h;panel()}else if(d.l){useLook(LOOKS[d.l].o)}else if(d.m){useLook(looks[d.m].o)}
 else if(d.x){looks.splice(d.x,1);put('meta',{id:'looks',v:looks});panel()}
 else if(d.r){ed.crop.ratio=d.r;if(d.r!=='free'){const O=G().O;ed.crop.turn=O[0]>O[1]&&!['1:1','16:9','orig'].includes(d.r)&&d.r!=='35:45';biggest()}commit();panel();draw()}
 else if(d.t){const t=+d.t;tool=tool===t?null:t;mask=-1;panel();draw()}else if(d.k){mask=+d.k===mask?-1:+d.k;tool=null;panel();draw()}else if(d.kx){ed.masks.splice(d.kx,1);mask=-1;save()}
 else switch(b.id){case'wc':ed.attire.clean=ed.attire.clean?0:1;save();break;case'wh':ed.attire.hair=ed.attire.hair?0:1;save();break;case'wx':ed.attire=null;save();break;case'wf':wearIt(ed.attire.id,true);break;case'wi':idCrop(cur);save();fit();break;case'wd':{const id=ed.attire.id;Wear.own.delete(id);Wear.pics.delete(id);drop('meta','own-'+id);for(const p of photos)if(p.e.attire?.id===id){p.e.attire=null;commit(p,true);thumb(p)}save();break}
  case'auto':if(src)auto();break;case'wbp':picker=!picker;panel();if(picker)say('Click something that should be white or gray.');break;case'bw':ed.sat=ed.sat===-100?0:-100;save();break;case'reset':applyTo([cur],look(E.fresh()));break;
  case'cturn':ed.crop.turn=!ed.crop.turn;if(['free','orig'].includes(ed.crop.ratio)){const R=G().R,O=G().O;ed.crop.ratio='free';const k=Math.min(1,O[0]/R[3],O[1]/R[2]),r=[0,0,R[3]*k,R[2]*k];r[0]=(O[0]-r[2])/2;r[1]=(O[1]-r[3])/2;valid(r)?setCrop(r):biggest()}else biggest();save();break;
  case'rl':turn(-1);break;case'rr':turn(1);break;case'fl':mirror();break;case'cx':ed.crop=E.fresh().crop;commit();panel();fit();break;case'ok':setTab('edit');break;
  case'sd':ed.spots.splice(spot,1);spot=-1;save();break;case'sa':ed.spots=[];spot=-1;save();break;
  case'bp':erase=false;panel();break;case'be':erase=true;panel();break;case'inv':ed.masks[mask].inv=ed.masks[mask].inv?0:1;save();break;case'shm':showMask=!showMask;panel();draw();break;
  case'psave':{const n=$('pname').value.trim();if(!n){$('pname').focus();say('Give the preset a name first.');break}looks.push({name:n,o:look(ed)});put('meta',{id:'looks',v:looks});panel();say('Preset saved on this device.')}}});
/* curve and wheels */
function curveDraw(){const c=$('curve');if(!c||!c.clientWidth)return;const d=DPR(),n=c.width=c.height=c.clientWidth*d,x=c.getContext('2d'),p=cur.e.curve[chan],f=E.spline(p);x.strokeStyle='#444';x.lineWidth=d;x.beginPath();for(const t of[.25,.5,.75]){x.moveTo(t*n,0);x.lineTo(t*n,n);x.moveTo(0,t*n);x.lineTo(n,t*n)}x.moveTo(0,n);x.lineTo(n,0);x.stroke();
 x.strokeStyle={m:'#fff',r:'#ff6257',g:'#58c968',b:'#6b93ff'}[chan];x.lineWidth=2*d;x.beginPath();for(let i=0;i<=100;i++)x.lineTo(i/100*n,(1-f(i/100))*n);x.stroke();x.fillStyle='#fff';for(const[a,b]of p){x.beginPath();x.arc(a*n,(1-b)*n,5*d,0,7);x.fill()}}
let grab=null;const at=(e,el)=>{const b=el.getBoundingClientRect();return[(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
$('panel').addEventListener('pointerdown',e=>{if(!cur)return;const t=e.target,w=t.closest?.('.wheel');if(t.id==='curve'){const[x,y]=at(e,t),p=cur.e.curve[chan];let i=p.findIndex(q=>Math.hypot(q[0]-x,1-q[1]-y)<.07);if(e.detail===2&&i>0&&i<p.length-1){p.splice(i,1);commit();curveDraw();draw();return}if(i<0){if(p.length>9)return;i=p.findIndex(q=>q[0]>x);if(i<1)return;p.splice(i,0,[x,1-y])}t.setPointerCapture(e.pointerId);grab={c:t,i}}else if(w){w.setPointerCapture(e.pointerId);grab={w};wheel(e)}});
const wheel=e=>{const[x,y]=at(e,grab.w).map(v=>v*2-1),a=Math.min(1,Math.hypot(x,y)),t=Math.atan2(y,x);cur.e.grade[grab.w.dataset.w]=[Math.round((t*180/Math.PI+360)%360),a<.06?0:Math.round(a*100)];const i=grab.w.firstElementChild;i.style.left=50+Math.cos(t)*a*50+'%';i.style.top=50+Math.sin(t)*a*50+'%';draw()};
$('panel').addEventListener('pointermove',e=>{if(!grab)return;if(grab.w)return wheel(e);const[x,y]=at(e,grab.c),p=cur.e.curve[chan],i=grab.i;p[i]=[i===0?clamp(x,0,p[1][0]-.03):i===p.length-1?clamp(x,p[i-1][0]+.03,1):clamp(x,p[i-1][0]+.02,p[i+1][0]-.02),clamp(1-y,0,1)];curveDraw();draw()});
for(const t of['pointerup','pointercancel'])$('panel').addEventListener(t,()=>{if(grab){grab=null;commit()}});

/* ---------- saving files ---------- */
/* inside the Android app, pictures go straight to the phone's gallery */
const app=window.SugaApp;
async function toGallery(blob,name){const id=app.open(name,/png$/i.test(name)?'image/png':'image/jpeg');if(id==='ask')throw Error('Allow Shann Photo Studio to save photos, then press Save again.');if(!id)throw Error('The phone did not let the app save. Check the free storage.');
 try{for(let o=0;o<blob.size;o+=786432){const u=await new Promise((r,j)=>{const f=new FileReader;f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(blob.slice(o,o+786432))});if(!app.append(id,u.slice(u.indexOf(',')+1)))throw 0}if(!app.close(id,true))throw 0}catch(e){app.close(id,false);throw Error('Saving stopped. Check the free storage on this phone.')}}
let dl=null;const host=window.claude?.use;const dlReady=host?window.claude.use('downloads').then(d=>dl=d).catch(()=>null):null;
async function saveFile(blob,filename){if(app)return toGallery(blob,filename);if(host){await Promise.race([dlReady,new Promise(r=>setTimeout(r,8000))]);if(!dl)throw Error('Saving is not available in this view. Open the page in a browser while signed in.');try{await dl.save({filename,data:blob})}catch(e){throw Error(e.code==='declined'?'Not saved.':e.code==='host_unavailable'?'This app cannot save files. Open the page in a browser.':'The file could not be saved. Try again.')}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
/* print shops read the size from this tag */
async function toFile(c,type,q){let b=await new Promise(r=>c.toBlob(r,type==='png'?'image/png':'image/jpeg',q));if(!b)throw Error('This device ran out of memory. Try a smaller size.');if(type!=='png'){const h=new Uint8Array(await b.slice(0,20).arrayBuffer());if(h[2]===255&&h[3]===0xE0&&h[6]===74){h.set([1,1,44,1,44],13);b=new Blob([h,b.slice(20)],{type:'image/jpeg'})}}return b}
const CRC=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0});
async function zip(files){const parts=[],dir=[];let off=0;const enc=new TextEncoder,now=new Date,tm=now.getHours()<<11|now.getMinutes()<<5,dt=now.getFullYear()-1980<<9|now.getMonth()+1<<5|now.getDate();for(const f of files){const d=new Uint8Array(await f.b.arrayBuffer());let c=~0;for(let i=0;i<d.length;i++)c=CRC[(c^d[i])&255]^c>>>8;c=~c>>>0;const n=enc.encode(f.n),head=(sig,x)=>{const v=new DataView(new ArrayBuffer(x?46:30));let o=0;const s=a=>{v.setUint16(o,a,true);o+=2},l=a=>{v.setUint32(o,a,true);o+=4};l(sig);if(x)s(20);s(20);s(2048);s(0);s(tm);s(dt);l(c);l(d.length);l(d.length);s(n.length);s(0);if(x){s(0);s(0);s(0);l(0);l(off)}return v.buffer};parts.push(head(0x04034b50),n,f.b);dir.push(head(0x02014b50,1),n);off+=30+n.length+d.length}
 const size=dir.reduce((a,b)=>a+b.byteLength,0),v=new DataView(new ArrayBuffer(22));v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,size,true);v.setUint32(16,off,true);return new Blob([...parts,...dir,v.buffer],{type:'application/zip'})}
async function develop(p,long){const m=await decode(p.blob);let im=m;if(p.e.attire){await prep(p);const c=Wear.canvas(m.width,m.height);c.getContext('2d').drawImage(m,0,0);im=Wear.paint(c,p.e.attire,p.matte)}const s=E.source(im,16384);m.close();if(im!==m)im.width=1;const c=E.finish(s,p.e,long);E.free(s);return c}
function mark(c,t,at){if(!t)return;const x=c.getContext('2d'),m=Math.min(c.width,c.height),big=at==='mc';let z=big?m*.14:m*.038;const font=()=>x.font=`600 ${z}px "Hanken Grotesk",system-ui,sans-serif`;font();const w=x.measureText(t).width;if(w>c.width*.88){z*=c.width*.88/w;font()}const pad=m*.035;x.globalAlpha=big?.32:.8;x.fillStyle='#fff';x.shadowColor='#0009';x.shadowBlur=z*.18;x.textBaseline=big?'middle':'alphabetic';x.textAlign={br:'right',bl:'left'}[at]||'center';x.fillText(t,{br:c.width-pad,bl:pad}[at]??c.width/2,big?c.height/2:c.height-pad)}
const prefs=()=>{try{return JSON.parse(localStorage.getItem('suga-export'))||{}}catch(e){return{}}};
$('exp').addEventListener('click',()=>{const o=prefs();$('xw').innerHTML=`<option value="cur">This photo</option>${sel.size>1?`<option value="sel" selected>${sel.size} selected</option>`:''}<option value="all">All ${shown().length} shown</option>`;for(const k of['xs','xf','xq','xt','xp'])if(o[k]!=null)$(k).value=o[k];$('xqo').textContent=$('xq').value;$('xm').textContent='';$('xd').showModal()});
$('xq').addEventListener('input',()=>$('xqo').textContent=$('xq').value);
let busy=false;$('xgo').addEventListener('click',async()=>{if(busy)return;busy=true;$('xgo').disabled=true;const o={};for(const k of['xs','xf','xq','xt','xp'])o[k]=$(k).value;try{localStorage.setItem('suga-export',JSON.stringify(o))}catch(e){}
 const w=$('xw').value,list=w==='cur'?[cur]:w==='sel'?photos.filter(p=>sel.has(p)):shown(),out=[],names=new Set;
 try{await document.fonts?.ready;for(const[i,p]of list.entries()){$('xm').textContent=`Developing ${i+1} of ${list.length}`;await new Promise(r=>setTimeout(r,20));const c=await develop(p,+o.xs);mark(c,o.xt.trim(),o.xp);const b=await toFile(c,o.xf,o.xq/100);c.width=1;let s=p.name.replace(/\.[^.]+$/,'')+'-shann',n=s,k=2;while(names.has(n))n=s+'-'+k++;names.add(n);if(app){await toGallery(b,n+'.'+o.xf);out.push(0)}else out.push({n:n+'.'+o.xf,b})}
  if(app){$('xm').textContent=`Saved ${out.length} to your gallery, in the Shann Photo Studio album.`;throw null}
  if(out.length===1)await saveFile(out[0].b,out[0].n);else{$('xm').textContent='Packing the zip';await saveFile(await zip(out),'shann-photo-studio.zip')}$('xm').textContent=out.length===1?'Saved.':`Saved ${out.length} photos in one zip.`}catch(e){if(e)$('xm').textContent=e.message||'Export failed.'}
 busy=false;$('xgo').disabled=false;draw()});

/* ---------- ID print sheet ---------- */
const PAPER=[['4R, 4 × 6 in',6,4],['5R, 5 × 7 in',7,5],['8R, 8 × 10 in',10,8],['A4',11.69,8.27]],SIZES=[['1 × 1 in',1,1],['2 × 2 in',2,2],['Passport 35 × 45 mm',35/25.4,45/25.4],['Wallet 2.5 × 3.5 in',2.5,3.5]];
const PACKS=[['6 pcs 2×2',0,[0,6,0,0]],['4 pcs 2×2, 8 pcs 1×1',0,[8,4,0,0]],['2 pcs 2×2, 16 pcs 1×1',0,[16,2,0,0]],['8 pcs passport',0,[0,0,8,0]],['12 pcs 2×2, 32 pcs 1×1',2,[32,12,0,0]]];let cnt=[8,4,0,0],idc=null;
$('ps').innerHTML=PAPER.map((p,i)=>`<option value="${i}">${p[0]}</option>`).join('');$('packs').innerHTML=PACKS.map((p,i)=>`<button type="button" data-p="${i}">${p[0]}</button>`).join('');
/* largest first, each into the tightest free space, cut with straight guillotine lines */
function pack(W,H){let free=[[0,0,W,H]],out=[],left=0;const items=[];cnt.forEach((n,i)=>{for(let k=0;k<n;k++)items.push(i)});items.sort((a,b)=>SIZES[b][1]*SIZES[b][2]-SIZES[a][1]*SIZES[a][2]);const e=1e-4;
 for(const i of items){const[,w,h]=SIZES[i];let b=null,s=1e9;for(const f of free)if(f[2]>=w-e&&f[3]>=h-e){const q=f[1]*100+f[0]+Math.min(f[2]-w,f[3]-h)*.01;if(q<s){s=q;b=f}}if(!b){left++;continue}free.splice(free.indexOf(b),1);out.push([b[0],b[1],w,h]);const r=b[2]-w,d=b[3]-h;/* keep the row strip whole */if(r>e)free.push([b[0]+w,b[1],r,h]);if(d>e)free.push([b[0],b[1]+h,b[2],d])}
 const mx=Math.max(0,...out.map(o=>o[0]+o[2])),my=Math.max(0,...out.map(o=>o[1]+o[3]));return{out:out.map(o=>[o[0]+(W-mx)/2,o[1]+(H-my)/2,o[2],o[3]]),left,W,H}}
const layout=()=>{const[,a,b]=PAPER[$('ps').value],x=pack(a,b),y=pack(b,a);return y.left<x.left?y:x};
function sheet(c,dpi){const l=layout(),x=c.getContext('2d');c.width=Math.round(l.W*dpi);c.height=Math.round(l.H*dpi);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality='high';for(const o of l.out){const[a,b,w,h]=o.map(v=>v*dpi),k=Math.max(w/idc.width,h/idc.height),sw=w/k,sh=h/k;x.drawImage(idc,(idc.width-sw)/2,(idc.height-sh)*.3,sw,sh,a,b,w,h);if($('pl').checked){x.strokeStyle='#8a8a8a';x.lineWidth=Math.max(1,dpi/150);x.strokeRect(a,b,w,h)}}return l}
function idDraw(){$('counts').innerHTML=SIZES.map((s,i)=>`<div><span>${s[0]}</span><button type="button" data-i="${i}" data-d="-1" aria-label="Fewer ${s[0]}">−</button><span>${cnt[i]}</span><button type="button" data-i="${i}" data-d="1" aria-label="More ${s[0]}">+</button></div>`).join('');const l=sheet($('pc'),110);$('pm').textContent=l.left?`${l.left} ${l.left>1?'pictures do':'picture does'} not fit on this paper.`:`${l.out.length} ${l.out.length===1?'picture':'pictures'}, printed at 300 dpi. Print at actual size, not "fit to page".`}
$('idb').addEventListener('click',async()=>{if(!cur)return;say('Preparing the photo',0);try{idc=await develop(cur,2400);say('',1);idDraw();$('pd').showModal()}catch(e){say('This photo could not be prepared.')}draw()});
$('packs').addEventListener('click',e=>{const p=PACKS[e.target.dataset.p];if(p){$('ps').value=p[1];cnt=[...p[2]];idDraw()}});$('counts').addEventListener('click',e=>{const d=e.target.dataset;if(d.d){cnt[d.i]=clamp(cnt[d.i]+ +d.d,0,99);const l=e.target.getAttribute('aria-label');idDraw();$('counts').querySelector(`[aria-label="${l}"]`).focus()}});
$('ps').addEventListener('change',idDraw);$('pl').addEventListener('change',idDraw);
$('pgo').addEventListener('click',async()=>{if(!cnt.some(Boolean)){$('pm').textContent='Add at least one picture.';return}$('pgo').disabled=true;try{const c=document.createElement('canvas');sheet(c,300);await saveFile(await toFile(c,'jpg',.95),cur.name.replace(/\.[^.]+$/,'')+'-id-sheet.jpg');$('pm').textContent=app?'Sheet saved to your gallery, in the Shann Photo Studio album.':'Sheet saved.'}catch(e){$('pm').textContent=e.message}$('pgo').disabled=false});

/* ---------- Android: photos shared from the gallery, and the back button ---------- */
window.sugaShared=async()=>{const l=JSON.parse(app?.shared()||'[]'),fs=[];for(const s of l)try{const b=await(await fetch(s.u)).blob();fs.push(new File([b],s.n,{type:b.type||'image/jpeg'}))}catch(e){}if(fs.length)addFiles(fs)};
window.sugaBack=()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return true}if(tab!=='edit'){setTab('edit');return true}return false};

/* ---------- keys ---------- */
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||e.target.matches?.('input:not([type=range]),select'))return;const k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){if(k==='z'||k==='y'){e.preventDefault();go(k==='y'||e.shiftKey?1:-1)}else if(k==='a'){e.preventDefault();$('all').click()}return}
 if(e.altKey||!cur)return;if(e.target.type==='range'&&k.startsWith('arrow'))return;
 if(k==='arrowright')step(1);else if(k==='arrowleft')step(-1);else if('12345'.includes(k))rate(+k);else if(k==='0')rate(cur.stars);else if(k==='\\'){before=!before;draw()}else if(k==='r')setTab(tab==='crop'?'edit':'crop');else if((k==='delete'||k==='backspace')&&tab==='heal'&&spot>=0){cur.e.spots.splice(spot,1);spot=-1;commit();refresh()}else if(k==='['||k===']'){const f=k===']'?1.2:1/1.2;if(tab==='heal')spotR=clamp(spotR*f,.004,.12);else brushR=clamp(brushR*f,.004,.3);panel();draw()}else return;e.preventDefault()});

/* ---------- start ---------- */
(async()=>{film();if(!E.init($('gl'))){say('Shann Photo Studio needs WebGL 2. Try a current Chrome, Edge, Firefox or Safari.',0);return}panel();
 await openDB;const[ps,es,mt]=await Promise.all([all('photos'),all('edits'),all('meta')]);looks=mt.find(m=>m.id==='looks')?.v||[];for(const m of mt)if(m.id.startsWith('own-')){Wear.own.set(m.id.slice(4),m.blob);ownNames[m.id.slice(4)]=m.name}const ed=new Map(es.map(e=>[e.id,e]));
 let miss=0;for(const p of ps.sort((a,b)=>a.n-b.n)){const e=ed.get(p.id);try{await addPhoto(p.blob,{id:p.id,name:p.name,n:p.n,e:e?.e,stars:e?.stars});film()}catch(x){miss++}}
 if(!photos.length&&!ps.length){const p=await addPhoto(await sample(),{id:'sample',name:'sample.jpg',n:0,sample:true});Object.assign(p.e,{ex:.2,hi:-28,sh:30,vib:18,temp:8,cla:12});p.hist=[JSON.stringify(p.e)];thumb(p);say('This is a sample. Add your own photos to begin.',8000)}
 if(miss)say(`${miss} saved photos could not be opened.`);if(photos.length)open(photos[0]);if(app)window.sugaShared()})();
}
