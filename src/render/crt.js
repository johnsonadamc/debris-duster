// CRT / analog post filter (v2.3: no screen curve; light scanlines, grain, slight color fringe).
import * as THREE from 'three';

export const rt = new THREE.WebGLRenderTarget(320, 240, {minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter, samples:4});
const FRAG = `
uniform sampler2D tDiffuse;uniform float uTime;uniform vec2 uLow;uniform vec2 uRes;uniform float uFlash;uniform float uGone;varying vec2 vUv;
vec2 curve(vec2 uv){uv=uv*2.-1.;vec2 o=abs(uv.yx)/vec2(5.5,4.5);uv=uv+uv*o*o;return uv*.5+.5;}
float rnd(vec2 c){return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}
vec3 tx(vec2 u){return pow(max(texture2D(tDiffuse,u).rgb,vec3(0.)),vec3(1./2.2));}
void main(){
  vec2 uv=vUv;
  float row=floor(uv.y*uLow.y);
  float wob=sin(uv.y*30.+uTime*2.)*.0003+(rnd(vec2(row,floor(uTime*20.)))-.5)*.0006;
  vec2 u=uv+vec2(wob,0.);float px=1./uLow.x;
  // uGone (W.gone, Jackson St's ending; Adam: "a corrupted VCR frame on a CRT TV", jagged and snowed out): the tape
  // goes bad. Before the picture is read: bands of it tear sideways, every line jitters, tracking bars roll up the
  // screen, the frame slips its vertical hold and the colors come apart. After: the color drains, more and more of
  // the picture is snow (each block is lost for good in a fixed random order), and at the end the snow dies to black.
  float g=uGone,f=floor(uTime*24.),bar=0.,ca=.5,in1=1.;
  if(g>0.){
    float k=smoothstep(0.,.45,g),t6=floor(uTime*7.),w=.02+.09*g;
    float b1=1.-smoothstep(0.,w,abs(uv.y-fract(uTime*.31+.2)));
    float b2=(1.-smoothstep(0.,w*.6,abs(uv.y-fract(.7-uTime*.17))))*step(.3,g);
    float foot=1.-smoothstep(0.,.02+.1*g,uv.y);
    bar=max(max(b1,b2),foot)*min(1.,g*5.);
    float band=floor(uv.y*mix(7.,22.,rnd(vec2(t6,1.7)))+rnd(vec2(t6,5.1))*9.);
    float tear=step(1.-k*.55,rnd(vec2(band,t6)))*(rnd(vec2(band,t6+3.3))-.5)*.3*k;
    float jag=(rnd(vec2(row,f))-.5)*(.006*k+.05*g*g+.09*bar);
    float skew=sin(uv.y*7.+uTime*4.3)*.01*k+bar*.05*sin(uTime*31.);
    u.x+=tear+jag+skew;
    float slip=step(1.-g*.45,rnd(vec2(t6,8.9)))*(rnd(vec2(t6,2.2))-.5)*.35*k;
    u.y=fract(u.y+slip);
    in1=step(0.,u.x)*step(u.x,1.);
    ca=.5+g*9.+bar*6.;
  }
  vec3 col=vec3(tx(u+vec2(px*ca,0.)).r,tx(u).g,tx(u-vec2(px*ca,0.)).b);
  col+=(tx(u+vec2(px,0.))+tx(u-vec2(px,0.)))*.04;
  col=floor(col*32.+.5)/32.;
  float sl=sin(uv.y*uLow.y*6.2831853);col*=.93+.07*sl;
  float m=mod(gl_FragCoord.x,3.);col*=vec3(m<1.?1.:.95,(m>=1.&&m<2.)?1.:.95,m>=2.?1.:.95);
  vec2 vv=uv*(1.-uv.yx);col*=pow(max(vv.x*vv.y*16.,0.),.12);
  col+=(rnd(uv*uRes+fract(uTime))-.5)*.045;
  col*=1.+.02*sin((uv.y-uTime*.12)*6.2831*1.3);
  col=mix(col,vec3(1.,.15,.1),uFlash*.4);
  if(g>0.){
    float lum=dot(col,vec3(.3,.59,.11));
    col=mix(col,vec3(lum)*vec3(.94,1.,1.1),smoothstep(.15,.8,g)*.8)*in1;
    vec2 c=floor(uv*uLow*.5);
    vec2 sc=vec2(floor(uv.x*uLow.x*.33+rnd(vec2(row,f))*7.),floor(row*.5));
    float sn=step(.5,rnd(sc+f*.71))*(.45+.55*rnd(sc*1.3+f));
    float lost=step(rnd(c+7.3),g*1.12+bar*.55-.03+(rnd(vec2(floor(row/3.),floor(uTime*7.)))-.5)*.4*min(1.,g*3.));
    col=mix(col,vec3(sn),max(lost*.93,bar*.45));
    float x0=rnd(vec2(row,f+.5));
    float dr=step(.994-.03*g,rnd(vec2(row,f*1.3)))*step(x0,uv.x)*step(uv.x,x0+.08+.3*rnd(vec2(row,f+7.)));
    col=max(col,vec3(dr*.92));
    col*=1.-smoothstep(.72,1.,g);
  }
  gl_FragColor=vec4(col*1.05,1.);
}`;
export const post = new THREE.ShaderMaterial({
  uniforms:{tDiffuse:{value:rt.texture},uTime:{value:0},uLow:{value:new THREE.Vector2(320,240)},uRes:{value:new THREE.Vector2(1,1)},uFlash:{value:0},uGone:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader:FRAG, depthTest:false, depthWrite:false});
export const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2), post));
