// Procedūriniai raštai GLSL – be tekstūrų failų, pasaulio metrais, todėl plytos ir plokštės
// visur tikro dydžio nepriklausomai nuo dalies mastelio.
export const BENDRAS = /* glsl */`
float hA(float n){ return fract(sin(n)*43758.5453); }
float hB(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float hC(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
float nB(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hB(i),hB(i+vec2(1,0)),f.x),mix(hB(i+vec2(0,1)),hB(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*nB(p); p=p*2.03+17.1; a*=.5; } return s; }
// linijos stipris su glotninimu pagal pikselio dydį: toli išnyksta, o ne mirga
float tarpas(float x, float zingsnis, float plotis){ float fw=max(fwidth(x),1e-5); float d=abs(fract(x/zingsnis+.5)-.5)*zingsnis;
  return (1.-smoothstep(plotis*.5-fw*.5,plotis*.5+fw,d))*min(1.,plotis*1.6/fw); }
vec3 dangus(vec3 d, float vak, bool sod){
  float y=max(d.y,0.);
  vec3 dien=mix(vec3(.70,.80,.89),vec3(.16,.35,.68),pow(y,.52));
  vec3 vakr=mix(vec3(1.02,.50,.25),vec3(.56,.36,.42),smoothstep(0.,.13,y)); vakr=mix(vakr,vec3(.17,.23,.45),smoothstep(.07,.36,y)); vakr=mix(vakr,vec3(.035,.07,.19),smoothstep(.28,.9,y))*.62; // mėlynoji valanda: persikinis horizontas, mėlynas viršus
  vec2 q=d.xz/(d.y+.18); float db=smoothstep(.50,.80,fbm(q*1.25+3.7)+.16*nB(q*5.))*smoothstep(.02,.2,d.y);
  dien=mix(dien,vec3(.95,.96,.97),db*.78); vakr=mix(vakr,vec3(.46,.25,.26),db*.38*(1.-smoothstep(.05,.6,y)));
  vec3 c=mix(dien,vakr,vak);
  if(sod){ // miesto ir žemės atspindys
    float az=atan(d.z,d.x)*9.; float a=floor(az); float ht=.05+.17*hA(a+3.)*hA(a*1.7+9.);
    float e=fwidth(d.y)+.004; float m=1.-smoothstep(ht-e,ht+e,d.y);
    vec3 nam=mix(vec3(.42,.46,.50)+.14*hA(a*5.1),vec3(.055,.06,.085)+vec3(.20,.13,.07)*step(.72,hB(floor(vec2(az*17.,d.y*210.))))*(1.-smoothstep(.2,.8,fwidth(d.y*210.))),vak);
    c=mix(c,nam,m*.85);
    vec3 zem=mix(vec3(.55,.60,.63)+.10*fbm(d.xz/max(-d.y,.08)*2.),vec3(.05,.05,.06),vak); c=mix(c,zem,smoothstep(.02,-.05,d.y));
  }
  return c; }
`;

// Kiekvienas raštas: keičia `sp` (spalvos daugiklis), `si` (šiurkštumo priedas), `au` (reljefas metrais).
// q – paviršiaus koordinatės m (vertikaliam: išilgai, aukštyn; horizontaliam: x, z), vert – ar vertikalus.
/** Oro perspektyva: tolimi paviršiai šviesėja į horizontą. */
export const RUKAS = `outgoingLight=mix(outgoingLight,mix(vec3(.72,.80,.86),vec3(.20,.15,.185),uVakaras),1.-exp(-max(length(vWp-cameraPosition)-260.,0.)/1100.));`;

