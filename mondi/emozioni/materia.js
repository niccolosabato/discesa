/* La materia che sente: un solo campo di distanza che attraversa quattro stati.
   0 gioia, 1 paura, 2 rabbia, 3 amore. uA e uB sono gli stati fusi, uK quanto. */

export const VERT = 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 0., 1.); }';

export const FRAG = SGROSSATO => /* glsl */`
precision highp float;
${SGROSSATO}varying vec2 vP;
uniform sampler2D uTex;
uniform vec3 uRo, uDito, uSu, uDestra, uAvanti;
uniform vec2 uCampo;
uniform vec4 uUrto0, uUrto1;          // centro, raggio
uniform vec2 uForza;                  // ampiezza delle due onde d'urto
uniform float uT, uK, uBat, uFase, uPreme, uPaura, uNucleo, uSep, uApri, uCadi, uAng, uPressione, uPasso, uFesta;
uniform int uA, uB;

const float TAU = 6.2831853;
float sat(float x){ return clamp(x, 0., 1.); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h*h*k*.25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
mat2 rot(float a){ float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
float h1(float n){ return fract(sin(n*127.1)*43758.545); }
vec3 h3(vec3 p){ p = fract(p*vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx)*p.zyx); }
vec2 via(float z){ return vec2(sin(z*.31)*.38, cos(z*.23)*.30); }
vec3 iride(float x){ return .5 + .5*cos(TAU*(x + vec3(0., .33, .62))); }

/* battito: due colpi ravvicinati, che corrono lungo la materia */
float polso(float f){ f = fract(f); float a = f*9., b = max(f - .24, 0.)*10.; return a*a*exp(2. - 2.*a) + .55*b*b*exp(2. - 2.*b); }

/* ---- 0 gioia: corolle una dentro l'altra, che si aprono avvicinandosi ---- */
float bolle(vec3 q){
  vec3 s = vec3(q.xy, q.z + uT*.10)/1.15, c = floor(s), f = s - c - .5;
  vec3 h = h3(c + 7.);
  vec2 asse = c.xy + .5;
  float lon = length(asse);
  float R = (.05 + .27*h.x*h.x)*smoothstep(.65, 1.1, lon + h.y*.25)*smoothstep(.45, 1.6, (c.z + .5)*1.15 - uT*.10 - uRo.z);   // vicino all'occhio si sciolgono
  f -= (h - .5)*.34;                                         // sempre intera dentro la sua cella
  return R < .02 ? .45 : min((length(f) - R)*1.12, .52);
}
float gioia(vec3 q, float zr, float dito){
  float r = length(q.xy), a = atan(q.y, q.x), d = 9.;
  const float L = 1.55;
  float base = floor(q.z/L);
  for(int i = 0; i < 2; i++){
    float id = base + float(i);
    float lz = q.z - id*L - dito*.42;
    if(lz > .75){ d = min(d, (lz - .45)*.74); continue; }      // lontano dalla corolla: niente conti
    float dist = id*L - uRo.z;
    float ap = 1. - smoothstep(.2, 9.5, dist);             // 0 bocciolo, 1 fiore aperto
    float n = 7. + 2.*mod(id, 3.);
    float af = a + id*1.13 + uT*.07*(mod(id, 2.)*2. - 1.) + .10*sin(r*2.2 - uT*.7);
    float pas = TAU/n; af = mod(af + pas*.5, pas) - pas*.5;
    vec2 v = r*vec2(sin(af), cos(af));
    float r0 = .10 + .72*ap*ap;
    float y = v.y - r0, H = 1.05 + .35*ap;
    float w = r0*.24 + 3.1/n + .08*sin(id*2.7);
    float yy = y/H;
    float f = -.95*(1. - ap*.75)*yy*yy*1.2 + .34*yy*yy*yy - 1.1*v.x*v.x + .03*sin(yy*9. - uT*1.6 + id)*yy;
    float e = (length(vec2(v.x/w, yy - .95)) - 1.)*min(w, H)*.8;
    float g = (abs(lz - f) - .035 - .05*(1. - sat(yy)))*.74;
    d = min(d, length(max(vec2(e + .07, g + .03), 0.)) + min(max(e + .07, g + .03), 0.) - .05);
  }
  float muro = 3.1 + .35*sin(a*3. + q.z*.7) + .25*sin(a*5. - q.z*1.1 + uT*.4) - r;
  d = smin(d, muro*.8, .7);
  return smin(d, bolle(q), .16);
}

/* ---- 1 paura: gola, pori, aculei ---- */
const float GIRI = 24., FITTO = 3.6;
float raggioGola(float a, float z, float zr){
  float an = .5 + .5*sin(z*1.9 + .8*sin(z*.6));
  float R = 1.18 + .15*sin(uT*1.25 - z*.55) - .24*an*an*an - .16*uPaura;
  R += .07*sin(a*3. + z*.8 + uT*.3) + .045*sin(a*7. - z*1.7);
  return R*mix(1., .13, smoothstep(2.0, 7.5, zr));
}
vec2 cellaGola(float a, float z, out vec2 id){
  vec2 u = vec2(a/TAU*GIRI, z*FITTO);
  u.x += .5*mod(floor(u.y), 2.);
  id = floor(u); id.x = mod(id.x, GIRI);
  return fract(u) - .5;
}
float paura(vec3 q, float zr, float dito){
  float r = length(q.xy), a = atan(q.y, q.x);
  float d = raggioGola(a, q.z, zr) - r;
  if(d < .75){
    vec2 id, c = cellaGola(a, q.z, id);
    float l = dot(c, c);
    float gonfio = sat(1. - l*5.2);
    d -= .055*gonfio*gonfio*(3. - 2.*gonfio);
    vec2 k = .5 - abs(c);                                   // gli aculei stanno negli angoli fra i pori
    float al = (.05 + .60*dito*dito)*(.6 + .4*h1(id.x + id.y*3.1));
    float s = sat(1. - length(k)*2.9);
    d -= al*s*s*sqrt(s + .001);
    d *= mix(.74, .46, sat(dito*1.6));
  }
  return d;
}

/* ---- 2 rabbia: crosta spezzata su un nucleo che preme ---- */
float crosta(float bordo){ return smoothstep(.0, .42, bordo); }
vec2 uvMuro(vec3 q){ return vec2(atan(q.y, q.x)/TAU*2., q.z*.17); }
vec2 uvNucleo(vec3 n){ return n.xy/(1. + abs(n.z))*.42*(n.z > 0. ? -1. : 1.) + vec2(.21, .37 + uT*.004); }
float rabbia(vec3 q, float zr, out float qual){
  float r = length(q.xy);
  float d = 2.45 + .35*sin(q.z*.9) - r - .25*uPressione;
  float pr = fract(uFase)*7.;                                // l'onda del nucleo corre sui muri
  float dn = length(vec3(q.xy, zr - uNucleo));
  d -= .22*exp(-pow((dn - 1. - pr)*2.2, 2.))*exp(-pr*.25);
  if(d < 1.1){
    vec4 t = textureLod(uTex, uvMuro(q), 2.);
    d -= crosta(t.g)*(.26 + .36*t.b) + .16*t.r;
    d *= .50;
  } else d -= .7;
  qual = 0.;
  vec3 c = vec3(q.xy, zr - uNucleo);
  float R = 1.05 + .10*uBat, e = length(c) - R - .45;
  if(e < .25){
    vec3 n = c/max(length(c), .001);
    n.xy = rot(uT*.05)*n.xy;
    vec4 t = textureLod(uTex, uvNucleo(n), 1.);
    e = (length(c) - R - crosta(t.g)*(.15 + .22*t.b + .16*uBat) - .05*t.r)*.58;
  }
  if(e < d) qual = 1.;
  return smin(d, e, .25);
}

/* ---- 3 amore: due masse che si cercano ---- */
vec3 centro(float s){
  float a = uAng; vec3 o = vec3(cos(a), sin(a)*.42, sin(a)*.65)*uSep*s;
  return vec3(0., 0., uNucleo) + o;
}
float onde(vec2 u){
  return .16*sin(u.x*.9 + uT*.5) + .13*sin(u.y*1.1 - uT*.62 + .8*sin(u.x*.6)) + .07*sin(dot(u, vec2(1.7, 1.3)) + uT*.9) + .035*sin(dot(u, vec2(-3.1, 2.3)) - uT*1.3);
}
float amore(vec3 q, float zr, out float caldo, out float mare){
  vec3 p = vec3(q.xy, zr);
  vec3 A = p - centro(1.), B = p - centro(-1.);
  float tr = .055*(sin(p.x*3.4 + uT*1.1)*sin(p.y*3.1 - uT*.8)*sin(p.z*2.9 + uT*.6)) + .006*sin(p.x*8. + uT)*sin(p.y*7. - uT*1.2);
  float R = .92 + .10*uBat;
  /* ogni massa si allunga verso l'altra */
  float da = length(A) - R, db = length(B) - R*.94;
  caldo = sat(.5 + (db - da)*.55);
  float d = smin(da, db, .95) + tr;
  if(uApri > 0.){                                            // la fusione ci inghiotte e si apre nel mezzo
    vec3 c = p - vec3(0., 0., uNucleo);
    float an = atan(c.y, c.x), r = length(c.xy);
    float Rg = .85 + 3.6*smoothstep(0., .55, uApri), sch = mix(1., 2.6, smoothstep(0., .5, uApri));
    float ell = (length(vec3(c.xy, c.z*sch)) - Rg)/mix(1., 1.9, sat(uApri*2.));
    float bu = smoothstep(.22, 1., uApri);
    float Rb = -.75 + 2.3*bu + (.10*sin(an*3. + c.z*1.3 + uT*.6) + .07*sin(an*7. - c.z*2.1 - uT*.5) + .035*sin(an*17. + sin(r*4. + uT)*1.5 + c.z*3.))*(.4 + r*.5);
    float to = smax(ell + tr*1.6, Rb - r, .9);
    d = mix(d, to*.8, smoothstep(0., .12, uApri));
    caldo = mix(caldo, .5 + .5*sin(an + uAng + r*.8), smoothstep(0., .5, uApri));
  }
  float h = 1.75 + uApri*uApri*7.;
  float m = (h - abs(q.y) - onde(vec2(q.x + (q.y > 0. ? 4. : 0.), q.z*.9)) + .09*exp(-pow((length(p.xz - vec2(0., uNucleo)) - 1.2 - fract(uFase)*5.)*2., 2.))*(1. - fract(uFase)))*.82;
  mare = m < d ? 1. : 0.;
  return smin(d, m, .55);
}

/* la trasformazione arriva dal fondo e risale verso chi guarda */
float fusione(float zr){ return smoothstep(0., 1., uK*2.1 - 1.1*(1. - sat(zr/7.))); }

float gQual, gCaldo, gMare;
float stato(int s, vec3 q, float zr, float dito){
  if(s == 0) return gioia(q, zr, dito);
  if(s == 1) return paura(q, zr, dito);
  if(s == 2) return rabbia(q, zr, gQual);
  return amore(q, zr, gCaldo, gMare);
}
float urto(vec3 p, vec4 u, float f){ if(f < .004) return 0.; float x = (length(p - u.xyz) - u.w)*3.2; return f*(1. - .5*x)*exp(-x*x); }

float mappa(vec3 p){
  float zr = p.z - uRo.z;
  vec3 q = vec3(p.xy - via(p.z), p.z);
  vec3 v = p - uRo;
  float lungo = max(dot(v, uDito), .05), fuori = length(v - uDito*lungo)/(.11 + .16*lungo);
  float dito = exp(-fuori*fuori);
  float k = fusione(zr), d;
  if(k < .001) d = stato(uA, q, zr, dito*uPreme);
  else if(k > .999) d = stato(uB, q, zr, dito*uPreme);
  else d = mix(stato(uA, q, zr, dito*uPreme), stato(uB, q, zr, dito*uPreme), k);
  /* il dito affonda e solleva un orlo; il battito e gli urti passano ovunque */
  d += uPreme*min(.10 + .05*lungo, .32)*(dito - .55*exp(-pow(fuori - 1.75, 2.)*2.5))*uFesta;
  d -= .055*polso(uFase - zr*.045);
  d -= urto(p, uUrto0, uForza.x) + urto(p, uUrto1, uForza.y);
  return smax(d, .42 - length(v), .25);                      // mai toccare l'occhio
}

vec3 normale(vec3 p, float e){
  const vec2 k = vec2(1., -1.);
  return normalize(k.xyy*mappa(p + k.xyy*e) + k.yyx*mappa(p + k.yyx*e) + k.yxy*mappa(p + k.yxy*e) + k.xxx*mappa(p + k.xxx*e));
}

/* ---- cieli: la luce che riempie ogni stato ---- */
vec3 stelle(vec3 rd){
  vec3 c = vec3(0.);
  vec2 u = rd.xy/max(rd.z, .15);
  float a = atan(u.y, u.x), l = length(u);
  for(int i = 0; i < 3; i++){
    float f = float(i), z = 1./(l + .03)*(.55 + .2*f) + uCadi*(1.2 + f*.5);
    vec2 g = vec2(a/TAU*(34. + 14.*f), z*2.2), id = floor(g); g = fract(g) - .5;
    vec3 h = h3(vec3(id, f*17.));
    g -= (h.xy - .5)*.6; g.x *= max(l, .15)*2.6;
    c += (h.z > .70 ? 1. : 0.)*exp(-dot(g, g)*(260. - 60.*f))*mix(vec3(1., .75, .55), vec3(.6, .7, 1.4), h.x)*(1. + 2.*h.y);
  }
  vec4 n = textureLod(uTex, u*.07 + .3, 2.);
  return c*smoothstep(.03, .40, l) + vec3(.035, .008, .085)*n.r*n.r*2.2;
}
vec3 cielo(int s, vec3 rd){
  float c = max(dot(rd, uAvanti), 0.);
  if(s == 0){ float x = c*c; x *= x; return mix(mix(vec3(.02, .24, .36), vec3(.72, .08, .20), smoothstep(.35, .90, c)), vec3(.98, .40, .10), x*x*x) + vec3(1.2, .8, .35)*pow(c, 160.); }
  if(s == 1) return vec3(.002, .008, .012);
  if(s == 2) return mix(vec3(.03, .002, .002), vec3(.55, .05, .008), pow(c, 7.));
  vec3 o = mix(vec3(.40, .075, .075), vec3(.016, .012, .13), smoothstep(-.28, .30, rd.y));
  o += vec3(1.3, .52, .16)*exp(-abs(rd.y + .02)*13.)*.45;
  return o*(1. - smoothstep(0., .85, uApri)) + (vec3(.006, .004, .016) + stelle(rd))*smoothstep(.30, .8, uApri);
}
/* riflesso: grandi finestre di luce morbide, come su una mucosa */
float lampade(vec3 r){
  float a = .5 + .5*sin(r.x*2.6 + 1.)*sin(r.y*3.1 + uT*.2), b = max(dot(r, normalize(vec3(-.5, .75, -.35))), 0.);
  a *= a; a *= a; b *= b; b *= b; b *= b;
  return a*.7 + b*b*1.1;
}

vec3 tinta(int s, vec3 p, vec3 rd, vec3 n, float t, float ao, float spess){
  float zr = p.z - uRo.z; vec3 q = vec3(p.xy - via(p.z), p.z);
  vec3 v = -rd, rf = reflect(rd, n);
  float nv = sat(dot(n, v)), fr = pow(1. - nv, 4.);
  vec3 P = uRo + uDito*1.35, l = P - p; float dl = length(l); l /= dl;
  if(s == 0){
    float r = length(q.xy), a = atan(q.y, q.x), strato = floor(q.z/1.55 + .42);
    float ap = 1. - smoothstep(.2, 9.5, strato*1.55 - uRo.z), y = sat((r - .10 - .72*ap*ap)/(1.7 + .5*ap));
    float h = mod(strato, 4.);
    /* ogni corolla sfuma dalla gola alla punta */
    vec3 gola = h < .5 ? vec3(1., .42, .01) : h < 1.5 ? vec3(.95, .02, .16) : h < 2.5 ? vec3(1., .10, .02) : vec3(.0, .22, .62);
    vec3 punta = h < .5 ? vec3(1., .07, .10) : h < 1.5 ? vec3(1., .26, .42) : h < 2.5 ? vec3(1., .55, .03) : vec3(.02, .85, .62);
    vec4 tx = textureLod(uTex, vec2(a/TAU*2., r*.16 + strato*.3), 1.);
    vec3 petalo = mix(gola, punta, smoothstep(.0, .75, y + (tx.r - .5)*.35));
    petalo *= .50 + .65*tx.a;
    float b = bolle(q), bolla = smoothstep(.17, .07, b);
    vec3 L = normalize(vec3(-.35, .75, -.55));
    float dif = .5 + .5*dot(n, L);
    vec3 luce = petalo*dif*dif*.62*ao;
    vec3 filtra = petalo*(petalo*.7 + .3)*spess*(.85 + .30*uBat);              // luce che attraversa il petalo
    vec3 iri = iride(nv*1.3 + tx.r*.8 + y*.5 + uT*.03);
    vec3 c = luce + filtra*(.35 + .65*ao) + iri*(fr*.75 + .055)*ao + cielo(0, rf)*(.02 + .30*fr)*ao;
    /* bolla: quasi vetro, con il fondo capovolto dentro */
    vec3 film = iride(nv*1.7 + n.y*.45 + tx.r*.4 + uT*.05);
    vec3 dentro = cielo(0, normalize(rd - n*.75))*.40;
    vec3 sfera = dentro*(.20 + .8*nv*nv) + film*(pow(1. - nv, 1.7)*.95 + .07);
    c = mix(c, sfera, bolla);
    float sp = pow(sat(dot(rf, L)), 70.);
    c += (sp*1.5 + lampade(rf)*(.07 + .35*bolla)*ao)*vec3(1., .95, .88);
    return c + petalo*.22*exp(-dl*dl*2.5);
  }
  if(s == 1){
    float a = atan(q.y, q.x); vec2 id, c = cellaGola(a, q.z, id);
    float hh = h1(id.x*1.7 + id.y*7.3), R = max(length(q.xy), .2);
    vec4 tx = textureLod(uTex, vec2(a/TAU*3., q.z*.25), 1.);
    vec3 pelle = mix(vec3(.012, .030, .085), vec3(.050, .095, .060), tx.r)*(.6 + .8*tx.a);
    /* ogni poro è un occhio: la pupilla cerca il dito */
    vec3 tang = vec3(-sin(a), cos(a), 0.);
    vec2 verso = vec2(dot(l, tang), l.z);
    vec2 sg = verso*.17;
    float sbatti = smoothstep(.0, .06, abs(fract(uT*(.10 + .08*hh) + hh*9.) - .5) - .012);
    float apre = sbatti*smoothstep(.12, .4, hh + .25)*(.55 + .45*smoothstep(2.6, .6, dl));
    vec2 e = c*vec2(TAU*R/GIRI*FITTO, 1.);                   // corregge la forma della cella
    float orlo = length(vec2(e.x, e.y/max(apre, .05))) - .30;
    float occhio = smoothstep(.02, -.02, orlo)*step(.10, apre);
    float ir = length(e - sg), pup = smoothstep(.075, .055, ir), iri = smoothstep(.165, .14, ir);
    float raggi = .6 + .4*sin(atan(e.y - sg.y, e.x - sg.x)*13. + hh*20.);
    vec3 bulbo = mix(vec3(.30, .34, .24)*(1. - .5*smoothstep(.1, .3, length(e))), vec3(.20, .36, .03)*raggi*smoothstep(.04, .16, ir), iri);
    bulbo = mix(bulbo, vec3(.0), pup);
    vec3 al = mix(pelle, bulbo, occhio);
    al *= mix(1., .35, smoothstep(.05, .0, abs(orlo))*(1. - occhio));
    float att = 1./(1. + dl*dl*2.0)*exp(-dl*.50);
    float dif = sat(dot(n, l)*.75 + .25);
    vec3 lu = vec3(.62, .95, .95)*6.0*att;
    vec3 col = al*dif*lu*ao;
    col += vec3(.10, .30, .06)*spess*att*1.3;                // la carne trapassata dalla luce
    float sp = pow(sat(dot(reflect(-l, n), v)), 38.);
    col += (sp*.75 + occhio*pow(sat(dot(reflect(-l, n), v)), 260.)*2.)*lu*.35;
    col += vec3(.015, .05, .075)*fr*ao*(.4 + tx.r);
    /* gli occhi lontani brillano appena, come al buio */
    col += occhio*iri*(1. - pup)*vec3(.10, .28, .05)*.22*exp(-zr*.16)*(.4 + .6*hh);
    return col;
  }
  if(s == 2){
    vec3 cn = vec3(q.xy, zr - uNucleo); float dc = length(cn), nuc = smoothstep(.30, .0, dc - 1.55);
    vec3 nn = cn/dc; nn.xy = rot(uT*.05)*nn.xy;
    vec4 tx = nuc > .5 ? textureLod(uTex, uvNucleo(nn), 0.) : textureLod(uTex, uvMuro(q), .5 + zr*.1);
    vec4 fi = textureLod(uTex, (nuc > .5 ? uvNucleo(nn) : uvMuro(q))*3.1 + vec2(0., uT*.012), 1.);
    float cr = 1. - smoothstep(.01, .15 + .10*uBat*nuc + .07*uPressione, tx.g);
    cr = max(cr, .75*(1. - smoothstep(.0, .055, fi.g))*(.35 + .65*nuc));
    float pr = fract(uFase)*7., on = exp(-pow((dc - 1. - pr)*1.5, 2.))*exp(-pr*.22);
    float urt = uForza.x*exp(-pow((length(p - uUrto0.xyz) - uUrto0.w)*2.2, 2.)) + uForza.y*exp(-pow((length(p - uUrto1.xyz) - uUrto1.w)*2.2, 2.));
    float cal = cr*(.42 + .60*fi.r + .32*nuc) + on*.09 + urt*1.5 + .28*exp(-dl*dl*2.2)*uPreme;
    cal *= mix(1., .72, sat(zr*.12)*(1. - nuc));
    vec3 brace = vec3(2.6, .16, .01)*smoothstep(.05, .7, cal) + vec3(2.2, 1.3, .22)*smoothstep(.55, 1.05, cal) + vec3(.6, 1.2, 1.4)*smoothstep(.95, 1.45, cal);
    vec3 roccia = mix(vec3(.030, .010, .010), vec3(.12, .022, .014), fi.r)*(.6 + .7*tx.b);
    vec3 Ln = normalize(vec3(via(uRo.z + uNucleo) , uRo.z + uNucleo) - p);
    float dif = nuc > .5 ? .25 + .3*n.y : sat(dot(n, Ln)*.8 + .2);
    vec3 col = roccia*dif*ao*vec3(4.6, 1.5, .9)*(1. + .5*uBat);
    col += (pow(sat(dot(rf, Ln)), 14.)*(1. - nuc) + .22*lampade(rf)*nuc)*vec3(1., .20, .05)*.5*ao;
    col += vec3(.9, .05, .012)*fr*.30 + vec3(.42, .02, .006)*spess*.12;
    return col*(1. - cr*.8) + brace*(.75 + .25*ao);
  }
  /* amore */
  float ca, ma; float da = amore(q, zr, ca, ma);
  vec3 cc = vec3(q.xy, zr - uNucleo); float dc = length(cc);
  float acqua = smoothstep(.0, .35, abs(q.y) - (1.0 + uApri*4.));
  vec3 caldo = vec3(1., .30, .10), freddo = vec3(.10, .22, 1.), fuso = vec3(1., .055, .22);
  vec3 m = mix(freddo, caldo, smoothstep(.12, .88, ca)); m = mix(m, fuso, (1. - abs(ca*2. - 1.))*.75);
    vec4 tx = textureLod(uTex, cc.xy*.16 + vec2(uT*.008, cc.z*.12), 1.);
  float vene = smoothstep(.10, .0, tx.g)*.6*(.5 + 1.8*polso(uFase - length(cc.xy)*.22));
  vec3 oa = centro(1.), ob = centro(-1.), pc = vec3(q.xy, zr);
  float ha = length(cross(pc - oa, rd)), hb = length(cross(pc - ob, rd));
  float na = exp(-ha*ha*3.), nb = exp(-hb*hb*3.);          // il lume dentro ogni massa, visto attraverso
  float dentro = pow(nv, 1.6);
  vec3 col = m*(.035 + .16*dentro*(.4 + tx.r) + .42*spess*(.35 + .65*tx.r)) + m*vene*1.1;
  col += (vec3(1.5, .40, .09)*na*na*ca + vec3(.12, .36, 1.6)*nb*nb*(1. - ca) + m*(na + nb)*.55)*(.85 + .80*uBat)*(1. - uApri);
  col += m*uApri*(.10 + .35*smoothstep(2.2, .2, length(cc.xy)));
  col += mix(vec3(1., .72, .45), vec3(.5, .72, 1.), 1. - ca)*pow(dentro, 5.)*(.0 + .10*uBat)*(1. - uApri);
  col += iride(nv*1.1 + ca*.4 + uT*.03)*(fr*.55 + .012) + cielo(3, rf)*(.03 + .4*fr);
  col += (pow(sat(dot(rf, normalize(vec3(-.4, .8, -.5)))), 90.)*1.6 + lampade(rf)*.09)*(1. - .7*uApri);
  col *= mix(.45, 1., ao);
  /* l'oceano riflette le due masse */
  if(acqua > 0.){
    vec3 pa = centro(1.) + vec3(via(p.z), uRo.z) - p, pb = centro(-1.) + vec3(via(p.z), uRo.z) - p;
    vec3 base = q.y < 0. ? vec3(.42, .075, .085) : vec3(.022, .014, .15);
    float fA = pow(sat(dot(rf, normalize(pa))), 9.), fB = pow(sat(dot(rf, normalize(pb))), 9.);
    vec3 ac = base*(.35 + .65*sat(.5 + .5*dot(n, normalize(vec3(.2, .3, 1.)))))*ao;
    ac += cielo(3, rf)*(.10 + .75*pow(1. - nv, 3.));
    ac += (caldo*fA + freddo*fB)*(.55 + .30*uBat)*(1. - uApri);
    ac += (caldo/(1. + dot(pa, pa)*1.3) + freddo/(1. + dot(pb, pb)*1.3))*.8*(1. - uApri);
    ac += base*spess*1.1;
    col = mix(col, ac, acqua);
  }
  return col;
}

void main(){
  vec3 rd = normalize(uAvanti + uDestra*vP.x*uCampo.x + uSu*vP.y*uCampo.y);
  float t = .22, om = 1.35, prec = 0., passo = 0., d = 1., vic = 0., nebT = uA == 0 && uK < .001 ? 10.5 : 13.;
  int passi = uA == 0 ? 46 : 56;
  bool preso = false;
#ifdef SGROSSA
  for(int i = 0; i < 56; i++){
    if(i >= passi) break;
    float largo = uRag*t; d = mappa(uRo + rd*t) - largo;
    if(om > 1. && d + prec < passo){ t -= passo*(1. - 1./om); passo /= om; om = 1.; prec = max(d, 0.); continue; }
    if(d < largo) break;
    vic += exp(-(d + largo)*7.);
    prec = d; passo = d*om*uPasso; t += passo;
    if(t > nebT) break;
  }
  gl_FragColor = vec4(t, 0., vic, 1.); return;
#else
  t += .10*h1(dot(gl_FragCoord.xy, vec2(.7548, .5698)));
  vec4 gia = sgrossato(vP*.5 + .5); if(gia.x > t){ t = gia.x; vic = gia.z; }
  for(int i = 0; i < 56; i++){
    if(t > nebT) break;
    if(i >= passi) break;
    d = mappa(uRo + rd*t);
    if(om > 1. && d + prec < passo){ t -= passo*(1. - 1./om); passo /= om; om = 1.; prec = d; continue; }
    if(d < .0035*t + .001){ t += d; preso = true; break; }     // l'ultimo tratto è la distanza stessa
    vic += exp(-d*7.);
    prec = d; passo = d*om*uPasso; t += passo;
    if(t > nebT) break;
  }
  if(!preso && t < nebT) preso = true;
  vec3 p = uRo + rd*t, col;
  float k = fusione(p.z - uRo.z);
  vec3 fondo = k < .001 ? cielo(uA, rd) : k > .999 ? cielo(uB, rd) : mix(cielo(uA, rd), cielo(uB, rd), k);
  if(preso){
    vec3 n = normale(p, (uA == 2 || uK > .5 && uB == 2 ? .022 : uA == 0 ? .013 : .006) + .0035*t);
    if(dot(n, rd) > 0.) n = normalize(n - rd*dot(n, rd)*1.02);
    float ao = sat(.25 + .75*(mappa(p + n*.10)/.10*.45 + mappa(p + n*.38)/.38*.55));
    float spess = sat(.5 + mappa(p + rd*.26 - n*.05)/.30);   // quanto poco spessore c'è dietro
    if(k < .001) col = tinta(uA, p, rd, n, t, ao, spess);
    else if(k > .999) col = tinta(uB, p, rd, n, t, ao, spess);
    else col = mix(tinta(uA, p, rd, n, t, ao, spess), tinta(uB, p, rd, n, t, ao, spess), k);
    /* orlo incandescente dove una materia diventa l'altra */
    float st = k*(1. - k)*4.; col += st*st*.22*(uA == 0 ? vec3(.0, .25, .2) : uA == 1 ? vec3(1.6, .2, .02) : vec3(1.3, .35, .45));
    float neb = 1. - exp(-pow(t/(uA == 0 ? 9.8 : uB == 3 && uK > .5 || uA == 3 ? 10.5 : 8.2), 2.6)*1.7);
    col = mix(col, fondo, neb);
  } else col = fondo;
  /* polvere di luce raccolta sfiorando la materia */
  vec3 alone = uA == 0 ? vec3(1., .45, .22) : uA == 1 ? vec3(.02, .07, .05) : uA == 2 ? vec3(.30, .022, .004) : mix(vec3(.26, .07, .14), vec3(.0), uApri);
  vec3 alB = uB == 1 ? vec3(.02, .07, .05) : uB == 2 ? vec3(.30, .022, .004) : mix(vec3(.26, .07, .14), vec3(.0), uApri);
  col += mix(alone, alB, uK)*vic*.012;
  gl_FragColor = vec4(max(col, 0.), 1.);
#endif
}`;

