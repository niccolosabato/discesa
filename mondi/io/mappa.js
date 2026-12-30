/* Come la mappa del volto copre la testa: metà sinistra e destra sono uguali,
   u va dal centro del viso alla nuca, v dalla cima al fondo; davanti è più fitta. */
/* sotto la testa, altre righe avvolgono il collo in orizzontale */
export const LARGO = 384, TESTA = 640, ALTO = 736, COLLO = [-6, -20.5, -10.8],  CENTRO = [0, 0.8, -7.5];
const A = 0.42, FI0 = 1.5, FI1 = -1.32, C = 0.51;          // C: v a cui la mappa è più fitta
const cub = (s, a) => a * s + (1 - a) * s * s * s;
export const yaw = (u) => Math.PI * cub(u, A);
const V0 = cub(-C / 0.55, 0.5), V1 = cub((1 - C) / 0.55, 0.5);
export const pitch = (v) => FI0 + (FI1 - FI0) * (cub((v - C) / 0.55, 0.5) - V0) / (V1 - V0);
/* riga e colonna della mappa -> origine e direzione del raggio */
export function raggioDi(x, y) { const u = (x + 0.5) / LARGO; if (y < TESTA) return [CENTRO, dir(u, (y + 0.5) / TESTA)]; const a = Math.PI * u, k = (y - TESTA + 0.5) / (ALTO - TESTA); return [[0, COLLO[0] + (COLLO[1] - COLLO[0]) * k, COLLO[2]], [Math.sin(a), 0, Math.cos(a)]]; }
export function dir(u, v) { const a = yaw(u), f = pitch(v), c = Math.cos(f); return [Math.sin(a) * c, Math.sin(f), Math.cos(a) * c]; }
/* le stesse formule per gli shader */
export const GLSL_MAPPA = `
vec3 dirMappa(vec2 m){ float a=3.14159265*(${A}*m.x+${(1 - A).toFixed(3)}*m.x*m.x*m.x); float s=(m.y-${C})/.55; float w=.5*s+.5*s*s*s;
  float f=${FI0.toFixed(4)}+(${(FI1 - FI0).toFixed(5)})*(w-(${V0.toFixed(6)}))/(${(V1 - V0).toFixed(6)}); float c=cos(f); return vec3(sin(a)*c,sin(f),cos(a)*c); }
const float SCALA_V=${(640 / 736).toFixed(6)};
vec2 tm(vec2 s){ return vec2(abs(s.x),s.y*SCALA_V); }
void raggioMappa(vec2 m,out vec3 o,out vec3 d){ if(m.y>1.00001){ float a=3.14159265*m.x; o=vec3(0.,mix(${COLLO[0].toFixed(1)},${COLLO[1].toFixed(1)},(m.y-1.)/.15),${COLLO[2].toFixed(1)}); d=vec3(sin(a),0.,cos(a)); } else { o=vec3(0.,.8,-7.5); d=dirMappa(m); } }
`;
