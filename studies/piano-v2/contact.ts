// The depth pre-pass has its own grid. Work in that grid until the final
// depth difference so sub-pixel moves of an orthographic eye don't change
// the sampling radius in the mechanism. All distances below are in mm.
export const contact = /*glsl*/ `
 uniform bool nearPass;
 uniform highp sampler2D closeDepth;
 uniform vec4 nearFarUv;
 float jointVisibility(vec3 normal,vec3 p){
  if(!nearPass)return 1.;
  vec2 resolution=vec2(textureSize(closeDepth,0));
  vec2 density=resolution*nearFarUv.zw;
  vec2 eye=resolution*.5-p.xy*1000.*density;
  vec2 pitch=1./density;
  float bias=max(.017,.57*pitch.x);
  float occlusion=0.;
  float altitude=(p.z-nearFarUv.x)*1000.;
  float span=(nearFarUv.y-nearFarUv.x)*1000.;
  // Two interleaved golden-angle spirals. Each horizontal derivative
  // pair shares its complementary sum, including helper invocations at
  // triangle edges. The rotor advances by twice the angular increment.
  const mat2 rotor=mat2(.08741,-.99617,.99617,.08741);
  float alternate=mod(floor(gl_FragCoord.x),2.);
  vec2 dir=mix(vec2(.6,.8),vec2(-.982814,-.184602),alternate);
  for(int j=0;j<16;j++){
     float ring=(2.*float(j)+alternate+.5)/32.;
     float d=pitch.x*1.54+.225+ring*ring*13.2;
     vec2 cell=floor(eye+dir*d*density);
     dir=rotor*dir;
     if(any(lessThan(cell,vec2(0.)))||any(greaterThanEqual(cell,resolution)))continue;
     float z=texelFetch(closeDepth,ivec2(cell),0).r;
     vec3 to=vec3((cell+.5-eye)*pitch,altitude-span*z);
     float r2=max(.00001,dot(to,to));
     float cosTerm=max(0.,dot(normal,to)-bias)*inversesqrt(r2);
     occlusion+=cosTerm*(1./(1.+r2*.0067));
  }
  float both=2.*occlusion+(1.-2.*alternate)*dFdx(occlusion);
  return max(.287,1.-both*(2.82/32.));
 }`;
