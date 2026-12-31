/* Io: chi c'è laggiù? Un volto che imita chi guarda, in ritardo; le sue copie, le sue maschere,
   un volto che a ogni pressione perde qualcosa finché resta un punto, e infine la figura fatta con lo sguardo di chi ha visitato. */
import { caricaVolto, V_VOLTO, F_VOLTO, RUMORE } from './io/volto.js';
import { pelle, fili } from './io/corpo.js';

const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { v = lim((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const mix = (a, b, k) => a + (b - a) * k;
const PASSO = 34, LIBERE = 5, MASCHERE = 10, COPIE = LIBERE + MASCHERE;
/* il volto che si toglie: pelle, contorno, tutto tranne gli occhi, un occhio, l'altro. Se nessuno preme, dopo un po' succede da sé */
const PEZZI = 5, ATTESA_S = 6, RIPOSO_S = 0.55, SALUTO_S = 6.5;
const ANCA = [0, -82, -12], PETTO = [0, -38, 0];
const PERNO = [0, -15.5, -11];   // base del collo: sulla figura intera la testa gira attorno a qui, non attorno agli occhi

export default {
  durata: 64,
  async crea({ THREE, motore, stato }) {
    const V = await caricaVolto(THREE), scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.5, 1500);
    scena.background = new THREE.Color(0, 0, 0);
    const v2 = (x = 0, y = 0) => new THREE.Vector2(x, y), v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
    const U = { ...V.trame, uT: { value: 0 }, uCiglia: { value: 0 }, uSg: { value: v3(0, 0, 1) }, uChiave: { value: v3(-0.8, 0.45, 0.4) }, uLuce: { value: 1 }, uPx: { value: 1 }, uSparsi: { value: 0 }, uAcqua: { value: -15.5 }, uVia: { value: 0 }, uOcchi: { value: v2(1, 1) }, uVel: { value: 0 }, uRap: { value: 1 } };
    const mat = (v, f, u = {}, o = {}) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { ...U, ...u }, ...o });
    const LUCI = `
      uniform vec3 uChiave; uniform float uLuce;
      vec3 pelleLuce(vec3 n,vec3 v,float ao,vec4 m){
        vec3 L=normalize(uChiave); float d=dot(n,L), k=smoothstep(-.12,1.,d); k*=k*.55+.45;
        float f=pow(1.-max(dot(n,v),0.),2.5);
        vec3 base=mix(vec3(.95,.80,.72),vec3(.95,.34,.30),m.g*.75); base*=1.-m.b*.85; base=mix(base,vec3(.16,.13,.16),m.r*.85);
        vec3 c=base*(vec3(1.30,.62,.34)*k*.92+vec3(.03,.055,.15)*(.4+.6*n.y));
        c+=base*vec3(.08,.24,1.15)*smoothstep(.05,1.,dot(n,normalize(vec3(.95,.12,-.15))))*1.15;
        c+=vec3(.45,.16,.75)*f*.28*(1.-m.r*.8)*(.4+.6*max(0.,n.x));
        float s=pow(max(dot(n,normalize(L+v)),0.),26.); c+=vec3(1.,.8,.65)*s*(.16+.22*m.g)*(1.-m.r)*step(0.,d);
        return c*(.12+.88*ao*ao)*uLuce; }`;

    /* ---- 1. il volto e l'acqua ---- */
    const mesh = (rif) => mat(`${V_VOLTO} varying vec2 vS; varying vec3 vP,vN,vV; varying float vW,vAo; uniform float uCiglia,uT;
      void main(){ vS=position.xy; float w; vec3 p=puntoVolto(vS,uCiglia,w); vW=w; vP=p; vAo=texture2D(tR,tm(vS)).z; vec4 q=modelMatrix*vec4(storto(p),1.);
        ${rif ? 'q.x+=sin(q.y*.9+uT*1.6)*.22*(1.+(-15.5-q.y)*.07);' : ''}
        vV=cameraPosition-q.xyz; vN=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
      `${RUMORE}${F_VOLTO}${LUCI} varying vec2 vS; varying vec3 vP,vN,vV; varying float vW,vAo; uniform vec3 uSg; uniform mat4 modelMatrix; uniform float uForza,uSparsi,uCiglia,uT,uAcqua,uVia; uniform vec2 uOcchi;
      void main(){ float q=${rif ? '-1.' : '1.'}; if((vN.y-uAcqua)*q<0.||vP.y<-16.5) discard; vec4 m=texture2D(tM,tm(vS)); float gra=ru3(vP*.55+3.);
        if(uVia>0.&&m.a>.6){ if(ru3(vP*3.+9.)>=(vP.x<0.?uOcchi.x:uOcchi.y)*1.05) discard; } else if(gra<max(uSparsi,uVia)*1.15) discard;
        vec3 n=normalize(mat3(modelMatrix)*normaleVolto(vS,vW)), v=normalize(vV); vec3 c; float oc=m.a*(1.-vW), bu=smoothstep(.55,.8,m.a)*smoothstep(.6,.4,vW);
        m.b=max(m.b,oc*1.4*step(m.a,.75));
        float ex=abs(vP.x)-3.2; if(uCiglia>.4) m.b=max(m.b,smoothstep(.07,.02,abs(vP.y+.52-.2*ex*ex-.05*ex))*step(abs(ex),1.6)*step(-6.,vP.z)*(uCiglia-.4)*1.6);
        ${rif ? 'n.y=-n.y; v.y=-v.y;' : ''} c=pelleLuce(n,v,vAo,m)*uForza;
        if(bu>.01){ vec3 cp=c; vec4 o=occhio(vP,uSg,vec3(.05,.17,.27),.23); vec3 qn=normalize(mat3(modelMatrix)*(vP-vec3(vP.x<0.?-3.2:3.2,0.,-1.76))); vec3 r=reflect(-v,qn);
          float k=smoothstep(-.3,1.,dot(qn,normalize(uChiave+vec3(0.,0.,.6)))); c=o.rgb*(vec3(1.2,.85,.7)*k*.62+vec3(.05,.08,.17))*uLuce; c+=vec3(1.,.92,.85)*4.5*smoothstep(.965,.985,dot(r,normalize(vec3(-.42,.45,.8))))*uLuce; c+=vec3(.2,.4,1.)*1.2*smoothstep(.95,.985,dot(r,normalize(vec3(.6,.1,.8))))*uLuce; c=mix(cp,c,bu); }
        ${rif ? 'c*=1.1*exp((vN.y+15.5)*.045);' : ''}
        float giu=smoothstep(uAcqua,uAcqua+3.5,vN.y); ${rif ? '' : 'c*=.25+.75*giu;'} gl_FragColor=vec4(c,1.); }`,
      { uForza: U.uForza ??= { value: 0.5 } }, { side: THREE.DoubleSide });
    const punti = (rif) => mat(`${V_VOLTO}${RUMORE}${LUCI} attribute vec2 caso; uniform float uCiglia,uPx,uT,uSparsi,uVel,uAcqua; varying vec3 vC; varying float vA;
      void main(){ vec2 s=position.xy; float h=position.z; vec2 mm=tm(s); vec4 m=texture2D(tM,mm); float ch=m.r*step(.22,h),cio=0.; if(ch>.5){ vec2 id=floor(s*vec2(42.,58.)); cio=ca1(dot(id,vec2(12.7,78.3))); s=(id+vec2(ca1(cio*91.),ca1(cio*53.)))/vec2(42.,58.); mm=tm(s); m=texture2D(tM,mm); ch=step(.5,m.r); } else ch=0.; float w; vec3 p=puntoVolto(s,uCiglia,w); float ao=texture2D(tR,mm).z; vec3 n=normaleVolto(s,w); p=storto(p);
        p+=n*(.03+.10*caso.x*caso.x);
        /* i capelli si sciolgono come sott'acqua */
        float lu=ch*caso.x*(5.+9.*cio*cio); vec3 cen=p*.16; float kk=caso.x*(.6+.5*cio); vec3 fl=vec3(sin(cen.y*2.+uT*.45+cen.z+kk*2.6)*.8,.45+.35*sin(cen.x*3.+uT*.33+kk*2.),-.75+.4*cos(cen.x*2.-uT*.4+kk*2.4)); p+=n*lu*(1.-.55*kk)*.75+fl*lu*kk;
        /* la pelle respira, qualche grano si stacca e torna */
        float st=smoothstep(.93,1.,ru3(p*.22+vec3(0.,-uT*.22,h*2.)))*step(.72,caso.y); p+=(n*3.+fl*2.)*st*caso.x*1.5;
        if(uSparsi>0.){ float e=clamp(uSparsi*2.2-h*.9-(p.y+6.)*.02,0.,1.4); vec3 g=vec3(ru3(p*.3+7.),ru3(p*.3+17.),ru3(p*.3+29.))-.5; p+=(g*46.+n*(14.+22.*caso.x)+vec3(sign(p.x)*8.,0.,0.))*e*e; }
        vec4 q=modelMatrix*vec4(p,1.); ${rif ? 'q.x+=sin(q.y*.9+uT*1.6)*.22*(1.+(-15.5-q.y)*.07);' : ''}
        vec3 N=normalize(mat3(modelMatrix)*n), v=normalize(cameraPosition-q.xyz); vec4 mv=viewMatrix*q; gl_Position=projectionMatrix*mv;
        m.b=max(m.b,m.a*1.2*step(m.a,.75)*(1.-w)); ${rif ? 'N.y=-N.y; v.y=-v.y;' : ''} vec3 c=pelleLuce(N,v,ao,m)*(.95+1.5*h*h*h); c=mix(c,(mix(vec3(1.25,.50,.22),vec3(.12,.30,1.35),smoothstep(-5.,5.,p.x+(cio-.5)*5.))*.9)*(.25+cio)*(1.-caso.x*.75),ch);
        c*=.8+.5*sin(uT*1.3+h*60.); c*=1.+2.2*smoothstep(.93,1.,sin(p.y*.32-uT*.7+n.x*1.5)); if(m.a>.75) c*=1.-(1.-w);
        float dentro=${rif ? 'step(q.y,uAcqua)*exp((q.y+15.5)*.045)' : 'smoothstep(uAcqua-.1,uAcqua+2.5,q.y)'}; vC=c*dentro; vA=step(-16.5,p.y)*dentro*step(.02,dot(N,v)+st+lu+uSparsi*3.);
        gl_PointSize=clamp(uPx*(.058+.075*caso.y*caso.y+.05*st-.02*ch)/-mv.z,1.,9.)*vA; if(vA<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
      `varying vec3 vC; varying float vA; void main(){ vec2 c=gl_PointCoord-.5; float r=dot(c,c); if(r>.25) discard; gl_FragColor=vec4(vC*(1.-r*2.5),1.); }`,
      {}, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.MaxEquation, depthWrite: false });
    const gMesh = V.griglia(200, 220), gPunti = V.punti(stato.telefono ? 60000 : 100000), gPuntiR = gPunti.clone(); gPuntiR.setDrawRange(0, stato.telefono ? 9000 : 18000);
    const testa = new THREE.Group(), testaR = new THREE.Group(), mTesta = new THREE.Mesh(gMesh, mesh(false)), pTesta = new THREE.Points(gPunti, punti(false));
    testa.add(mTesta, pTesta); testaR.add(new THREE.Mesh(V.griglia(90, 100), mesh(true)), new THREE.Points(gPuntiR, punti(true)));
    const specchio = new THREE.Group(); specchio.add(testaR); specchio.scale.y = -1; specchio.position.y = -31;
    const acqua = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat(`varying vec3 vP; void main(){ vec4 q=modelMatrix*vec4(position,1.); vP=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
      `${RUMORE} varying vec3 vP; uniform float uT,uOnde,uLuce; uniform vec2 uCentro; void main(){ vec2 q=vP.xz-uCentro; float r=length(q*vec2(1.,.9)); vec3 v=normalize(cameraPosition-vP);
        float o=sin(r*1.15-uT*2.4)*exp(-r*.035)*uOnde+.5*(ru3(vec3(vP.xz*.16,uT*.25))-.5); float pend=cos(r*1.15-uT*2.4)*exp(-r*.035)*uOnde;
        float fr=pow(1.-max(v.y,0.),5.); vec3 c=vec3(.012,.02,.05)*fr*exp(-r*.006); float an=q.x/max(r,.1);
        c+=(vec3(1.2,.5,.25)*smoothstep(.0,-1.,an)+vec3(.12,.3,1.2)*smoothstep(0.,1.,an))*pow(max(pend,0.),4.)*1.8*uLuce;
        c+=vec3(.5,.6,1.)*smoothstep(.32,.5,o*o)*.12*exp(-r*.02); gl_FragColor=vec4(c,.3+.3*fr); }`, { uOnde: { value: 1 }, uCentro: { value: v2(0, -9) } }, { transparent: true, depthWrite: false }));
    acqua.rotation.x = -Math.PI / 2; acqua.position.y = -15.5; acqua.renderOrder = 2; pTesta.renderOrder = 3;
    const uno = new THREE.Group(); uno.add(testa, specchio, acqua); scena.add(uno);

    /* ---- 2. il corridoio degli specchi e le maschere ---- */
    const gCopie = V.griglia(110, 120); { const a = gCopie.attributes.position.array, ix = gCopie.index.array, nx = 111, extra = [], mappa = new Map();   // due metà staccate lungo il profilo
      for (let i = 0; i < a.length; i += 3) a[i + 2] = Math.sign(Math.round((a[i]) * 1e6)) || 1;
      const base = a.length / 3; for (let k = 0; k < ix.length; k += 3) { const t = [ix[k], ix[k + 1], ix[k + 2]]; if (t.some((i) => a[i * 3] < -1e-6)) for (let j = 0; j < 3; j++) { const i = t[j]; if (i % nx === 55) { if (!mappa.has(i)) { mappa.set(i, base + extra.length / 3); extra.push(0, a[i * 3 + 1], -1); } ix[k + j] = mappa.get(i); } } }
      const b = new Float32Array(a.length + extra.length); b.set(a); b.set(extra, a.length); gCopie.setAttribute('position', new THREE.BufferAttribute(b, 3)); }
    const uCopie = { uSgC: { value: Array.from({ length: COPIE }, () => v2()) }, uCad: { value: new Float32Array(COPIE) }, uTaglio: { value: new Float32Array(COPIE) }, uTinta: { value: Array.from({ length: COPIE }, () => v3()) }, uTinta2: { value: Array.from({ length: COPIE }, () => v3()) }, uVar: { value: Array.from({ length: COPIE }, () => new THREE.Vector4()) }, uVede: { value: new Float32Array(COPIE) } };
    const copie = new THREE.InstancedMesh(gCopie, mat(`${V_VOLTO} attribute float numero; uniform vec2 uSgC[${COPIE}]; uniform float uCad[${COPIE}],uTaglio[${COPIE}],uVede[${COPIE}]; uniform vec3 uTinta[${COPIE}],uTinta2[${COPIE}]; uniform vec4 uVar[${COPIE}]; uniform float uCiglia,uT;
      varying vec2 vS; varying vec3 vP,vV,vN,vT1,vT2,vG; varying float vW,vAo,vCad,vTa,vVe; varying mat3 vR;
      mat3 ruota(vec2 g){ float a=g.x,b=g.y; return mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b)); }
      void main(){ int i=int(numero+.5); vS=position.xy; float w; vec3 p=puntoVolto(vS,uCiglia,w); vW=w; vP=p; vAo=texture2D(tR,tm(vS)).z; vCad=uCad[i]; vTa=uTaglio[i]; vVe=uVede[i]; vT1=uTinta[i]; vT2=uTinta2[i];
        vec2 g=uSgC[i]; mat3 R=ruota(vec2(g.x*.5,-g.y*.35)); vec3 dg=vec3(sin(g.x*.35)*cos(g.y*.3),sin(g.y*.3),cos(g.x*.35)*cos(g.y*.3)); vG=dg;
        p=varia(storto(p),uVar[i]); float c=vCad, z=position.z; float a=z*c*1.5; mat3 K=mat3(cos(a),0.,-sin(a),0.,1.,0.,sin(a),0.,cos(a)); p=K*(p+vec3(0.,0.,6.))-vec3(0.,0.,6.); p=R*(p+vec3(0.,0.,8.))-vec3(0.,0.,8.);
        p+=vec3(z*(c*15.+c*c*10.),-c*c*46.,c*17.); vR=R*K; vec4 q=modelMatrix*instanceMatrix*vec4(p,1.); vV=cameraPosition-q.xyz; vN=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
      `${RUMORE}${F_VOLTO} varying vec2 vS; varying vec3 vP,vV,vN,vT1,vT2,vG; varying float vW,vAo,vCad,vTa,vVe; varying mat3 vR; uniform float uT,uCiglia;
      void main(){ if(vVe<.01) discard; float bordo=vP.z-mix(-40.,-5.6,vTa)+(ru3(vP*.7)-.5)*1.1*vTa; bordo=min(bordo,vP.y-mix(-60.,-12.2,vTa)); if(bordo<0.||vP.y<-19.) discard;
        vec4 m=texture2D(tM,tm(vS)); vec3 n=normalize(vR*normaleVolto(vS,vW)), v=normalize(vV); float faccia=gl_FrontFacing?1.:-1.; float D=length(vV); vec3 c;
        float k=smoothstep(-.15,1.,dot(n,normalize(vec3(-.75,.5,.45)))*faccia), k2=smoothstep(-.05,1.,dot(n,normalize(vec3(.9,-.1,.1)))*faccia), f=pow(1.-abs(dot(n,v)),3.);
        float osc=1.-m.b*.8; vec3 base=mix(vec3(1.),vT1*1.4,m.g*.8)*osc*(1.-m.r*.6*(1.-vTa));
        c=base*(vT1*k*k*1.7+vT2*k2*1.1+vT2*.05)+vT2*f*.5; c+=vec3(1.)*pow(max(dot(n*faccia,normalize(normalize(vec3(-.75,.5,.45))+v)),0.),40.)*.5;
        c*=.12+.88*vAo*vAo; if(faccia<0.) c=vT2*(.10+.9*k*k)*.8+vT1*f*.5;
        /* grana di particelle, solo da vicino */
        vec2 gc=vec2(vS.x*620.,vS.y*520.); vec2 ic=floor(gc); float h=ca1(dot(ic,vec2(12.99,78.23))); vec2 of=vec2(ca1(h*91.),ca1(h*57.))-.5; c*=mix(1.,.6+2.6*h*h*smoothstep(.42,.2,length(fract(gc)-.5-of*.5)),smoothstep(75.,25.,D)*.8);
        c*=1.+1.6*smoothstep(.94,1.,sin(vP.y*.5-uT*1.6));
        float bu=smoothstep(.55,.8,m.a)*smoothstep(.6,.4,vW); if(bu>.01&&faccia>0.&&vTa<.98){ vec4 o=occhio(vP,vG,vT2*.7+.08,.2); vec3 qn=normalize(vR*(vP-vec3(vP.x<0.?-3.2:3.2,0.,-1.76))); vec3 c2=o.rgb*(.35+.8*k)*mix(vec3(1.),vT1,.4)+3.5*smoothstep(.965,.985,dot(reflect(-v,qn),normalize(vec3(-.42,.45,.8)))); c=mix(c,c2,bu); }
        /* le maschere hanno gli occhi vuoti */
        if(m.a>.6&&vTa>.5&&vW<.5){ if(vCad>0.) discard; c=vec3(0.); }
        c+=(vT1*.8+vT2+.4)*1.6*exp(-bordo*3.2)*vTa; if(vCad>0.) c+=(vT1+.5)*2.5*smoothstep(.02,.0,abs(vS.x))*(1.-vCad);
        c*=vVe*smoothstep(560.,60.,D)*smoothstep(1.,14.,D); gl_FragColor=vec4(c,1.); }`, uCopie, { side: THREE.DoubleSide }), COPIE);
    copie.geometry.setAttribute('numero', new THREE.InstancedBufferAttribute(Float32Array.from({ length: COPIE }, (_, i) => i), 1));
    copie.frustumCulled = false;
    /* cornici di luce, una per specchio */
    const gCor = new THREE.BufferGeometry(); { const p = [], ix = [], n = 72; for (let i = 0; i <= n; i++) { const a = (i + 0.5) / n * 6.28318, c = Math.cos(a), s = Math.sin(a), e = 0.42, x = Math.sign(c) * Math.abs(c) ** e, y = Math.sign(s) * Math.abs(s) ** e; for (const k of [-1, 1]) p.push(x * (24 + k * 1.6), y * (31 + k * 1.6), k); if (i < n) { const j = i * 2; ix.push(j, j + 1, j + 2, j + 2, j + 1, j + 3); } } gCor.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gCor.setIndex(ix); gCor.setAttribute('numero', new THREE.InstancedBufferAttribute(Float32Array.from({ length: COPIE }, (_, i) => i), 1)); }
    const uCor = { uCorn: { value: 0 } };
    const cornici = new THREE.InstancedMesh(gCor, mat(`attribute float numero; uniform vec3 uTinta[${COPIE}],uTinta2[${COPIE}]; varying float vK,vD; varying vec3 vC; varying vec2 vQ; void main(){ int i=int(numero+.5); vK=position.z; vQ=position.xy; vC=mix(uTinta[i],uTinta2[i],.5+.5*sin(position.y*.06+position.x*.03)); vec4 mv=modelViewMatrix*instanceMatrix*vec4(position.xy,0.,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
      `varying float vK,vD; varying vec3 vC; varying vec2 vQ; uniform float uCorn,uT; void main(){ float g=exp(-vK*vK*28.)*2.6+exp(-vK*vK*4.)*.22; g*=.7+.5*sin(atan(vQ.y,vQ.x)*2.+uT*1.3-vD*.02); gl_FragColor=vec4((vC+.15)*g*uCorn*smoothstep(520.,60.,vD)*smoothstep(2.,20.,vD),1.); }`, { ...uCopie, ...uCor }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), COPIE);
    cornici.frustumCulled = false;
    const STELLE = `vec3 stelle(vec2 u,float t){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ float f=float(i); float z=fract(f*.25+t*.018); float sc=mix(26.,3.,z); vec2 q=u*sc+f*17.3; vec2 id=floor(q); float h=ca1(dot(id,vec2(127.1,311.7))+f); vec2 o=vec2(ca1(h*91.),ca1(h*47.))*.7+.15; float d=length(fract(q)-o); float s=step(.72,h)*smoothstep(.09,.0,d)*smoothstep(0.,.3,z)*smoothstep(1.,.75,z); c+=s*s*mix(vec3(1.,.65,.4),vec3(.5,.7,1.),ca1(h*13.))*2.4; } return c; }`;
    const uVuoto = { uV: { value: 0 } };
    const vuoto = new THREE.Mesh(gCopie, mat(`${V_VOLTO} varying vec4 vC; varying vec3 vV; varying float vY; varying vec2 vS; void main(){ float w; vec3 p=puntoVolto(position.xy,1.,w); vS=position.xy; vY=p.y; vec4 q=modelMatrix*vec4(storto(p),1.); vV=cameraPosition-q.xyz; vC=projectionMatrix*viewMatrix*q; gl_Position=vC; }`,
      `${RUMORE}${F_VOLTO}${STELLE} varying vec4 vC; varying vec3 vV; varying float vY; varying vec2 vS; uniform float uT,uV,uRap; void main(){ if(uV<.01) discard; vec2 u=vC.xy/vC.w*vec2(uRap,1.)*.5; vec3 n=normaleVolto(vS,1.); float f=pow(1.-max(dot(n,normalize(vV)),0.),6.); gl_FragColor=vec4(stelle(u,uT)*uV+vec3(.5,.35,1.)*f*.5*uV,smoothstep(-20.3,-15.5,vY)); }`, uVuoto, { transparent: true }));
    const alone = new THREE.Mesh(new THREE.PlaneGeometry(700, 420), mat(`varying vec2 vU; void main(){ vU=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      `${RUMORE} varying vec2 vU; uniform float uT,uV; void main(){ vec2 q=vU*vec2(1.67,1.); float r=length(q); float n=ru3(vec3(q*7.,uT*.12))*.6+ru3(vec3(q*17.,uT*.2))*.4; float a=exp(-r*r*38.)*(.4+n*1.2); vec3 c=mix(vec3(.9,.12,.32),vec3(1.4,.62,.22),smoothstep(.05,.0,r*r))*a; c+=vec3(.12,.12,.7)*exp(-r*r*9.)*n*.6; gl_FragColor=vec4(c*c*uV*.5,1.); }`, uVuoto, { depthWrite: false }));
    const due = new THREE.Group(); due.add(copie, cornici, vuoto, alone); scena.add(due);
    const P = (t, a, b, c) => [0, 1, 2].map((k) => 0.5 + 0.5 * Math.cos(6.28318 * (t + [a, b, c][k])));
    const dati = Array.from({ length: COPIE }, (_, j) => {
      const h = j * 0.381 + 0.02, a = P(h, 0, 0.33, 0.67), b = P(h + 0.42, 0, 0.33, 0.67); uCopie.uTinta.value[j].set(...a.map((v) => v * v * 1.1 + 0.06)); uCopie.uTinta2.value[j].set(...b.map((v) => v * v * 1.1 + 0.04));
      const q = [[0, 0, 0, 0], [-0.10, -0.09, 0.05, -0.35], [0.10, 0.05, -0.04, 0.35], [-0.05, 0.09, 0.02, 0.6], [-0.15, -0.13, 0.08, -0.5]][j % 5]; uCopie.uVar.value[j].set(...q); if (j >= LIBERE) uCopie.uVar.value[j].multiplyScalar(0.55);
      return { x: Math.sin(j * 1.25 + 0.9) * (j >= LIBERE ? 7 : 10), y: Math.sin(j * 0.9) * 3 };
    });
    const zCopia = (j) => -PASSO * (j + 1), CX = dati[LIBERE].x, CY = dati[LIBERE].y, CZ = zCopia(LIBERE);

    /* ---- 3. resta poco: le stelle dietro al volto, e il punto che ne rimane ---- */
    const uE = { uStelle: { value: 0 }, uPunto: { value: 0 }, uPet: { value: 0 }, uDove: { value: v2() }, uBatte: { value: 0 } };
    const schermo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(`varying vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,.9999,1.); }`,
      `${RUMORE}${STELLE} varying vec2 vU; uniform float uT,uRap,uStelle; void main(){ gl_FragColor=vec4(stelle(vU*vec2(uRap,1.)*.5,uT)*uStelle,uStelle); }`, uE, { transparent: true, depthTest: false, depthWrite: false }));
    schermo.frustumCulled = false;
    const punto = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat(`varying vec2 vU; uniform float uRap; uniform vec2 uDove; void main(){ vU=position.xy; gl_Position=vec4(position.xy*vec2(.12/uRap,.12)+uDove,0.,1.); }`,
      `varying vec2 vU; uniform float uPunto,uPet,uBatte; void main(){ float d=length(vU*vec2(1.,1.+9.*uBatte)); vec4 o=vec4(vec3(1.,.93,.8)*(3.4*smoothstep(.15,.10,d)+.34*exp(-d*4.5)*smoothstep(1.,.6,length(vU))),1.); o.a=min(1.,dot(o.rgb,vec3(1.)))*uPunto;
        if(uPet>0.){ float r=length(vU); vec4 q=vec4(vec3(1.,.93,.8)*(6.*exp(-r*r/(.0012+uPet*uPet*uPet*.05))+.5*uPet*exp(-r*7.)*smoothstep(1.,.6,r)),1.); q.a=min(1.,dot(q.rgb,vec3(1.)))*min(1.,uPet*8.); o=mix(q,o,uPunto); } gl_FragColor=o; }`, uE, { transparent: true, depthTest: false, depthWrite: false }));
    punto.renderOrder = 12; punto.frustumCulled = false;
    const tre = new THREE.Group(); scena.add(schermo, punto, tre);

    /* ---- 4. la scia dello sguardo e la figura ---- */
    const uF = { uM: { value: 0 }, uZ: { value: 0 }, uChina: { value: 0 }, uApre: { value: 0 }, uF: { value: 0 }, uSpec: { value: 0 } };
    const PIEGA = `uniform float uChina,uApre; vec3 corpo(vec3 p){ vec2 q=p.xy-vec2(${PETTO[0].toFixed(1)},${PETTO[1].toFixed(1)}); vec2 e=vec2(1.,.62); float l=length(q*e); float R=uApre*17.; float n=sqrt(l*l+R*R); float f=smoothstep(60.,20.,l); p.xy=mix(p.xy,vec2(0.,${PETTO[1].toFixed(1)})+q*(n/max(l,.4)),f); p.z+=f*uApre*5.*exp(-l*.06);
        vec3 h=vec3(${ANCA.map((v) => v.toFixed(1)).join(',')}); float a=uChina*smoothstep(-96.,-66.,p.y); vec3 d=p-h; d.yz=vec2(d.y*cos(a)-d.z*sin(a),d.y*sin(a)+d.z*cos(a)); return d+h; }`;
    const gFili = fili(THREE, []); const mFili = (rif) => mat(`${PIEGA}${RUMORE} attribute vec3 tunnel,colore; attribute vec2 filo; uniform float uM,uZ,uT,uF; varying vec3 vC; void main(){
        float m=smoothstep(0.,1.,clamp(uM*1.7-filo.x*.7,0.,1.)); vec3 b=position; b+=.35*vec3(sin(b.y*.2+uT+filo.x*9.),0.,cos(b.y*.17+uT*.8+filo.x*7.)); b=corpo(b); ${rif ? 'b.y=-326.-b.y;' : ''}
        vec3 t=tunnel; t.z=mod(t.z+uZ,1000.)-640.; t.y+=-70.; float giro=t.z*.0022+uT*.05; vec2 q=vec2(t.x,t.y+70.); t.xy=vec2(q.x*cos(giro)-q.y*sin(giro),q.x*sin(giro)+q.y*cos(giro))+vec2(0.,-70.);
        vec3 p=mix(t,b,m); float vr=sin(m*3.1416); p.xy+=vr*30.*vec2(sin(filo.y*5.+filo.x*20.),cos(filo.y*4.+filo.x*30.)); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        float im=pow(.5+.5*sin(filo.y*6.2832-uT*1.6+filo.x*60.),8.); float D=-mv.z; float vis=mix(smoothstep(560.,260.,D)*smoothstep(8.,60.,D),1.,m); float lp=length((position.xy-vec2(0.,-38.))*vec2(1.,.62)); vis*=mix(1.,smoothstep(2.,8.,lp),min(1.,uApre*3.)); vis*=mix(1.,mix(1.,.22,smoothstep(-17.,-9.,position.y)),m); vC=(colore*colore*(.3+1.9*im)+im*.10)*uF*vis${rif ? '*m*.28*exp((-163.-p.y)*-.0)*smoothstep(-330.,-165.,p.y)' : ''}; }`,
      `varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }`, uF, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
    const linee = new THREE.LineSegments(gFili, mFili(false)), lineeR = new THREE.LineSegments(gFili, mFili(true)); linee.frustumCulled = lineeR.frustumCulled = false;
    const gPelle = pelle(THREE, stato.telefono ? 14000 : 26000);
    const guscio = new THREE.Points(gPelle, mat(`${PIEGA}${RUMORE} uniform float uT,uF,uPx,uM; varying vec3 vC; void main(){ float h=ca1(dot(position,vec3(1.,7.,3.))); vec3 p=corpo(position); vec3 p2=corpo(position+normal*.5); vec3 n=normalize(p2-p); p+=n*(h*h*1.2); vec4 q=modelMatrix*vec4(p,1.); vec3 v=normalize(cameraPosition-q.xyz); vec4 mv=viewMatrix*q; gl_Position=projectionMatrix*mv;
        float f=pow(1.-abs(dot(n,v)),2.); float k=smoothstep(0.,1.,dot(n,normalize(vec3(-.8,.4,.3)))), k2=smoothstep(.1,1.,dot(n,normalize(vec3(.9,.1,-.2)))); vC=(vec3(1.2,.55,.3)*k+vec3(.15,.35,1.3)*k2)*(.05+.75*f)*(.5+h)*(.35+uF)*smoothstep(.75,1.,uM+h*.1); vC*=1.+3.*uApre*exp(-pow(length((position.xy-vec2(0.,-38.))*vec2(1.,.62))*.13,2.)); gl_PointSize=clamp(uPx*(.16+.22*h)/-mv.z,1.,5.); }`,
      `varying vec3 vC; void main(){ vec2 c=gl_PointCoord-.5; if(dot(c,c)>.25) discard; gl_FragColor=vec4(vC,1.); }`, uF, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    guscio.frustumCulled = false; const quattro = new THREE.Group(); quattro.add(linee, lineeR, guscio); scena.add(quattro);

    /* ---- stato proprio ---- */
    let vivo = true, prova = null, finito = -1, scie = -1, z = 0, battito = 0, prossimo = 3, chiusi = 0, onda = 0, ultimo = 0;
    const S1 = v2(), S2 = v2(), Sc = Array.from({ length: COPIE }, () => v2()), M = new THREE.Matrix4(), mira = v3(), dove = v3(), cp = v3(), cn = v3(), asse = v3(0, 1, 0);
    /* lo sguardo di chi visita, com'era qualche istante fa */
    const allora = (s, rit, o) => { const g = s.memoria.sguardo, i = g.length - 1 - rit * 10; if (i < 1) return o.set(s.mouse.x, s.mouse.y); const a = Math.floor(i), k = i - a; o.set(mix(g[a][0], g[a + 1][0], k), mix(g[a][1], g[a + 1][1], k)); return o; };
    const tmp = v2();
    const verso = (o, s, rit, vel) => { allora(s, rit, tmp); o.lerp(tmp, 1 - Math.exp(-s.dt * vel)); };

    /* a ogni pressione gli occhi si chiudono, e quando si riaprono manca qualcosa */
    const pezzi = new Float32Array(PEZZI);     // quanto è già andato via ogni pezzo, 0-1
    const segue = v2(), corre = v2();
    function togli(s) {
      prova.tolti++; prova.da = 0; motore.effetto(prova.tolti % 2 ? 'vetro' : 'tocco', 0.6); motore.effetto('sub', 0.25 + 0.1 * prova.tolti);
      if (prova.tolti === PEZZI) { occhioA(segue); corre.set(0, 0); s.memoria.esiti.volto = true; motore.attendi(1.6).then(() => prova && vivo && motore.scrivi('E sembra ancora qualcuno', { dove: 'basso', dura: 4, piccola: true })); }
    }
    /* posto sullo schermo dell'ultimo occhio rimasto */
    const occhioA = (o) => { testa.updateMatrixWorld(); mira.set(3.2, 0, -0.5).applyMatrix4(testa.matrixWorld).project(camera); return o.set(mira.x, mira.y); };

    return {
      scena, camera, adattabile: true,
      eventi: [
        { p: 0.005, fa() { motore.effetto('sub', 0.8); } }, { p: 0.175, fa() { motore.effetto('apparizione', 0.8); } }, { p: 0.305, fa() { motore.effetto('vetro', 0.8); } },
        ...Array.from({ length: MASCHERE }, (_, q) => ({ p: 0.468 + q * 0.0068, fa() { motore.effetto(q % 3 ? 'tocco' : 'vetro', 0.5); } })),
        { p: 0.56, fa() { motore.ferma(); prova = { p: null, tolti: 0, da: 0, t: 0 }; pezzi.fill(0); motore.scrivi('Premi', { dove: 'basso', dura: 4 }); } },
        { p: 0.84, fa(s) { if (s.memoria.sguardo.length >= 100) motore.scrivi('Ogni tuo movimento, dall\'inizio', { dove: 'basso', dura: 4.5 }); } },
        { p: 0.905, fa() { motore.effetto('respiro'); } }, { p: 0.945, fa() { motore.effetto('sub'); } },
      ],
      entra() { vivo = true; finito = -1; scie = -1; },
      esci() { vivo = false; if (prova) { prova = null; motore.riprendi(); } },
      distruggi() { vivo = false; gPuntiR.dispose(); gCopie.dispose(); Object.values(V.trame).forEach((t) => t.value.dispose()); },

      aggiorna(s) {
        const { p, dt } = s, lento = s.calma ? 0.4 : 1, stretto = s.rapporto < 0.9 ? 1 + (0.9 - s.rapporto) * 0.9 : 1, ora = performance.now();
        /* chi visita è saltato altrove nel mezzo: il motore ha già ripreso da solo */
        if (prova) prova.p ??= p;   // s.p dentro l'evento può essere ancora quello di prima
        if (prova && Math.abs(p - prova.p) > 0.004) prova = null;
        U.uT.value = s.t % 3600; U.uVel.value = s.vel; U.uRap.value = s.rapporto; z += dt * (30 + 260 * s.vel) * lento;

        /* palpebre: si chiudono premendo, e ogni tanto da sole */
        if (s.t < ultimo) prossimo = s.t + 2; ultimo = s.t;
        if (s.t > prossimo) { battito = 1; prossimo = s.t + 2.5 + Math.random() * 4; } battito = Math.max(0, battito - dt * 5.5);
        chiusi += ((s.premuto ? 1 : 0) - chiusi) * (1 - Math.exp(-dt * 9)); onda = Math.max(onda * Math.exp(-dt * 0.9), s.colpo ? 1 : 0);
        const aperti = ss(0.165, 0.20, p) * (1 - ss(0.315, 0.32, p)) + ss(0.32, 0.325, p);
        U.uCiglia.value = Math.max(chiusi, battito > 0 ? Math.sin(Math.PI * battito) : 0, 1 - aperti * 0.83);

        const vediUno = p < 0.345, vediDue = p > 0.27 && p < 0.565, sperim = !!prova, vediQuattro = p >= 0.565 || (p >= 0.56 && !prova && finito > 0);
        uno.visible = vediUno; due.visible = vediDue && !sperim; quattro.visible = vediQuattro; tre.visible = sperim; { const casa = vediQuattro ? quattro : sperim ? tre : uno; if (testa.parent !== casa) casa.add(testa); }
        punto.visible = false; uE.uPunto.value = uE.uPet.value = uE.uBatte.value = 0; uE.uDove.value.set(0, 0); U.uVia.value = 0; U.uOcchi.value.set(1, 1);
        /* prima le stelle coprono tutto, poi fanno da fondo */
        const dietro = sperim || vediQuattro; schermo.renderOrder = dietro ? -5 : 10; schermo.material.depthTest = dietro;
        uE.uStelle.value = ss(0.553, 0.558, p) * (vediQuattro ? 0 : 1);
        camera.up.copy(asse); U.uSparsi.value = 0; U.uAcqua.value = -15.5;
        verso(S1, s, 0.55, 5); verso(S2, s, 0.38, 9);

        if (vediUno || vediQuattro || sperim) {
          /* ---- il volto: gli occhi arrivano prima, la testa dopo ---- */
          const giraVerso = p < 0.5 ? ss(0.085, 0.185, p) : 1, resp = Math.sin(s.t * 0.9) * 0.012;
          const ya = mix(-1.05, S1.x * 0.42, giraVerso), pi = mix(0.10, -S1.y * 0.26, giraVerso) + resp;
          testa.rotation.set(pi, ya, mix(0.10, S1.x * -0.05, giraVerso), 'YXZ'); testa.scale.setScalar(1);
          U.uSg.value.set(Math.sin(lim((S2.x - S1.x) * 0.55 + S2.x * 0.12, -0.5, 0.5)), Math.sin(lim((S2.y - S1.y) * 0.4 + S2.y * 0.08, -0.35, 0.35)), 1).normalize();
          U.uChiave.value.set(-0.86, 0.42 + 0.1 * Math.sin(s.t * 0.3), 0.24 + 0.12 * Math.sin(s.t * 0.21)); U.uForza.value = 0.42; U.uPx.value = s.h * 1.1;
        }
        if (vediUno) {
          const su = ss(-0.03, 0.10, p), passa = ss(0.285, 0.335, p); testa.position.set(0, mix(-11.5, 0, su) + Math.sin(s.t * 0.6) * 0.18, 0);
          testaR.position.copy(testa.position); testaR.rotation.copy(testa.rotation); U.uSparsi.value = ss(0.295, 0.34, p);
          acqua.material.uniforms.uOnde.value = 0.55 + 0.45 * (1 - su) + onda + s.vel * 0.3; specchio.visible = acqua.visible = p < 0.31;
          U.uLuce.value = mix(0.55, 1, ss(0, 0.09, p)) * (1 - 0.0 * passa);
          const d = mix(mix(76, 74, ss(0, 0.12, p)), 42, ss(0.19, 0.29, p)) * stretto; camera.fov = 40 + s.vel * 9;
          cp.set(Math.sin(s.t * 0.17) * 3 * lento + s.mouse.x * 2, mix(-10, -1.5, ss(0.19, 0.28, p)) + s.mouse.y * 1.2, d); mira.set(0, mix(-12.5, -3.6, ss(0.19, 0.28, p)), 0);
        }
        if (vediDue && !sperim) {
          /* ---- corridoio e maschere ---- */
          const corsa = ss(0.285, 0.435, p), nido = ss(0.42, 0.466, p), davanti = mix(42 * stretto, 40 * stretto, nido), zc = mix(42 * stretto, CZ + davanti, corsa);
          for (let j = 0; j < COPIE; j++) {
            const q = j - LIBERE; verso(Sc[j], s, 0.7 + j * 0.28, 6); uCopie.uSgC.value[j].copy(Sc[j]); let x = dati[j].x, y = dati[j].y, zz = zCopia(j), sc = 1, cad = 0, tag = 0, ve = ss(0.27, 0.30, p);
            if (q >= 0) { x = mix(x, CX, nido); y = mix(y, CY, nido); zz = mix(zz, CZ - q * 0.75, nido); sc = mix(1, 0.965 ** q, nido); tag = ss(0.415, 0.45, p); cad = ss(0, 1, (p - 0.466 - q * 0.0068) / 0.017); uCopie.uSgC.value[j].multiplyScalar(mix(1, 0.5, nido)); if (nido > 0.9) uCopie.uSgC.value[j].lerp(uCopie.uSgC.value[LIBERE], 0.65); if (cad >= 1) ve = 0; }
            else { zz += 90 * ss(0.42, 0.455, p); x += Math.sign(x - CX) * 14 * ss(0.42, 0.455, p); if (zz > zc + 12) ve = 0; }
            uCopie.uCad.value[j] = cad; uCopie.uTaglio.value[j] = tag; uCopie.uVede.value[j] = ve;
            M.makeScale(sc, sc, sc).setPosition(x, y, zz - (1 - sc) * 8); copie.setMatrixAt(j, M); M.makeScale(1, 1, 1).setPosition(x, y - 1, zz - 12); cornici.setMatrixAt(j, M);
          }
          copie.instanceMatrix.needsUpdate = cornici.instanceMatrix.needsUpdate = true; uCor.uCorn.value = ss(0.28, 0.31, p) * (1 - nido); cornici.visible = nido < 1;
          uVuoto.uV.value = ss(0.49, 0.53, p); vuoto.visible = alone.visible = uVuoto.uV.value > 0; vuoto.scale.setScalar(0.69); vuoto.position.set(CX, CY, CZ - 9); alone.position.set(CX, CY - 2, CZ - 60); vuoto.rotation.set(-S1.y * 0.12, S1.x * 0.2, 0);
          if (p > 0.31) { const i = lim(-zc / PASSO - 0.35 + 1.2, 0, COPIE - 1.01), a = Math.floor(i), k = ss(0, 1, i - a), va = ss(0.31, 0.34, p); const dentro = ss(0.535, 0.56, p);
            const px = mix(mix(dati[a].x, dati[a + 1].x, k) * 0.45, CX, nido), py = mix(mix(dati[a].y, dati[a + 1].y, k) * 0.45, CY - 2.5, nido);
            cp.set(px * va + s.mouse.x * 3 * (1 - dentro), py * va - 2.5 * (1 - va) + s.mouse.y * 2 * (1 - dentro), zc - dentro * (davanti - 1)); mira.set(mix(px * va, CX, 0.3 * va), mix(py, CY - 2.5, 0.3), zc - 90); if (nido > 0) mira.lerp(dove.set(CX, CY - 2.5, CZ - 14), nido);
            if (dentro > 0) mira.set(CX, CY - 2.5, CZ - 80); camera.fov = mix(46, 40, nido) + s.vel * 14; }
        }
        if (sperim) {
          /* ---- resta poco ---- */
          prova.t += dt; prova.da += dt; const n = prova.tolti, viene = ss(0.3, 2.6, prova.t);
          if (n < PEZZI && prova.t > 2.8 && ((s.colpo && prova.da > RIPOSO_S) || prova.da > ATTESA_S)) { togli(s); battito = 1; }
          for (let i = 0; i < PEZZI; i++) if (i < prova.tolti) pezzi[i] = lim(pezzi[i] + dt / (i < 3 ? 1.1 : 0.3) * lento ** 0.3);
          const [pelleVia, contorno, polvere, unOcchio, altro] = pezzi;
          testa.position.set(0, Math.sin(s.t * 0.6) * 0.18, 0); U.uLuce.value = 1.1 * viene; U.uVia.value = Math.max(0.0001, pelleVia); U.uOcchi.value.set(1 - unOcchio, 1 - altro);
          U.uSparsi.value = 0.62 * ss(0, 1, polvere); pTesta.visible = polvere < 1; gPunti.setDrawRange(0, Math.round((s.telefono ? 60000 : 100000) * mix(mix(mix(1, 0.4, ss(0, 1, pelleVia)), 0.13, ss(0, 1, contorno)), 0, ss(0.3, 1, polvere))));
          uE.uStelle.value = 1 - 0.55 * viene;
          cp.set(s.mouse.x * 1.5, -3.2 + s.mouse.y, mix(58, 42, viene) * stretto); mira.set(0, -3.6 * (1 - ss(0, 1, polvere)), 0); camera.fov = 40;
          if (prova.tolti >= PEZZI) {
            /* il punto parte da dov'era l'occhio e continua a cercare chi guarda, con un po' di inerzia; premendo, batte la palpebra */
            const tx = s.mouse.x * 0.62, ty = s.mouse.y * 0.55, m = lento === 1 ? 1 : 0.6;
            corre.x += ((tx - segue.x) * 16 * m - corre.x * 5) * dt; corre.y += ((ty - segue.y) * 16 * m - corre.y * 5) * dt; segue.x += corre.x * dt; segue.y += corre.y * dt;
            if (prova.da > SALUTO_S) { prova = null; finito = performance.now(); motore.riprendi(); motore.effetto('sub', 0.7); }
          }
          punto.visible = altro > 0; uE.uPunto.value = altro;
        }
        /* il punto resta ancora un poco, mentre arriva la scia dello sguardo */
        if (!sperim && vediQuattro && finito > 0 && p < 0.7) { const k = 1 - ss(1, 5, (ora - finito) / 1000); if (k > 0) { punto.visible = true; uE.uPunto.value = k; segue.x += (s.mouse.x * 0.62 * k - segue.x) * (1 - Math.exp(-dt * 3)); segue.y += (s.mouse.y * 0.55 * k - segue.y) * (1 - Math.exp(-dt * 3)); } }
        if (punto.visible) { uE.uDove.value.copy(segue); uE.uBatte.value = U.uCiglia.value > 0.2 ? ss(0.2, 0.9, U.uCiglia.value) : 0; }
        if (vediQuattro) {
          /* ---- la scia che diventa figura ---- */
          const n = s.memoria.sguardo.length; if (scie < 0 || (p < 0.7 && n - scie > 400)) { fili(THREE, s.memoria.sguardo, gFili); scie = n; }
          const m = ss(0.67, 0.80, p), china = ss(0.855, 0.925, p) * 0.62, apre = ss(0.885, 0.945, p), tuffo = ss(0.925, 1, p), da = finito > 0 ? (ora - finito) / 1000 : 9;
          uE.uStelle.value = p < 0.7 ? 0.45 * (1 - ss(0.5, 4, da)) : 0; pTesta.visible = true; uF.uM.value = m; uF.uZ.value = z; uF.uChina.value = china; uF.uApre.value = apre + tuffo * 0.5; uF.uF.value = mix(0.75, mix(0.17, 0.42, ss(0.82, 0.93, p)), m) * (p < 0.7 ? ss(0.2, 2, da) : 1);
          const ca = Math.cos(china), sa = Math.sin(china), ruota = (v, x, y, zz) => { const dy = y - ANCA[1], dz = zz - ANCA[2]; return v.set(x, ANCA[1] + dy * ca - dz * sa, ANCA[2] + dy * sa + dz * ca); };
          testa.rotation.x += china * 0.45; ruota(testa.position, ...PERNO).sub(cn.set(...PERNO).applyEuler(testa.rotation)); U.uAcqua.value = -900; U.uLuce.value = 1.15 * ss(0.76, 0.82, p) * (1 - ss(0.925, 0.955, p)); testa.visible = U.uLuce.value > 0; U.uSparsi.value = 0.45 * (1 - ss(0.76, 0.83, p)); U.uForza.value = 0.45; gPunti.setDrawRange(0, 30000);
          ruota(dove, ...PETTO); const d = mix(mix(420, 225, ss(0.57, 0.8, p)), 105, ss(0.82, 0.905, p)) * stretto;
          const lato = Math.sin(s.t * 0.15) * 0.25 * m * (1 - ss(0.86, 0.93, p)) * lento + s.mouse.x * 0.12 * (1 - tuffo); mira.set(0, mix(-72, dove.y, ss(0.82, 0.92, p)), mix(0, dove.z, ss(0.82, 0.92, p)));
          cp.set(Math.sin(lato) * d, mira.y + s.mouse.y * 14 * (1 - tuffo) + mix(0, -18, ss(0.84, 0.91, p)) * (1 - tuffo), mira.z + Math.cos(lato) * d); const asseP = ss(0.875, 0.93, p); if (asseP > 0) { cp.lerp(cn.set(dove.x, dove.y - sa * d, dove.z + ca * d), asseP); if (tuffo > 0) { cp.lerp(cn.set(dove.x, dove.y + sa * 14, dove.z - ca * 14), tuffo); mira.set(dove.x, dove.y + sa * 40 * tuffo, dove.z - ca * 40 * tuffo); } }
          camera.fov = 50 + s.vel * 18 + tuffo * 25; uE.uPet.value = apre * (0.25 + 0.75 * tuffo * tuffo); if (p > 0.88) punto.visible = true;
        } else { testa.visible = true; if (!sperim) { pTesta.visible = true; gPunti.setDrawRange(0, Infinity); } }
        schermo.visible = uE.uStelle.value > 0;
        camera.position.copy(cp); camera.lookAt(mira); camera.updateProjectionMatrix();

        const o = s.post;
        if (sperim) { Object.assign(o, { bagliore: 0.55, soglia: 0.7, scia: 0.25, sciaZoom: 0.004, aberrazione: 0.2, vignetta: 0.45, saturazione: 1.12, contrasto: 1.04 }); return; }
        if (vediQuattro) { const tu = 1 - ss(0.68, 0.8, p), cade = ss(0.93, 1, p); Object.assign(o, { bagliore: 0.5, soglia: 0.55, scia: 0.45 * tu + 0.25 + cade * 0.3, sciaZoom: 0.012 + 0.03 * cade, aberrazione: 0.3 + 0.5 * cade + s.vel * 0.3, vignetta: 0.3, saturazione: 1.15, lente: -0.12 * tu }); return; }
        const cor = ss(0.29, 0.33, p) * (1 - ss(0.42, 0.46, p));
        Object.assign(o, { bagliore: 0.5 + 0.2 * cor, soglia: 0.7, scia: 0.12 + 0.35 * cor * (0.4 + s.vel), sciaZoom: 0.012 + s.vel * 0.02, aberrazione: 0.2 + 0.9 * cor * s.vel + s.vel * 0.3, vignetta: 0.45, saturazione: 1.12, contrasto: 1.04, lente: 0.15 * cor });
      },
    };
  },
};
