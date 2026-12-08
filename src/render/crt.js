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
  vec3 col=vec3(tx(u+vec2(px*.5,0.)).r,tx(u).g,tx(u-vec2(px*.5,0.)).b);
  col+=(tx(u+vec2(px,0.))+tx(u-vec2(px,0.)))*.04;
  col=floor(col*32.+.5)/32.;
  float sl=sin(uv.y*uLow.y*6.2831853);col*=.93+.07*sl;
  float m=mod(gl_FragCoord.x,3.);col*=vec3(m<1.?1.:.95,(m>=1.&&m<2.)?1.:.95,m>=2.?1.:.95);
  vec2 vv=uv*(1.-uv.yx);col*=pow(max(vv.x*vv.y*16.,0.),.12);
  col+=(rnd(uv*uRes+fract(uTime))-.5)*.045;
  col*=1.+.02*sin((uv.y-uTime*.12)*6.2831*1.3);
  col=mix(col,vec3(1.,.15,.1),uFlash*.4);
  // uGone (W.gone, Jackson St's ending): the picture loses its pixels at random, two game pixels to a block. Each
  // block has its own moment to go; just before it does it flickers like TV snow, then it is black for good.
  if(uGone>0.){vec2 c=floor(uv*uLow*.5);float e=uGone*1.06-rnd(c+7.3);
    if(e>0.){float f=floor(uTime*20.);col=e<.04?vec3(step(.45,rnd(c*1.7+f))*(.55+.45*rnd(c+f))):vec3(0.);}}
  gl_FragColor=vec4(col*1.05,1.);
}`;
export const post = new THREE.ShaderMaterial({
  uniforms:{tDiffuse:{value:rt.texture},uTime:{value:0},uLow:{value:new THREE.Vector2(320,240)},uRes:{value:new THREE.Vector2(1,1)},uFlash:{value:0},uGone:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader:FRAG, depthTest:false, depthWrite:false});
export const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2), post));
