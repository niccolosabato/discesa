/* Cielo comune: i punti lontani vi si sciolgono dentro. */
export const CIELO = `
uniform vec3 uAlto, uBasso, uSole; uniform vec4 uLume; // lume: y del sole, larghezza alone, raggio del disco, velo
vec3 cielo(vec3 d){
  float y=d.y; vec3 c=mix(uBasso,uAlto,smoothstep(-.35,.6,y));
  vec2 q=vec2(d.x,y-uLume.x)/max(-d.z,.15); float r=length(q*vec2(.8,1.)); if(d.z>0.) r=9.;
  c+=uSole*(exp(-r*r/(uLume.y*uLume.y))*.75+.11*exp(-r/(uLume.y*2.)));
  c*=1.-.72*smoothstep(.0,-.16,y)*min(uLume.z*9.,1.);
  c+=uSole*2.6*smoothstep(uLume.z,uLume.z*.86,r)*step(.001,uLume.z);
  return c;
}`;

export const CASA_VERT = `
#define PI 3.14159265
attribute vec3 pos2, misc; attribute vec4 colA, colB;
uniform float uS,uT,uForma,uDis,uSciolta,uTor,uGrana,uPx,uFuoco,uSpinta,uAltalena,uCol,uFondo,uNebbia,uScala,uRapporto,uAccesa,uCalma;
uniform vec2 uCurva,uMouse; uniform vec3 uPerno; uniform float uOgg[24];
varying vec4 vCol; varying float vPiccolo;
${CIELO}
void main(){
  float r=misc.z; vec3 h=fract(r*vec3(113.13,271.71,531.37)); vec3 dir=normalize(h-.5+1e-4);
  float m=uOgg[int(misc.y+.5)], mm=smoothstep(h.x*.5,h.x*.5+.5,m);
  vec3 p=mix(position,pos2,mm), col=mix(colA.rgb,colB.rgb,mm); col*=col*${'5.0'};
  float k=colA.a*255.;
  p+=dir*sin(PI*mm)*(.35+.5*h.y);
  if(k>250.){ float a=uAltalena,c=cos(a),s=sin(a); vec3 q=p-uPerno; q.yz=mat2(c,s,-s,c)*q.yz; p=q+uPerno; }
  else if(k>220.){ float a=uT*.9; float o=.13*sin(p.x*.45+a)+.10*sin(p.z*.6-a*1.3+p.x*.2)+.05*sin(p.x*1.7+p.z*1.3+a*2.); p.y+=o;
    if(misc.y<.5){ float sc=pow(.5+.5*sin(uT*(1.5+2.*h.y)+h.z*40.),4.); col*=.45+1.3*sc; } }
  else if(k>190.){ float f=fract(h.z+uT*.05*(.6+h.x)); if(misc.y<.5){ p.y=-1.5+7.*(1.-f); p.x+=sin(uT*.8+h.y*20.)*.5; } else p.z+=.28*sin(uT*1.3+p.x*1.5+p.y*2.)*clamp(.9-p.y,0.,1.5); }
  else if(k>40.){ float a=uT*1.1; p+=k*.00045*vec3(sin(a+p.y*2.+p.z),.4*sin(a*1.3+p.x*2.),cos(a*.8+p.y*3.)); }

  vec4 q=modelMatrix*vec4(p,1.); float d=-q.z-uS;
  /* la stanza si forma dalla polvere */
  float f=1.-smoothstep(uForma*.62,uForma,d+(h.y-.5)*uForma*.42); f*=1.-uDis;
  float dis=1.-smoothstep(uDis*h.z*.6,1.,f); dis=max(1.-f,0.);
  float sp=dis*dis;
  q.xyz+=dir*sp*(2.5+5.*h.x)*mix(1.,uScala,.4); { float a=sp*(1.2+h.z); q.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xy; }
  /* e si sgretola passando accanto */
  float cr=(1.-smoothstep(.2,2.6+2.8*h.z,d))*uSciolta;
  q.xy+=normalize(q.xy+1e-3)*cr*cr*(.5+1.6*h.x); q.xyz+=dir*cr*cr*1.1;
  /* tutto precipita al centro */
  float via=1.;
  if(uCol>0.){ vec3 v=vec3(q.xy,uFondo-d); float R=length(v.xy);
    float kk=smoothstep(0.,1.,uCol*1.75-.75*(.55*h.x+.45*clamp(R/26.,0.,1.)));
    float a=kk*(3.2+2.4*h.y+6./(1.+R*(1.-kk))), z=v.z*(1.-kk)+kk*(1.-kk)*6.*h.z; v.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*v.xy*pow(1.-kk,1.35); v.xy+=dir.xy*kk*(1.-kk)*1.6;
    q.xy=v.xy; q.z=-(uFondo-z)-uS; d=uFondo-z; col=mix(col,vec3(1.25,.5,.13)*(.15+h.y*h.y),smoothstep(.05,.4,kk)); col=mix(col,vec3(.9,.06,.02),smoothstep(.55,.85,kk)); via=1.-smoothstep(.93,1.,kk); }
  float a=uTor*max(d,-4.); q.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xy; q.xy+=uCurva*d*d;
  vec4 v=viewMatrix*q; float dist=max(-v.z,.05);
  vec4 c=projectionMatrix*v;
  /* lo sguardo scosta i punti */
  vec2 n=(c.xy/c.w-uMouse)*vec2(uRapporto,1.); float g=exp(-dot(n,n)*14.)*uSpinta*(.35+h.z);
  c.xy+=(normalize(n+(h.xy-.5)*.35)*g/vec2(uRapporto,1.))*c.w;
  float s=misc.x*uScala*uGrana*uPx/dist*(.8+.5*h.x)*mix(1.,.45,min(dis*1.4,1.))*via;
  float coc=.028*uPx*abs(1./dist-1./uFuoco);
  float soglia=uPx*.0085*(.6+h.y);
  col*=uAccesa*(1.+.5*uSpinta*g);
  vec3 vd=normalize((inverse(viewMatrix)*vec4(v.xyz,0.)).xyz);
  float neb=1.-exp(-max(d-1.5,0.)*uNebbia); col=mix(col,cielo(vd)*.85+vec3(.02,.01,.0),clamp(neb,0.,.93)*(1.-min(uCol*3.,1.)));
  col=mix(col,vec3(1.05,.56,.27)*(.2+h.x),min(dis*1.5,.85)*(1.-uCol));
  float esiste=step(dis,.985)*step(.12,-v.z);
#ifdef SFOCATI
  if(coc<soglia*.8) esiste=0.;
  float S=s*1.5+coc*2.2; S=min(S,uPx*.13); float al=clamp((s*s*2.)/(S*S),.02,.55)*smoothstep(.12,.9,-v.z); vCol=vec4(col*al,al*.75); vPiccolo=0.;
#else
  if(coc>soglia) esiste=0.;
  float S=s*.86+coc*.3; vPiccolo=step(S,2.4); if(S<1.4){ if(S<.9&&dis>.4&&h.z>.6) esiste=0.; S=1.4; } S=min(S,uPx*.029); vCol=vec4(col*(1.-uLume.w),1.);
#endif
#ifdef SFOCATI
  vCol*=1.-uLume.w*.85;
#endif
  if(via<=0.) esiste=0.;
  gl_PointSize=S; gl_Position=esiste>.5?c:vec4(2.,2.,2.,1.);
}`;

