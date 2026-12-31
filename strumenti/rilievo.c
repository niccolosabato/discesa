/* Dalla stoffa simulata al rilievo: rosso e verde sono la profondità a 16 bit, blu dice dove c'è stoffa. rilievo <in.bin> <out.ppm> */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#define W 1024
#define H 2048
static float z[H][W],o[H][W];
static float sm(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
static void tr(float x,float y,float*u,float*v){float k=(2.1f-y)/17;k=k<0?0:k;*v=(-.42f+sqrtf(.1764f+2.32f*k))/1.16f*H;*u=(x/(1.75f+2.55f*sm(.2f,-7,y))*.5f+.5f)*W;}
static void tri(float*A,float*B,float*C){float x[3],y[3],d[3]={A[2],B[2],C[2]};tr(A[0],A[1],x,y);tr(B[0],B[1],x+1,y+1);tr(C[0],C[1],x+2,y+2);
 float D=(x[1]-x[0])*(y[2]-y[0])-(x[2]-x[0])*(y[1]-y[0]);if(fabsf(D)<1e-6f)return;
 int x0=fmaxf(0,floorf(fminf(x[0],fminf(x[1],x[2])))),x1=fminf(W-1,ceilf(fmaxf(x[0],fmaxf(x[1],x[2])))),y0=fmaxf(0,floorf(fminf(y[0],fminf(y[1],y[2])))),y1=fminf(H-1,ceilf(fmaxf(y[0],fmaxf(y[1],y[2]))));
 for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){float px=i+.5f,py=j+.5f,b=((px-x[0])*(y[2]-y[0])-(x[2]-x[0])*(py-y[0]))/D,c=((x[1]-x[0])*(py-y[0])-(px-x[0])*(y[1]-y[0]))/D;if(b<-1e-3f||c<-1e-3f||b+c>1.001f)continue;float q=d[0]*(1-b-c)+d[1]*b+d[2]*c;if(q>z[j][i])z[j][i]=q;}}
int main(int c,char**a){FILE*f=fopen(a[1],"rb");int h[2];if(!f||fread(h,4,2,f)!=2)return 1;int N=h[0],M=h[1];float*p=malloc(12*N*M);if(fread(p,12,N*M,f)!=(size_t)N*M)return 1;fclose(f);
 for(int j=0;j<H;j++)for(int i=0;i<W;i++)z[j][i]=-9;
 for(int j=0;j<M-1;j++)for(int i=0;i<N;i++){float*A=p+3*(j*N+i),*B=p+3*(j*N+(i+1)%N),*C=p+3*((j+1)*N+i),*D=p+3*((j+1)*N+(i+1)%N);tri(A,B,C);tri(B,D,C);}
 for(int g=0;g<3;g++){for(int j=0;j<H;j++)for(int i=0;i<W;i++){o[j][i]=z[j][i];if(z[j][i]<-8)continue;float s=0,t=0;for(int b=-3;b<=3;b++)for(int e=-3;e<=3;e++){int y=j+b,x=i+e;if(y<0||x<0||y>=H||x>=W||fabsf(z[y][x]-z[j][i])>.10f)continue;float w=expf(-(b*b+e*e)/5.f);s+=w*z[y][x];t+=w;}o[j][i]=s/t;}for(int j=0;j<H;j++)for(int i=0;i<W;i++)z[j][i]=o[j][i];}
 f=fopen(a[2],"wb");fprintf(f,"P6 %d %d 255\n",W/2,H/2);
 for(int j=0;j<H;j+=2)for(int i=0;i<W;i+=2){float m=-9,s=0;int n=0,k=0;for(int b=0;b<4;b++)m=fmaxf(m,z[j+b/2][i+b%2]);for(int b=0;b<4;b++){float q=z[j+b/2][i+b%2];if(q>-8)k++;if(q>-8){s+=q;n++;}}int v=n?(int)((s/n+5)/10*65535):0;v=v<0?0:v>65535?65535:v;fputc(v>>8,f);fputc(v&255,f);fputc(k*255/4,f);}
 fclose(f);return 0;}
