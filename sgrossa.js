/*
  Sgrossatura dei raggi. Prima del disegno vero lo stesso shader gira su una
  griglia piccola (define SGROSSA) e per ogni cella avanza finché un cono largo
  quanto la cella è di sicuro nel vuoto. Il disegno vero riparte da lì.
  Lo shader scrive vec4(distanza, passi, luce raccolta, 0) e legge con sgrossato().
*/
import * as THREE from './lib/three.module.js';

const CELLE = 30000;

/* da mettere in testa agli shader che la usano */
export const SGROSSATO = `
uniform float uRag;                      // raggio del cono a distanza 1
#ifndef SGROSSA
uniform highp sampler2D tSgrossa;
/* la distanza si legge netta (è sicura solo nella sua cella), il resto sfumato */
vec4 sgrossato(vec2 uv){ ivec2 m=textureSize(tSgrossa,0); return vec4(texelFetch(tSgrossa,clamp(ivec2(uv*vec2(m)),ivec2(0),m-1),0).r,texture(tSgrossa,uv).gba); }
#endif
`;

export async function sgrossa(renderer, scena, camera, mesh, stato) {
  const b = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const m = mesh.material, u = m.uniforms;
  u.tSgrossa = { value: b.texture }; u.uRag = { value: 0 };
  const mPre = new THREE.ShaderMaterial({ vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: u, defines: { ...m.defines, SGROSSA: 1 }, depthTest: false, depthWrite: false });
  const pre = new THREE.Mesh(mesh.geometry, mPre), sola = new THREE.Scene(); pre.frustumCulled = false; sola.add(pre);
  const s = {
    attiva: true, tangente: 1,           // tangente di mezzo campo visivo in verticale: la aggiorna il mondo
    prima() {
      if (!mesh.visible) return;
      const h = Math.max(8, Math.round(Math.sqrt(CELLE / stato.rapporto))), w = Math.max(8, Math.round(h * stato.rapporto));
      if (b.width !== w || b.height !== h) b.setSize(w, h);
      u.uRag.value = 1.4143 * s.tangente / h;
      const corrente = renderer.getRenderTarget();
      renderer.setRenderTarget(b); if (s.attiva) renderer.render(sola, camera); else renderer.clear();
      renderer.setRenderTarget(corrente);
    },
    libera() { b.dispose(); mPre.dispose(); },
  };
  const altra = scena.onBeforeRender;
  scena.onBeforeRender = (...a) => { altra.apply(scena, a); s.prima(); };
  (scena.userData.sgrossature ??= []).push(s);
  const corrente = renderer.getRenderTarget(); renderer.setRenderTarget(b);
  const pronta = renderer.compileAsync(sola, camera); renderer.setRenderTarget(corrente);
  await pronta.catch(() => {});
  return s;
}
