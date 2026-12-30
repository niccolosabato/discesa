export const RUM = `
float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return n3(p)*.53+n3(p*2.03+7.)*.27+n3(p*4.1+3.)*.14+n3(p*8.2)*.06; }
`;
export const SCHERMO = 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,1.,1.); }';

/* il fondo: un punto che respira, poi l'esplosione */
export const FONDO = `${RUM}
varying vec2 v; uniform float uAsp,uT,uPunto,uResp,uBoom,uFuori; uniform vec2 uOff;
void main(){
  vec2 c=vec2(v.x*uAsp,v.y)*.5-uOff; float r=length(c); vec2 n=c/(r+1e-5);
  vec3 col=vec3(0.);
  /* profondità: velature appena percettibili, a strati */
  float neb=fb(vec3(c*2.1+uOff*3.,uT*.02)), neb2=fb(vec3(c*4.7-uOff*5.,uT*.03+9.));
  col+=vec3(.010,.013,.034)*smoothstep(.38,.8,neb)*(1.-r*.5)+vec3(.026,.009,.02)*smoothstep(.45,.85,neb2)*exp(-r*2.5);
  /* il punto */
  float s=.0034*uPunto*(1.+.16*uResp), I=uPunto*(.75+.35*uResp);
  col+=vec3(1.,.93,.82)*smoothstep(s*1.5,s*.4,r)*5.*min(1.,uPunto*1.5);
  col+=vec3(1.,.72,.45)*I*.00022/(r*r+.0004)*exp(-r*2.);
  col+=vec3(.42,.32,.75)*I*.0030/(r+.05)*exp(-r*3.);
  /* anelli di diffrazione, uno per lunghezza d'onda */
  vec3 k=vec3(150.,172.,205.)/(.8+.35*uPunto); vec3 an=cos(r*k-1.2)*.5+.5; an*=an*an;
  col+=an*vec3(1.,.8,.9)*I*.022*exp(-r*13.)*smoothstep(.008,.035,r);
  float a=atan(c.y,c.x);
  float raggi=pow(abs(cos(a*3.+.4)),240.)+.35*pow(abs(cos(a*3.+.93)),500.);
  col+=vec3(.9,.75,1.)*raggi*I*.05*exp(-r*11.)*(.7+.3*n3(vec3(r*30.,a,uT*.2)));
  /* esplosione */
  if(uBoom>0.){
    float R=uBoom*uBoom*1.9, w=.03+.32*uBoom; float x=log(r+.02);
    float f=fb(vec3(n*2.1,x*1.6-uBoom*2.6)); float g=fb(vec3(n*4.2+f*1.4,x*2.7-uBoom*4.+f*2.));
    float rr=r*(1.+(f-.5)*.75);
    float gus=exp(-pow((rr-R)/w,2.)), den=smoothstep(R*1.02,R*.1,rr);
    float fil=pow(1.-abs(2.*g-1.),6.);
    vec3 cal=mix(vec3(1.3,.5,.16),vec3(.75,.13,.5),smoothstep(.1,.75,rr/(R+.05)+f*.45-.2)); cal=mix(cal,vec3(.12,.2,.95),smoothstep(.65,1.25,rr/(R+.05)));
    float spento=1.-.62*smoothstep(.45,1.,uBoom);
    vec3 b=cal*gus*(.3+1.6*fil)*.85+cal*den*(smoothstep(.3,.8,g)*.55+fil*1.15);
    b+=vec3(1.3,.85,.45)*exp(-r*r/(.0016+.018*uBoom))*1.1;
    float bordo=exp(-abs(r-R*1.12)*(70.-50.*uBoom)); b+=vec3(.75,.85,1.3)*bordo*.9*(1.-uBoom*.7);
    col=col*(1.-min(1.,uBoom*3.))+b*spento*smoothstep(0.,.09,uBoom);
  }
  gl_FragColor=vec4(col*uFuori,1.);
}`;

