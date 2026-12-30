/* Il pozzo: parole piccole, scritte enormi curvate sulle pareti, coriandoli e schegge. Tutto si muove nel vertex shader. */
const L = 140;
const COMUNE = `
#define L ${L}.
uniform float uDist, uGiro, uT, uRap, uTan, uRag, uApri, uVivo, uVel, uBolla, uForza, uRado; uniform vec2 uMouse;
vec3 posto(vec3 a, float giro){ float z=mod(a.z*L+uDist,L)-L+8.; float r=a.x*uRag+uApri*smoothstep(-L,-10.,z)*1.4+uApri*.3;
  float an=a.y+giro+z*.011; return vec3(cos(an)*r,sin(an)*r,z); }
/* la bolla di calma attorno allo sguardo: b = quanto si è dentro */
float bolla(inout vec4 mv, float spinta){ if(mv.z>-1.) return 0.;
  vec2 q=mv.xy/(-mv.z*uTan)-uMouse*vec2(uRap,1.); float d=length(q); float b=smoothstep(uBolla,uBolla*.2,d)*uForza;
  mv.xy+=q/max(d,.001)*(uBolla*.72*(1.-d/uBolla))*b*spinta*(-mv.z*uTan); return b; }
/* la luce viene dal fondo: chi è vicino e ai bordi va in ombra */
float luceFondo(vec3 c){ return mix(.34,1.,smoothstep(-2.,-46.,c.z))*mix(1.,.62,smoothstep(16.,44.,length(c.xy))); }
float nebbia(float z){ return smoothstep(-L+8.,-L*.52,z); }`;

const TAVOLA = `vec3 colore(float i){ i=floor(i+.5);
  if(i<.5) return vec3(1.,.80,.56); if(i<1.5) return vec3(.95,.10,.03); if(i<2.5) return vec3(1.,.38,.03); if(i<3.5) return vec3(.95,.13,.20);
  if(i<4.5) return vec3(.03,.36,.36); if(i<5.5) return vec3(.03,.07,.42); if(i<6.5) return vec3(.80,.62,.30); return vec3(.26,.05,.30); }`;

const caso = (a, b) => a + Math.random() * (b - a), uno = (v) => v[Math.floor(Math.random() * v.length)];

