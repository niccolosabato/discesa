/* Uccelli di luce: bianchi da contare, dorati da ignorare. Vivono davanti alla telecamera, sempre in vista. */
export const MAX = 10;
const CORSA = `
uniform vec4 uA[${MAX}], uB[${MAX}]; uniform float uRap; attribute float aI;
vec3 via(vec4 a, vec4 b, float k){ vec2 m=b.xy; vec2 p=mix(mix(a.xy,m,k),mix(m,a.zw,k),k); return vec3(p,-10.); }`;
export function creaUccelli(THREE, U) {
  const uA = { value: [] }, uB = { value: [] }; for (let i = 0; i < MAX; i++) { uA.value.push(new THREE.Vector4()); uB.value.push(new THREE.Vector4(0, 0, -1, 0)); }
  U = { ...U, uA, uB };
  /* corpo e ali: (x lungo il volo, y apertura) */
  const S = [], I = [], T = [], TI = [];
  const ala = [[0.5, 0, 0], [0.16, 0.1, 0], [-0.12, 0.09, 0], [0.2, 0.55, 0.5], [-0.06, 0.5, 0.5], [-0.28, 1.15, 1]];
  const tri = [[0, 1, 2], [1, 3, 2], [3, 4, 2], [3, 5, 4]];
  for (let i = 0; i < MAX; i++) {
    for (const v of [1, -1]) for (const t of tri) for (const k of t) { S.push(ala[k][0], ala[k][1] * v, ala[k][2]); I.push(i); }
    for (const q of [[0.5, 0], [-0.75, 0.13], [-0.75, -0.13]]) { S.push(q[0], q[1], 0); I.push(i); }
    const N = 22; for (let j = 0; j < N; j++) for (const [a, b] of [[j, -1], [j + 1, -1], [j + 1, 1], [j, -1], [j + 1, 1], [j, 1]]) { T.push(a / N, b, 0); TI.push(i); }
  }
  const geo = (p, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aI', new THREE.Float32BufferAttribute(i, 1)); return g; };
  const op = { uniforms: U, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide };
  const tinta = 'vec3 tinta(float o){ return o>.5?vec3(1.,.4,.025)*1.25:vec3(3.6,3.7,3.9); }';
  const corpo = new THREE.Mesh(geo(S, I), new THREE.ShaderMaterial({ ...op, vertexShader: `${CORSA}${tinta} varying vec3 vC; varying float vA;
    void main(){ int i=int(aI+.5); vec4 a=uA[i],b=uB[i]; float k=b.z; vec3 p=via(a,b,k), q=via(a,b,k+.01); vec2 d=normalize(q.xy-p.xy+vec2(1e-5,0.));
      float bat=sin(b.w*1.+k*38.), ap=position.y*(.72+.28*bat*position.z); vec2 l=vec2(position.x+abs(position.y)*bat*.22,ap)*.78;
      p.xy+=d*l.x+vec2(-d.y,d.x)*l.y+vec2(0.,abs(position.y)*bat*.26);
      vC=tinta(step(50.,b.w)); vA=smoothstep(0.,.06,k)*smoothstep(1.,.92,k); gl_Position=k<0.||k>1.?vec4(2.,2.,2.,1.):projectionMatrix*vec4(p,1.); }`,
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ gl_FragColor=vec4(vC,vA); }' }));
  const coda = new THREE.Mesh(geo(T, TI), new THREE.ShaderMaterial({ ...op, blending: THREE.AdditiveBlending, vertexShader: `${CORSA}${tinta} varying vec3 vC;
    void main(){ int i=int(aI+.5); vec4 a=uA[i],b=uB[i]; float k=b.z, j=max(k-position.x*.26,0.); vec3 p=via(a,b,j), q=via(a,b,j+.01); vec2 d=normalize(q.xy-p.xy+vec2(1e-5,0.));
      p.xy+=vec2(-d.y,d.x)*position.y*.12*(1.-position.x); vC=tinta(step(50.,b.w))*.38*pow(1.-position.x,1.6)*smoothstep(0.,.1,k)*smoothstep(1.,.9,k);
      gl_Position=k<0.||k>1.?vec4(2.,2.,2.,1.):projectionMatrix*vec4(p,1.); }`,
    fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor=vec4(vC,1.); }' }));
  const g = new THREE.Group(); g.add(coda, corpo); g.traverse((o) => { o.frustumCulled = false; }); coda.renderOrder = 8; corpo.renderOrder = 9;
  return { gruppo: g, uA: uA.value, uB: uB.value };
}
