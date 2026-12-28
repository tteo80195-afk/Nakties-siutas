// Prideda raštą / stiklo išvaizdą prie MeshPhysicalMaterial per onBeforeCompile.
// Vakaro stipris skaitomas iš `emissive` (branduolys dieną jį išjungia, vakare įjungia), todėl atskiro kabliuko nereikia.
import { BENDRAS, RASTAI, RUKAS } from './rastai.js';

const VIRS_DEKL = /* glsl */`
varying vec3 vWp; varying vec3 vWn; varying vec2 vUvS;
flat varying vec3 vSt;         // plotis, aukštis (0 – skaičiuoti iš išvestinių), sėkla
`;
const VIRS = /* glsl */`
#include <project_vertex>
{ mat4 im=mat4(1.);
#ifdef USE_INSTANCING
  im=instanceMatrix;
#endif
#ifdef USE_BATCHING
  im=getBatchingMatrix(getIndirectIndex(gl_DrawID));
#endif
  mat4 mm=modelMatrix*im; vWp=(mm*vec4(transformed,1.)).xyz;
  vec3 s2=vec3(dot(im[0].xyz,im[0].xyz),dot(im[1].xyz,im[1].xyz),dot(im[2].xyz,im[2].xyz));
  vWn=normalize(mat3(mm)*(normal/max(s2,vec3(1e-8))));
  vUvS=uv;
#ifdef USE_INSTANCING
  vSt=vec3(sqrt(s2.x),sqrt(s2.y),fract(dot(im[3].xyz,vec3(.731,1.37,.513))));
#else
  vSt=vec3(0.);
#endif
}`;
const FRAG_DEKL = /* glsl */`
varying vec3 vWp; varying vec3 vWn; varying vec2 vUvS; flat varying vec3 vSt;
float dega=1.;
// uv.x = 4·lakštas + 2·vidinė pusė + (0…1), uv.y = 0…1 iš apačios į viršų (stikloGeometrija ir lenkta oda)
struct Lakstas { vec2 uv; float h; float sekla; bool isore; };
Lakstas lakstas(){ Lakstas l; float x=vUvS.x, n=floor(x*.25); float r=x-4.*n; l.isore=r<1.5; l.uv=vec2(l.isore?r:r-2.,vUvS.y);
  vec2 dy=vec2(dFdx(vWp.y),dFdy(vWp.y)), dv=vec2(dFdx(vUvS.y),dFdy(vUvS.y)); l.h=vSt.y>0.?vSt.y:clamp(length(dy)/max(length(dv),1e-6),.3,12.); if(n>.5) l.h=clamp(length(dy)/max(length(dv),1e-6),.3,12.);
  l.sekla=fract(vSt.z+n*.6180339); return l; }
` + BENDRAS;

const RELJEFAS = /* glsl */`
#include <normal_fragment_maps>
{ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition); float hx=dFdx(rAukstis), hy=dFdy(rAukstis);
  vec3 r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1); float ar=1.-smoothstep(.01,.06,length(sx));
  normal=normalize(abs(det)*normal-ar*sign(det)*(hx*r1+hy*r2)); }`;

