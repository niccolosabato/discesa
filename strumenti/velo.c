/* Il telo della figura nel sogno: stoffa che cade su un corpo (dinamica a posizioni). Serve solo a rifare mondi/sogno/velo.png.
   gcc -O3 -march=native -ffast-math strumenti/velo.c -o /tmp/velo -lm && gcc -O3 -ffast-math strumenti/rilievo.c -o /tmp/rilievo -lm
   /tmp/velo 600 40 /tmp/telo.bin 5 1.5 2.2 .7 .80 && /tmp/rilievo /tmp/telo.bin /tmp/telo.ppm
   magick /tmp/telo.ppm -strip -define png:compression-level=9 -define png:exclude-chunks=all PNG24:mondi/sogno/velo.png
   Numeri: passi, passi di rifinitura, uscita, seme, abbondanza della stoffa, increspatura, mani in avanti, larghezza delle spalle. */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static int N,M; static V*p,*v,*q; static float *c0; static float ds;
#define P(i,j) ((j)*N+((i)+N)%N)
static float AB=1.9f,ON=1,MZ=1.0f,SP_=1.1f;
static float rnd(){return rand()/(float)RAND_MAX;}
/* giro di stoffa a distanza s dalla cima del capo */
static float giro(float s){ float cap=6.2832f*s*.98f; float pieno=6.6f+ .62f*s + 1.9f*fmaxf(0,fminf(1,(s-2.2f)/2.5f)); return fminf(cap,pieno*AB); }
static float sd_el(V a,V c,V r,V*g){ float x=(a.x-c.x)/r.x,y=(a.y-c.y)/r.y,z=(a.z-c.z)/r.z; float k=sqrtf(x*x+y*y+z*z)+1e-6f; float gx=x/r.x,gy=y/r.y,gz=z/r.z; float l=sqrtf(gx*gx+gy*gy+gz*gz)+1e-6f; g->x=gx/l;g->y=gy/l;g->z=gz/l; return k*(k-1)/l; }
static float sd_cap(V a,V b,V c,float r0,float r1,V*g){ float dx=c.x-b.x,dy=c.y-b.y,dz=c.z-b.z; float h=((a.x-b.x)*dx+(a.y-b.y)*dy+(a.z-b.z)*dz)/(dx*dx+dy*dy+dz*dz); h=h<0?0:h>1?1:h; float x=a.x-b.x-dx*h,y=a.y-b.y-dy*h,z=a.z-b.z-dz*h; float l=sqrtf(x*x+y*y+z*z)+1e-6f; g->x=x/l;g->y=y/l;g->z=z/l; return l-(r0+(r1-r0)*h); }
static void urta(V*a,V*pr){ V g; float d;
#define SP(expr) d=expr; if(d<.03f){ float k=.03f-d; a->x+=g.x*k;a->y+=g.y*k;a->z+=g.z*k; float at=.35f; pr->x+=(a->x-pr->x)*at;pr->y+=(a->y-pr->y)*at;pr->z+=(a->z-pr->z)*at; }
  if(a->y>-1.8f){ SP(sd_el(*a,(V){0,.05f,-.55f},(V){.76f,1.13f,.98f},&g)) SP(sd_el(*a,(V){0,-.80f,.08f},(V){.40f,.34f,.40f},&g)) }
  if(a->y>-5.5f&&a->y<0){ SP(sd_cap(*a,(V){0,-.6f,-.75f},(V){0,-2.4f,-.8f},.44f,.56f,&g)) for(int s=-1;s<=1;s+=2) SP(sd_cap(*a,(V){s*.10f,-1.75f,-.8f},(V){s*(SP_-.42f),-3.15f,-.75f},.46f,.80f,&g)) }
  if(a->y<-2.2f&&a->y>-10.f){ SP(sd_el(*a,(V){0,-4.6f,-.8f},(V){1.05f,2.6f,.72f},&g)) for(int s=-1;s<=1;s+=2){ SP(sd_cap(*a,(V){s*(SP_-.30f),-3.4f,-.75f},(V){s*(SP_+.42f),-5.9f,-.55f},.70f,.36f,&g)) SP(sd_cap(*a,(V){s*(SP_+.42f),-5.9f,-.55f},(V){s*.20f,-5.9f,MZ-.15f},.32f,.22f,&g)) } SP(sd_el(*a,(V){0,-5.85f,MZ},(V){.36f,.42f,.30f},&g)) }
  if(a->y<-4.5f){ SP(sd_cap(*a,(V){-.36f,-6.5f,-.75f},(V){-.5f,-17.5f,-.6f},.80f,.55f,&g)) SP(sd_cap(*a,(V){.36f,-6.5f,-.75f},(V){.55f,-17.5f,-.2f},.80f,.55f,&g)) }
  if(a->y<-16.6f){ a->y=-16.6f; pr->x=a->x;pr->z=a->z; } }