export const RASTAI = {
  betonas: `float n=fbm(q*.55)*.6+fbm(q*vec2(3.1,2.4))*.4; sp*=.94+.12*n; si+=.08*(n-.5); sp*=1.-.04*smoothstep(.62,.8,nB(q*vec2(1.3,.9)+7.)); au=.002*nB(q*34.);`,
  plokste: `sp*=.975+.05*hB(floor(q/vec2(1.5,3.)))+.02*(fbm(q*.4)-.5);`,
  // iš toli, kai banga nebetelpa į 2–3 taškus, raštas ištirpsta į vidurkį – kitaip stogas marguoja apskritimais
  briaunos: `float bfw=fwidth(q.y)/.30, bg=1.-smoothstep(.12,.38,bfw); float b=abs(fract(q.y/.30)-.5); float g=mix(.15,smoothstep(.40-bfw,.46+bfw,b),bg); sp*=1.-.20*g; au=-.010*g*bg; sp*=.985+.03*fbm(q*.3);`,
  tinklas: `vec2 e=q/vec2(.16,.075); e.x+=.5*mod(floor(e.y),2.); vec2 f=abs(fract(e)-.5); float k=f.x+f.y; float fw=fwidth(e.y); if(fw<.55 && k<.33) discard;`,
  keramika: `float eil=floor(q.y/.30); float st=q.x/1.2+.5*mod(eil,2.); sp*=.88+.22*hB(vec2(eil,floor(st))); float t=max(tarpas(q.y,.30,.012),tarpas(q.x+.6*mod(eil,2.),1.2,.008)); sp*=1.-.6*t; au=-.006*t; sp*=.95+.1*fbm(q*vec2(9.,2.));`,
  plytos: `float eil=floor(q.y/.077); float st=q.x/.25+.5*mod(eil,2.); float v=hB(vec2(eil,floor(st))); float ar=1.-smoothstep(.02,.12,fwidth(q.y)); sp*=mix(1.,.70+.48*v,ar)*(.92+.16*fbm(q*.6)); float t=max(tarpas(q.y,.077,.011),tarpas(q.x+.125*mod(eil,2.),.25,.011)); sp=mix(sp,vec3(1.18,1.22,1.25),t*.55); au=-.005*t+.001*v;`,
  lubos: `sp*=.985+.03*fbm(q*.3); rSv=.30; if(NN.y<-.7){ rSv=.42; sp*=vec3(1.10,1.16,1.27); vec2 lz=q/vec2(2.4); vec2 lc=(fract(lz)-.5)*2.4; float lr=length(lc), lw=fwidth(q.x)+.004; rEm=(1.-smoothstep(.075-lw,.075+lw,lr))*min(1.,.02/lw)*(.8+1.6*uVakaras)+.20*uVakaras*exp(-lr*.9); sp*=1.-.10*max(tarpas(q.x+1.2,2.4,.02),tarpas(q.y+1.2,2.4,.02)); }`,
  // ąžuolo lamelės: 6 cm lentelė, 3 cm šešėlinis tarpas
  lameles: `float lx=q.x/.09, lf=fract(lx), ln=floor(lx); float lw2=fwidth(lx); float tp=smoothstep(.66-lw2,.66+lw2,lf); tp=mix(tp,.34,smoothstep(.18,.60,lw2)); float gy=fbm(vec2(q.x*38.+hA(ln)*20.,q.y*1.1+hA(ln)*9.)); sp*=(.84+.22*hA(ln)+.30*(gy-.4)); sp*=1.-.80*tp; au=-.02*tp*(1.-smoothstep(.10,.32,lw2)); rSv=.42;`,
  apsviesta: `rSv=.55;`,
  baltas: `sp*=.99+.02*fbm(q*.4); rSv=.26;`,
  tinkas: `rSv=.34; sp*=.95+.09*fbm(q*.35); au=.0016*nB(q*48.); sp*=.985+.03*nB(q*20.);`,
  akmuo: `vec2 d=vec2(1.2,.6); float eil=floor(q.y/d.y); sp*=.90+.17*hB(vec2(eil,floor(q.x/d.x+.5*mod(eil,2.)))); sp*=.9+.2*fbm(q*vec2(2.,9.)); float t=max(tarpas(q.y,d.y,.008),tarpas(q.x+.6*mod(eil,2.),d.x,.008)); sp*=1.-.45*t; au=-.004*t;`,
  medis: `rSv=.16; vec2 g=(vert?q:q.yx); float len=floor(g.x/.14); float to=hA(len*1.7+floor(g.y/3.6+hA(len))*4.3); float gy=fbm(vec2(g.x*42.+to*20.,g.y*1.3+to*9.)); sp*=.74+.30*to+.34*(gy-.4); au=.001*gy; si+=.1*(gy-.5);`,
  zieve: `float g=fbm(vec2((vWp.x+vWp.z)*9.,vWp.y*2.2))+.5*nB(vec2((vWp.x-vWp.z)*21.,vWp.y*5.)); sp*=.62+.5*g; au=.006*g;`,
  // uv.x ≥ 2 – šakelės rombas: iškerpami ~9 lapeliai; toli (smulkūs pikseliai) rombas lieka pilnas, kad laja nemirgėtų
  lapija: `float lsv=hB(floor(vUvS*7.)); if(vUvS.x>1.5){ vec2 u=vec2(vUvS.x-2.,vUvS.y)*3.; float fw=length(fwidth(u)); vec2 c=floor(u), f2=fract(u)-.5; float s=hB(c+floor(vWp.xz*.7)); lsv=s;
      float a=s*6.283; f2=mat2(cos(a),-sin(a),sin(a),cos(a))*f2; float w=.27*(1.-pow(abs(f2.x)*1.72,2.)); float ats=smoothstep(.16,.5,fw); if(abs(f2.y)>w+ats && ats<.98) discard;
      sp*=1.-.22*smoothstep(.035,.0,abs(f2.y))*(1.-ats); }
    sp*=.66+.40*lsv+.34*nB(vWp.xz*1.7+vWp.y*1.3)+.14*nB(vWp.xz*.23); sp.r*=.92+.2*lsv;`,
  figura: `rSv=.22; sp=pow(vec3(floor(vUvS.x)/255.,clamp((fract(vUvS.x)-.01)/.98,0.,1.),vUvS.y),vec3(2.2));`,
  zole: `float n=fbm(q*.22), k=nB(q*9.); sp*=.70+.38*n+.24*k; sp.r*=.86+.36*nB(q*.12+5.); au=.012*nB(q*22.)*(1.-smoothstep(.02,.1,fwidth(q.x)));`,
  terrazzo: `rSv=.34; vec2 c=floor(q*46.); float v=hB(c); float ar=1.-smoothstep(.008,.03,fwidth(q.x)); sp*=mix(1.,mix(.90,1.04,v),ar*step(.45,hB(c+3.))); float t=max(tarpas(q.x,2.4,.006),tarpas(q.y,2.4,.006)); sp*=1.-.3*t;`,
  plyteles: `float t=max(tarpas(q.x,1.2,.005),tarpas(q.y,1.2,.005)); sp*=1.-.28*t; sp*=.985+.03*hB(floor(q/1.2+.5));`,
  kilimas: `rSv=.40; sp*=.90+.12*hB(floor(q/.5))+.10*nB(q*60.);`,
  asfaltas: `sp*=.84+.20*fbm(q*.35)+.14*nB(q*38.); si-=.06*fbm(q*.2); au=.0015*nB(q*60.);`,
  trinkeles: `float eil=floor(q.y/.2); float v=hB(vec2(eil,floor(q.x/.4+.5*mod(eil,2.)))); float ar=1.-smoothstep(.05,.25,fwidth(q.y)); sp*=mix(1.,.84+.26*v,ar)*(.94+.12*fbm(q*.4)); float t=max(tarpas(q.y,.2,.010),tarpas(q.x+.2*mod(eil,2.),.4,.010)); sp*=1.-.4*t; au=-.004*t;`,
  'lauko-plokstes': `vec2 d=vec2(1.2,.6); float eil=floor(q.y/d.y); sp*=.90+.15*hB(vec2(eil,floor(q.x/d.x+.5*mod(eil,2.)))); sp*=.94+.12*fbm(q*1.1); float t=max(tarpas(q.y,d.y,.010),tarpas(q.x+.6*mod(eil,2.),d.x,.010)); sp*=1.-.38*t; au=-.003*t;`,
  // miesto namai: penki fasadų tipai pagal namo sėklą (langeliai, juostos, stiklas, piliastrai, plyta), pirmame aukšte vitrinos, stogai – žalias, žvyro ar bituminis
  kaimynas: `float kst=vSt.z; if(vert){ vec2 km=kst<.30?vec2(3.2,3.4):kst<.50?vec2(6.4,3.5):kst<.68?vec2(1.6,3.7):kst<.84?vec2(2.3,3.3):vec2(2.9,3.6); vec4 kr4=kst<.30?vec4(.20,.80,.28,.80):kst<.50?vec4(.03,.97,.34,.82):kst<.68?vec4(.06,.94,.13,.97):kst<.84?vec4(.29,.71,.10,.95):vec4(.27,.69,.24,.78);
    km.x*=.9+.3*fract(kst*37.); if(q.y<4.2 && kst>.22){ km=vec2(4.4,4.2); kr4=vec4(.05,.95,.07,.84); }
    vec2 c=q/km; vec2 f=fract(c), e=fwidth(c)*.7+.01; float l=smoothstep(kr4.x-e.x,kr4.x+e.x,f.x)*(1.-smoothstep(kr4.y-e.x,kr4.y+e.x,f.x))*smoothstep(kr4.z-e.y,kr4.z+e.y,f.y)*(1.-smoothstep(kr4.w-e.y,kr4.w+e.y,f.y)); bool kgl=kst>=.50&&kst<.68;
    vec2 kc=floor(kgl?c/vec2(3.,1.):c); vec3 lan=(kgl?mix(vec3(.38,.48,.56),vec3(.52,.64,.76),smoothstep(4.,60.,q.y)):vec3(.33,.40,.46))*(.85+.35*hB(kc+2.)); sp=mix(sp,lan,l*(kgl?.88:.74)); si-=.35*l; dega=l*step(kgl?.52:.60,hB(kc+vec2(floor(kst*97.),11.)))*(.45+.7*hB(kc*1.3)); }
    else { dega=0.; if(NN.y>.97) sp*=(kst<.34?vec3(.84,.84,.82):kst<.60?vec3(.50,.62,.36):vec3(.56,.57,.60))*(.9+.2*fbm(q*.25)); }`,
};