/* Trama che si ripete: r nebbia, g distanza dalle crepe, b altezza della placca, a fibre */
export function trama(THREE, N = 256) {
  const caso = (i, j, m, s) => { i = ((i % m) + m) % m; j = ((j % m) + m) % m; const x = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return x - Math.floor(x); };
  const liscio = (x, y, m, s) => {
    const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    const a = caso(i, j, m, s), b = caso(i + 1, j, m, s), c = caso(i, j + 1, m, s), d = caso(i + 1, j + 1, m, s);
    return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g;
  };
  const M = 6, dati = new Uint16Array(N * N * 4), H = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N;
    let neb = 0, a = 0.5; for (let o = 0; o < 4; o++) { const m = 5 << o; neb += a * liscio(u * m, v * m, m, o); a *= 0.5; }
    const X = u * M + 0.35 * (liscio(u * 12, v * 12, 12, 8) - 0.5), Y = v * M + 0.35 * (liscio(u * 12, v * 12, 12, 9) - 0.5), I = Math.floor(X), J = Math.floor(Y);
    let d1 = 9, d2 = 9, id = 0;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const cx = I + i + 0.1 + 0.8 * caso(I + i, J + j, M, 3), cy = J + j + 0.1 + 0.8 * caso(I + i, J + j, M, 5);
      const d = Math.hypot(cx - X, cy - Y); if (d < d1) { d2 = d1; d1 = d; id = caso(I + i, J + j, M, 7); } else if (d < d2) d2 = d;
    }
    let fib = 0; a = 0.6; for (let o = 0; o < 3; o++) { const m = 16 << o; fib += a * (1 - Math.abs(2 * liscio(u * m, v * 4, m, 11 + o) - 1)); a *= 0.5; }
    const k = (y * N + x) * 4; dati[k] = H(neb); dati[k + 1] = H(d2 - d1); dati[k + 2] = H(id); dati[k + 3] = H(fib);
  }
  const t = new THREE.DataTexture(dati, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
