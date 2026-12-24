/* Suga attire: finds the face, hair, neck and old clothes, then dresses the photo.
   Everything runs on the device; the models are in ai/. */
const Wear=(()=>{
const LIST=[['suit-black','Black suit, red tie'],['suit-navy','Navy suit, striped tie'],['suit-charcoal','Gray suit'],['suit-pinstripe','Pinstripe suit'],['tuxedo','Tuxedo'],['barong','Barong'],['barong-mandarin','Barong, mandarin collar'],['polo-tie','White polo and tie'],['polo-white','White polo'],['blazer-black','Black blazer'],['blazer-navy','Navy blazer, collar'],['blazer-cream','Cream blazer'],['blouse-white','White blouse'],['toga','Graduation toga']];
const FW=300,CHIN=[800,200],GW=1600,GH=1300; // the frame every attire is drawn in
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c},ctx=c=>c.getContext('2d',{willReadFrequently:true}),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x)};
/* ---- attire pictures ---- */
const pics=new Map,own=new Map;
const image=src=>new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=j;i.src=src});
async function pic(id){if(pics.has(id))return pics.get(id);let v;if(own.has(id))v={front:await image(URL.createObjectURL(own.get(id)))};else{if(!LIST.some(l=>l[0]===id))throw Error('unknown attire');const[front,back]=await Promise.all([image(`attire/${id}.webp`),image(`attire/${id}-back.webp`)]);v={front,back}}pics.set(id,v);return v}
/* a picture of one's own is laid into the same frame: arms to arms, collar at the chin */
async function adopt(file){const i=await createImageBitmap(file),k=Math.min(1,1400/Math.max(i.width,i.height)),c=canvas(i.width*k,i.height*k),x=ctx(c);x.drawImage(i,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height).data;let a=c.width,b=0,t=c.height,clear=0;for(let y=0;y<c.height;y++)for(let q=0;q<c.width;q++){if(d[(y*c.width+q)*4+3]>40){if(q<a)a=q;if(q>b)b=q;if(y<t)t=y}else clear++}
 if(clear<c.width*c.height*.02)throw Error('This picture has no clear background. Use a PNG with the background removed.');const o=canvas(GW,GH),s=960/Math.max(1,b-a);ctx(o).drawImage(c,CHIN[0]-(a+b)/2*s,165-t*s,c.width*s,c.height*s);return new Promise(r=>o.toBlob(r,'image/png'))}

/* ---- finding the person ---- */
let brain=null;const load=()=>brain||=(async()=>{const at=p=>new URL(p,document.baseURI).href,V=await import(at('ai/vision_bundle.mjs')),fs={wasmLoaderPath:at('ai/vision_wasm_internal.js'),wasmBinaryPath:at('ai/vision_wasm_internal.wasm')},o=f=>({baseOptions:{modelAssetPath:at(f),delegate:'CPU'},runningMode:'IMAGE'});
 const face=await V.FaceDetector.createFromOptions(fs,o('ai/face.tflite')),seg=await V.ImageSegmenter.createFromOptions(fs,{...o('ai/seg.tflite'),outputConfidenceMasks:true,outputCategoryMask:false});return{face,seg}})().catch(e=>{brain=null;throw e});
