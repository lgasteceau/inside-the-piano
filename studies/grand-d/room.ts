// World-space ray/box intersections, used for the visible room and for
// reflected rays. Every surface and soft box is procedural. No photographic
// background, environment image or screen-locked highlight is sampled.
export const roomShader = /* glsl */ `
float pane(float x,float halfSize,float blur){
  float w=max(blur,.65*fwidth(x));
  return 1.-smoothstep(halfSize-w,halfSize+w,abs(x));
}
float gauss(float x,float w){x/=w;return exp(-x*x);}
float boardSeed(vec2 p){
  vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
// Diamond-matched blocks of five staves, 288 mm at scene scale. Derive
// the mip footprint before crossing a seam so small gaps fade at distance.
vec3 parquet(vec2 uv){
  vec2 foot=fwidth(uv);
  vec2 tile=(vec2(uv.x+.046*uv.y,uv.y-.046*uv.x)+vec2(.024,.068))/.288;
  vec2 block=floor(tile);
  bool odd=mod(block.x+block.y,2.)>0.;
  float blockTone=boardSeed(block);
  vec2 plank=odd?tile.yx:tile;
  float cell=floor(plank.y*5.);
  float seed=boardSeed(vec2(cell,floor(plank.x)));
  vec2 grain=fract(plank);
  vec2 gap=min(grain,1.-grain)*.288;
  float width=max(.00009,.54*max(foot.x,foot.y));
  float bevel=pane(min(gap.x,gap.y),.00042,width)*min(1.,.00112/width);
  float inset=pane(min(gap.x,gap.y)-.00097,.00034,width)*min(1.,.00096/width);
  vec2 run=plank*.288;
  run.y+=.001*sin(13.*run.x+seed*3.)+.0015*sin(6.*run.x+27.*run.y)+seed*4.;
  vec3 rays=texture2D(grainMap,run*vec2(.094,1.98)).rgb-.5;
  float ring=sin(2045.*run.y+5.*sin(113.*run.y)+3.*rays.r);
  float fine=1.-smoothstep(.00045,.0022,width);
  float detail=texture2D(grainMap,run*vec2(2.6,4.7)).g-.5;
  float colour=.745+.315*seed+.062*sin(172.*run.y)+.24*rays.b+.15*ring*fine+.193*detail;
  colour*=1.-bevel*(.281+.31*fine)+inset*.32;
  vec3 patina=mix(vec3(.268,.142,.077),vec3(.536,.327,.16),blockTone)*(.91+.14*seed);
  vec3 sunlight=vec3(.08,.091,.110)*gauss(uv.x+1.29,1.12)*gauss(uv.y+.21,2.42);
  vec3 timber=colour*(patina+sunlight)*(1.+.13*sin(uv.y*1.7+.8))*(1.-.33*gauss(uv.x,1.31)*gauss(uv.y-.07,1.22));
  // Short local wear lines and board joints fade with their footprint.
  float cellX=fract(plank.x);
  float crease=(cellX-.18-.62*seed)*.288;
  float check=pane(crease,.00029,width)*min(1.,.0016/width);
  float wear=smoothstep(.71,.91,seed)*check;
  float scratch=abs(fract(run.y*4.25+.071*cos(run.x*28.)+.173*rays.y)-.5);
  wear+=.41*(1.-smoothstep(0.,max(.004,width*7.5),scratch))*fine;
  vec3 deflect=vec3(.332,.431,.621)*gauss(uv.x+.14,.71)*gauss(uv.y-1.92,.318);
  return timber*vec3(1.253,1.037,1.02)+.26*wear+deflect;
}
vec3 enclosure(vec3 p,vec3 ray,bool showRoom){
  vec3 lower=showRoom?vec3(-4.29,0.,-1.159):vec3(-2.5,0.,-2.5);
  vec3 upper=showRoom?vec3(3.45,3.83,4.25):vec3(2.5,3.33,2.5);
  if(showRoom) {
    // The showroom partition is slightly oblique to the keyboard.
    ray.z+=.04*ray.x; p.z+=.04*p.x;
  }
  vec3 farWall=mix(lower,upper,step(vec3(0.),ray));
  vec3 k=(farWall-p)/(sign(ray)*max(abs(ray),vec3(.00001))+vec3(1.e-7));
  if(showRoom&&ray.y>.00001&&p.y<2.51){
    float suspended=(2.51-p.y)/ray.y;
    if(p.x+ray.x*suspended>-.46)k.y=suspended;
  }
  float t=min(k.x,min(k.y,k.z));
  vec3 q=p+ray*t;
  float x=q.x,y=q.y,z=q.z;
  if (t<0.)return vec3(.34,.35,.37);
  bool floorOrCeiling=t==k.y;
  bool side=t==k.x;
  float u=side?z:x;
  bool rear=side?ray.x<0.:ray.z<0.;
  float h=y-.88;
  if(showRoom){
    if(floorOrCeiling&&ray.y<0.){
      vec3 oak=parquet(q.xz);
      return oak;
    }
    if(floorOrCeiling){
      if(x< -3.2){
        float u=z*48.+2.*sin(z*9.7)+sin(z*17.64);
        return vec3(.32,.517,.663)*(.57+.23*sin(u)+.092*cos(u*3.4));
      }
      float frame=pane(z-1.865,.189,.008)*pane(x-2.81,.665,.013);
      float tray=pane(z-1.865,.132,.007)*pane(x-2.81,.611,.005);
      float lamp=pane(z-1.865,.085,.018)*pane(x-2.81,.57,.012);
      float conduit=pane(z+.466,.024,.004);
      float beam=pane(x-3.372,.064,.019);
      float grid=clamp(frame+.82*conduit+.77*beam,0.,1.);
      float gradient=gauss(x-1.81,1.24)*gauss(z-1.33,1.38);
      vec3 ceiling=vec3(.432,.633,.797)*(.77+.49*gradient);
      ceiling*=1.-.95*grid;
      ceiling+=vec3(.69,.94,1.4)*gauss(x-.32,.64)*gauss(z+.376,.118);
      float bounce=.67*gauss(x-2.67,.43)*gauss(z-1.26,.28);
      float panel=3.45*pane(x+1.37,1.24,.096)*pane(z-2.8,.11,.041);
      return ceiling+vec3(.77,.893,1.1)*(tray*.41+13.5*lamp+panel+bounce);
    }
    float glow=.53+.692*gauss(h-.14,1.62)+.967*gauss(h+.52,.44);
    // Faint texture of the partition. Its frequency is in metres.
    vec3 silkNoise=texture2D(grainMap,vec2(u,y)*3.3).rgb-.5;
    glow*=1.+.103*silkNoise.x+.031*sin(47.*u+22.*y)*silkNoise.z;
    float seam=(fract((u+.243)/1.097+.5)-.5)*1.097;
    float strip=pane(seam,.007,.003)+.57*pane(seam-.012,.005,.003);
    float trim=pane(h+.856,.015,.003);
    vec3 wall=vec3(.596,.876,1.134)*glow*(1.+.046*cos(6.82*u+1.6));
    wall*=1.-.18*gauss(u-1.3,1.91)*gauss(y-.98,.42);
    // Door and glancing shadow on the partition opposite the player.
    if(!side&&rear){
      float edge=pane(abs(u-1.96)-.474,.008,.003)*pane(y-.957,1.11,.008);
      float end=pane(y-2.044,.009,.006)*pane(u-1.96,.483,.003);
      wall*=1.-.73*max(edge,end);
      float shadow=gauss(x-.061,.56)*gauss(y-.72,.234)+.38*gauss(x+.138,.091)*gauss(y-.41,.33);
      wall*=1.-.362*shadow;
    }
    if(side&&rear || (!side&&rear&&u< -4.127||!side&&!rear&&u< -3.1)){
      float a=side?z: -u-5.199;
      float folds=a*45.+1.61*sin(a*9.-y*.72)+.69*sin(y*.87+a*4.8)+.67*sin(a*19.+.8);
      folds+=.35*cos(9.3*a+1.74*h)+.047*cos(a*3.91-y*13.4);
      float wave=sin(folds);
      float silk=.367+.151*wave+.13*pow(max(0.,sin(folds+.69)),6.);
      silk+=.074*sin(folds*2.+.76*h)+.018*sin(folds*4.31-h*.25);
      wall=vec3(.392,.667,.856)*silk*glow*(1.+.25*sin(2.2*a+y*.14)+.13*sin(a*8.46));
      if(side)wall*=1.24+.32*sin(u*3.1+y*.59)+.21*gauss(u-1.56,1.11);
      float hem=.046+.014*sin(folds)+.007*sin(folds*.15);
      float gradient=.92+.28*gauss(a+.02,.65)+.39*gauss(a-1.42,.54);
      return wall*mix(.18,1.,smoothstep(hem-.009,hem+.015,y))*gradient*vec3(1.31,1.36,1.41);
    }
    if(!rear){
      if(side){
        float spot=gauss(z-.35,1.31)*gauss(y-1.65,.43);
        vec3 reflector=vec3(.304,.455,.575)*(.79+.67*spot);
        float cabinet=pane(z-1.097,.157,.007)*pane(y-1.94,.148,.01);
        float vent=pane(z-1.097,.132,.006)*pane(y-1.94,.09,.005);
        reflector*=1.-.64*cabinet+.197*vent;
        reflector*=1.-.73*pane(y-2.452,.026,.008);
        reflector*=1.-.83*pane(y-2.23,.019,.004)*step(.3,z);
        reflector*=1.-.65*pane(z-.22,.013,.004)-.54*pane(z+.08,.008,.004);
        reflector*=1.-.81*pane(y-.032,.02,.005);
        // A low lighting flag and a strip of frosted glass beyond the
        // keyboard end. Their images slide across the bent side and legs.
        float stand=pane(z-1.534,.48,.014)*pane(y-.452,.513,.012);
        float flange=pane(z-1.54,.544,.009)*pane(y-.681,.029,.005);
        float handle=pane(z-1.54,.325,.01)*pane(y-.422,.086,.01);
        float mullion=pane(z-1.028,.02,.004)*pane(y-.64,.72,.01);
        float lamp=pane(z-1.17,.125,.043)*pane(y-.466,.36,.04);
        reflector*=1.-.91*stand;
        reflector+=vec3(.11,.12,.19)*handle+.12*flange;
        reflector*=1.-.92*mullion;
        reflector+=vec3(.6,.79,.92)*lamp;
        reflector+=vec3(.29,.32,.396)*pane(z-2.85,.61,.038)*pane(y-.407,.431,.01);
        return reflector;
      }
      float frame=pane(u+1.61,1.46,.027)*pane(y-1.69,1.33,.012);
      float band=pane(seam,.017,.007);
      wall=mix(vec3(.258,.288,.352),vec3(2.03,2.52,3.05)*(1.-.91*band),frame);
      wall*=1.-.78*pane(y-.43,.31,.043);
      float scrim=pane(u+2.01,1.08,.015)*pane(y-.64*u-3.52,.42,.012);
      wall*=1.-.911*scrim;
      wall+=vec3(.217,.25,.35)*pane(y-.64*u-3.563,.013,.008)*scrim;
    }
    return wall*max(.044,1.-.759*strip-.846*trim)*(.71+.29*smoothstep(0.,.09,y));
  }
  // Seamless paper sweep, short side flags, diffusion cloth and a ceiling
  // grid. A second, narrow lamp runs along the rear edge of the long scrim.
  if(floorOrCeiling&&ray.y<0.){
    float mask=1.-.9*pane(x,.83,.26)*pane(z,.84,.27);
    float spill=.138+.36*gauss(z+.43,1.61)+.2*gauss(x+1.32,.81);
    vec3 ivory=vec3(1.,.952,.873);
    vec3 bounce=vec3(.799,.914,1.133);
    // White sweeps under the long side scrim and in front of the keyboard.
    // Flags behind the cloth separate the dark legs from the undercarriage.
    float softbox=gauss(x-1.42,.64)*gauss(z+.384,.37);
    float whiteCard=gauss(x-1.157,.179)*gauss(z-.002,.47);
    float low=gauss(x+1.536,.271)*gauss(z-2.25,.214);
    float cove=gauss(z-1.936,.326)*gauss(x+.487,1.68);
    float apron=gauss(z-2.248,.064)*gauss(x+1.47,.66);
    float flag=1.-.91*pane(x+1.034,.49,.19)*pane(z-1.505,.602,.1);
    float stand=.72*gauss(x+1.71,.109)*gauss(z-1.18,.43);
    return mask*(ivory*(spill+.936*softbox+1.88*low+.84*cove+stand)*flag+
       bounce*(1.93*whiteCard+apron));
  }
  if(floorOrCeiling){
      if(x< -3.2){
        float u=z*48.+2.*sin(z*9.7)+sin(z*17.64);
        return vec3(.32,.517,.663)*(.57+.23*sin(u)+.092*cos(u*3.4));
      }
    float skylight=pane(x+1.26,.93,.12)*pane(z+.05,1.82,.096);
    float rim=pane(x-.91,.78,.095)*pane(z+1.51,.55,.084);
    float overhead=.14+.74*gauss(x-.613,.33)*gauss(z+.21,.82);
    vec3 canopy=vec3(.805,.913,1.11)*overhead;
    canopy+=vec3(.96,.884,.78)*1.44*pane(x-.249,.052,.044)*pane(z+.182,1.2,.23);
    return canopy+vec3(1.,.962,.913)*(4.7*skylight+3.46*rim)
          +vec3(2.9,3.5,4.38)*pane(x-.008,.031,.011)*pane(z,.91,.06);
  }
  vec3 cool=vec3(.815,.925,1.13),warm=vec3(1.09,.983,.847);
  vec3 light=vec3(.013,.016,.024)+.056*gauss(h-.1,1.43);
  float drop=pane(h-.67,1.41,.148);
  if(side){
    float strip=u+1.38-.105*(h-.78);
    float cove=pane(strip,.61,.039);
    float broad=.157+(rear?5.82:4.08)*gauss(strip+(rear?-.36:.233),.318);
    float edge=pane(strip-.677,.017,.008);
    light+=(rear?warm:cool)*drop*(cove*broad+edge*4.8+.28*gauss(u-.49,.84));
    light+=cool*(1.68*gauss(h-.33,.79)*pane(u-1.16,.52,.153)+
      3.35*pane(u-1.93,.031,.012)*pane(h-.32,1.01,.066));
    light+=warm*.43*pane(h+.61,.063,.034)*pane(u,.92,.106);
    float height=gauss(h+.234,.62);
    float stripEdge=gauss(u+1.14,.073);
    float split=pane(u+.71,.171,.033)*gauss(h-.49,.68);
    light+=cool*(.56*stripEdge*height+1.23*split+1.21*gauss(u+.32,.53)*height);
    light+=warm*pane(u-1.795,.022,.021)*gauss(h-.598,1.25)*2.1;
  }else if(rear){
    float scrim=pane(u+1.08,.96,.065)*(.2+4.25*gauss(u+.53,.51));
    light+=cool*drop*(scrim+2.72*pane(u+.027,.027,.014));
    light+=warm*pane(u-1.98,.32,.053)*(1.56+4.36*gauss(u-1.79,.215))*drop;
    light+=cool*1.74*pane(h-1.79,.075,.033)*pane(u+.135,1.76,.21);
  }else{
    light+=cool*drop*(.8*pane(u+1.6,.64,.14)+4.8*pane(u+1.958,.06,.021));
    light+=warm*(.36*gauss(u-.882,.92)+2.9*gauss(h-1.48,.33)*pane(u+.46,1.55,.47));
    light+=cool*(1.97*pane(h+.15,.029,.012)*pane(u+.06,.984,.089)+.82*gauss(h+.69,.21));
    light+=cool*(1.62*gauss(h-.12,.36)*gauss(u-1.363,.43)+1.61*pane(h-.62,.048,.03)*gauss(u+.171,1.47));
  }
  // The keyboard scrim wraps around the bass side. The two sides of the
  // case must read differently, including under the tilted music desk.
  if(!side&&!rear){
   float scrim=pane(u+1.53,.591,.05)*gauss(h-.62,1.46);
   light+=cool*scrim*(.57+1.91*gauss(u+1.06,.22));
   light+=cool*1.41*gauss(u+.286,.37)*gauss(h-.48,.84);
   light+=cool*(.148+2.03*gauss(u-.211,.28)*gauss(h-2.27,.46));
  }
  float floorBounce=1.-smoothstep(0.,.22,y);
  return mix(light,vec3(.48,.435,.387),floorBounce);
}
`;