/* il tunnel che riattraversa i mondi. Sezioni lungo l'asse: 0 io, 1 sogno, 2 emozioni, 3 memoria, 4 rumore, 5 occhio */
export const TUNNEL = `${RUM}
varying vec2 v; uniform float uAsp,uTan,uT,uS,uL,uAlfa,uPup,uCalma,uVel; uniform mat3 uR;
const float RAG=4.;
vec3 io(float a,vec2 ca,float w,float z){
  vec2 q=vec2(a*2.2282,w*.16); q.y+=.5*mod(floor(q.x),2.); vec2 i=vec2(mod(floor(q.x),14.),floor(q.y)), f=fract(q);
  float lato=step(f.x+f.y,1.); float h=h21(i+lato*37.); f=lato>.5?f:1.-f.yx;
  float b=min(min(f.x,f.y),1.-f.x-f.y);
  float rif=fb(vec3(ca*2.*(1.+h),w*.035+h*9.+uT*.1));
  vec3 c=mix(vec3(.035,.015,.13),vec3(.5,.36,1.15),smoothstep(.42,.78,rif+h*.22-.1));
  c=mix(c,vec3(1.,.42,.8),smoothstep(.72,.95,h)*rif*.8);
  c+=vec3(1.1,1.25,1.6)*pow(max(0.,sin(h*40.+w*.09+dot(ca,vec2(h,1.-h))*5.)),18.)*.9;
  return c*smoothstep(0.,.03,b)*.55+vec3(.5,.4,1.3)*exp(-b*46.)*.35;
}
vec3 sogno(float a,vec2 ca,float w,float z){
  float n=fb(vec3(ca*1.6,w*.022+uT*.03)); float m=fb(vec3(ca*3.+n*2.,w*.05));
  vec3 c=mix(vec3(.006,.012,.07),vec3(.09,.05,.3),n); c+=vec3(.62,.13,.4)*pow(smoothstep(.42,.85,m),2.)*.9+vec3(.03,.22,.42)*pow(smoothstep(.45,.9,n),2.);
  vec2 q=vec2(a*14.,w*.7); vec2 i=vec2(mod(floor(q.x),88.),floor(q.y)); float h=h21(i); vec2 f=fract(q)-.5; c+=vec3(.9,.95,1.3)*step(.93,h)*smoothstep(.3,0.,length(f*vec2(1.,.5)))*1.6;
  return c;
}
vec3 emozioni(float a,vec2 ca,float w,float z){
  float g=fb(vec3(ca*1.25,w*.045+uT*.06)); float f=fb(vec3(ca*2.3+g*2.8,w*.1+g*3.));
  float cr=pow(1.-abs(2.*f-1.),9.);
  vec3 c=mix(vec3(.10,.004,.02),vec3(.95,.13,.09),smoothstep(.3,.72,f)); c=mix(c,vec3(1.,.36,.26),smoothstep(.52,.8,g)*.7);
  return c*.75+vec3(1.9,.72,.12)*cr*(.35+1.1*g);
}
vec3 memoria(float a,vec2 ca,float w,float z){
  float n=fb(vec3(ca*2.2,w*.05)); vec3 c=mix(vec3(.018,.008,.003),vec3(.26,.12,.03),smoothstep(.35,.8,n));
  vec2 q=vec2(a*1.2732,w*.05); vec2 i=vec2(mod(floor(q.x),8.),floor(q.y)); vec2 f=abs(fract(q)-.5); float h=h21(i+4.);
  float luce=smoothstep(.34,.3,f.x)*smoothstep(.36,.33,f.y)*smoothstep(.0,.025,abs(f.x-.0))*smoothstep(.0,.02,abs(f.y-.09));
  c+=vec3(1.1,.5,.11)*luce*step(.58,h)*.6*(.5+n);
  c+=vec3(1.2,.75,.3)*pow(n3(vec3(ca*34.,w*.45)),14.)*3.;
  return c;
}
vec3 rumore(float a,vec2 ca,float w,float z){
  float riga=floor(a*7.6394); riga=mod(riga,48.); float v=.12+.4*h1(riga); vec2 q=vec2(riga,floor(w*v+h1(riga)*30.)); float h=h21(q), f=fract(w*v+h1(riga)*30.), g=fract(a*7.6394);
  vec3 t=h<.25?vec3(.02,.85,1.):h<.45?vec3(1.,.05,.5):h<.55?vec3(1.,.8,.04):h<.68?vec3(.18,.12,1.):vec3(0.);
  float m=step(f,.35+.6*h1(h*77.))*smoothstep(.0,.1,g)*smoothstep(1.,.9,g);
  return vec3(.004,.012,.035)+t*m*(.4+.6*h1(h*31.))*.8;
}
vec3 occhio(float a,vec2 ca,float w,float z){
  float o=n3(vec3(ca*2.5,w*.03))*1.2; float f=n3(vec3(ca*21.+o,w*.035)), g=n3(vec3(ca*47.-o,w*.06+4.));
  float fi=pow(1.-abs(2.*f-1.),3.5), gi=pow(1.-abs(2.*g-1.),4.); float k=n3(vec3(ca*3.,w*.02));
  vec3 c=mix(vec3(.008,.27,.36),vec3(1.05,.34,.03),smoothstep(.3,.7,k));
  return c*(.03+fi*.75+gi*.35)+vec3(1.3,.85,.4)*fi*gi*.4;
}
vec3 plasma(float a,vec2 ca,float w,float z){
  float f=fb(vec3(ca*2.,w*.03)); float g=fb(vec3(ca*4.+f*2.,w*.05+f*2.)); float x=pow(1.-abs(2.*g-1.),7.);
  return mix(vec3(.3,.04,.22),vec3(.9,.36,.1),f)*(.18+x*1.7)+vec3(.05,.08,.4)*f;
}
void main(){
  vec3 d=uR*vec3(v.x*uTan*uAsp,v.y*uTan,-1.); float l=length(d.xy)/max(.05,-d.z)+1e-4;
  float z=RAG/l, a=atan(d.y,d.x); vec2 ca=d.xy/(length(d.xy)+1e-5);
  float s=uS-z/uL, w=s*uL; float jit=(n3(vec3(ca*3.,w*.08))-.5)*.05; float i=floor(s+jit);
  vec3 c;
  if(i<0.) c=plasma(a,ca,w,z); else if(i<1.) c=io(a,ca,w,z); else if(i<2.) c=sogno(a,ca,w,z); else if(i<3.) c=emozioni(a,ca,w,z); else if(i<4.) c=memoria(a,ca,w,z); else if(i<5.) c=rumore(a,ca,w,z); else c=occhio(a,ca,w,z);
  /* soglia fra un mondo e l'altro: un anello di luce che scappa verso il fondo */
  float fr=abs(fract(s+jit+.5)-.5)*uL; if(s<5.5) c+=vec3(1.2,.9,.75)*exp(-fr*.55)*.8*smoothstep(3.,14.,z);
  float neb=exp(-z*.0105); c*=neb*smoothstep(1.3,4.6,z)*.95+.0;
  /* membrane sottili dentro la sezione delle emozioni */
  float se=uS-2.; if(se>-.02&&se<1.6){ for(int k=0;k<5;k++){ float fk=float(k); float h=se-.03-fk*.17; if(h<0.) continue; float zm=.8*exp(4.6*h); if(zm>70.) continue;
      vec2 q=d.xy/max(.05,-d.z)*zm; float r=length(q); float no=n3(vec3(q*.55,fk*5.+uT*.5))-.5, n2=n3(vec3(q*1.5+no*2.,fk*3.+uT*.7)); float buco=1.5+no*2.6+.25*sin(a*3.+fk*2.+uT);
      float dd=r-buco; float al=smoothstep(0.,.12,dd)*smoothstep(7.,3.,r)*smoothstep(.8,2.6,zm)*smoothstep(70.,30.,zm);
      float piega=pow(1.-abs(2.*n2-1.),5.); vec3 mc=mix(vec3(.75,.06,.09),vec3(1.25,.42,.3),n2)*(.3+.55*piega)+vec3(1.9,.8,.5)*exp(-max(dd,0.)*5.)*.8;
      c=mix(c,mc,al*.62); } }
  /* in fondo resta la luce da cui si è partiti */
  float cu=exp(-l*l*95.)*.8+.010/(l*l*4.+.013)*.5; c+=vec3(1.15,.86,.6)*cu*mix(1.,.28,clamp(uS/6.,0.,1.));
  float m=1.; if(uPup<50.) m=smoothstep(uPup,uPup*.93,length(v*vec2(uAsp,1.)*uTan));
  gl_FragColor=vec4(max(c,0.)*uAlfa*m,uAlfa);
}`;