export const CASA_FRAG = `varying vec4 vCol; varying float vPiccolo;
void main(){ vec2 q=gl_PointCoord-.5; float r=dot(q,q)*4.;
#ifdef SFOCATI
  float a=smoothstep(1.,.72,r)*(.75+.35*r); gl_FragColor=vCol*a;
#else
  if(vPiccolo<.5&&r>1.) discard; gl_FragColor=vec4(vCol.rgb*(1.12-.3*r*(1.-vPiccolo)),1.);
#endif
}`;

export const FONDO_VERT = `varying vec3 vD; uniform mat4 uInv; uniform mat3 uGiro; void main(){ vec4 a=uInv*vec4(position.xy,1.,1.); vD=uGiro*(a.xyz/a.w); gl_Position=vec4(position.xy,1.,1.); }`;
export const FONDO_FRAG = `varying vec3 vD; uniform float uT; ${CIELO}
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 d=normalize(vD); vec3 c=cielo(d); vec2 q=d.xy/(.35+abs(d.z)); float n=n2(q*2.2+uT*.03)*.6+n2(q*5.3-uT*.04)*.4; c*=.72+.62*n; gl_FragColor=vec4(c*(1.-uLume.w*.9),1.); }`;

/* polvere d'aria, che diventa il gorgo */
export const POLVERE_VERT = `attribute vec4 caso; uniform float uS,uT,uPx,uVort,uFondo,uFlusso,uForza,uVelo; uniform vec3 uTinta; varying vec4 vCol;
void main(){
  vec3 b=(caso.xyz-.5)*vec3(13.,10.,26.); b.x+=.5*sin(uT*.21+caso.w*40.); b.y+=.4*sin(uT*.17+caso.w*70.); float prof=mod(caso.z*26.+uS*1.0-uT*.12,26.); // davanti alla camera
  b.z=-(26.-prof);
  float l=fract(caso.x+uFlusso*(.6+.5*caso.w)), e=1.-l; float R=.12+17.*pow(e,1.6)*(.55+.6*caso.y);
  float br=floor(caso.w*3.)*2.0944; float a=br+(caso.z-.5)*(caso.z>.75?6.:1.1)*(.3+e)+5.5/(.32+e)+uFlusso*2.;
  vec3 g=vec3(cos(a)*R,sin(a)*R*.94,-uFondo+3.2*e*e*(caso.y-.3)*4.-2.*l);
  float m=smoothstep(caso.y*.5,caso.y*.5+.5,uVort); vec3 p=mix(b,g,m); p.z-=uS;
  vec4 v=viewMatrix*vec4(p,1.); float d=max(-v.z,.05); gl_Position=projectionMatrix*v;
  float coc=.03*uPx*abs(1./d-1./7.); float s=mix(.012,.062,m)*uPx/d; float S=clamp(s+coc,1.3,uPx*.12);
  vec3 c=mix(uTinta,mix(vec3(1.8,.14,.05),vec3(1.7,.8,.27),smoothstep(.2,.6,e)),m); float al=min(1.,s*s*2.6/(S*S)+.02)*mix(uForza,1.,m)*smoothstep(.15,1.2,d)*mix(1.,smoothstep(0.,.12,l)*smoothstep(.02,.3,e),m);
  al*=mix(.6+.4*sin(uT*1.3+caso.w*90.),1.,m);
  vCol=vec4(c*al*(1.-uVelo*.7),0.); gl_PointSize=S;
}`;
export const POLVERE_FRAG = `varying vec4 vCol; void main(){ vec2 q=gl_PointCoord-.5; float r=dot(q,q)*4.; gl_FragColor=vCol*smoothstep(1.,.6,r)*(.8+.4*r); }`;

