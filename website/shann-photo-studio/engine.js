/* Suga engine: WebGL 2 photo developing. Nothing here touches the page. */
const Engine=(()=>{
const HUES=['Red','Orange','Yellow','Green','Aqua','Blue','Purple','Magenta'];
const fresh=()=>({ex:0,con:0,hi:0,sh:0,wh:0,bl:0,temp:0,tint:0,vib:0,sat:0,tex:0,cla:0,deh:0,skin:0,back:0,sharp:0,nr:0,cnr:0,vig:0,grain:0,
 hsl:Array(24).fill(0),curve:{m:[[0,0],[1,1]],r:[[0,0],[1,1]],g:[[0,0],[1,1]],b:[[0,0],[1,1]]},grade:{s:[0,0],m:[0,0],h:[0,0]},
 crop:{x:0,y:0,w:1,h:1,a:0,rot:0,flip:0,ratio:'free'},masks:[],spots:[],attire:null});
const MAXM=6,MAXS=30;
const FS=`#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2D S,G,C,KB; uniform sampler2DArray B; out vec4 o;
uniform vec2 fo,ctr,rot,dim,T,texel; uniform float fs,fh,full,before; uniform vec4 rect; uniform mat2 M;
uniform float ex,con,hi,sh,wh,bl,temp,tint,vib,sat,tx,cla,deh,skin,back,backL,sharp,nr,cnr,vig,grain; uniform vec3 hsl[8],gs,gm,gh;
uniform int nm,show; uniform vec4 mg[${MAXM}]; uniform vec2 mt[${MAXM}]; uniform vec3 ma[${MAXM}],mb[${MAXM}];
const vec3 W=vec3(.2126,.7152,.0722);
vec3 lin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
vec3 hsv(vec3 c){vec4 K=vec4(0,-1./3.,2./3.,-1),p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)),q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-6)),d/(q.x+1e-6),q.x);}
vec3 rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1),clamp(p-1.,0.,1.),c.y);}
float tone(float b){float x=clamp(b,0.,1.),y=1.-x;
 b+=sh*.95*x*y*y*y+hi*.95*x*x*x*y+min(hi,0.)*.5*max(b-1.,0.);
 b*=1.+wh*.2*smoothstep(.3,1.,x); b+=bl*.16*y*y*y*y;return b;}
void main(){
 vec2 f=fo+vec2(gl_FragCoord.x,fh>0.?fh-gl_FragCoord.y:gl_FragCoord.y)*fs;
 vec2 cu=(f-rect.xy)/rect.zw, d0=f-ctr, q=(ctr+vec2(rot.x*d0.x-rot.y*d0.y,rot.y*d0.x+rot.x*d0.y))/dim;
 bool out1=any(lessThan(q,vec2(0)))||any(greaterThan(q,vec2(1)))||(full<.5&&(any(lessThan(cu,vec2(0)))||any(greaterThan(cu,vec2(1)))));
 if(out1){o=vec4(vec3(.118),1);return;}
 vec2 uv=M*q+T; vec3 s=texture(S,uv).rgb;
 if(before>.5){o=vec4(s,1);return;}
 if(nr+cnr>0.){ // edge-aware noise reduction; tone and color noise apart
  float y0=dot(s,W),ws=0.,ys=0.,cw=0.;vec3 cs=vec3(0);
  for(int i=-3;i<=3;i++)for(int j=-3;j<=3;j++){vec3 t=texture(S,uv+vec2(i,j)*texel*1.5).rgb;float y=dot(t,W),r2=float(i*i+j*j),w=exp(-r2*.14-(y-y0)*(y-y0)*(260.-180.*nr));ws+=w;ys+=y*w;float k=exp(-r2*.06-(y-y0)*(y-y0)*60.);cs+=(t-y)*k;cw+=k;}
  float y1=mix(y0,ys/ws,nr);s=y1+mix(s-y0,cs/cw,cnr);}
 if(sharp>0.){float y=dot(s,W),a=0.;for(int i=0;i<8;i++){float t=float(i)*.7854;a+=dot(texture(S,uv+vec2(cos(t),sin(t))*texel*1.2).rgb,W);}
  float e=y-a/8.;s+=sign(e)*max(abs(e)-.004,0.)*sharp*2.6;}
 s=clamp(s,0.,1.); vec3 c=lin(s); float Y0=max(dot(c,W),1e-5),g0=pow(Y0,1./2.2);
 vec4 k=texture(G,uv); float BL=k.x*g0+k.y,BS=k.z*g0+k.w;
 float E=ex,K=con,TE=temp,SA=sat,CL=cla,SO=0.,mk=0.;
 for(int i=0;i<nm;i++){float m;vec4 g=mg[i];
  if(mt[i].x<.5){vec2 a=(g.zw-g.xy)*dim,p=(uv-g.xy)*dim;if(abs(M[0][0])<.5){a=(g.zw-g.xy)*dim.yx;p=(uv-g.xy)*dim.yx;}m=1.-smoothstep(0.,1.,dot(p,a)/max(dot(a,a),1e-6));}
  else if(mt[i].x<1.5)m=1.-smoothstep(.45,1.,length((uv-g.xy)/max(g.zw,1e-4)));
  else m=texture(B,vec3(uv,float(i))).r;
  if(mt[i].y>.5)m=1.-m; if(i==show)mk=m;
  E+=ma[i].x*m;K+=ma[i].y*m;TE+=ma[i].z*m;SA+=mb[i].x*m;CL+=mb[i].y*m;SO+=mb[i].z*m;}
 vec3 wb=vec3(exp2(TE*.55),exp2(-tint*.3),exp2(-TE*.55)); wb/=dot(wb,W); c*=wb*exp2(E);
 if(deh!=0.){float t=1.-deh*.62*clamp(BL,0.,1.);c=max((c-.92)/t+.92,0.);}
 float Y1=max(dot(c,W),1e-6),r=pow(Y1/Y0,1./2.2),g=g0*r;BL*=r;BS*=r;
 vec3 hv=hsv(s); float hd=min(abs(hv.x-.06),1.-abs(hv.x-.06)); float sk=smoothstep(.085,.035,hd)*smoothstep(.08,.2,hv.y)*smoothstep(.85,.65,hv.y)*smoothstep(.12,.3,hv.z);
 float so=clamp(skin*sk+SO,0.,1.);
 float n=tone(BL)+(BS-BL)*max(1.+CL*1.3-so*.45,0.)+(g-BS)*max(1.+tx*1.2+CL*.2-so*.88,0.);
 float x=clamp(n,0.,1.); n+=K*2.6*(x-.46)*x*(1.-x);
 float pk=max(1.,exp2(max(E,0.)/2.2)*(1.+max(wh,0.)*.2)); if(pk>1.&&n>.8){float u=(n-.8)/(pk-.8),z=(pk-.8)/.2-1.;n=.8+.2*u*(1.+z)/(1.+z*u);}
 float bk=0.; if(back>0.){vec2 kk=texture(KB,uv).rg;bk=smoothstep(.2,.8,kk.x*g0+kk.y)*back; // backdrop only: even it out to white, keep a little of the floor shadow
  float nb=tone(BL); n=mix(n,.985-max(0.,backL*r-nb)*.55+(n-nb)*.35,bk);}
 c*=pow(max(n,0.)/max(g,1e-4),2.2); c=mix(c,vec3(dot(c,W)),bk*.9);
 float mx=max(c.r,max(c.g,c.b)); if(mx>1.)c=mix(c,vec3(min(dot(c,W),1.)),clamp((mx-1.)/mx,0.,1.)*.7);
 vec3 v=clamp(enc(c),0.,1.);
 vec3 cx=v*(255./256.)+.5/256.; v=vec3(texture(C,vec2(cx.r,.5)).r,texture(C,vec2(cx.g,.5)).g,texture(C,vec2(cx.b,.5)).b);
 vec3 h=hsv(v); float hp[9]=float[9](0.,.0833,.1667,.3333,.5,.6389,.75,.875,1.); vec3 ad=vec3(0);
 for(int i=0;i<8;i++)if(h.x>=hp[i]&&h.x<=hp[i+1]){ad=mix(hsl[i],hsl[(i+1)%8],smoothstep(0.,1.,(h.x-hp[i])/(hp[i+1]-hp[i])));break;}
 float cw=smoothstep(.03,.25,h.y);
 if(ad!=vec3(0)){float l0=dot(v,W);h.x=fract(h.x+ad.x*.083*cw+1.);h.y=clamp(h.y*(1.+ad.y),0.,1.);v=rgb(h);float l1=dot(v,W);v*=mix(1.,l0/max(l1,1e-4),.6*step(.02,l1));v=clamp(v*(1.+ad.z*.6*cw),0.,1.);}
 float l=dot(v,W); float vs=max(v.r,max(v.g,v.b))-min(v.r,min(v.g,v.b));
 v=l+(v-l)*max(1.+SA+vib*(1.-vs)*(1.-.45*sk)*(vib>0.?1.:.8),0.);
 vec3 gr=gs*(1.-smoothstep(0.,.55,l))+gm*(1.-abs(l*2.-1.))*.8+gh*smoothstep(.45,1.,l); v+=gr;
 vec2 vc=(cu-.5)*2.; float vd=smoothstep(.35,1.55,dot(vc,vc)); v=vig<0.?v*(1.+vig*.85*vd):mix(v,vec3(1),vig*.8*vd);
 if(grain>0.){vec2 gp=cu*rect.zw/max(rect.z,rect.w);v+=(ns(gp*1500.)+ns(gp*820.+9.)-1.)*grain*.17*(1.-.6*abs(l*2.-1.));}
 if(show>=0)v=mix(v,vec3(1,.12,.1),mk*.5);
 o=vec4(clamp(v,0.,1.),1);}`;
const HS=`#version 300 es
precision highp float; uniform sampler2D S; uniform int n; uniform vec4 sp[${MAXS}]; uniform float sr[${MAXS}]; uniform vec2 dim; out vec4 o;
void main(){vec2 u=gl_FragCoord.xy/vec2(textureSize(S,0));vec3 c=texture(S,u).rgb;float L=max(dim.x,dim.y);
 for(int i=0;i<n;i++){vec2 d=(u-sp[i].xy)*dim/L;float r=sr[i],k=length(d)/r;if(k<1.){vec2 q=u+sp[i].zw-sp[i].xy;vec3 a=vec3(0),b=vec3(0);
  for(int j=0;j<12;j++){float t=float(j)*.5236;vec2 e=vec2(cos(t),sin(t))*r*1.05*L/dim;float lo=max(log2(r*L*float(textureSize(S,0).x)/dim.x*.3),0.);a+=textureLod(S,sp[i].xy+e,lo).rgb;b+=textureLod(S,sp[i].zw+e,lo).rgb;}
  c=mix(clamp(texture(S,q).rgb+(a-b)/12.,0.,1.),c,smoothstep(.72,1.,k));}}
 o=vec4(c,1);}`;
let gl,P,H,fb,ft=null,fw=0,fhh=0,lut,lutKey='',maxT=4096;
function init(canvas){
 gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:false});if(!gl)return false;
 maxT=gl.getParameter(gl.MAX_TEXTURE_SIZE);
 const mk=src=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1);}'],[gl.FRAGMENT_SHADER,src]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
  gl.linkProgram(p);const u={};return{p,u:n=>u[n]??=gl.getUniformLocation(p,n)}};
 P=mk(FS);H=mk(HS);fb=gl.createFramebuffer();ft=null;fw=0;lut=tex(gl.LINEAR);lutKey='';return true}
