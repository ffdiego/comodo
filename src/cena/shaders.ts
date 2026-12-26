import { LADO_SOMBRA } from './sombra';

// Sombreadores da cena: piso e cimento procedurais, luz de cada luminária, sombra de móveis e paredes.
export const VS = `attribute vec3 p,n,c;attribute vec2 m;uniform mat4 VP;varying vec3 P,N,K;varying vec2 M;
void main(){P=p;N=n;K=c;M=m;gl_Position=VP*vec4(p,1.);}`;
// Z = direção e força do sol, Zc a cor dele, S o mapa de sombra e SM a matriz que leva até ele
// L = posição e força da luz; D = direção e abertura; Q = (fila no mapa de paredes, alcance, cor, -); B,H = caixas que fazem sombra
export const FS = (
  NL: number,
  NB: number,
) => `precision highp float;varying vec3 P,N,K;varying vec2 M;uniform vec3 F1[4],F2[4];uniform float night,sel;uniform sampler2D W,A,S;uniform vec4 Z;uniform vec3 Zc;uniform mat4 SM;
uniform vec4 L[${NL}],D[${NL}],Q[${NL}],B[${NB}],H[${NB}];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float le(float u,float v){vec4 t=texture2D(W,vec2(fract(u),v));return (t.r*255.*256.+t.g*255.)/32.;}
float parede(vec2 e,float r,float v){float u=(atan(e.y,e.x)/6.2831853+.5);float d=max(le(u-.45/512.,v),le(u+.45/512.,v));return 1.-smoothstep(d+2.,d+9.,r);}
float occ(vec3 a,vec3 b){float s=1.;for(int k=0;k<${NB};k++){vec4 u=B[k],v=H[k];if(v.x<=0.)break;if(abs(float(k)+1.-M.y)<.5)continue;vec3 o=a-vec3(u.xy,0.),d=b-a;vec2 ol=vec2(o.x*u.z+o.y*u.w,-o.x*u.w+o.y*u.z),dl=vec2(d.x*u.z+d.y*u.w,-d.x*u.w+d.y*u.z);vec3 oo=vec3(ol,o.z),dd=vec3(dl,d.z);dd+=vec3(equal(dd,vec3(0)))*1e-4;vec3 lo=(vec3(-v.x,-v.y,v.z)-oo)/dd,hi=(vec3(v.x,v.y,v.w)-oo)/dd,mn=min(lo,hi),mx=max(lo,hi);float n=max(max(mn.x,mn.y),max(mn.z,0.)),f=min(min(mx.x,mx.y),min(mx.z,.98));s*=1.-.85*smoothstep(0.,.045,f-n);}return s;}
float ao(){float s=1.;for(int k=0;k<${NB};k++){vec4 u=B[k],v=H[k];if(v.x<=0.)break;if(v.z>5.||abs(float(k)+1.-M.y)<.5)continue;vec2 o=P.xy-u.xy;vec2 q=abs(vec2(o.x*u.z+o.y*u.w,-o.x*u.w+o.y*u.z))-v.xy;s*=.62+.38*smoothstep(-2.,20.,length(max(q,0.)));}return s;}
float prof(vec2 u){return dot(texture2D(S,u),vec4(1.,1./255.,1./65025.,1./16581375.));}
float sol(vec3 q){vec3 u=(SM*vec4(q,1.)).xyz*.5+.5;if(any(lessThan(u.xy,vec2(0.)))||any(greaterThan(u.xy,vec2(1.))))return 1.;float s=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)s+=step(u.z-.00012,prof(u.xy+vec2(i,j)/${LADO_SOMBRA}.));return s/9.;}
void main(){vec3 a=K,n=normalize(N);
if(M.x>5.5)a=pow(texture2D(A,K.xy).rgb,vec3(2.2));else if(M.x>3.5){vec3 e=night>.5&&M.x<4.5?a*2.6:a;gl_FragColor=vec4(pow(1.-exp(-e*1.4),vec3(.4545)),1.);return;}
if(M.x>.5&&M.x<1.5){vec3 f1=K.x<.5?F1[0]:K.x<1.5?F1[1]:K.x<2.5?F1[2]:F1[3],f2=K.x<.5?F2[0]:K.x<1.5?F2[1]:K.x<2.5?F2[2]:F2[3];if(K.x>2.5){a=f1*(.62+.7*(.6*ns(P.xy/70.)+.4*ns(P.xy/19.)));}else if(K.x>.5){float r=floor(P.y/18.),x=P.x+h(vec2(r,3.))*120.,t=h(vec2(r,floor(x/120.)));a=mix(f1,f2,.15+.5*t+.3*ns(vec2(P.x/28.,P.y/1.6)));vec2 g=vec2(mod(x,120.),mod(P.y,18.));a*=(g.x<.9||g.y<.9)?.62:1.;}else{vec2 g=mod(P.xy,60.);a=(g.x<.9||g.y<.9)?f2:f1*(.96+.04*ns(P.xy/22.));}}
else if(M.x>1.5&&M.x<2.5){vec2 g=mod(P.xy,30.);a*=(g.x<.8||g.y<.8)?.78:1.;}
else if(M.x>2.5&&M.x<3.5){vec2 q=vec2(P.x+P.y,P.z);float f=.5*ns(q/62.)+.28*ns(q/24.+7.)+.14*ns(q/8.)+.08*ns(q/2.5);a*=.55+.95*f;}
else if(M.x<-.5){vec2 q=vec2(P.x+P.z*.7,P.y+P.z*.7);a=a*(.75+.5*ns(q/3.))+vec3(.05,.05,.055)*smoothstep(.6,.95,ns(q/.7));}
vec3 q=P+n*1.2;vec3 w=night>.5?vec3(.050,.058,.115)*(.7+.3*n.z):vec3(.60,.63,.70)*(.72+.28*n.z);
if(Z.w>0.)w*=.6+.16*Z.w;
if(n.z>.5&&P.z<2.)w*=ao();
if(Z.w>0.){float k=max(dot(n,Z.xyz),0.);if(k>0.)w+=Zc*Z.w*(.35+k)*sol(P+n*1.6+Z.xyz*1.2);}
else if(night<.5){vec3 s=normalize(vec3(-.45,.55,.9));float k=max(dot(n,s),0.);if(k>0.)w+=vec3(1.,.93,.80)*.85*k*occ(q,q+s*420.);}
else for(int k=0;k<${NL};k++){vec4 l=L[k];if(l.w<=0.)break;vec4 z=Q[k];vec3 d=l.xyz-q;float r=length(d);d/=r;float f=l.w/(1.+r*r/z.y);if(f<.008)continue;vec2 e=q.xy+n.xy*7.-l.xy;f*=parede(e,length(e),z.x);if(f<.004)continue;
float cn=1.;if(D[k].w>-.5)cn=smoothstep(D[k].w,min(.985,D[k].w+.17),dot(-d,D[k].xyz));float nl=max(dot(n,d),0.);float v=nl*cn;if(v>.004)v*=occ(q,l.xyz);
vec3 t=z.z<.5?mix(vec3(1.,.60,.27),vec3(1.,.84,.64),z.z*2.):mix(vec3(1.,.84,.64),vec3(.86,.94,1.),z.z*2.-1.);w+=t*f*(v+.055);}
if(sel>.5&&abs(M.y-sel)<.5)w+=.08;
vec3 o=1.-exp(-a*w*1.55);gl_FragColor=vec4(pow(o,vec3(.4545)),1.);}`;
// profundidade vista do sol, em quatro bytes
export const VD = `attribute vec3 p;uniform mat4 SM;void main(){gl_Position=SM*vec4(p,1.);}`;
export const FD = `precision highp float;void main(){vec4 r=fract(gl_FragCoord.z*vec4(1.,255.,65025.,16581375.));gl_FragColor=r-r.yzww*vec4(1./255.,1./255.,1./255.,0.);}`;
export const VG = `attribute vec4 p;uniform mat4 VP;uniform float px;uniform vec2 av;void main(){gl_Position=VP*vec4(p.xyz,1.);gl_Position.z-=av.x*gl_Position.w+av.y/max(gl_Position.w,1.);gl_PointSize=p.w*px/gl_Position.w;}`;
export const FG = `precision mediump float;uniform vec4 k;uniform float g;void main(){if(g>.5){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);gl_FragColor=vec4(k.rgb*a*a*k.a,0.);}else gl_FragColor=vec4(k.rgb*k.a,k.a);}`;