/* parole di punti, davanti a chi guarda */
export const PAROLA_VERT = `attribute vec3 misc; uniform float uK,uVia,uT,uPx,uLarg,uPasso,uGiroP,uLuce,uProf; uniform vec3 uPosto; varying vec4 vCol;
void main(){ vec3 h=fract(misc.x*vec3(113.13,271.71,531.37)), dir=normalize(h-.5+1e-4);
  float x=position.x+.5; float k=smoothstep(0.,1.,clamp(uK*1.9-x*.55-h.x*.35,0.,1.)), w=clamp(uVia*1.8-(1.-x)*.35-h.y*.45,0.,1.); w=w*w;
  vec3 p=vec3(position.xy*uLarg,position.z*uLarg*.02);
  p+=dir*(1.-k)*(1.-k)*uLarg*.55; p.xy+=.0035*uLarg*vec2(sin(uT*1.7+h.x*30.),cos(uT*1.4+h.y*30.));
  float a=uGiroP; p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
  p+=uPosto; p+=w*(dir*uLarg*.45+vec3(p.xy*.8,uProf*.45*h.z));
  vec4 v=modelViewMatrix*vec4(p,1.); float d=max(-v.z,.1); gl_Position=projectionMatrix*v;
  float al=smoothstep(0.,.4,k)*(1.-smoothstep(.45,1.,w)); gl_PointSize=clamp(uPasso*uLarg*uPx/d*(.95+.45*h.x)*(1.+w*2.5),1.4,uPx*.1);
  vCol=vec4(mix(vec3(1.05,.78,.5),vec3(1.1,.98,.82),h.z)*uLuce,1.)*al*mix(1.,.35,w); }`;
export const PAROLA_FRAG = `varying vec4 vCol; void main(){ vec2 q=gl_PointCoord-.5; float r=dot(q,q)*4.; gl_FragColor=vCol*smoothstep(1.05,.6,r); }`;

/* il punto rosso che pulsa */
export const CUORE_FRAG = `varying vec2 vQ; uniform float uB,uForza,uT; void main(){ float r=length(vQ), a=atan(vQ.y,vQ.x); r*=1.+.06*sin(a*3.+uT*1.3)*sin(a*5.-uT); float R=.2*(1.+.16*uB);
  vec3 c=vec3(1.5,.03,.015)*smoothstep(R,R*.35,r)+vec3(2.2,.32,.08)*smoothstep(R*.42,0.,r)*(.3+.6*uB)+vec3(.9,.05,.02)*exp(-r*5.5)*(1.+.5*uB)*smoothstep(1.,.6,r); gl_FragColor=vec4(c*uForza,smoothstep(R*1.15,R*.7,r)*uForza); }`;
export const CUORE_VERT = `varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