function tex(min,target=gl.TEXTURE_2D){const t=gl.createTexture();gl.bindTexture(target,t);gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,min);return t}

/* edge-keeping blur (guided filter): tone moves large areas without halos */
function box(a,w,h,r){const t=new Float32Array(w*h),o=new Float32Array(w*h);
 for(let y=0;y<h;y++){let s=0,n=0;for(let x=0;x<Math.min(r,w);x++){s+=a[y*w+x];n++}for(let x=0;x<w;x++){if(x+r<w){s+=a[y*w+x+r];n++}if(x-r-1>=0){s-=a[y*w+x-r-1];n--}t[y*w+x]=s/n}}
 for(let x=0;x<w;x++){let s=0,n=0;for(let y=0;y<Math.min(r,h);y++){s+=t[y*w+x];n++}for(let y=0;y<h;y++){if(y+r<h){s+=t[(y+r)*w+x];n++}if(y-r-1>=0){s-=t[(y-r-1)*w+x];n--}o[y*w+x]=s/n}}return o}
function guided(I,w,h,r,eps){const n=w*h,m=box(I,w,h,r),q=new Float32Array(n);for(let i=0;i<n;i++)q[i]=I[i]*I[i];const c=box(q,w,h,r),a=new Float32Array(n),b=new Float32Array(n);for(let i=0;i<n;i++){const v=Math.max(c[i]-m[i]*m[i],0);a[i]=v/(v+eps);b[i]=m[i]*(1-a[i])}return[box(a,w,h,r),box(b,w,h,r)]}
const LIN=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4});
/* the backdrop: what can be reached from the edges of the frame without crossing an outline.
   A white shirt inside the subject is never reached, so it is left alone. */
