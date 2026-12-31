// 24fps periodic environment pass. Input and output are BGRA frames.
#include <cmath>
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstring>
using namespace std;
extern "C"{
void *cairo_image_surface_create_for_data(unsigned char*,int,int,int,int),*cairo_create(void*),*cairo_pattern_create_radial(double,double,double,double,double,double);
void cairo_destroy(void*),cairo_surface_destroy(void*),cairo_surface_flush(void*),cairo_set_source_rgba(void*,double,double,double,double),cairo_move_to(void*,double,double),cairo_line_to(void*,double,double),cairo_fill(void*),cairo_curve_to(void*,double,double,double,double,double,double),cairo_rectangle(void*,double,double,double,double),cairo_set_source(void*,void*),cairo_pattern_add_color_stop_rgba(void*,double,double,double,double,double),cairo_pattern_destroy(void*),cairo_set_line_width(void*,double),cairo_stroke(void*),cairo_arc(void*,double,double,double,double,double);
}
const int W=1536,H=864;
unsigned char base[W*H*4],out[W*H*4];
double t;
void *c;
void colour(int rgb,double a=1){cairo_set_source_rgba(c,(rgb>>16)/255.,((rgb>>8)&255)/255.,(rgb&255)/255.,a);}
void halo(double x,double y,double r,double a){
 auto g=cairo_pattern_create_radial(x,y,0,x,y,r);
 cairo_pattern_add_color_stop_rgba(g,0,1,.91,.51,a);
 cairo_pattern_add_color_stop_rgba(g,.18,1,.62,.13,a*.52);
 cairo_pattern_add_color_stop_rgba(g,1,1,.38,.035,0);
 cairo_set_source(c,g);cairo_rectangle(c,x-r,y-r,r*2,r*2);cairo_fill(c);cairo_pattern_destroy(g);
}
void candle(double x,double y,double z,double p){
 double pulse=sin(23*t+p)*.09+sin(48*t-p)*.09+1;
 x+=z*14*sin(t+p);y+=z*(36*sin(t*2+p)+11*sin(t*3-p));
 double r=4*z,h=(32+10*sin(p))*z;
 for(int i=0;i<9;i++){colour(i==0?0x6e391a:i<3?0xd89e58:i<6?0xf4ce91:0x905128);cairo_rectangle(c,x-r+i*r*2/9,y,2*r/9+1,h);cairo_fill(c);}
 colour(0xffefad);cairo_rectangle(c,x-r,y,r*2,2);cairo_fill(c);
 halo(x,y-7*z,46*z*pulse,.88);
 double a=x+2*z*sin(17*t+p),b=y-18*z*pulse;
 colour(0xffcc50);cairo_move_to(c,a,b);cairo_curve_to(c,x-r,y-7*z,x-r,y-2*z,x,y-2*z);cairo_curve_to(c,x+r,y-2*z,x+r,y-9*z,a,b);cairo_fill(c);
 colour(0xffffdf);cairo_arc(c,x,y-6*z,2.55*z,0,6.29);cairo_fill(c);
}
int main(int argc,char**argv){
 int theme=atoi(argv[1]);if(fread(base,1,sizeof base,stdin)!=sizeof base)return 1;
 bool right=theme==1||theme==2;
 for(int frame=0;frame<288;frame++){
  t=2*M_PI*frame/288;
  memcpy(out,base,sizeof base);
  auto surf=cairo_image_surface_create_for_data(out,1,W,H,W*4);c=cairo_create(surf);
  // Soft-edged shafts through high windows with shifting occlusion.
  for(int j=0;j<7;j++){
   double start=(theme==0?70+46*j+40*sin(t):185+33*j),dx=H*(1.17+(theme==0?.29:.17)*sin(t+j*.12))*(theme==1?.64:1);
   double strength=(.052+.041*sin(t*2+j*.8))*(theme==3?.75:theme==0?2.25:1.25);
   for(int k=-14;k<=14;k++){
    double u=start+2*k;
    if(right)u=W-u;
    double end=u+(right?-dx:dx);
    cairo_move_to(c,u,0);cairo_line_to(c,u+3,0);cairo_line_to(c,end+4+k*2,H);cairo_line_to(c,end+k*2,H);
    colour(theme==3?0x8cdafa:theme==2?0xffab51:0xfff9d4,strength*(1-abs(k)/15.));cairo_fill(c);
   }
  }
  if(theme>=2)for(int i=0;i<14;i++)candle((i%2?W-1:0)+(i%2?-1:1)*(155+((i*137)%334)),160+(i*81)%420,.44+(i%5)*.19,i*3.7);
  for(int i=0;i<8;i++)halo((i%2?W-1:0)+(i%2?-1:1)*(90+((i*83)%320)),180+(i*119)%365,145,.13+.11*sin(t*3+i));
  // Render seasonal particles into the loop so no JS paint task competes with input.
  if(theme==0){
   halo(132+120*sin(t),200+50*cos(2*t),350,.35+.22*sin(t*2));
   for(int i=0;i<5;i++)halo(260+90*i+90*sin(t),240+44*i,40+i*23,.16+.1*cos(t*3+i));
  }
  for(int i=0;i<128;i++){
   double p=i*2.39,z=.5+(i%9)*.09;
   double x=36+(i*173)%1450+z*(24*sin(t+p)+16*sin(2*t+p));
   double y=26+(i*97)%800+z*30*cos(t+p);
   double a=.52+.38*sin(3*t+p);
   if(i<(theme==0?22:19)&&theme!=3){
    y=fmod(i*83+H*t/(2*M_PI),H);
    x+=(theme==0?115:60)*sin(t*2+p);
    double dx=z*10*cos(t*3+p),dy=z*6*sin(t*2+p);
    colour(theme==0?(i%2?0xc1d96c:0xffd362):theme==1?0xf7c7ff:0xff9436,.4+.55*a);
    cairo_move_to(c,x-dx,y-dy);cairo_curve_to(c,x+dy,y-dx,x+dy,y-dx,x+dx,y+dy);
    cairo_curve_to(c,x-dy,y+dx,x-dy,y+dx,x-dx,y-dy);cairo_fill(c);
   }else{
    if(theme==0){x+=72*sin(t+p);y+=42*cos(2*t+p);if(i%3==0)halo(x,y,15*z,a);}
    if(theme==3&&i%3==0){x+=40*sin(2*t+p);y+=42*cos(3*t+p);halo(x,y,22*z,a);}
    colour(theme==3?0xc3fefa:0xffefba,a);
    cairo_arc(c,x,y,2.3*z,0,6.29);cairo_fill(c);
   }
  }
  cairo_surface_flush(surf);fwrite(out,1,sizeof out,stdout);cairo_destroy(c);cairo_surface_destroy(surf);
 }
}