/* oggetti fatti di punti: arrivano da dietro chi guarda e rimpiccioliscono verso il centro */
export const OGGETTI_V = `
attribute vec4 aO; attribute vec4 aR; attribute vec2 aL; uniform float uH,uPx,uT,uBal,uZ; uniform vec3 uC1,uC2; varying vec3 vC; varying float vA;
void main(){
  float h=uH-aO.z; float z=uZ*exp(4.3*max(h,0.)); vec3 p=position;
  if(uBal>.5){ float k=p.x-.5; p.y+=sin(uT*2.1+k*2.2)*.13*smoothstep(.6,-1.2,p.x)+.04*sin(uT*2.1); }
  float ax=aR.x+aR.z*h, ay=aR.y+aR.w*h; float c=cos(ax),s=sin(ax); p.yz=mat2(c,s,-s,c)*p.yz; c=cos(ay); s=sin(ay); p.xz=mat2(c,-s,s,c)*p.xz;
  p=p*aO.w+vec3(aO.xy,-z);
  vec4 q=viewMatrix*vec4(p+cameraPosition,1.); gl_Position=projectionMatrix*q;
  float d=max(.05,-q.z); float g=uPx*.026*aO.w/d; gl_PointSize=clamp(g,1.3,7.);
  vA=step(0.,h)*smoothstep(.35,1.5,d)*smoothstep(95.,35.,z)*min(1.,g*.9+.25); if(vA<=0.) gl_Position=vec4(2.,2.,2.,1.);
  vC=mix(uC1,uC2,aL.y)*aL.x;
}`;
export const PUNTO_F = `varying vec3 vC; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.15,r); gl_FragColor=vec4(vC*a*vA,1.); }`;