function backdrop(d,L,w,h){const n=w*h,edge=[],m=new Float32Array(n);for(let y=0;y<h*.8;y++)edge.push(y*w+1,y*w+w-2);for(let x=0;x<w;x++)edge.push(w+x);
 const med=f=>{const a=edge.map(f).sort((p,q)=>p-q);return a[a.length>>1]},mL=med(i=>L[i]),mr=med(i=>(d[i*4]-d[i*4+1])/255),mb=med(i=>(d[i*4+2]-d[i*4+1])/255);
 const ok=i=>L[i]>mL*.7&&Math.abs((d[i*4]-d[i*4+1])/255-mr)+Math.abs((d[i*4+2]-d[i*4+1])/255-mb)<.13,q=[];for(const i of edge)if(!m[i]&&ok(i)){m[i]=1;q.push(i)}for(let x=0;x<w;x++){const i=(h-2)*w+x;if(!m[i]&&ok(i)&&L[i]>mL*.85){m[i]=1;q.push(i)}}
 while(q.length){const i=q.pop(),x=i%w;for(const j of[x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<n&&!m[j]&&Math.abs(L[j]-L[i])<.035&&ok(j)){m[j]=1;q.push(j)}}
 /* fit the mask to the real outlines through the photo itself (guided by tone) */
 const r=Math.max(2,Math.round(Math.max(w,h)/110)),I=box(L,w,h,r),M=box(m,w,h,r),t=new Float32Array(n),u=new Float32Array(n);for(let i=0;i<n;i++){t[i]=L[i]*m[i];u[i]=L[i]*L[i]}const A=box(t,w,h,r),V=box(u,w,h,r),a=new Float32Array(n),b=new Float32Array(n);for(let i=0;i<n;i++){a[i]=(A[i]-I[i]*M[i])/(V[i]-I[i]*I[i]+.0006);b[i]=M[i]-a[i]*I[i]}
 const a2=box(a,w,h,r),b2=box(b,w,h,r),o=new Float32Array(n*2);for(let i=0;i<n;i++){o[i*2]=a2[i];o[i*2+1]=b2[i]}return{o,L:mL}}
/* img: anything drawable. The low-res copy drives tone, auto and healing. */
function source(img,limit){
 const iw=img.width,ih=img.height,k=Math.min(1,Math.min(limit,maxT)/Math.max(iw,ih)),w=Math.max(1,Math.round(iw*k)),h=Math.max(1,Math.round(ih*k));let im=img;
 if(k<1){im=document.createElement('canvas');im.width=w;im.height=h;const c=im.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(img,0,0,w,h)}
 const s={w,h,fw:iw,fh:ih,healKey:'[]',maskKey:''};s.tex=tex(gl.LINEAR_MIPMAP_LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
 const z=Math.min(1,640/Math.max(w,h)),lw=Math.max(2,Math.round(w*z)),lh=Math.max(2,Math.round(h*z)),c=document.createElement('canvas');c.width=lw;c.height=lh;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(im,0,0,lw,lh);
 const d=x.getImageData(0,0,lw,lh).data,L=new Float32Array(lw*lh);for(let i=0;i<L.length;i++)L[i]=Math.max(.2126*LIN[d[i*4]]+.7152*LIN[d[i*4+1]]+.0722*LIN[d[i*4+2]],1e-5)**(1/2.2);
 const l=Math.max(lw,lh),A=guided(L,lw,lh,Math.max(2,Math.round(l/26)),.018),B=guided(L,lw,lh,Math.max(2,Math.round(l/150)),.004),f=new Float32Array(lw*lh*4);for(let i=0;i<L.length;i++){f[i*4]=A[0][i];f[i*4+1]=A[1][i];f[i*4+2]=B[0][i];f[i*4+3]=B[1][i]}
 s.guide=tex(gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,lw,lh,0,gl.RGBA,gl.FLOAT,f);s.low={w:lw,h:lh,d,L};
 const K=backdrop(d,L,lw,lh);s.backL=K.L;s.back=tex(gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,lw,lh,0,gl.RG,gl.FLOAT,K.o);
 return s}
function free(s){if(s)for(const k of['tex','heal','guide','back','brush'])if(s[k])gl.deleteTexture(s[k])}

function heal(s,spots){const key=JSON.stringify(spots);if(key===s.healKey)return;s.healKey=key;if(!spots.length)return;
 if(!s.heal){s.heal=tex(gl.LINEAR_MIPMAP_LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,s.w,s.h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,s.heal,0);gl.viewport(0,0,s.w,s.h);gl.useProgram(H.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.uniform1i(H.u('S'),0);
 const n=Math.min(spots.length,MAXS);gl.uniform1i(H.u('n'),n);gl.uniform4fv(H.u('sp'),spots.slice(0,n).flatMap(p=>[p.x,p.y,p.sx,p.sy]));gl.uniform1fv(H.u('sr'),spots.slice(0,n).map(p=>p.r));gl.uniform2f(H.u('dim'),s.fw,s.fh);gl.drawArrays(gl.TRIANGLES,0,3);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,s.heal);gl.generateMipmap(gl.TEXTURE_2D)}
/* brush strokes: {r,er,p:[u,v,u,v...]} stamped into one layer per mask */
function brush(s,masks){const key=masks.map(m=>m.t===2?m.s.map(k=>k.p.length+(k.er?'e':'')+k.r.toFixed(4)+k.p[0]).join():m.t).join('|');if(key===s.maskKey)return;s.maskKey=key;
 if(!masks.some(m=>m.t===2))return;const l=Math.min(900,Math.max(s.w,s.h)),w=Math.round(l*s.fw/Math.max(s.fw,s.fh)),h=Math.round(l*s.fh/Math.max(s.fw,s.fh));gl.activeTexture(gl.TEXTURE3);
 if(!s.brush){s.brush=tex(gl.LINEAR,gl.TEXTURE_2D_ARRAY);gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.R8,w,h,MAXM,0,gl.RED,gl.UNSIGNED_BYTE,null);s.bufs=[]}
 gl.bindTexture(gl.TEXTURE_2D_ARRAY,s.brush);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 masks.forEach((m,i)=>{if(m.t!==2)return;let b=s.bufs[i];const id=m.id;/* carry on from the last stamp when only the end of the last stroke is new */
  if(!b||b.id!==id||b.n>m.s.length||(b.n===m.s.length&&b.q>(m.s[b.n-1]?.p.length||0))||(b.n&&b.last!==m.s[b.n-1])){b=s.bufs[i]={id,n:0,q:0,d:new Uint8Array(w*h)}}
  for(let j=Math.max(0,b.n-1);j<m.s.length;j++){const k=m.s[j],R=Math.max(1.5,k.r*l);for(let q=j===b.n-1?b.q:0;q<k.p.length;q+=2){const cx=k.p[q]*w,cy=k.p[q+1]*h,x0=Math.max(0,Math.floor(cx-R)),x1=Math.min(w-1,Math.ceil(cx+R)),y0=Math.max(0,Math.floor(cy-R)),y1=Math.min(h-1,Math.ceil(cy+R));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const t=1-((x-cx)**2+(y-cy)**2)/(R*R);if(t>0){const v=Math.min(1,t*1.5)*255,o=y*w+x;b.d[o]=k.er?Math.min(b.d[o],255-v):Math.max(b.d[o],v)}}}}
  b.n=m.s.length;b.last=m.s[b.n-1];b.q=b.last?.p.length||0;gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,w,h,1,gl.RED,gl.UNSIGNED_BYTE,b.d)});gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)}

