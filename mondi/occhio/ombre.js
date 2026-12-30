/* Shader dell'occhio: FASE 0 occhio intero, 1 volo fra le fibre, 2 dentro la pupilla. */
export const VERT = `uniform mat4 uInv,uMondo; varying vec3 vD; varying vec2 vN;
void main(){ vN=position.xy; vec4 v=uInv*vec4(position.xy,1.,1.); vD=(uMondo*vec4(v.xyz/v.w,0.)).xyz; gl_Position=vec4(position.xy,0.,1.); }`;

export const FRAG = `
#define TAU 6.2831853
varying vec3 vD; varying vec2 vN;
uniform vec3 uRo; uniform mat3 uG; uniform sampler2D tR,tC,tP,tV,tL;
uniform float uT,uRp,uAmp,uCan,uPix,uNu,uAperto,uCorsa,uFili,uRet,uFondo,uVel,uBat,uDentro,uLid,uSguY,uImm,uCorn;
float ss(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
float hh(float n){ return fract(sin(n*12.9898)*43758.5453); }

/* ---- dentro la pupilla: gusci concentrici, vera parallasse ---- */
vec3 tunnel(vec3 ro,vec3 rd){
  vec3 col=vec3(0.); float gx=-rd.z; if(gx<.02) return col;
  float a=dot(rd.xy,rd.xy)+1e-6,b=dot(ro.xy,rd.xy),c=dot(ro.xy,ro.xy);
  float asse=length(rd.xy)/gx;
  if(uRet>.01){ /* parete della retina: vasi in rilievo */
    float R=1.15; float t=(-b+sqrt(max(b*b-a*(c-R*R),0.)))/a; vec3 P=ro+t*rd; float pr=t*gx;
    float an=atan(P.y,P.x)/TAU; float z=P.z*.30-uCorsa*.42; an+=.03*sin(z*2.3);
    float lod=clamp(log2(max(t*uPix*1024./(TAU*R)*2.,.01))+1.,0.,6.);
    vec2 u=vec2(an*2.,z); float e=.004+.002*lod;
    float g=textureLod(tV,u,lod+.6).r, gx1=textureLod(tV,u+vec2(e,0.),lod+1.).r-textureLod(tV,u-vec2(e,0.),lod+1.).r, gy=textureLod(tV,u+vec2(0.,e),lod+1.).r-textureLod(tV,u-vec2(0.,e),lod+1.).r;
    float fine=textureLod(tV,u*3.+.37,lod+1.6).r, alone=textureLod(tV,u,5.).r;
    float luce=.62-.9*gx1+.7*gy;
    vec3 par=mix(vec3(.30,.035,.012),vec3(.95,.24,.045),.30+.55*sin(z*3.+an*TAU)*sin(an*TAU*2.+z)*.5+.25);
    par=mix(par,vec3(.20,.004,.022),ss(.05,.45,fine)*.85); par*=.30+.75*luce; par*=.25+1.1*pow(.5+.5*sin(z*5.-uT*.5+sin(an*TAU*2.)),2.);
    par+=vec3(.28,.03,.30)*pow(.5+.5*sin(an*TAU*2.+z*2.),3.)*.5;
    vec3 v=mix(vec3(.42,.004,.012),vec3(1.5,.10,.06),clamp(luce,0.,1.)); v+=vec3(1.,.55,.4)*pow(clamp(luce*.9,0.,1.),8.)*.8;
    /* il sangue corre nei vasi a ogni battito */
    float on=fract(z*1.2+uT*.55+hh(floor(an*7.))*.3); v+=vec3(2.6,.35,.10)*exp(-pow((on-.5)*7.,2.))*g*(.5+uBat);
    vec3 w=mix(par,v,smoothstep(.08,.32,g)); w*=1.-.45*alone*(1.-g);
    float fo=exp(-pr*.24)*ss(.0,.8,pr);
    col+=w*fo*uRet*1.15;
    /* secondo ordine di vasi, più vicino: è quello che dà profondità */
    R=.72; t=(-b+sqrt(max(b*b-a*(c-R*R),0.)))/a; P=ro+t*rd; pr=t*gx; an=atan(P.y,P.x)/TAU+.21; z=P.z*.34-uCorsa*.42; an+=.05*sin(z*3.1);
    lod=clamp(log2(max(t*uPix*1024./(TAU*R),.01))+1.,0.,6.); u=vec2(an,z+.4); g=textureLod(tV,u,lod+.4).r; e=.004;
    luce=.6+1.1*(textureLod(tV,u-vec2(e,0.),lod+1.).r-textureLod(tV,u+vec2(e,0.),lod+1.).r);
    on=fract(z*1.2+uT*.7); w=mix(vec3(.30,.002,.02),vec3(1.7,.16,.07),clamp(luce,0.,1.))+vec3(3.2,.8,.25)*exp(-pow((on-.5)*8.,2.))*(.4+uBat)*g;
    col*=1.-.5*textureLod(tV,u+vec2(.012,-.01),lod+2.5).r*uRet;
    col=mix(col,w*exp(-pr*.2),ss(.12,.36,g)*uRet*ss(.1,.5,pr));
    col+=vec3(.55,.09,.03)*(1.-exp(-pr*.09))*uRet*.18*exp(-asse*0.6);
  }
  if(uFili>.01) for(int i=0;i<4;i++){ float f=float(i);
    float R=mix(.30,.95,f*f/9.); float t=(-b+sqrt(max(b*b-a*(c-R*R),0.)))/a; vec3 P=ro+t*rd; if(P.z>0.) continue; float pr=t*gx; float ent=ss(-.02,-.55,P.z);
    float an=atan(P.y,P.x)/TAU+.5+f*.13+P.z*.012*(f-1.5); float z=P.z*.10-uCorsa*(.10+.03*f);
    float lod=clamp(log2(max(t*uPix*uNu/(TAU*R),.01))+1.2,0.,7.);
    float h=textureLod(tR,vec2(an,z),lod).r; float th=ss(.60-.055*lod,.88-.05*lod,h);
    float ce=floor(an*56.); float pu=fract(z*1.7+hh(ce+f*9.)+uT*.11); pu=exp(-pow((pu-.5)*9.,2.));
    vec3 k=mix(vec3(.05,.55,.62),vec3(1.,.42,.08),.5+.5*sin(an*TAU*2.+f*1.7+uT*.2)); k=mix(k,vec3(.55,.16,1.),.5+.5*sin(an*TAU*3.-f*2.4-P.z*.4));
    col+=k*th*(.30+2.0*pu)*exp(-pr*.20)*ss(0.,.35,pr)*ent*uFili*(.75-.11*f);
  }
  /* il fondo, dove tutto cade */
  col+=vec3(1.,.62,.32)*uFondo*(.8*exp(-asse*16.)+.16*exp(-asse*4.));
  col+=vec3(.25,.12,.9)*uFondo*.16*exp(-asse*1.7);
  return col;
}

#if FASE < 2
/* ---- rilievo dell'iride ---- */
float alto(vec2 p,float lod){
  float r=length(p), v=(r-uRp)/(1.-uRp);
  float h=textureLod(tR,vec2(atan(p.y,p.x)/TAU+.5,clamp(v,.001,.999)),lod).r;
#if FASE == 1
  /* la valle in cui si vola si apre attorno alla rotta */
  float x=p.x+.05*sin(p.y*9.)+.03*sin(p.y*21.); float w=ss(.02,.40,abs(x)); h=h*uAmp*mix(1.,.45+1.25*w,uCan)+uCan*(.17*w*w*ss(.1,.4,v));
  h+=ss(1.,1.45,r)*uCan*.42;
#else
  h*=uAmp;
#endif
  h*=ss(-.01,.09,v); h-=ss(0.,-.06,v)*1.2; return h; }
vec3 irideColore(vec3 p,vec3 V,float t){
  float r=length(p.xy), v=(r-uRp)/(1.-uRp), a=atan(p.y,p.x)/TAU+.5; float vc=clamp(v,.001,.999);
  float lod=max(0.,log2(t*uPix*uNu/(TAU*max(r,.2)))-.3);
  
#if FASE == 1
  lod+=.35+uCan*.9*ss(.4,1.3,t);
#endif
  float e=max(.0022,t*uPix*mix(1.3,2.2,uCan)); float h=alto(p.xy,lod);
  vec3 n=normalize(vec3(h-alto(p.xy+vec2(e,0.),lod),h-alto(p.xy+vec2(0.,e),lod),e*mix(.75,1.,uCan)));
  vec4 q=textureLod(tR,vec2(a,vc),lod); float hm=textureLod(tR,vec2(a,vc),5.2).r;
  vec3 al=textureLod(tC,vec2(a,vc),lod).rgb; al*=al; 
  float cav=clamp(.62+(q.r-hm)*1.5,.12,1.4);
  float gi=uT*.17; vec3 L1=normalize(vec3(-.55+.25*sin(gi),.62,.62)), L2=normalize(vec3(cos(gi*1.7)*.9,-.55+.5*sin(gi*1.3),.32));
  float d1=max(dot(n,L1),0.),d2=max(dot(n,L2),0.);
  vec3 col=al*(vec3(1.,.95,.86)*d1*mix(2.0,1.25,uCan)+vec3(.50,.62,1.)*.40)*cav;
#if FASE == 1
  /* più ci si abbassa, più le fibre diventano minerali: petrolio e viola sui fianchi */
  vec3 mi=mix(vec3(.02,.42,.48),vec3(.38,.08,.80),.5+.5*sin(a*TAU*3.+v*7.+uT*.13)); float lu=dot(al,vec3(.4,.5,.1));
  col=mix(col,mi*(lu*2.6+.05)*(d1*.9+d2*.9+.25)*cav,uCan*ss(.18,.55,v+.25*(q.r-.5))*.85);
#endif
  /* il viola compare solo dove la seconda luce sfiora le fibre */
  float fr=pow(1.-max(dot(n,V),0.),2.);
  vec3 vio=mix(vec3(.42,.07,.95),vec3(.95,.10,.42),.5+.5*sin(a*TAU*2.+uT*.23));
  col+=vio*d2*d2*(.16+.75*fr)*ss(.12,.45,v)*(1.-ss(.8,1.,v))*q.r*1.5*cav;
  vec3 H=normalize(L1+V); col+=vec3(1.,.93,.8)*pow(max(dot(n,H),0.),46.)*mix(.35,.12,uCan)*q.r;
#if FASE == 0
  /* la cornea raccoglie la luce sul lato opposto a quello da cui arriva */
  col*=.72+1.15*ss(-.25,.95,dot(p.xy,normalize(vec2(.62,-.70))))*ss(.0,.5,v);
#else
  /* impulsi di luce che corrono lungo le fibre verso la pupilla */
  float ce=floor(a*460.); float pu=fract(v*1.1+uT*(.16+.12*hh(ce))+hh(ce+7.)); pu=exp(-pow((pu-.5)*13.,2.))*step(.72,hh(ce+3.))*ss(.03,.12,v);
  col+=mix(vec3(.1,.9,1.),vec3(1.,.45,.1),hh(ce+1.))*pu*ss(.35,.8,q.r)*2.6*uCan;
  col+=al*vec3(1.,.55,.25)*uCan*.9*exp(-max(r-uRp,0.)*7.);
#endif
  return col; }
#endif

#if FASE == 1
vec3 cielo(vec3 rd){
  float e=rd.z; vec3 c=mix(vec3(.42,.11,.17),vec3(.035,.05,.22),ss(-.05,.30,e)); c=mix(c,vec3(.006,.008,.04),ss(.2,.8,e));
  vec2 q=vec2(rd.x*1.2,e-.33); q.y+=q.x*q.x*.35; float f=ss(.26,.06,abs(q.x+.22))*ss(.16,.03,abs(q.y)); f*=1.-.8*ss(.022,.008,abs(q.x+.22)); 
  return c+vec3(.75,.9,1.2)*f*.9*uCan; }
void main(){
  vec3 rd=normalize(vD), ro=uRo; float zM=uAmp*mix(1.05,2.3,uCan)+uCan*.60;
  float t=.01; if(ro.z>zM) t=(zM-ro.z)/min(rd.z,-1e-3);
  vec3 col; bool preso=false,buco=false; float tp=t; float kl=uPix*uNu/TAU;
  for(int i=0;i<64;i++){
    vec3 p=ro+rd*t; if((p.z>zM&&rd.z>0.)||t>4.5) break;
    float r=length(p.xy); if(p.z<-.13){ buco=true; break; }
    float d=p.z-alto(p.xy,max(0.,log2(t*kl/max(r,.2))+.6+uCan*1.2*ss(.4,1.3,t)));
    if(d<.0012+.0012*t){ preso=true; break; }
    tp=t; t+=clamp(d*.45,.0035+.004*t,.3);
  }
  if(buco) col=tunnel(ro,rd);
  else if(preso){
    float A=tp,B=t; for(int i=0;i<4;i++){ float m=.5*(A+B); vec3 p=ro+rd*m; if(p.z<alto(p.xy,0.)) B=m; else A=m; } t=B;
    vec3 p=ro+rd*t; float r=length(p.xy);
    {
    col=irideColore(p,-rd,t);
    float f=ss(1.,1.12,r); col=mix(col,vec3(.22,.045,.03)*(.3+.7*uCan)*(1.-.6*ss(1.1,1.5,r)),f);
    float neb=1.-exp(-pow(t*.62,1.6)); vec3 cn=mix(vec3(.05,.05,.20),vec3(.42,.12,.16),exp(-abs(rd.x)*3.)); col=mix(col,cn*.8,neb*uCan*.75);
    if(p.z<0.) col=col*exp(p.z*34.)*ss(-.128,-.07,p.z)+tunnel(ro,rd)*ss(0.,-.1,p.z); }
  } else col=cielo(rd);
  gl_FragColor=vec4(max(col,0.),1.);
}
#endif

#if FASE == 2
void main(){ gl_FragColor=vec4(tunnel(uRo,normalize(vD)),1.); }
#endif

#if FASE == 0
const vec3 C=vec3(0.,0.,-3.25);
/* forma delle palpebre: x = orlo di sopra, y = orlo di sotto */
vec2 orli(float x,float ap){
  float k=clamp(1.-pow(abs(x-.06)/2.72,2.3),0.,1.); float su=pow(k,.78), giu=pow(k,.95); float ch=-.56*giu-.04*x;
  float a=mix(ch,(1.0+uSguY*.42)*su+.05*x+.05*sin(x*1.3),ap), b=mix(ch-.02,(-1.07+uSguY*.16)*giu,.72+.28*ap);
  return vec2(a+uLid*2.4*su,b-uLid*2.4*giu); }
float ciglia(vec2 q,float orlo,float L,float lod){ float v=(q.y-orlo)/L; if(v<0.||v>1.||abs(q.x)>2.8) return 0.; return textureLod(tL,vec2((q.x+2.8)/5.6,v),lod).r; }
void main(){
  vec3 rd=normalize(vD), ro=uRo; float tq=(.25-ro.z)/rd.z; vec2 q=(ro+rd*tq).xy; float px=tq*uPix;
  vec2 o=orli(q.x,uAperto); float dU=q.y-o.x, dD=o.y-q.y; vec3 col=vec3(0.);
  vec3 LK=normalize(vec3(-.52,.60,.62)), LV=normalize(vec3(.9,-.25,.25));
  float lodL=clamp(log2(px*365.),0.,6.);
  if(dU<.02&&dD<.02){
    vec3 lo=(ro-C)*uG+C, ld=rd*uG; vec3 oc=lo-C; float b=dot(oc,ld),c=dot(oc,oc)-3.4*3.4,D=max(b*b-c,0.);
    {
      float t=-b-sqrt(D); vec3 P=lo+ld*t; float r=length(P.xy); vec3 N=normalize(P-C);
      float cor=1.-ss(.92,1.12,r); vec3 Nc=normalize(N+vec3(P.xy*.72*cor,0.));
      if(r<1.10){
        vec3 di=normalize(mix(ld,refract(ld,Nc,.75),uCorn)); 
        float zM=uAmp*1.02; float t0=(zM-P.z)/di.z; vec3 p=P+di*max(t0,0.); 
        /* piano dell'iride, poi parallasse nel rilievo */
        vec3 st=di*(zM/-di.z)/12.; float hp=0.,dp=0.; bool pr=false; 
        for(int i=0;i<13;i++){ float d=p.z-alto(p.xy,1.); if(d<0.){ p-=st*(d/(d-dp-1e-5)); pr=true; break; } dp=d; p+=st; }
        float ri=length(p.xy);
        vec3 ir=ri>uRp*1.002?irideColore(p,-di,t):vec3(0.); 
        ir=mix(ir,vec3(.003,.002,.005),1.-ss(uRp-.004,uRp+.012,ri));
        ir*=1.-.85*ss(.93,1.02,ri);
        col=ir;
      }
      /* sclera */
      float sc=ss(.93,1.10,r+.012*sin(atan(P.y,P.x)*23.));
      if(sc>0.){
        float an=atan(P.y,P.x)/TAU+.5, vv=(r-1.)/1.5; float ls=clamp(log2(t*uPix*1024.*2./(TAU*r)),0.,6.);
        float w1=textureLod(tV,vec2(an*2.,.98-vv*.8),ls+.4).r, w2=textureLod(tV,vec2(an*3.+.3,.4-vv*1.6),ls+.8).r, w3=textureLod(tV,vec2(an*2.+.004,.98-vv*.8-.006),ls+2.5).r;
        float pes=ss(.02,.75,vv); 
        vec3 s=mix(vec3(.60,.52,.47),vec3(.62,.30,.23),ss(.25,1.05,vv)*.8);
        s=mix(s,vec3(.50,.022,.020),clamp(w1*pes*.95,0.,.9)); s=mix(s,vec3(.62,.12,.09),clamp(w2*.55*(.25+pes),0.,.6)); s*=1.-.22*w3*pes;
        float la=max(dot(uG*N,LK),0.); s*=.12+1.0*pow(la,1.2); s+=vec3(.20,.07,.42)*pow(max(dot(uG*N,LV),0.),1.5)*.55;
        s*=mix(vec3(.18,.24,.32),vec3(1.),ss(.98,1.32,r));
        s*=mix(1.,.16,ss(1.35,2.75,length(q*vec2(1.,1.25)))); col=mix(col,s*.85,sc);
      }
      /* ombra delle palpebre e delle ciglia */
      float om=ss(-.04,.62,-dU); col*=mix(.20,1.,om)*mix(.35,1.,ss(-.03,.25,-dD));
      col*=1.-.55*ciglia(vec2(q.x*.97,-q.y),-o.x-.02,.62,4.2)*ss(.62,.1,-dU);
      /* riflessi umidi */
      vec3 nw=uG*normalize(mix(N,Nc,1.)+vec3(.006*sin(P.y*40.+uT),.006*sin(P.x*37.-uT*.7),0.)); vec3 R=reflect(rd,nw); vec2 w=R.xy/(1.+max(R.z,-.5));
      vec2 f=w-vec2(-.40,.43); f=mat2(.98,.17,-.17,.98)*f; f.x+=f.y*f.y*.3; 
      float bz=.012; float fin=ss(.150+bz,.150-bz,abs(f.x))*ss(.185+bz,.185-bz,abs(f.y)); fin*=1.-.93*max(ss(.013,.006,abs(f.x)),ss(.013,.006,abs(f.y+.02)));
      fin*=.62+.5*ss(-.2,.2,f.y); float lr=1.-.85*ciglia(vec2(q.x,-q.y),-o.x-.02,.60,lodL+.6);
      float vis=ss(-.02,.05,-dU)*ss(-.02,.04,-dD)*uCorn;
      col+=vec3(.86,.95,1.1)*fin*1.55*lr*vis*mix(.10,1.,cor);
      float sec=exp(-dot(w-vec2(.46,-.40),(w-vec2(.46,-.40))*vec2(1.,2.))*60.); col+=vec3(1.,.34,.12)*sec*.55*vis*cor;
      float fre=pow(1.-max(dot(nw,-rd),0.),4.); col+=vec3(.20,.22,.45)*fre*.6*vis*cor;
      /* linea di lacrima */
      float la2=exp(-pow((dD+.022)/.013,2.)); col+=vec3(.9,.85,.9)*la2*(.12+.9*pow(max(0.,1.-abs(q.x+.5)*.8),2.)+.35*pow(max(0.,1.-abs(q.x-.9)*1.6),2.))*uCorn;
    }
  }
  /* pelle */
  float s=max(dU,dD); 
  if(s>-.02){
    bool sopra=dU>dD; vec2 op=orli(q.x,1.); float al=ss(-.012,.012,s);
    float gr=.085, marg=1.-ss(gr*.55,gr,s);
    vec4 k=textureLod(tP,q*vec2(1.0,1.15)+vec2(.0,sopra?-o.x*.7:.3),clamp(log2(px*1024.)+.3,0.,7.)); vec4 k2=textureLod(tP,q*.13+.4,2.);
    float g=sopra?1.:-1.; float piega=sopra?op.x+.36-.05*q.x*q.x*.4-q.y:q.y-(op.y-.42+.03*q.x*q.x); /* >0: palpebra */
    float ny=mix(-.75,.50,ss(0.,.42,s)); ny+=.95*ss(.10,-.02,piega)*ss(-.75,-.02,piega)*-1.; 
    vec3 n=normalize(vec3(q.x*.26,ny*g,1.)+vec3(-k.y,-k.z,0.)*.42+vec3(-k2.y,-k2.z,0.)*.14);
    float cre=exp(-pow(piega/.035,2.))*(sopra?1.:.45);
    vec3 pe=mix(vec3(.34,.165,.115),vec3(.47,.27,.19),k.w)*(.80+.28*k.x); pe=mix(pe,vec3(.36,.075,.06),(1.-ss(.05,.5,s))*.6);
    vec3 H=normalize(LK-rd); float sp=pow(max(dot(n,H),0.),22.)*.30*(.4+k.x);
    float dk=max(dot(n,LK),0.); vec3 c=pe*(vec3(1.,.90,.78)*dk*1.05+vec3(.035,.03,.06))+vec3(.9,.8,.7)*sp;
    c+=(pe*.6+.1)*vec3(.36,.16,1.)*pow(max(dot(n,LV),0.),1.4)*.75;
    c*=1.-.86*cre; c*=mix(1.,.5,ss(0.,-.5,piega)*.6);
    c*=1.-.55*ciglia(vec2(q.x+.05,q.y*g),(sopra?o.x:-o.y)-.03,sopra?.95*max(uAperto,.2):.5,4.5);
    /* margine umido, rosato */
    vec3 mg=vec3(.52,.17,.13)*(.35+.6*ss(.0,gr,s))+vec3(1.,.85,.8)*pow(max(0.,1.-abs(s-.035)/.022),3.)*.30*(.4+k.x)*(sopra?.35:1.);
    c=mix(c,mg*(sopra?.26:.8),marg);
    c*=ss(3.6,1.0,length(q*vec2(.80,1.15)))*.96+.04;
    col=mix(col,c,al);
  }
  float LL=mix(-.85,1.05,uAperto); LL=LL<0.?min(LL,-.14):max(LL,.14);
  float cg=ciglia(q,o.x+.045,LL,lodL); float cb=ciglia(vec2(-q.x*1.02,-q.y),-o.y+.05,.46,lodL);
  float cc=clamp(max(cg*1.25,cb*.95),0.,1.); col=mix(col,vec3(.010,.006,.008)+vec3(.10,.06,.20)*ss(.0,1.6,q.x)*.35,cc);
  /* avvicinandosi, tutto ciò che non è iride sprofonda */
  col*=1.-uDentro*ss(1.0,1.18,length((ro+rd*(-ro.z/rd.z)).xy));
  col=mix(col,vec3(.22,.045,.03)*.3,uDentro*ss(1.0,1.12,length((ro+rd*(-ro.z/rd.z)).xy)));
  gl_FragColor=vec4(max(col,0.),1.);
}
#endif`;