function istanze(THREE, base, n, attr) {
  const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.instanceCount = n;
  for (const [k, [d, a]] of Object.entries(attr)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), d));
  return g;
}
function materiale(THREE, U, vert, frag) {
  return new THREE.ShaderMaterial({ uniforms: U, vertexShader: COMUNE + TAVOLA + vert, fragmentShader: frag, side: THREE.DoubleSide, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
}

const FRAG_TESTO = `uniform sampler2D uAtl; uniform float uVivo; varying vec2 vUv,vQ; varying vec3 vC; varying float vTipo,vA,vLuce,vTace;
void main(){
  float x=texture2D(uAtl,vUv).r, w=max(fwidth(x),.02); float t=clamp((x-.5)/max(w*1.2,.12)+.5,0.,1.); t=mix(x,t,smoothstep(.5,.1,w));
  float a=vA*uVivo*vTace; vec3 c; float o=1.;
  if(vTipo<.5){ if(t<.04) discard; c=vC*vLuce; o=.25; a*=t; }                               /* insegna accesa */
  else if(vTipo<1.5){ vec2 e=min(vQ,1.-vQ); float s=sin(vQ.x*23.+vC.y*40.)*.012+sin(vQ.x*61.)*.008+.05; float bo=smoothstep(s-fwidth(e.y),s+fwidth(e.y),e.y)*smoothstep(0.,fwidth(e.x)*1.5,e.x); if(bo<.1) discard; a*=bo;
    vec3 ink=dot(vC,vec3(.3,.6,.1))>.35?vec3(.02,.008,.03):vec3(1.,.9,.74); c=mix(vC*(.72+.28*vQ.y),ink,t)*vLuce; }    /* striscia di carta */
  else { if(t<.25) discard; c=vC*vLuce; a*=t; }                                             /* lettera piena */
  if(a<.02) discard;
  gl_FragColor=vec4(c*a,a*o);
}`;

export function creaVortice(THREE, U, atl, telefono) {
  const gruppo = new THREE.Group(), quad = new THREE.PlaneGeometry(1, 1);
  U = { ...U, uAtl: { value: atl.trama } };

  /* parole piccole e medie */
  {
    const n = telefono ? 700 : 1250, P = [], R = [], D = [], C = [];
    for (let i = 0; i < n; i++) {
      const a = atl.piccoli[i % atl.piccoli.length], r = 11 + Math.pow(Math.random(), 0.8) * 30, tipo = uno([0, 0, 1, 1, 1, 2]);
      const h = (Math.random() < 0.12 ? caso(1.8, 3.4) : caso(0.45, 1.35)) * (r < 15 ? 0.7 : 1);
      P.push(r, caso(0, 6.283), (i + Math.random()) / n); R.push(a.u, a.v, a.du, a.dv);
      D.push(h * a.forma, h, caso(-0.7, 0.7) + (Math.random() < 0.25 ? 1.57 : 0), caso(0.3, 1.3)); C.push(uno([0, 0, 0, 0, 1, 1, 2, 2, 3, 4, 5, 6]), tipo);
    }
    const m = new THREE.Mesh(istanze(THREE, quad, n, { aP: [3, P], aR: [4, R], aD: [4, D], aC: [2, C] }), materiale(THREE, U, `
      attribute vec3 aP; attribute vec4 aR,aD; attribute vec2 aC; varying vec2 vUv,vQ; varying vec3 vC; varying float vTipo,vA,vLuce,vTace;
      void main(){
        vec3 c=posto(aP,uGiro*16./aP.x*(.7+.3*aD.w)); vec4 mv=viewMatrix*vec4(c,1.); float b=bolla(mv,1.);
        float g=mix(aD.z+.35*sin(uT*aD.w+aP.y*9.),0.,b), im=mix(.75*sin(uT*aD.w*.8+aP.z*70.),0.,b);
        vec2 q=position.xy*aD.xy*mix(1.,.72,b); vec3 l=vec3(q.x*cos(im),q.y,q.x*sin(im)); l.xy=mat2(cos(g),sin(g),-sin(g),cos(g))*l.xy;
        mv.xyz+=l; mv.z+=0.;
        gl_Position=projectionMatrix*mv;
        vQ=position.xy+.5; vUv=vec2(aR.x+vQ.x*aR.z,aR.y+(1.-vQ.y)*aR.w); vC=colore(aC.x); vTipo=aC.y;
        vA=nebbia(c.z)*smoothstep(-3.,-13.,mv.z)*step(uRado,fract(aP.y*31.7)); vTace=1.; vLuce=(aC.y<.5?1.5:.8)*mix(luceFondo(c),1.15,b)*(1.-uRado);
        if(vA*uVivo<.02) gl_Position=vec4(2.,2.,2.,1.);
      }`, FRAG_TESTO));
    m.renderOrder = 3; gruppo.add(m);
  }

  /* scritte grandi come palazzi, incurvate sulla parete */
  {
    const base = new THREE.PlaneGeometry(1, 1, 18, 3), n = telefono ? 40 : 58, P = [], R = [], D = [], C = [];
    for (let i = 0; i < n; i++) {
      const a = atl.enormi[(i * 5) % atl.enormi.length], h = caso(6, 13);
      P.push(caso(27, 44), i * 2.399 + caso(-0.3, 0.3), (i + Math.random() * 0.6) / n); R.push(a.u, a.v, a.du, a.dv);
      D.push(h * a.forma * 0.95, h, i % 3 === 0 ? 0 : uno([1, -1]), caso(0.5, 1)); C.push(uno([0, 1, 1, 2, 2, 3, 3, 4, 5]), uno([0, 2, 2]));
    }
    const m = new THREE.Mesh(istanze(THREE, base, n, { aP: [3, P], aR: [4, R], aD: [4, D], aC: [2, C] }), materiale(THREE, U, `
      attribute vec3 aP; attribute vec4 aR,aD; attribute vec2 aC; varying vec2 vUv,vQ; varying vec3 vC; varying float vTipo,vA,vLuce,vTace;
      void main(){
        float g=uGiro*.45; vec3 c=posto(aP,g); float r=length(c.xy), an=atan(c.y,c.x); vec2 q=position.xy*aD.xy;
        if(aD.z==0.){ an+=q.x/r; c.z-=q.y; } else { an+=q.y*aD.z/r; c.z+=q.x*aD.z; }
        vec4 mv=viewMatrix*vec4(cos(an)*r,sin(an)*r,c.z,1.); vec4 mu=mv; float b=bolla(mu,0.);
        gl_Position=projectionMatrix*mv;
        vQ=position.xy+.5; vUv=vec2(aR.x+vQ.x*aR.z,aR.y+(1.-vQ.y)*aR.w); vC=colore(aC.x); vTipo=aC.y;
        vA=nebbia(c.z)*.92; vTace=1.-.93*b; vLuce=(aC.y<.5?1.1:.6)*aD.w*luceFondo(c)*1.15*(1.-uRado*.7);
      }`, FRAG_TESTO));
    m.renderOrder = 2; gruppo.add(m);
  }

  /* coriandoli che frullano, schegge di luce che filano */
  {
    const n = telefono ? 4200 : 8500, P = [], D = [];
    for (let i = 0; i < n; i++) { const s = i % 5 === 0; P.push(caso(8, 46), caso(0, 6.283), Math.random()); D.push(s ? 1 : 0, caso(0.1, 0.34), Math.floor(caso(0, 7)), caso(1, 5)); }
    const m = new THREE.Mesh(istanze(THREE, quad, n, { aP: [3, P], aD: [4, D] }), materiale(THREE, U, `
      attribute vec3 aP; attribute vec4 aD; varying vec3 vC; varying float vA; varying vec2 vQ; varying float vS;
      void main(){
        vec3 c=posto(aP,uGiro*17./aP.x); vec3 w=vec3(c.xy,c.z); vS=aD.x; vec4 mv; float b;
        if(aD.x<.5){ mv=viewMatrix*vec4(c,1.); b=bolla(mv,1.); float g=uT*aD.w+aP.y*20., f=uT*aD.w*.7+aP.z*90.;
          vec2 q=position.xy*aD.y*vec2(1.5,.95); mv.xyz+=vec3(q.x*cos(g)-q.y*sin(g)*cos(f),q.x*sin(g)+q.y*cos(g)*cos(f),q.y*sin(f));
          vC=colore(aD.z)*(.45+.9*abs(cos(f)))*luceFondo(c); }
        else { float lungo=1.2+uVel*uVel*26.; vec2 tg=vec2(-c.y,c.x)/length(c.xy);
          c.z+=position.x*lungo; c.xy+=tg*position.x*lungo*.16+tg*position.y*.075*(1.+aD.y*2.);
          mv=viewMatrix*vec4(c,1.); b=bolla(mv,.6); vC=mix(vec3(1.,.5,.16),vec3(1.,.2,.28),step(3.,aD.z))*1.7; }
        gl_Position=projectionMatrix*mv; vQ=position.xy+.5;
        vA=nebbia(w.z)*smoothstep(-1.,-5.,mv.z)*(1.-b*.92)*uVivo; if(vA<.02) gl_Position=vec4(2.,2.,2.,1.);
      }`, `varying vec3 vC; varying float vA,vS; varying vec2 vQ;
      void main(){ float a=vA; float o=1.; if(vS>.5){ a*=vQ.x*(1.-abs(vQ.y*2.-1.)); o=0.; } gl_FragColor=vec4(vC*a,a*o); }`));
    m.renderOrder = 4; gruppo.add(m);
  }

  /* polvere che resta quando il rumore tace */
  {
    const n = 900, P = []; for (let i = 0; i < n; i++) P.push(1.5 + Math.pow(Math.random(), 0.7) * 26, caso(0, 6.283), Math.random());
    const m = new THREE.Mesh(istanze(THREE, quad, n, { aP: [3, P] }), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `${COMUNE} uniform float uPolvere; attribute vec3 aP; varying float vA; varying vec2 vQ;
      void main(){ float z=mod(aP.z*L+uDist*1.5,L)-L+4.; float r=aP.x; vec2 d=vec2(cos(aP.y),sin(aP.y)); float lungo=.5+uPolvere*uPolvere*7.;
        vec3 c=vec3(d*r+vec2(-d.y,d.x)*position.y*.07,z+position.x*lungo); gl_Position=projectionMatrix*viewMatrix*vec4(c,1.); vQ=position.xy+.5;
        vA=uPolvere*smoothstep(-L,-L*.4,z)*fract(aP.y*7.); if(vA<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: 'varying float vA; varying vec2 vQ; void main(){ gl_FragColor=vec4(vec3(1.,.8,.58)*vA*vQ.x*(1.-abs(vQ.y*2.-1.))*1.5,1.); }' }));
    m.renderOrder = 5; gruppo.add(m); gruppo.userData.polvere = m;
  }
  gruppo.traverse((o) => { o.frustumCulled = false; });
  return gruppo;
}