const LANGAS = /* glsl */`
// Kambarys už stiklo: spindulys kertamas su lubomis, grindimis, galu ir pertvaromis.
vec3 kambarys(Lakstas l, vec3 V, vec3 N, vec3 T, float vak, vec3 sil){
  float h=l.h, ph=max(h,2.7), y=ph-(1.-l.uv.y)*h; y=clamp(y,.02,ph-.02);
  vec3 d=vec3(dot(V,T),V.y,max(-dot(V,N),.06)); float s=dot(vWp,T), W=6.3; float kam=floor(s/W), fx=s-kam*W;
  float lyg=floor((vWp.y-y)*2.+.317); vec2 zon=floor(vWp.xz/8.4+.37);
  float r=hC(vec3(kam,lyg,floor(dot(N.xz,vec2(7.,13.))+.413))), rz=hC(vec3(zon,lyg*1.7));
  float D=4.6+3.4*r;
  float tz=D/d.z, ty=d.y>0.?(ph-y)/max(d.y,1e-4):y/max(-d.y,1e-4), tx=d.x>0.?(W-fx)/max(d.x,1e-4):fx/max(-d.x,1e-4);
  float t=min(tz,min(ty,tx)); vec3 p=vec3(fx,y,0.)+d*t; float tol=length(vWp-cameraPosition);
  bool on=rz>.17 && r>.07; float slop=exp(-p.z*.30);
  vec3 c; float lemp=0.;
  if(t==ty && d.y>0.){ c=vec3(.80); vec2 g=vec2(fract(p.x/2.1),fract(p.z/1.55)); lemp=step(.40,g.x)*step(g.x,.60)*step(.12,g.y)*step(g.y,.88); lemp=mix(lemp,.15,smoothstep(120.,320.,tol)); }
  else if(t==ty) c=mix(vec3(.34,.35,.36),vec3(.42,.34,.27),step(.6,r));
  else if(t==tz) c=mix(vec3(.66,.66,.64),mix(vec3(.55,.42,.30),vec3(.40,.52,.56),step(.5,rz)),step(.55,hA(kam*3.1+lyg)));
  else c=vec3(.60,.60,.59);
  // stalai ir žmonių siluetai 1,6 m gylyje
  float ts=1.6/d.z; if(ts<t){ vec3 q=vec3(fx,y,0.)+d*ts; float sg=floor(q.x/1.05); float ba=.74+.46*step(.55,hB(vec2(sg,lyg)))*step(.18,abs(fract(q.x/1.05)-.5)*-1.+.5); if(q.y<ba) { c=mix(vec3(.20,.21,.23),vec3(.34,.31,.28),hB(vec2(sg,lyg+3.))); p=q; lemp=0.; slop=.75; } }
  vec3 dien=c*(.11+.50*slop)+vec3(.62)*lemp*float(on)*.7;
  vec3 kr=mix(vec3(1.,.74,.44),vec3(1.,.86,.68),step(.62,rz)); kr*=sil.r>0.?1.:0.;
  vec3 vakr=on? kr*(c*(.62+.5*smoothstep(0.,2.6,p.y))+lemp*2.4)*(1.35+.75*r) : c*.05*vec3(.8,.85,1.1);
  // užtraukta roletinė užuolaida daliai langų
  float zl=hC(vec3(floor(s/1.5),lyg,3.)); if(zl>.80){ float iki=.35+.6*hA(zl*91.); if(1.-l.uv.y<iki){ dien=mix(dien,vec3(.46,.46,.44),.75); vakr=mix(vakr,vakr*.4+(on?sil*.30:vec3(.0)),.7);} }
  return mix(dien,vakr,vak); }`;

const STIKLO_PAB = (rusis, f0, arti) => /* glsl */`
{ vec3 V=normalize(vWp-cameraPosition), N0=normalize(vWn); if(dot(N0,V)>0.) N0=-N0;
  float vak=uVakaras; Lakstas l=lakstas();
  vec2 kr=(vec2(hA(l.sekla*91.7),hA(l.sekla*57.3))-.5)*.011; // stiklo lakšto netobulumas
  vec3 N=N0; N=normalize(N0+vec3(kr.x*N0.z,kr.y,-kr.x*N0.x));
  float cosI=clamp(-dot(N,V),0.,1.), F=${f0.toFixed(3)}+(1.-${f0.toFixed(3)})*pow(1.-cosI,5.);
  vec3 R=reflect(V,N); vec3 at=dangus(R,vak,true); float tol=length(vWp-cameraPosition);
  // žiūrint iš viršaus stiklas atspindi žemę; dalį dangaus prideda oro šviesa ir lakštų bangavimas – kitaip bokštai atrodo juodi
  if(R.y<0.) at=mix(at,dangus(normalize(vec3(R.x,.18-R.y*.6,R.z)),vak,false),.55*(1.-vak));
  vec3 sau=reflectedLight.directSpecular;
  vec3 c; float a;
${rusis === 'langas' ? `
  if(l.isore){ vec3 T=normalize(vec3(N0.z,0.,-N0.x)); vec3 sil=max(emissive/max(vak,1e-3),vec3(0.)); if(vak<.001) sil=vec3(1.);
    F=min(1.,F+.24*smoothstep(35.,160.,tol)*(1.-vak)); vec3 k=kambarys(l,V,N0,T,vak,sil)*mix(diffuse,vec3(.86,.85,.82),vak*.8); c=k*(1.-F)+at*F; float ga=smoothstep(22.,75.,tol); a=mix(${arti.toFixed(2)},1.,ga); a=mix(a,1.,F); c=mix(at*F/max(a,.05)+k*.55*(1.-F),c,ga); }
  else { a=.05+.5*(F-${f0.toFixed(3)}); c=mix(diffuse*.25,at,.5)*(1.-.6*vak); }` : rusis === 'skaidrus' ? `
  at=mix(dangus(R,vak,false),mix(vec3(.55,.60,.63),vec3(.05,.05,.06),vak),smoothstep(.02,-.05,R.y)); // iš arti miesto atspindys skaidriame stikle virsta kubeliais
  a=clamp(${arti.toFixed(2)}+F,0.,1.); c=at*F/a+diffuse*.10*(1.-.8*vak)*(${arti.toFixed(2)}/a);` : rusis === 'vanduo' ? `
  vec2 w=vWp.xz; float t1=nB(w*1.7), t2=nB(w*3.9+4.); N=normalize(vec3((t1-.5)*.10+(t2-.5)*.05,1.,(nB(w*1.9+9.)-.5)*.10)); cosI=clamp(-dot(N,V),0.,1.); F=.03+.97*pow(1.-cosI,5.); R=reflect(V,N); R.y=abs(R.y); at=dangus(R,vak,true); c=diffuse*(1.-F)*mix(.55,.06,vak)+at*F; a=1.;` : `
  c=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse*.9; c=c*(1.-F)+at*F; a=1.;`}
  outgoingLight=c+sau; diffuseColor.a=clamp(a+max(sau.r,0.)*.6,0.,1.); }
#include <opaque_fragment>`;