const box=(a,w,h,r)=>{const t=new Float32Array(w*h),o=new Float32Array(w*h);for(let y=0;y<h;y++){let s=0,n=0;for(let x=0;x<r&&x<w;x++){s+=a[y*w+x];n++}for(let x=0;x<w;x++){if(x+r<w){s+=a[y*w+x+r];n++}if(x-r-1>=0){s-=a[y*w+x-r-1];n--}t[y*w+x]=s/n}}for(let x=0;x<w;x++){let s=0,n=0;for(let y=0;y<r&&y<h;y++){s+=t[y*w+x];n++}for(let y=0;y<h;y++){if(y+r<h){s+=t[(y+r)*w+x];n++}if(y-r-1>=0){s-=t[(y-r-1)*w+x];n--}o[y*w+x]=s/n}}return o};
/* pull a soft mask onto the real outlines of the photo */
function snap(m,L,w,h,r=5,eps=.0008){const n=w*h,t=new Float32Array(n),u=new Float32Array(n);for(let i=0;i<n;i++){t[i]=L[i]*m[i];u[i]=L[i]*L[i]}const I=box(L,w,h,r),M=box(m,w,h,r),A=box(t,w,h,r),V=box(u,w,h,r),a=new Float32Array(n),b=new Float32Array(n);for(let i=0;i<n;i++){a[i]=(A[i]-I[i]*M[i])/(V[i]-I[i]*I[i]+eps);b[i]=M[i]-a[i]*I[i]}const p=box(a,w,h,r),q=box(b,w,h,r);for(let i=0;i<n;i++)t[i]=cl(p[i]*L[i]+q[i],0,1);return t}
/* up: the photo, right way up. Returns the matte and a first fit, in shares of the photo. */
async function study(up){const{face,seg}=await load(),W=up.width,H=up.height,k=Math.min(1,1280/Math.max(W,H)),c=canvas(W*k,H*k);const cx=ctx(c);cx.drawImage(up,0,0,c.width,c.height);let D=face.detect(c).detections,off=[0,0,1];
 if(!D.length){/* a small face in a full-length shot: look closer at the upper parts */for(const[x,y]of[[.25,0],[0,0],[.5,0],[.25,.25]]){const z=canvas(640,640*H/W);ctx(z).drawImage(up,W*x,H*y,W/2,H/2,0,0,z.width,z.height);const d=face.detect(z).detections;if(d.length){D=d;off=[W*x,H*y,W/2/z.width];break}}}else off=[0,0,1/k];
 if(!D.length)return null;const big=a=>a.sort((a,b)=>b.boundingBox.width-a.boundingBox.width)[0];let f=big(D),zw=off[2]===1/k?c.width:640,zh=off[2]===1/k?c.height:640*H/W;
 /* second look, close up: small faces are placed only roughly the first time */
 {const b=f.boundingBox,q=off[2],e=b.width*q*2.6,x0=off[0]+(b.originX+b.width/2)*q-e/2,y0=off[1]+(b.originY+b.height/2)*q-e/2,z=canvas(512,512),zx=ctx(z);zx.fillStyle='#ddd';zx.fillRect(0,0,512,512);zx.drawImage(up,-x0/e*512,-y0/e*512,W/e*512,H/e*512);const d=face.detect(z).detections;if(d.length){f=big(d);off=[x0,y0,e/512];zw=zh=512}}
 const P=f.keypoints.map(p=>[off[0]+p.x*zw*off[2],off[1]+p.y*zh*off[2]]),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),eye=mid(P[0],P[1]),em=d(eye,P[3]);
 const F=[d(P[0],P[1])*2.3,em*2.42,d(P[4],P[5])*1.09].sort((a,b)=>a-b)[1];let chin=[P[3][0]+(P[3][0]-eye[0])*.72,P[3][1]+(P[3][1]-eye[1])*.72];
 const B=[chin[0]-2.8*F,chin[1]-2.1*F,5.6*F],n=512,t=canvas(n,n),x=ctx(t);x.fillStyle='#fff';x.fillRect(0,0,n,n);x.imageSmoothingQuality='high';x.drawImage(up,-B[0]/B[2]*n,-B[1]/B[2]*n,W/B[2]*n,H/B[2]*n);
 const r=seg.segment(t),M=r.confidenceMasks.map(m=>m.getAsFloat32Array().slice()),px=x.getImageData(0,0,n,n),q=px.data,L=new Float32Array(n*n);r.close?.();for(let i=0;i<L.length;i++)L[i]=(q[i*4]*.3+q[i*4+1]*.59+q[i*4+2]*.11)/255;
 const skin=new Float32Array(n*n);for(let i=0;i<skin.length;i++)skin[i]=M[2][i]+M[3][i];const hair=snap(M[1],L,n,n),sk=snap(skin,L,n,n),bg=snap(M[0],L,n,n);
 const u=n/B[2],X=v=>Math.round((v-B[0])*u),Y=v=>Math.round((v-B[1])*u);
 /* where the body really is, a little below the shoulders */
 let lo=1e9,hi=-1;const row=cl(Y(chin[1]+.9*F),0,n-1),seen=chin[1]+.9*F<H;if(seen){const mx=cl(X(chin[0]),0,n-1);for(lo=mx;lo>0&&M[0][row*n+lo]<.5;)lo--;for(hi=mx;hi<n-1&&M[0][row*n+hi]<.5;)hi++}
 const half=seen?(hi-lo)/2/u/F:1.45,sx=seen&&half>1&&half<2.1?(lo+hi)/2/u+B[0]:chin[0];
 for(let i=0;i<n*n;i++){q[i*4]=hair[i]*255;q[i*4+1]=sk[i]*255;q[i*4+2]=bg[i]*255;q[i*4+3]=255}x.putImageData(px,0,0);
 return{matte:t,box:[B[0]/W,B[1]/H,B[2]/W,B[2]/H],fit:{x:(chin[0]*.6+cl(sx,chin[0]-.35*F,chin[0]+.35*F)*.4)/W,y:chin[1]/H,s:F/W,w:cl(half/1.47,.86,1.24),n:1,r:0,lum:0,warm:0,clean:1,hair:1},chin:[chin[0]/W,chin[1]/H]}}