/* smooth, never overshooting curve through the points */
function spline(p){const n=p.length,d=[],m=[];for(let i=0;i<n-1;i++)d[i]=(p[i+1][1]-p[i][1])/Math.max(1e-6,p[i+1][0]-p[i][0]);m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2/(1/d[i-1]+1/d[i]);
 return x=>{if(x<=p[0][0])return p[0][1];if(x>=p[n-1][0])return p[n-1][1];let i=0;while(x>p[i+1][0])i++;const h=p[i+1][0]-p[i][0],t=(x-p[i][0])/h,t2=t*t,t3=t2*t;return Math.max(0,Math.min(1,(2*t3-3*t2+1)*p[i][1]+(t3-2*t2+t)*h*m[i]+(3*t2-2*t3)*p[i+1][1]+(t3-t2)*h*m[i+1]))}}
function curves(c){const k=JSON.stringify(c);if(k===lutKey)return;lutKey=k;const m=spline(c.m),f=[spline(c.r),spline(c.g),spline(c.b)],a=new Float32Array(1024);for(let i=0;i<256;i++){for(let j=0;j<3;j++)a[i*4+j]=m(f[j](i/255));a[i*4+3]=1}gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,lut);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,256,1,0,gl.RGBA,gl.FLOAT,a)}

/* ---- geometry: frame (upright crop space, in px) <-> photo ---- */
function geo(e,w,h){const c=e.crop,odd=c.rot%2,O=odd?[h,w]:[w,h],R=[c.x*O[0],c.y*O[1],c.w*O[0],c.h*O[1]],C=[R[0]+R[2]/2,R[1]+R[3]/2],a=-c.a*Math.PI/180,cs=Math.cos(a),sn=Math.sin(a);
 const ori=(u,v)=>{const[x,y]=[[u,v],[v,1-u],[1-u,1-v],[1-v,u]][c.rot];return[c.flip?1-x:x,y]},t=ori(0,0),i=ori(1,0),j=ori(0,1),M=[i[0]-t[0],i[1]-t[1],j[0]-t[0],j[1]-t[1]];
 return{O,R,C,cs,sn,M,t,toUV(x,y){const dx=x-C[0],dy=y-C[1];return ori((C[0]+cs*dx-sn*dy)/O[0],(C[1]+sn*dx+cs*dy)/O[1])},
  toFrame(u,v){u-=t[0];v-=t[1];const x=(M[0]*u+M[1]*v)*O[0]-C[0],y=(M[2]*u+M[3]*v)*O[1]-C[1];return[C[0]+cs*x+sn*y,C[1]-sn*x+cs*y]},
  inside(r){const q=[r[0]+r[2]/2,r[1]+r[3]/2];return[[0,0],[1,0],[0,1],[1,1]].every(([i,j])=>{const dx=(i-.5)*r[2],dy=(j-.5)*r[3],x=q[0]+cs*dx-sn*dy,y=q[1]+sn*dx+cs*dy;return x>-.5&&y>-.5&&x<O[0]+.5&&y<O[1]+.5})}}}