/* l'occhio visto da fuori */
export const OCCHIO_F = `${RUM}
varying vec2 vE; uniform float uBuco,uT,uApri,uLuce,uPupilla;
void main(){
  vec2 e=vE; float x=e.x, vv=max(0.,1.-x*x); float su=.43*pow(vv,.66)*uApri, giu=-.33*pow(vv,.85)*uApri;
  float dentro=smoothstep(-.012,.012,min(su-e.y,e.y-giu))*step(abs(x),1.);
  vec2 q=e-vec2(0.,.05); float r=length(q), a=atan(q.y,q.x); vec2 ca=q/(r+1e-5);
  float rp=uPupilla, ri=.40;
  /* iride */
  float k=(r-rp)/(ri-rp); float o=n3(vec3(ca*3.,r*7.))*1.3; float f=n3(vec3(ca*19.+o,r*5.)), g=n3(vec3(ca*46.-o,r*9.+3.));
  float fi=pow(1.-abs(2.*f-1.),3.), gi=pow(1.-abs(2.*g-1.),4.); float cor=.32+.08*n3(vec3(ca*9.,2.));
  vec3 ir=mix(vec3(.95,.30,.03),vec3(.008,.27,.36),smoothstep(cor-.12,cor+.2,k)); ir=ir*(.05+fi*1.0+gi*.5)+vec3(1.3,.85,.4)*fi*gi*.45; ir+=vec3(1.4,.55,.12)*exp(-pow((k-cor)*9.,2.))*.5*(.4+fi);
  ir*=smoothstep(1.04,.8,k)*(.55+.6*smoothstep(0.,.35,k)); ir+=vec3(1.5,.75,.3)*exp(-abs(k)*30.)*.7;
  /* sclera */
  float ve=pow(1.-abs(2.*fb(vec3(e*5.,1.))-1.),14.); vec3 sc=vec3(.075,.10,.18)*(1.-.75*smoothstep(.4,1.,abs(x)))*(1.-.7*smoothstep(-.1,.5,e.y))+vec3(.5,.12,.12)*ve*.2;
  vec3 c=mix(ir,sc,smoothstep(ri-.012,ri+.02,r)); c*=1.-.6*smoothstep(.16,0.,su-e.y);
  float inP=smoothstep(rp+.004,rp-.006,r);
  c=mix(c,vec3(0.),inP);
  float rif=smoothstep(.055,.03,length(e-vec2(-.11,.2)))*1.8+smoothstep(.025,.012,length(e-vec2(.12,-.08)))*.5; rif*=1.-uBuco;
  float al=dentro*(1.-inP*uBuco);
  /* pelle, bordo delle palpebre, ciglia: tutto di luce */
  float ds=e.y-su, dg=giu-e.y; vec3 p=vec3(0.);
  float fx=smoothstep(1.12,.85,abs(x));
  p+=vec3(1.2,.68,.42)*(exp(-abs(ds)*26.)*.85+exp(-abs(dg)*30.)*.5)*fx;
  float piega=e.y-(.43*pow(vv,.5)+.22); p+=vec3(.9,.42,.42)*exp(-abs(piega)*30.)*.35*fx;
  if(uApri>.5){ float X=x*1.02; float inc=ds; if(inc>0.&&inc<.36){ float xx=(X-inc*X*.75-inc*inc*sign(X)*.4)*17.; float id=floor(xx); float lu=.17+.15*h1(id)+.06*abs(x); float cc=abs(fract(xx)-.5); p+=vec3(1.1,.75,.6)*smoothstep(.26*(1.-inc/lu),.0,cc)*step(inc,lu)*.85*step(abs(x),1.02); }
    if(dg>0.&&dg<.16){ float xx=(X-dg*X*.6)*21.; float id=floor(xx); float lu=.06+.07*h1(id+9.); float cc=abs(fract(xx)-.5); p+=vec3(.9,.5,.45)*smoothstep(.22*(1.-dg/lu),.0,cc)*step(dg,lu)*.45*step(abs(x),.95); } }
  float gr=fb(vec3(e*3.+.37,1.3)); float lon=length(e*vec2(.75,1.)); p+=vec3(.12,.05,.05)*gr*exp(-lon*lon*1.4)+vec3(.09,.035,.05)*exp(-lon*lon*1.6);
  vec3 fin=(c*al+vec3(rif)*dentro+p*(1.-dentro)+p*dentro*.35)*uLuce;
  float vicino=smoothstep(1.9,1.2,max(abs(e.x),abs(e.y)));
  gl_FragColor=vec4(fin*vicino,al);
}`;
