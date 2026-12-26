// The four views share the same camera, geometry, PMREM and mirror targets.
// A is the original studio. B, C and C+ share a rig. C and C+ change the
// surface response. The extra cards are virtual lights in world coordinates,
// never an overlay projected from the viewer.
export type StudioLook = "A" | "B" | "C" | "interieur";
export const studioLights = /* glsl */ `
void studioLight(inout vec3 light, vec3 p, vec3 ray, float spread) {
  // A pair of tall diffusion panels either side of the case. Intersect the
  // nearer side in metres. The lower edge leaves a dark return in the legs.
  float side = sign(ray.x);
  float distanceToPanel = (1.72-side*p.x)/max(.001,abs(ray.x));
  vec2 hit = p.zy + ray.zy*distanceToPanel;
  float u = hit.x, y = hit.y;
  float panel = pane(u+.87,.684,.095)*pane(y-.92,.672,.065);
  float cloth = .28 + 2.67*gauss(u+.973,.238);
  // Integrate a wider footprint on the side lacquer. The lobe spreads
  // only the two narrow features. Keep the wide highlight and the rim.
  float seam = pane(u+.914,.012+.009*spread,.014+.051*spread);
  float low = smoothstep(.2,.52,y);
  float edge = pane(u+.46,.056+.013*spread,.05+.068*spread)*gauss(y-.59,.405);
  float spill = panel*cloth*(1.-(.89-.56*spread)*seam)*(.05+.95*low)
              + edge*(1.72-.57*spread);
  // A black flag on the rear scrim attenuates the broad ceiling return.
  // Feather both edges to avoid a step as the lid catches the transition.
  float flag = smoothstep(.02,.18,ray.y)*smoothstep(.15,.43,-ray.z);
  light *= 1.-.72*flag;
  // A low warm return from the sweep and a broad source above the player.
  float front = (1.91-p.z)/max(.001,ray.z);
  vec2 wall = p.xy + ray.xy*front;
  // The upper part of the diffusion cloth is draped above the keyboard.
  // This breaks up the reflected player wall without drawing a texture on
  // the music rack itself. Soften the folds at sub-pixel coverage.
  float drape = pane(wall.x+1.18,.74,.15)*pane(wall.y-1.69,.55,.187)
              * smoothstep(.49,.69,ray.z);
  float flute = wall.x*49. + 2.6*sin(9.*wall.x)+.62*wall.y;
  float folds = .5+.5*cos(flute)*(1.-smoothstep(.41,2.,fwidth(flute)));
  light *= 1.-.91*drape;
  light += vec3(.51,.68,.94)*drape*(.12+.67*folds*folds);
  float window = pane(wall.x+1.16,.83,.11)*gauss(wall.y-.91,.71);
  float accent = pane(wall.x+.61,.073,.06)*gauss(wall.y-.44,.61);
  float floorLight = gauss(wall.y-.08,.136)*gauss(wall.x+.53,1.27);
  light += vec3(.762,.916,1.17)*spill*smoothstep(.22,.6,abs(ray.x))
       + smoothstep(.28,.65,ray.z)*(vec3(.72,.86,1.13)*(.37*window+1.23*accent)
                              +vec3(1.,.865,.714)*.33*floorLight);
}
`;