/* view: {w,h output px, fx,fy frame px at the top left, fs frame px per output px} */
function draw(s,e,v,flip){
 brush(s,e.masks);heal(s,e.spots);curves(e.curve);const g=geo(e,s.fw,s.fh),U=P.u;gl.useProgram(P.p);
 const bind=(i,t,k,n)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(k,t);gl.uniform1i(U(n),i)};bind(0,e.spots.length?s.heal:s.tex,gl.TEXTURE_2D,'S');bind(1,s.guide,gl.TEXTURE_2D,'G');bind(2,lut,gl.TEXTURE_2D,'C');bind(5,s.back,gl.TEXTURE_2D,'KB');gl.uniform1f(U('backL'),s.backL);bind(3,s.brush||null,gl.TEXTURE_2D_ARRAY,'B');
 gl.viewport(0,0,v.w,v.h);const f1=(n,x)=>gl.uniform1f(U(n),x);gl.uniform2f(U('fo'),v.fx,v.fy);f1('fs',v.fs);f1('fh',flip?v.h:-1);f1('full',v.full?1:0);f1('before',v.before?1:0);
 gl.uniform2f(U('ctr'),...g.C);gl.uniform2f(U('rot'),g.cs,g.sn);gl.uniform2f(U('dim'),...g.O);gl.uniform4f(U('rect'),...g.R);gl.uniformMatrix2fv(U('M'),false,g.M);gl.uniform2f(U('T'),...g.t);const px=Math.max(1,v.fs*s.w/s.fw);gl.uniform2f(U('texel'),px/s.w,px/s.h);
 f1('ex',e.ex);for(const k of['con','hi','sh','wh','bl','temp','tint','vib','sat','cla','deh','skin','back','sharp','nr','cnr','vig','grain'])f1(k,e[k]/100);f1('tx',e.tex/100);
 const hs=[];for(let i=0;i<8;i++)hs.push(e.hsl[i]/100,e.hsl[i+8]/100,e.hsl[i+16]/100);gl.uniform3fv(U('hsl'),hs);
 for(const[n,k]of[['gs','s'],['gm','m'],['gh','h']]){const[a,b]=e.grade[k],c=[0,120,240].map(o=>Math.cos((a-o)*Math.PI/180)),m=.2126*c[0]+.7152*c[1]+.0722*c[2];gl.uniform3f(U(n),...c.map(x=>(x-m*.7)*b*.0022))}
 const ms=e.masks.slice(0,MAXM);gl.uniform1i(U('nm'),ms.length);gl.uniform1i(U('show'),v.show??-1);
 ms.forEach((m,i)=>{gl.uniform4f(U(`mg[${i}]`),...(m.g||[0,0,0,0]));gl.uniform2f(U(`mt[${i}]`),m.t,m.inv?1:0);const a=m.a;gl.uniform3f(U(`ma[${i}]`),a.ex,a.con/100,a.temp/100);gl.uniform3f(U(`mb[${i}]`),a.sat/100,a.cla/100,a.soft/100)});
 gl.drawArrays(gl.TRIANGLES,0,3)}