/* spread known colors smoothly into the unknown */
function spread(px,know,n){let lv=[{n,c:new Float32Array(n*n*3),k:Float32Array.from(know)}];for(let i=0;i<n*n;i++)for(let j=0;j<3;j++)lv[0].c[i*3+j]=px[i*4+j]*know[i];while(lv.at(-1).n>1){const a=lv.at(-1),m=a.n>>1,b={n:m,c:new Float32Array(m*m*3),k:new Float32Array(m*m)};for(let y=0;y<m;y++)for(let x=0;x<m;x++)for(const o of[0,1,a.n,a.n+1]){const i=(y*2*a.n+x*2)+o;b.k[y*m+x]+=a.k[i]/4;for(let j=0;j<3;j++)b.c[(y*m+x)*3+j]+=a.c[i*3+j]/4}lv.push(b)}
 let up=lv.pop();if(up.k[0]<1e-4)return null;for(let j=0;j<3;j++)up.c[j]/=up.k[0];while(lv.length){const a=lv.pop(),m=a.n,o=new Float32Array(m*m*3);for(let y=0;y<m;y++)for(let x=0;x<m;x++){const fx=cl((x-.5)/2,0,up.n-1),fy=cl((y-.5)/2,0,up.n-1),x0=fx|0,y0=fy|0,x1=Math.min(x0+1,up.n-1),y1=Math.min(y0+1,up.n-1),s=fx-x0,t=fy-y0,i=y*m+x,w=cl(a.k[i],0,1);for(let j=0;j<3;j++){const g=(p,q)=>up.c[(q*up.n+p)*3+j],v=(g(x0,y0)*(1-s)+g(x1,y0)*s)*(1-t)+(g(x0,y1)*(1-s)+g(x1,y1)*s)*t;o[i*3+j]=v*(1-w)+a.c[i*3+j]}}up={n:m,c:o}}
 const c=canvas(n,n),x=ctx(c),d=x.createImageData(n,n);for(let i=0;i<n*n;i++){for(let j=0;j<3;j++)d.data[i*4+j]=up.c[i*3+j];d.data[i*4+3]=255}x.putImageData(d,0,0);return c}

/* one attire picture, fitted: shoulders and collar widen apart from each other */
function fitted(img,a,w,F,tone){const k=F/FW,c=canvas(GW*1.5*k,GH*k),x=ctx(c),mid=c.width/2;x.imageSmoothingQuality='high';const st=Math.max(2,Math.round(GW/420)),f=d=>{const t=Math.abs(d)/FW;return d*(a.n+(a.w-a.n)*ss(.36,1.25,t))*k+mid},ih=img.height||img.naturalHeight,q=(img.width||img.naturalWidth)/GW;
 if(Math.abs(a.w-1)+Math.abs(a.n-1)<.004)x.drawImage(img,mid-GW/2*k,0,GW*k,GH*k);else for(let s=0;s<GW;s+=st){const x0=Math.floor(f(s-CHIN[0])),x1=Math.ceil(f(s+st-CHIN[0]));/* whole-pixel strips, each stretched to meet the next */const e0=f(s-CHIN[0]),e1=f(s+st-CHIN[0]),sw=st*q/(e1-e0);x.drawImage(img,cl(s*q+(x0-e0)*sw,0,GW*q),0,Math.max(.01,Math.min((x1-x0)*sw,GW*q-s*q)),ih,x0,0,x1-x0,GH*k)}
 if(tone&&(a.lum||a.warm)){const m=canvas(c.width,c.height),y=ctx(m);y.drawImage(c,0,0);x.globalCompositeOperation=a.lum>0?'screen':'multiply';const v=Math.abs(a.lum)/100;if(a.lum){const g=a.lum>0?v*110:255-v*150;x.fillStyle=`rgb(${g},${g},${g})`;x.fillRect(0,0,c.width,c.height)}if(a.warm){x.globalCompositeOperation='multiply';const z=Math.abs(a.warm)/100;x.fillStyle=a.warm>0?`rgb(255,${255-22*z},${255-70*z})`:`rgb(${255-60*z},${255-18*z},255)`;x.fillRect(0,0,c.width,c.height)}x.globalCompositeOperation='destination-in';x.drawImage(m,0,0);x.globalCompositeOperation='source-over'}
 return{c,mid,top:CHIN[1]*k}}