const STIKLAI = new Set(['langas', 'skaidrus', 'emalis', 'vanduo']);

/** Grąžina papildomus Material parametrus, kuriuos registras perduoda MeshPhysicalMaterial. */
export function seiderioParametrai(d, vakaras) {
  const r = d.rastas; if (!r) return {};
  const isStiklas = STIKLAI.has(r), kodas = RASTAI[r];
  return {
    customProgramCacheKey: () => 'pr-' + r + (isStiklas ? `-${d.f0}-${d.artiAlfa}` : ''),
    onBeforeCompile(sh) {
      sh.uniforms.uVakaras = vakaras;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VIRS_DEKL).replace('#include <project_vertex>', VIRS);
      let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + 'uniform float uVakaras;\n' + FRAG_DEKL);
      if (r === 'langas') f = f.replace('void main() {', LANGAS + '\nvoid main() {');
      if (kodas) {
        f = f.replace('#include <color_fragment>', `#include <color_fragment>
          float rAukstis=0., rSi=0., rEm=0., rSv=0.; { vec3 NN=normalize(vWn); bool vert=abs(NN.y)<.7; vec2 q=vert?vec2(dot(vWp,normalize(vec3(NN.z,1e-5,-NN.x))),vWp.y):vWp.xz;
          vec3 sp=vec3(1.); float si=0., au=0.; ${kodas} diffuseColor.rgb*=sp; rAukstis=au; rSi=si; }`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+rSi,.04,1.);')
          .replace('#include <normal_fragment_maps>', RELJEFAS);
        f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=rEm*vec3(1.,.93,.82)+rSv*uVakaras*diffuseColor.rgb*vec3(1.,.87,.70);');
        f = f.replace('#include <opaque_fragment>', RUKAS + '\n#include <opaque_fragment>');
        if (r === 'kaimynas') f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=dega;');
      }
      if (r === 'ekranas') f = f.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 u=vUvS; vec3 a=mix(vec3(.03,.10,.17),vec3(.06,.34,.44),u.y); float b=0.; // rami duomenų grafika
          float st=floor(u.x*18.); b+=step(.10,fract(u.x*18.))*step(fract(u.x*18.),.72)*step(u.y,.12+.34*hA(st+floor(vSt.z*50.)))*step(.08,u.y)*.55;
          float k=.66+.11*sin(u.x*9.+vSt.z*20.)+.05*sin(u.x*23.); b+=smoothstep(.012+fwidth(u.y),0.,abs(u.y-k))*.95; b+=.10*step(.965,fract(u.x*6.))+.10*step(.965,fract(u.y*5.));
          b+=smoothstep(.055,.05,abs(length((u-vec2(.86,.80))*vec2(1.7,1.))-.09)*2.)*.5;
          vec3 sc=a+b*vec3(.55,.92,1.); totalEmissiveRadiance=sc*(.75+.6*max(emissive.g,0.)); diffuseColor.rgb=vec3(.02); }`);
      if (r === 'sviesa') f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance=max(totalEmissiveRadiance,diffuse*.55)*mix(1.,clamp(length(vWp-cameraPosition)/50.,1.,4.),uVakaras);');
      if (isStiklas) f = f.replace('#include <opaque_fragment>', STIKLO_PAB(r, d.f0 ?? 0.04, d.artiAlfa ?? 1));
      sh.fragmentShader = f;
    },
  };
}
