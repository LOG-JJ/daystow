export const DOCK_VERTEX_SHADER = 'attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}';

// The capsule surfaces use signed-distance normals to bend the sampled content.
// Glyphs use a separate texture, so the lifted lens also magnifies the symbols.
export const DOCK_FRAGMENT_SHADER = `
precision highp float;
uniform sampler2D sceneTex, glyphTex, blurTex;
uniform vec2 size, sceneSize, sceneOffset;
uniform vec3 background;
uniform float ratio, isDark, lift, pointerX;
uniform vec4 bar, lens;

vec2 capsuleVec(vec2 p,vec4 shape){
  vec2 q=p-shape.xy;
  q.x-=clamp(q.x,-shape.z+shape.w,shape.z-shape.w);
  return q;
}
float sdf(vec2 p,vec4 shape){return length(capsuleVec(p,shape))-shape.w;}
vec2 normalAt(vec2 p,vec4 shape){vec2 q=capsuleVec(p,shape);return q/max(length(q),.001);}

vec3 sceneAt(sampler2D tex,vec2 p){
  vec2 uv=(p+sceneOffset)/sceneSize;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return background;
  return texture2D(tex,uv).rgb;
}
vec4 glyphAt(vec2 p){
  vec2 uv=p/size;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return vec4(0.);
  return texture2D(glyphTex,uv);
}
vec3 blendGlyph(vec3 bg,vec2 p){vec4 q=glyphAt(p);return mix(bg,q.rgb,q.a);}

vec4 over(vec4 back,vec4 front){
  float opacity=front.a+back.a*(1.-front.a);
  vec3 rgb=(front.rgb*front.a+back.rgb*back.a*(1.-front.a))/max(opacity,.00001);
  return vec4(rgb,opacity);
}

vec3 optics(vec2 p,vec4 shape){
  float d=sdf(p,shape);
  vec3 original=sceneAt(sceneTex,p);
  float sd=sdf(p-vec2(0.,5.),shape);
  float shadow=exp(-pow(max(sd,0.)/9.,2.))*.105;
  original=mix(original,vec3(.015,.025,.04),shadow*smoothstep(-1.,1.,d));
  if(d>1.)return original;

  vec2 n=normalAt(p,shape);
  float e=clamp(-d/13.,0.,1.);
  float bend=10.5*pow(1.-e,2.)+3.5*exp(-pow((e-.30)/.20,2.));
  vec2 sampleP=p-n*bend;
  float frost=mix(.28,1.,smoothstep(.06,.68,e));
  vec3 material=mix(sceneAt(sceneTex,sampleP),sceneAt(blurTex,sampleP),frost);
  float luma=dot(material,vec3(.299,.587,.114));
  material=mix(vec3(luma),material,1.38);
  material=mix(material,mix(vec3(1.),vec3(.09,.095,.11),isDark),mix(.29,.25,isDark));

  float top=pow(max(dot(n,normalize(vec2(-.62,-.78))),0.),2.2);
  float bottom=pow(max(dot(n,normalize(vec2(.68,.74))),0.),3.);
  float shade=exp(-pow((d+2.7)/1.9,2.))*(.045+.075*max(dot(n,vec2(.15,1.)),0.));
  material*=1.-shade;
  float spec=exp(-pow((d+.85)/.82,2.))*(.055+.62*top+.40*bottom);
  float caustic=exp(-pow((d+5.1)/1.7,2.))*(.025+.065*top);
  material=mix(material,vec3(1.),clamp(spec+caustic,0.,1.));
  float glow=exp(-pow((p.x-pointerX)/70.,2.)-pow((p.y-(bar.y-6.))/40.,2.))*lift;
  material=mix(material,vec3(1.),glow*mix(.18,.10,isDark));
  return mix(original,material,1.-smoothstep(-.5,1.,d));
}

void main(){
  // The shader uses CSS-pixel geometry while the canvas may be supersampled.
  vec2 p=vec2(gl_FragCoord.x,gl_FragCoord.y);
  p=vec2(p.x/ratio,size.y-p.y/ratio);

  float barDistance=sdf(p,bar);
  float barMask=1.-smoothstep(-.5,1.,barDistance);
  float shadowDistance=sdf(p-vec2(0.,5.),bar);
  float barShadow=exp(-pow(max(shadowDistance,0.)/9.,2.))*.105;
  vec4 result=vec4(.015,.025,.04,barShadow);

  if(barMask>0.){
    vec3 base=optics(p,bar);
    float bed=sdf(p,vec4(lens.xy,lens.z,bar.w-5.));
    float rest=(1.-clamp(lift,0.,1.))*(1.-smoothstep(-.6,.6,bed));
    base=mix(base,mix(vec3(.35,.38,.43),vec3(.88,.89,.92),isDark),rest*mix(.12,.14,isDark));
    base=blendGlyph(base,p);
    result=over(result,vec4(base,barMask));
  }

  if(lift>.001){
    float d=sdf(p,lens);
    float shadowDistance=sdf(p-vec2(0.,4.),lens);
    float shadow=exp(-pow(max(shadowDistance,0.)/7.5,2.))*lift*.19;
    result=over(result,vec4(.018,.022,.032,shadow*smoothstep(-1.,0.,d)));
    if(d<1.){
      vec2 n=normalAt(p,lens);
      float edge=clamp(-d/12.,0.,1.);
      float bend=lift*(14.*pow(1.-edge,1.7)+5.*exp(-pow((edge-.32)/.22,2.)));
      vec2 sampleP=lens.xy+(p-lens.xy)*(1.-.18*lift)-n*bend;
      vec3 body=optics(sampleP,bar);
      body=mix(body,mix(vec3(1.),vec3(.11,.115,.135),isDark),.12*lift);
      vec2 glyphP=lens.xy+(p-lens.xy)*(1.-.145*lift)-n*min(bend*.24,2.8);
      body=blendGlyph(body,glyphP);
      float top=pow(max(dot(n,normalize(vec2(-.62,-.78))),0.),2.1);
      float bottom=pow(max(dot(n,normalize(vec2(.72,.69))),0.),2.5);
      float shade=exp(-pow((d+2.6)/1.6,2.))*(.12+.16*max(n.y,0.));
      body*=1.-shade*lift;
      float spec=exp(-pow((d+.85)/.85,2.))*(.21+.78*top+.63*bottom);
      float inner=exp(-pow((d+4.3)/1.65,2.))*(.04+.16*top+.1*bottom);
      float glow=exp(-pow((p.x-pointerX)/45.,2.)-pow((p.y-lens.y+10.)/30.,2.))*.13;
      body=mix(body,vec3(1.),clamp((spec+inner+glow)*lift,0.,1.));
      result=over(result,vec4(body,(1.-smoothstep(-.55,1.,d))*smoothstep(0.,.22,lift)));
    }
  }
  gl_FragColor=result;
}
`;