const turned=(img,rot)=>{if(!rot)return img;const o=rot%2,c=canvas(o?img.height:img.width,o?img.width:img.height),x=ctx(c);x.translate(c.width/2,c.height/2);x.rotate(rot*Math.PI/2);x.drawImage(img,-img.width/2,-img.height/2);return c};

/* img + fit + matte -> a new canvas of the same size, dressed */
function paint(img,a,m){const g=pics.get(a.id);if(!g)return img;const up=turned(img,a.rot||0),W=up.width,H=up.height,out=canvas(W,H),o=ctx(out);o.drawImage(up,0,0);
 const F=a.s*W,cx=a.x*W,cy=a.y*H,rad=(a.r||0)*Math.PI/180,front=fitted(g.front,a,W,F,true),back=g.back&&fitted(g.back,a,W,F,true);const lay=(x,f,ox=0,oy=0,z=1)=>{x.save();x.scale(z,z);x.translate(cx-ox,cy-oy);x.rotate(rad);x.drawImage(f.c,-f.mid,-f.top);x.restore()};
 if(!m){if(back)lay(o,back);lay(o,front);return turned(out,(4-(a.rot||0))%4)}
 const B=[m.box[0]*W,m.box[1]*H,m.box[2]*W],n=Math.round(cl(B[2],64,1500)),z=n/B[2],T=canvas(n,n),t=ctx(T);t.imageSmoothingQuality='high';t.drawImage(up,-B[0]*z,-B[1]*z,W*z,H*z);
 const Mk=canvas(n,n),mk=ctx(Mk);mk.imageSmoothingQuality='high';mk.drawImage(m.matte,0,0,n,n);const md=mk.getImageData(0,0,n,n).data,td=t.getImageData(0,0,n,n),p=td.data,f=F*z,X=(cx-B[0])*z,Y=(cy-B[1])*z,cs=Math.cos(rad),sn=Math.sin(rad);
 /* plates: the backdrop and the neck, as if nothing were in front of them */
 const q=128,lo=canvas(q,q),l=ctx(lo);l.imageSmoothingQuality='high';l.drawImage(T,0,0,q,q);const lp=l.getImageData(0,0,q,q).data;l.drawImage(m.matte,0,0,q,q);const lm=l.getImageData(0,0,q,q).data,kb=new Float32Array(q*q),ks=new Float32Array(q*q),e=q/n,edge=[-B[0]*z*e,-B[1]*z*e,(W-B[0])*z*e,(H-B[1])*z*e];
 for(let y=0;y<q;y++)for(let x=0;x<q;x++){const i=y*q+x,inn=x>edge[0]+1&&y>edge[1]+1&&x<edge[2]-1&&y<edge[3]-1;kb[i]=inn&&lm[i*4+2]>222&&lm[i*4]<20&&lm[i*4+1]<26?1:0;const dx=(x/e-X)/f,dy=(y/e-Y)/f;ks[i]=inn&&lm[i*4+1]>225&&Math.abs(dx)<.42&&dy>.02&&dy<.6?1:0}
 let nk=0;for(const v of ks)nk+=v;if(nk<4)for(let i=0;i<q*q;i++){const dx=(i%q/e-X)/f,dy=((i/q|0)/e-Y)/f;ks[i]=lm[i*4+1]>225&&Math.abs(dx)<.42&&dy>-.5&&dy<0?1:0}
 const big=c=>{if(!c)return null;const b=canvas(n,n),y=ctx(b);y.imageSmoothingQuality='high';y.drawImage(c,0,0,n,n);return y.getImageData(0,0,n,n).data},bp=a.clean?big(spread(lp,kb,q)):null,sp=big(spread(lp,ks,q)),tone=[0,0,0];{let c=0;for(let i=0;i<q*q;i++){const dx=(i%q/e-X)/f,dy=((i/q|0)/e-Y)/f;if(lm[i*4+1]>225&&Math.abs(dx)<.3&&dy>-.5&&dy<-.1){c++;for(let j=0;j<3;j++)tone[j]+=lp[i*4+j]}}for(let j=0;j<3;j++)tone[j]=c?tone[j]/c*[.87,.84,.79][j]:0}
 const keep=new Uint8ClampedArray(n*n);/* what stays in front of the back collar */
 const rm=new Float32Array(n*n);for(let i=0;i<n*n;i++){const x=i%n,y=i/n|0,ax=(x-X)/f,ay=(y-Y)/f,dx=ax*cs+ay*sn,dy=-ax*sn+ay*cs,cor=1-ss(.38,.47,Math.abs(dx)*(1/a.n)),hair=md[i*4]/255,skin=md[i*4+1]/255,bg=md[i*4+2]/255,above=1-ss(-.16,.02,dy);const s=skin*Math.max(cor,above);rm[i]=cl(1-bg-hair-s,0,1)*(1-above);keep[i]=255*ss(.2,.7,hair+s)}
 const grow=box(rm,n,n,Math.max(1,Math.round(f*.03)));
 for(let i=0;i<n*n;i++){const x=i%n,y=i/n|0,ax=(x-X)/f,ay=(y-Y)/f,dx=ax*cs+ay*sn,dy=-ax*sn+ay*cs,hs=Math.max(ss(.35,.8,md[i*4]/255),Math.abs(dx)<.42?ss(.8,1,md[i*4+1]/255)*.55:0);let r=cl(grow[i]*3.4,0,1)*(1-hs)*ss(-.16,.02,dy);r=Math.max(r,rm[i]);if(r<.004)continue;const nw=(.36+.75*ss(.12,.62,dy))*a.n,inn=(1-ss(nw-.03,nw+.03,Math.abs(dx)))*ss(-.05,.03,dy);
  if(sp&&inn>0){const v=r*inn,sh=1-.16*ss(.16,.4,Math.abs(dx))*(1-ss(.25,.5,dy)),mx=tone[0]?ss(.06,.4,dy)*.55:0;for(let j=0;j<3;j++)p[i*4+j]+=((sp[i*4+j]*(1-mx)+tone[j]*mx)*sh-p[i*4+j])*v;keep[i]=Math.max(keep[i],255*v)}
  if(bp){const v=r*(1-inn)*(1-(Math.abs(dx)<.5?ss(.3,.75,md[i*4+1]/255):0));for(let j=0;j<3;j++)p[i*4+j]+=(bp[i*4+j]-p[i*4+j])*v}}
 const org=canvas(n,n);ctx(org).drawImage(T,0,0);t.putImageData(td,0,0);
 const cut=(src,al)=>{const c=canvas(n,n),y=ctx(c);y.drawImage(src,0,0);const d=y.getImageData(0,0,n,n);for(let i=0;i<n*n;i++)d.data[i*4+3]=d.data[i*4+3]*al(i);y.putImageData(d,0,0);return c};
 if(back){const b=canvas(n,n);lay(ctx(b),back,B[0],B[1],z);t.drawImage(cut(b,i=>1-keep[i]/255),0,0)}
 {const b=canvas(n,n);lay(ctx(b),front,B[0],B[1],z);t.save();t.shadowColor='rgba(20,10,8,.5)';t.shadowBlur=f*.07;t.shadowOffsetY=-f*.004;t.globalAlpha=.8;/* the collar's shade falls on the neck only */const s=canvas(n,n),y=ctx(s);y.shadowColor='rgba(25,12,8,.55)';y.shadowBlur=f*.08;y.drawImage(b,0,0);t.restore();t.drawImage(cut(s,i=>{const y=i/n|0,x=i%n;return Math.abs(x-X)<f*.5&&y>Y-f*.1&&y<Y+f*.7?keep[i]/255:0}),0,0);t.drawImage(b,0,0)}
 if(a.hair)t.drawImage(cut(org,i=>{const y=i/n|0,h=ss(.35,.85,md[i*4]/255);return h*ss(-.35,-.15,(y-Y)/f)}),0,0);
 o.imageSmoothingQuality='high';o.drawImage(T,B[0],B[1],B[2],B[2]);
 /* below the studied square the attire simply goes on */
 if(B[1]+B[2]<H){o.save();o.beginPath();o.rect(0,B[1]+B[2],W,H);o.clip();lay(o,front);o.restore()}
 return turned(out,(4-(a.rot||0))%4)}
return{LIST,pic,pics,own,adopt,study,paint,turned,canvas}
})();
