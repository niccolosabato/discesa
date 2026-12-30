/* Pesci volanti luminosi, grandi come autobus: geometria tornita e nuoto nel vertex shader. */
export function pesci(THREE, tR, quanti) {
  const P = [], Q = [], I = []; const S = 34, G = 22;   // Q: lungo 0-1, attorno 0-1, tipo (0 corpo, 1 pinna)
  const largo = (t) => 0.20 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.8) * (1 - 0.45 * t) + 0.012;
  const alto = (t) => 0.36 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.60)), 0.75) * (1 - 0.35 * t) + 0.02;
  for (let i = 0; i <= S; i++) for (let j = 0; j <= G; j++) { const t = i / S, a = j / G * Math.PI * 2; P.push(Math.sin(a) * largo(t), Math.cos(a) * alto(t), t * 2 - 1); Q.push(t, j / G, 0); }
  for (let i = 0; i < S; i++) for (let j = 0; j < G; j++) { const a = i * (G + 1) + j, b = a + G + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  /* pinne: ventagli (radice da A a B, punte spostate di D) */
  const pinna = (A, B, D1, D2, n = 8, m = 5) => { const o = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, v = j / m, e = v * (0.86 + 0.14 * Math.cos(u * Math.PI * n)); for (let k = 0; k < 3; k++) P.push(A[k] + (B[k] - A[k]) * u + (D1[k] + (D2[k] - D1[k]) * u) * e); Q.push(u, v, 1); }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } };
  pinna([0, 0.02, 0.9], [0, -0.02, 0.9], [0, 0.62, 0.62], [0, -0.55, 0.55], 12);
  pinna([0, 0.33, -0.35], [0, 0.10, 0.5], [0, 0.42, 0.35], [0, 0.10, 0.25], 10);
  for (const s of [1, -1]) { pinna([s * 0.17, -0.04, -0.42], [s * 0.17, -0.10, -0.12], [s * 1.35, 0.30, 0.10], [s * 0.55, 0.05, 0.75], 10); pinna([s * 0.08, -0.26, 0.0], [s * 0.06, -0.2, 0.2], [s * 0.30, -0.25, 0.2], [s * 0.1, -0.12, 0.35], 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeVertexNormals();
  const seme = new Float32Array(quanti).map((_, i) => (i * 0.618) % 1); g.setAttribute('aSeme', new THREE.InstancedBufferAttribute(seme, 1));
  const u = { uT: { value: 0 }, uVelo: { value: 1 }, tR: { value: tR }, uBase: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, side: THREE.DoubleSide, vertexShader: `
    attribute vec3 aQ; attribute float aSeme; uniform float uT; varying vec3 vQ,vN,vV,vM; varying float vS;
    void main(){ vQ=aQ; vS=aSeme; vec3 p=position; float k=(p.z+1.)*.5; float f=uT*2.2+aSeme*40.;
      if(aQ.z>.5&&abs(p.x)>.1){ p.y+=aQ.y*aQ.y*.38*sin(f*.8-aQ.x*1.5); }
      p.x+=sin(f-k*3.6)*.20*k*k; p.y+=sin(f*.5-k*2.)*.04;
      vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vM=w.xyz; vV=cameraPosition-w.xyz; vN=mat3(modelMatrix)*mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; precision highp sampler3D; uniform float uT,uVelo,uBase; uniform sampler3D tR; varying vec3 vQ,vN,vV,vM; varying float vS;
    vec3 pal(float t){ return .5+.5*cos(6.28318*(t+vec3(0.,.33,.67))); }
    void main(){ vec3 N=normalize(vN),V=normalize(vV); if(dot(N,V)<0.) N=-N; float fr=pow(1.-max(0.,dot(N,V)),2.); float dist=length(vV);
      vec3 A=mix(vec3(.05,.95,1.25),vec3(1.5,.35,.75),step(.45,vS)); A=mix(A,vec3(1.6,.85,.25),step(.8,vS)); vec3 c; float a=1.;
      if(vQ.z<.5){ float t=vQ.x,v=vQ.y; vec2 s=vec2(t*34.,v*22.); s.y+=.5*mod(floor(s.x),2.); vec2 f=fract(s)-.5; float sq=smoothstep(.62,.30,length(f-vec2(-.25,0.))); float lato=abs(sin(v*6.28318));
        float n=texture(tR,vec3(t*.9,v*2.,vS)).r; float on=.55+.45*sin(uT*1.6-t*11.+vS*20.);
        c=mix(vec3(.03,.02,.12),A*.30,sq*(.4+n))+A*sq*sq*on*.55*smoothstep(.45,.75,n+.12);
        float riga=exp(-pow((v<.5?v-.25:v-.75)*26.,2.)); float per=smoothstep(.30,.12,length(vec2(fract(t*18.)-.5,(v<.5?v-.25:v-.75)*7.))); c+=(vec3(1.6,1.5,1.3)*per*1.3+A*riga*.6)*(.5+.8*on)*smoothstep(.2,.3,t);
        c+=vec3(.9,.6,.9)*fr*.7+A*smoothstep(.55,1.,cos(v*6.28318-3.14159))*.25;
        vec2 e=vec2((t-.115)*2.,((v<.5?v-.20:v-.80)*(v<.5?1.:-1.))*1.9); float r=length(e); c=mix(c,vec3(1.8,1.25,.5),smoothstep(.062,.056,r)); c=mix(c,vec3(.01),smoothstep(.036,.031,r)); c+=2.*smoothstep(.013,.008,length(e-vec2(-.012,.016)));
        c*=1.-.8*smoothstep(.006,.0,abs(t-.19-.03*lato))*step(.3,lato);
      } else { float raggi=smoothstep(.35,.0,abs(fract(vQ.x*13.)-.5)); c=A*(.25+1.1*raggi*(1.-.4*vQ.y))+vec3(1.,.8,1.2)*smoothstep(.85,1.,vQ.y)*.7; a=mix(.85,.22+.4*raggi,vQ.y)*smoothstep(2.,7.,dist); }
      c=mix(c,vec3(.14,.04,.2),1.-exp(-dist*.026)); a*=smoothstep(-1.1,.25,vM.y-uBase)*uVelo*smoothstep(48.,34.,dist)*smoothstep(1.,3.2,dist); if(a<.01) discard; gl_FragColor=vec4(c,a); }` });
  const mesh = new THREE.InstancedMesh(g, m, quanti); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.u = u;
  const O = new THREE.Object3D(); const L = 54;
  const rnd = Array.from({ length: quanti }, (_, i) => ({ z: (i + 0.5) / quanti * L, x: (i % 2 ? 1 : -1) * (1.9 + 3.6 * ((i * 0.377) % 1)), f: i * 2.4, s: 1.05 + 0.9 * ((i * 0.71) % 1), v: 0.25 + 0.2 * ((i * 0.53) % 1) }));
  mesh.muovi = (dist, t, alt) => { rnd.forEach((r, i) => {
    const z = ((r.z + dist * (1 - r.v) + 0) % L) - L + 6;      // relativo a chi cade: vengono incontro e passano accanto
    const w = z * 0.17 + r.f + t * 0.10, y = 0.35 + 1.25 * Math.sin(w), dy = 1.25 * 0.17 * Math.cos(w);
    O.position.set(r.x + 0.7 * Math.sin(w * 0.7), y, z); O.rotation.set(-Math.atan(dy) * 1.6, 0.25 * Math.sin(w * 0.9) * -1 + (r.x > 0 ? 0.35 : -0.35), 0.25 * Math.sin(w * 1.1)); O.scale.setScalar(r.s); O.updateMatrix(); mesh.setMatrixAt(i, O.matrix); });
    mesh.instanceMatrix.needsUpdate = true; u.uT.value = t; };
  return mesh;
}
