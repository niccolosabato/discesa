/* Il cielo in fondo al pozzo: tempesta al tramonto, funzione della sola direzione. */
export const CIELO = `
uniform float uT, uFlusso, uSpento, uCuore; uniform vec3 uC0, uC1, uC2, uC3;
float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec3 cielo(vec3 d){
  float th=atan(length(d.xy),-d.z), l=log(th+.02);
  float a=atan(d.y,d.x)+l*1.5+uFlusso*.12;
  vec3 q=vec3(cos(a)*2.6,sin(a)*2.6,l*2.2-uFlusso*.35);
  float n=n3(q)*.55+n3(q*2.3+7.)*.3+n3(q*vec3(5.,5.,3.)+3.)*.15;
  float nubi=smoothstep(.3,.72,n);
  float k=th+(n-.5)*.32*smoothstep(0.,.3,th);
  vec3 c=mix(uC0,uC1,smoothstep(.0,.2,k)); c=mix(c,uC2,smoothstep(.16,.52,k)); c=mix(c,uC3,smoothstep(.42,1.15,k));
  c*=.5+.85*nubi; c+=uC1*pow(nubi,3.)*.3*smoothstep(.9,.2,k);
  c+=uC0*uCuore*exp(-th*th*90.)*(.8+.2*sin(uT*.9));
  vec3 notte=vec3(.003,.006,.014)+vec3(.05,.022,.05)*exp(-th*2.2)*n*(.4+uCuore)+vec3(1.,.36,.12)*uCuore*.35*exp(-th*9./(.4+uCuore))+vec3(1.,.66,.34)*uCuore*exp(-th*th*260./(.2+uCuore*uCuore));
  return mix(c,notte,uSpento);
}`;
export function creaCielo(THREE, U) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; ${CIELO} void main(){ gl_FragColor=vec4(cielo(normalize(vD)),1.); }` }));
  m.renderOrder = 0; m.frustumCulled = false; return m;
}