function screen(s,e,v){gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(gl.canvas.width!==v.w||gl.canvas.height!==v.h){gl.canvas.width=v.w;gl.canvas.height=v.h}
 brush(s,e.masks);heal(s,e.spots);gl.bindFramebuffer(gl.FRAMEBUFFER,null);draw(s,e,v,true)}
function pixels(s,e,v){brush(s,e.masks);heal(s,e.spots);
 if(!ft||fw<v.w||fhh<v.h){if(ft)gl.deleteTexture(ft);fw=Math.max(fw,v.w);fhh=Math.max(fhh,v.h);gl.activeTexture(gl.TEXTURE4);ft=tex(gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,fw,fhh,0,gl.RGBA,gl.UNSIGNED_BYTE,null)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,ft,0);draw(s,e,v,false);const d=new Uint8ClampedArray(v.w*v.h*4);gl.readPixels(0,0,v.w,v.h,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(d.buffer));gl.bindFramebuffer(gl.FRAMEBUFFER,null);return d}
/* the finished crop as a canvas whose long side is `long` px (0 = every pixel) */
function finish(s,e,long,opt={}){const R=geo(e,s.fw,s.fh).R,m=Math.max(R[2],R[3]),k=Math.min(long?long/m:1,s.w/s.fw,1),w=Math.max(1,Math.round(R[2]*k)),h=Math.max(1,Math.round(R[3]*k)),c=opt.canvas||document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),T=2048;
 for(let ty=0;ty<h;ty+=T)for(let tx=0;tx<w;tx+=T){const tw=Math.min(T,w-tx),th=Math.min(T,h-ty);x.putImageData(new ImageData(pixels(s,e,{w:tw,h:th,fx:R[0]+tx/k,fy:R[1]+ty/k,fs:1/k}),tw,th),tx,ty)}return c}
return{HUES,MAXM,MAXS,fresh,init,source,free,geo,screen,pixels,finish,spline,LIN,lost:()=>gl.isContextLost()}
})();