static inline void lega(int a,int b,float L,float ks,float kc){ float x=p[b].x-p[a].x,y=p[b].y-p[a].y,z=p[b].z-p[a].z; float l=sqrtf(x*x+y*y+z*z)+1e-7f; float k=(l>L?ks:kc)*.5f*(l-L)/l; p[a].x+=x*k;p[a].y+=y*k;p[a].z+=z*k;p[b].x-=x*k;p[b].y-=y*k;p[b].z-=z*k; }
static void passo(float dt,float smorza,int it,float vento){ int T=N*M;
  for(int i=0;i<T;i++){ q[i]=p[i]; v[i].y-=9.8f*dt; v[i].x*=smorza;v[i].y*=smorza;v[i].z*=smorza; p[i].x+=v[i].x*dt;p[i].y+=v[i].y*dt;p[i].z+=v[i].z*dt; }
  for(int k=0;k<it;k++){
    for(int j=1;j<M;j++){ float L=c0[j]; for(int i=0;i<N;i++) lega(P(i,j),P(i+1,j),L,1,.9f); }
    for(int j=0;j<M-1;j++){ float D=sqrtf(ds*ds+c0[j]*c0[j+1]); for(int i=0;i<N;i++){ lega(P(i,j),P(i,j+1),ds,1,.9f); lega(P(i,j),P(i+1,j+1),D,.45f,.30f); lega(P(i+1,j),P(i,j+1),D,.45f,.30f); } }
    for(int j=1;j<M;j++) for(int i=0;i<N;i++){ lega(P(i-1,j),P(i+1,j),2*c0[j],0,.22f); lega(P(i-2,j),P(i+2,j),4*c0[j],0,.10f); }
    for(int j=0;j<M-2;j++) for(int i=0;i<N;i++) lega(P(i,j),P(i,j+2),2*ds,0,.18f);
    V m={0,0,0}; for(int i=0;i<N;i++){m.x+=p[i].x;m.y+=p[i].y;m.z+=p[i].z;} for(int i=0;i<N;i++){p[i].x=m.x/N;p[i].y=m.y/N;p[i].z=m.z/N;}
    for(int i=0;i<T;i++) urta(&p[i],&q[i]); }
  for(int i=0;i<T;i++){ v[i].x=(p[i].x-q[i].x)/dt;v[i].y=(p[i].y-q[i].y)/dt;v[i].z=(p[i].z-q[i].z)/dt; float s=sqrtf(v[i].x*v[i].x+v[i].y*v[i].y+v[i].z*v[i].z); if(s>9){s=9/s;v[i].x*=s;v[i].y*=s;v[i].z*=s;} } }
static void prepara(int n,int m,float L){ N=n;M=m;ds=L/(M-1); c0=malloc(M*4); for(int j=0;j<M;j++) c0[j]=2*giro(j*ds)*sinf(3.14159265f/N)/ (6.2831853f/N)/N; }
int main(int c,char**a){ srand(atoi(a[4])); AB=atof(a[5]);ON=atof(a[6]);MZ=atof(a[7]);SP_=atof(a[8]); float L=17.6f; prepara(224,150,L); p=calloc(N*M,12);v=calloc(N*M,12);q=calloc(N*M,12);
  float fr[8]; for(int k=0;k<8;k++) fr[k]=rnd()*6.28f;
  for(int j=0;j<M;j++) for(int i=0;i<N;i++){ float s=j*ds,t=6.2831853f*i/N; float r=giro(s)/6.2831853f; float y=1.35f; float R; if(s<1.2f){R=s;y=1.28f-.12f*s*s;} else {R=fmaxf(1.2f,fminf(r*.80f,1.35f+.5f*fminf(3,s-1.2f)*.55f+.05f*s)); y=1.10f-(s-1.2f)*.94f;}
    float on=1+.10f*ON*fminf(1,s/3)*(sinf(t*9+fr[0]+.2f*s)+.7f*sinf(t*14+fr[1])+.5f*sinf(t*5+fr[2])+.5f*sinf(t*23+fr[3]))*.6f; p[P(i,j)]=(V){R*on*sinf(t)*1.12f,y+.01f*rnd(),R*on*cosf(t)*.95f-.45f}; }
  int s1=atoi(a[1]),s2=atoi(a[2]); for(int k=0;k<s1;k++) passo(1/120.f,.985f,5,0);
  /* infittisce e rifinisce */
  { int n0=N,m0=M; V*o=p; prepara(448,300,L); p=calloc(N*M,12);free(v);free(q);v=calloc(N*M,12);q=calloc(N*M,12);
    for(int j=0;j<M;j++) for(int i=0;i<N;i++){ float fj=j*(m0-1)/(float)(M-1),fi=i*.5f; int j0=(int)fj,i0=(int)fi; if(j0>m0-2)j0=m0-2; float a1=fj-j0,b=fi-i0; V A=o[j0*n0+i0%n0],B=o[j0*n0+(i0+1)%n0],C=o[(j0+1)*n0+i0%n0],D=o[(j0+1)*n0+(i0+1)%n0];
#define L4(f) (A.f*(1-a1)*(1-b)+B.f*(1-a1)*b+C.f*a1*(1-b)+D.f*a1*b)
      p[P(i,j)]=(V){L4(x),L4(y),L4(z)}; } }
  for(int k=0;k<s2;k++) passo(1/120.f,.97f,6,0);
  FILE*f=fopen(a[3],"wb"); int h[2]={N,M}; fwrite(h,4,2,f); fwrite(p,12,N*M,f); fclose(f); return 0; }
