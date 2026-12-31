/* Effetti applicati a tutti i mondi: passaggio, scia, bagliore, lente, colore. */
import * as THREE from './lib/three.module.js';

export const NEUTRI = {
  bagliore: 0.6, soglia: 0.8, scia: 0, sciaZoom: 0.01, sciaGiro: 0, aberrazione: 0.15, lente: 0, onda: 0,
  specchi: 0, giro: 0, grana: 0.05, vignetta: 0.35, saturazione: 1, contrasto: 1, esposizione: 1, tinta: 0, invertito: 0,
};
/* con meno movimento gli effetti che trascinano l'occhio si attenuano */
const CALMI = { scia: 0.3, sciaGiro: 0, lente: 0.2, onda: 0, giro: 0, aberrazione: 0.4 };

const VERT = 'varying vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }';
const RUMORE = `float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }`;

export class Effetti {
  constructor(r) {
    this.r = r;
    this.scena = new THREE.Scene(); this.cam = new THREE.Camera();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.scena.add(this.quad);
    const m = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `varying vec2 vUv;\n${frag}`, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false });
    this.mUnisci = m(`${RUMORE}
      uniform sampler2D a,b,vecchio; uniform vec2 quota,orlo; uniform float k,conB,scia,sciaZoom,sciaGiro,t,rapporto;
      /* i mondi riempiono solo un angolo dei loro bersagli: così la risoluzione cambia senza ricrearli */
      vec3 mondo(sampler2D m,vec2 u){ return texture2D(m,clamp(u*quota,vec2(0.),orlo)).rgb; }
      void main(){
        vec2 c=vUv-.5; vec2 q=vec2(c.x*rapporto,c.y); vec3 col;
        if(conB>.5){
          float r=length(q); vec2 dir=q/max(r,1e-4);   /* direzione, non angolo: niente giuntura */
          float R=pow(k,1.7)*(length(vec2(rapporto,1.))*.5+.35);
          float fib=n2(dir*26.+7.)*.6+n2(dir*71.+3.)*.4, onde=n2(dir*2.6+t*.35)-.5;
          float d=r-R-(onde*.09+(fib-.5)*.035)*smoothstep(0.,.15,k)*(.4+R);
          vec2 fuga=c*(1.-.45*k*k)*(1.-.12*exp(-max(d,0.)*7.)*k);
          vec3 A=mondo(a,fuga+.5)*(1.-.55*k);
          vec3 B=mondo(b,c*(1.+.5*(1.-k)*exp(min(d,0.)*3.))+.5);
          float arco=sin(3.1416*k);
          col=mix(B,A,smoothstep(-.006,.012,d));
          /* anello scuro, come il bordo di una pupilla, poi fibre calde che sfumano in viola */
          col*=1.-.75*arco*exp(-abs(d)*26.);
          float raggi=pow(fib,2.5)*exp(-max(d,0.)*16.)*smoothstep(-.004,.006,d);
          col+=mix(vec3(1.3,.5,.16),vec3(.35,.12,.9),smoothstep(0.,.14,d))*raggi*2.2*arco;
          col+=vec3(1.,.72,.45)*exp(-abs(d)*190.)*.8*arco;
        } else col=mondo(a,vUv);
        col=max(col,0.); col=min(col,vec3(24.));
        if(scia>.001){
          float s=sin(sciaGiro),o=cos(sciaGiro); vec2 v=q*(1.-sciaZoom); v=mat2(o,-s,s,o)*v; v.x/=rapporto;
          vec3 V=texture2D(vecchio,v+.5).rgb; col=max(col,V*scia)*.75+mix(col,V,scia)*.25;
        }
        gl_FragColor=vec4(col,1.);
      }`, { a: null, b: null, vecchio: null, k: 0, conB: 0, scia: 0, sciaZoom: 0, sciaGiro: 0, t: 0, rapporto: 1, quota: new THREE.Vector2(1, 1), orlo: new THREE.Vector2(1, 1) });
    this.mGiu = m(`uniform sampler2D a; uniform vec2 px; uniform float soglia;
      void main(){ vec3 c=vec3(0.); c+=texture2D(a,vUv+px*vec2(-1,-1)).rgb; c+=texture2D(a,vUv+px*vec2(1,-1)).rgb; c+=texture2D(a,vUv+px*vec2(-1,1)).rgb; c+=texture2D(a,vUv+px*vec2(1,1)).rgb; c+=texture2D(a,vUv).rgb*4.; c/=8.;
        if(soglia>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(soglia*.6,soglia*1.6,l); } gl_FragColor=vec4(c,1.); }`, { a: null, px: new THREE.Vector2(), soglia: 0 });
    this.mSu = m(`uniform sampler2D a,b; uniform vec2 px;
      void main(){ vec3 c=vec3(0.); c+=texture2D(a,vUv+px*vec2(-1,0)).rgb*2.; c+=texture2D(a,vUv+px*vec2(1,0)).rgb*2.; c+=texture2D(a,vUv+px*vec2(0,1)).rgb*2.; c+=texture2D(a,vUv+px*vec2(0,-1)).rgb*2.; c+=texture2D(a,vUv+px).rgb+texture2D(a,vUv-px).rgb+texture2D(a,vUv+px*vec2(1,-1)).rgb+texture2D(a,vUv+px*vec2(-1,1)).rgb;
        gl_FragColor=vec4(texture2D(b,vUv).rgb+c/12.,1.); }`, { a: null, b: null, px: new THREE.Vector2() });
    const f = { a: null, alone: null, t: 0, rapporto: 1 }; for (const k in NEUTRI) if (!k.startsWith('scia') && k !== 'soglia') f[k] = NEUTRI[k];
    this.mFine = m(`${RUMORE}
      uniform sampler2D a,alone; uniform float t,rapporto,bagliore,aberrazione,lente,onda,specchi,giro,grana,vignetta,saturazione,contrasto,esposizione,tinta,invertito;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){
        vec2 c=(vUv-.5)*vec2(rapporto,1.); float r=length(c);
        if(specchi>1.5){ float an=atan(c.y,c.x), s=6.28318/specchi; an=mod(an+giro,s); an=abs(an-s*.5); c=vec2(cos(an),sin(an))*r; }
        else if(giro!=0.){ float x=giro*(1.-smoothstep(0.,1.,r)); c=mat2(cos(x),-sin(x),sin(x),cos(x))*c; }
        /* la lente non deve mai uscire dal fotogramma, qualunque sia il rapporto */
        float qx=rapporto*rapporto*.25, fuori=max(1.,1.+max(lente*(qx-.25),max(0.,lente*qx)));
        c*=(1.+lente*(r*r-.25))/max(fuori,1.-lente*min(.25,.25-min(qx,.25)));
        c+=onda*.03*vec2(sin(c.y*11.+t*1.7),cos(c.x*9.+t*1.3));
        vec2 u=c/vec2(rapporto,1.); vec2 ab=u*(.004+.03*r*r)*aberrazione*2.;
        u=u+.5; u=1.-abs(1.-mod(u,2.));
        vec3 col=vec3(texture2D(a,u+ab).r,texture2D(a,u).g,texture2D(a,u-ab).b);
        col+=texture2D(alone,u).rgb*bagliore*.35; col*=esposizione;
        float l=dot(col,vec3(.2126,.7152,.0722)); col=max(mix(vec3(l),col,saturazione),0.);
        if(tinta!=0.){ vec3 k=vec3(.57735); float co=cos(tinta),si=sin(tinta); col=max(col*co+cross(k,col)*si+k*dot(k,col)*(1.-co),0.); }
        col=aces(col); col=clamp((col-.5)*contrasto+.5,0.,1.); col=mix(col,1.-col,invertito);
        col*=1.-vignetta*smoothstep(.3,1.05,length(vUv-.5)*1.5);
        col=pow(col,vec3(1./2.2)); col+=(h2(vUv*vec2(911.,733.)+fract(t)*7.)-.5)*grana;
        gl_FragColor=vec4(col,1.);
      }`, f);
    this.params = { ...NEUTRI };
  }

  bersaglio(w, h, fondo = false) {
    return new THREE.WebGLRenderTarget(Math.max(2, w), Math.max(2, h), { type: THREE.HalfFloatType, depthBuffer: fondo, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  }

  /* per il bagliore bastano 32 bit per punto invece di 64: è sfocato e non ha trasparenza */
  leggero(w, h) {
    if (!this.r.extensions.has('EXT_color_buffer_float')) return this.bersaglio(w, h);
    return new THREE.WebGLRenderTarget(Math.max(2, w), Math.max(2, h), { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  }

  misura(w, h) {
    this.tutti?.forEach((b) => b.dispose());
    this.A = this.bersaglio(w, h, true); this.B = this.bersaglio(w, h, true);
    this.F = [this.bersaglio(w, h), this.bersaglio(w, h)];
    this.giu = []; this.su = [];
    for (let i = 1; i <= 5; i++) { this.giu.push(this.leggero(w >> i, h >> i)); this.su.push(this.leggero(w >> i, h >> i)); }
    this.tutti = [this.A, this.B, ...this.F, ...this.giu, ...this.su];
    this.w = w; this.h = h;
  }

  passa(m, dove) { this.quad.material = m; this.r.setRenderTarget(dove); this.r.render(this.scena, this.cam); }

  /* quota: parte della risoluzione piena con cui disegnare i mondi */
  disegna({ a, b, k, postA, postB, stato, quota = 1 }) {
    const r = this.r, P = this.params, u = this.mUnisci.uniforms, v = 1 - Math.exp(-stato.dt * 6);
    for (const n in NEUTRI) {
      let m = postA[n] ?? NEUTRI[n]; if (postB) m += ((postB[n] ?? NEUTRI[n]) - m) * k;
      if (stato.calma && n in CALMI) m *= CALMI[n];
      /* numero di specchi e invertito sono netti, il resto è morbido */
      P[n] = n === 'specchi' || n === 'invertito' || n === 'giro' ? m : P[n] + (m - P[n]) * v;
    }
    const w = Math.max(2, Math.round(this.w * quota)), h = Math.max(2, Math.round(this.h * quota));
    this.A.viewport.set(0, 0, w, h); this.B.viewport.set(0, 0, w, h);
    u.quota.value.set(w / this.w, h / this.h); u.orlo.value.set((w - 0.5) / this.w, (h - 0.5) / this.h);
    let copre = false;
    if (b) {
      /* del mondo nuovo si disegna solo il riquadro dell'apertura; quando copre tutto, il vecchio si salta (stessi conti di mUnisci) */
      const rap = this.w / this.h, angolo = Math.hypot(rap, 1) / 2, R = Math.pow(k, 1.7) * (angolo + 0.35), sfrido = 0.0625 * (0.4 + R) + 0.015;
      const e = (R + sfrido) * (1 + 0.5 * (1 - k)), mx = Math.min(w, Math.ceil(e / rap * w) * 2 + 4), my = Math.min(h, Math.ceil(e * h) * 2 + 4);
      this.B.scissor.set(Math.floor((w - mx) / 2), Math.floor((h - my) / 2), mx + 1, my + 1); this.B.scissorTest = true;
      copre = R - sfrido > angolo;
      r.setRenderTarget(this.B); r.render(b.scena, b.camera);
    }
    if (!copre) { r.setRenderTarget(this.A); r.render(a.scena, a.camera); }
    this.F.reverse();
    u.a.value = this.A.texture; u.b.value = this.B.texture; u.vecchio.value = this.F[1].texture; u.k.value = k; u.conB.value = b ? 1 : 0;
    u.scia.value = Math.min(0.97, P.scia); u.sciaZoom.value = P.sciaZoom; u.sciaGiro.value = P.sciaGiro; u.t.value = stato.tempo % 1000; u.rapporto.value = this.w / this.h;
    this.passa(this.mUnisci, this.F[0]);
    let s = this.F[0], g = this.mGiu.uniforms;
    this.giu.forEach((d, i) => { g.a.value = s.texture; g.px.value.set(1 / s.width, 1 / s.height); g.soglia.value = i ? 0 : P.soglia; this.passa(this.mGiu, d); s = d; });
    const q = this.mSu.uniforms;
    for (let i = this.giu.length - 2; i >= 0; i--) { q.a.value = s.texture; q.b.value = this.giu[i].texture; q.px.value.set(1 / s.width, 1 / s.height); this.passa(this.mSu, this.su[i]); s = this.su[i]; }
    const f = this.mFine.uniforms; f.a.value = this.F[0].texture; f.alone.value = s.texture; f.t.value = stato.tempo % 1000; f.rapporto.value = this.w / this.h;
    for (const n in P) if (f[n]) f[n].value = P[n];
    this.passa(this.mFine, null);
  }
}