export const roomVertex = /* glsl */ `
varying vec3 origin, direction;
void main(){
  gl_Position=vec4(position.xy,1.,1.);
  mat4 back=inverse(viewMatrix);
  vec4 v=inverse(projectionMatrix)*vec4(position.xy,-1.,1.);
  origin=(back*vec4(v.xyz/v.w,1.)).xyz;
  direction=mat3(back)*(isOrthographic?vec3(0.,0.,-1.):v.xyz/v.w);
}
`;
export const roomFragment = /* glsl */ `
uniform sampler2D grainMap;
uniform sampler2D floorMirror;
uniform bool showroom;
uniform vec2 imageSize;
varying vec3 origin,direction;
${roomShader}
void main(){
 vec3 d=normalize(direction);
 float t=-origin.y/min(d.y,-.00001);
 vec3 foot=origin+t*d;
 float z=foot.z+.04*foot.x;
 bool ground=d.y<0.&&t>0.&&foot.x>=-4.29&&foot.x<=3.45&&z>=-1.159&&z<=4.25;
 if(!showroom&&!ground)discard;
 vec3 c=showroom?enclosure(origin,d,true)*.943:vec3(0.);
 float opacity=1.;
 if(ground){
   vec3 jitter=texture2D(grainMap,foot.xz*1.14).rgb-.5;
   vec2 uv=gl_FragCoord.xy/imageSize;
   uv.x=1.-uv.x;
   float rough=showroom?3.51:3.85;
   float lod=clamp(rough+.35*log2(max(.3,t*.27))+.39*jitter.z,1.,5.1);
   vec2 footprint=vec2(.38,1.55)*(showroom?1.:2.)*exp2(lod)/imageSize;
   uv+=footprint*jitter.xy*.72;
   vec4 local=.42*textureLod(floorMirror,uv,lod)+.29*(
     textureLod(floorMirror,uv+footprint,lod)+textureLod(floorMirror,uv-footprint,lod));
   float shadow=gauss(foot.x,1.26)*gauss(foot.z-.138,1.34);
   vec3 localColour=min(vec3(1.13),local.rgb/max(.001,local.a));
   float w=clamp(local.a,0.,1.);
   if(showroom){
     vec3 bounce=normalize(vec3(d.x,-d.y,d.z)+jitter*.0165);
     vec3 window=enclosure(foot+vec3(0.,.002,0.),bounce,true);
     window+=vec3(.73,.88,1.)*gauss(foot.x+.52,.16)*gauss(foot.z+.27,.22)*2.34;
     window=mix(window,vec3(.79,.89,1.03),.61);
     window+=vec3(2.29,3.21,4.03)*gauss(foot.x+.44,.41)*gauss(foot.z+.435,.147);
     window=min(window,vec3(3.54));
     float fresnel=.107+.134*pow(1.-abs(d.y),3.7);
     fresnel+=.083*gauss(foot.x,1.31)*gauss(foot.z+.62,.74);
     float reflection=clamp(fresnel*(1.+.77*jitter.r),0.,.65);
     // Broader scattering in the worn varnish stretches the light along
     // the grain. Separate the diffuse pool from the mirrored image.
     vec2 tile=(vec2(foot.x+.046*z,z-.046*foot.x)+vec2(.024,.068))/.288;
     vec2 id=floor(tile);
     float stain=boardSeed(id);
     vec2 uv=mod(id.x+id.y,2.)>0.?tile.yx:tile;
     float endWear=abs(fract(uv.x)-.5);
     float edge=smoothstep(.45,.489,endWear);
     float wax=.685+.389*stain+.275*edge;
     float pool=gauss(foot.x-1.34,.961)*gauss(foot.z-.53,1.75);
     vec3 sheen=mix(window,localColour,w*.92)*wax;
     c+=vec3(.225,.278,.345)*pool*(.81+.21*jitter.r);
     c*=1.-.41*shadow*gauss(foot.z+.12,.51);
     c+=vec3(.11,.132,.16)*gauss(foot.x-1.72,.79)*gauss(foot.z-.56,1.22)*wax;
     vec2 run=vec2(uv.x,uv.y*5.);
     vec2 lap=abs(fract(run)-.5);
     float narrow=.49*clamp(length(fwidth(foot.xz)),.0003,.012);
     float edgeLight=1.-smoothstep(.0001,.0013+narrow,(.5-max(lap.x,lap.y))*.156);
     c+=edgeLight*.27*stain;
     c+=vec3(.35,.52,.73)*gauss(foot.x+.59,.263)*gauss(foot.z+.41,.242)*wax;
     c=c*(1.-shadow*.095)*(1.-w*.072)+sheen*reflection*(1.-shadow*.071);
   }else{
     c=localColour;
     opacity=.144*w*gauss(length(foot.xz),1.69);
   }
 }
 gl_FragColor=vec4(c,opacity);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb*=opacity;
}
`;