/* ---- pulviscolo sopra l'iride ---- */
export const POLVERE_V = `attribute vec4 aS; uniform float uT,uForza,uAlt; varying float vF; varying vec3 vC;
void main(){ vec3 p=position; p.xy+=.02*vec2(sin(uT*.4+aS.x*40.),cos(uT*.33+aS.y*40.)); p.z+=.02*sin(uT*.5+aS.z*30.);
  vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float d=-m.z;
  vF=uForza*smoothstep(.02,.10,d)*exp(-d*1.6)*(.4+.6*sin(uT*.9+aS.w*50.)*sin(uT*.9+aS.w*50.));
  vC=mix(vec3(1.,.6,.25),vec3(.35,.7,1.),step(.5,aS.x)); gl_PointSize=clamp(uAlt*.0035*(.4+aS.y)/d,1.5,uAlt*.035); }`;
export const POLVERE_F = `varying float vF; varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5)*2.; float k=max(0.,1.-r); gl_FragColor=vec4(vC*vF*k*k*1.3,1.); }`;

/* ---- l'immagine capovolta, poi la pioggia ---- */
export const LUCI_V = `attribute vec2 aP; attribute vec3 aC; attribute vec4 aS;
uniform float uT,uS,uR,uRiempi,uCorsa,uAsp,uVel,uGrano; uniform vec2 uW; varying vec3 vC; varying vec2 vQ;
void main(){
  float s=clamp(uS*1.7-aS.x*.7,0.,1.); s=s*s*(3.-2.*s);
  /* ogni luce entra diritta, attraversa un solo punto e arriva capovolta */
  float zf=-1.15, zf2=-2.4+.35*dot(aP,aP), z=mix(-.42,zf2,s);
  vec3 p=vec3(-aP*uW*(z-zf)/(-2.4-zf),z);
  float d=length(aP*vec2(1.,.75)); float per=smoothstep(.30,1.,d)*(1.-uRiempi);
  p.xy+=(aS.yz-.5)*per*.34*s; p+=.012*vec3(sin(uT*1.3+aS.y*40.),cos(uT*1.1+aS.z*40.),0.)*s;
  vec2 cieca=aP-vec2(-.42,-.12); cieca.x*=1.35; float buco=smoothstep(.17,.23,length(cieca)+.02*sin(atan(cieca.y,cieca.x)*5.)); buco=mix(buco,1.,smoothstep(0.,1.,uRiempi*1.6-aS.w*.6));
  /* pioggia */
  float g=fract(aS.x*7.31+uCorsa*(.11+.07*aS.w)); float a=aS.y*6.28318+.5*g; float R=.10+1.5*pow(aS.z,.7);
  vec3 q=vec3(-aP*uW*mix(1.,.55,g)*(.65+.8*aS.z),-.25-13.*g*g); q.xy=mix(q.xy,vec2(cos(a),sin(a))*R,.55);
  float f=clamp(uR*1.8-aS.w*.8,0.,1.); f=f*f*(3.-2.*f); vec3 P=mix(p,q,f);
  float L=f*(.12+.95*uVel*uVel)*(1.+3.*g); L=clamp(-P.z-.09,0.,L); float cr=abs(z-zf)/1.2;
  float lu=mix(smoothstep(0.,.12,s+.02)*mix(.10,1.,smoothstep(0.,.35,cr))*buco*(1.-.35*per),smoothstep(0.,.05,g)*smoothstep(1.,.75,g)*1.5,f);
  lu*=smoothstep(0.,.02,uS);
  vec3 c=aC; float gr=dot(c,vec3(.3,.6,.1)); c=mix(c,vec3(gr)*vec3(.75,.85,1.1),per*.8); c=mix(c,c*(1.35+.5*sin(uT*1.1+aP.x*5.+aP.y*3.)),uRiempi*.7);
  
  vec4 A=projectionMatrix*vec4(P,1.), B=projectionMatrix*vec4(P+vec3(0.,0.,L),1.); if(B.w<.06) B=A;
  vec2 na=A.xy/A.w, nb=B.xy/B.w, dir=(nb-na)*vec2(uAsp,1.); float l=length(dir); dir=l>1e-4?dir/l:vec2(1.,0.); vec2 no=vec2(-dir.y,dir.x);
  float gx=uGrano*(.7+.6*aS.w)*mix(1./(-P.z)*2.4,1.6/(.6-P.z),f); float g0=gx; gx=clamp(gx,.0016,.02); float dil=min(1.,pow(uGrano/gx,1.5)); vC=c*lu*mix(.34*mix(dil,1.,s*s),.20,f);
  vec4 K=position.x<0.?A:B; vec2 of=(dir*position.x+no*position.y)*gx/vec2(uAsp,1.); gl_Position=vec4((K.xy/K.w+of)*1.,0.,1.); vQ=position.xy;
  vC/=1.+l*7.; if(dot(vC,vC)<1e-6) gl_Position=vec4(3.,3.,0.,1.); }`;
export const LUCI_F = `varying vec3 vC; varying vec2 vQ; void main(){ float k=max(0.,1.-dot(vQ,vQ)*(abs(vQ.x)>abs(vQ.y)?.8:1.)); gl_FragColor=vec4(vC*k*1.6,1.); }`;
