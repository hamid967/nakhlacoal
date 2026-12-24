/**
 * The intro's one continuous object: a quick-light charcoal disc that catches a
 * spark, burns across and glows. Raw WebGL1, one full-screen triangle, no library.
 */
const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

const FRAG = `
precision highp float;
uniform vec2 uRes,uC;uniform float uR,uT,uBurn,uHeat;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
/* raised rim + shallow dish, like the real disc */
float prof(float d){return smoothstep(.66,.78,d)*(1.-smoothstep(.90,1.,d))*.085;}
float surf(vec2 p){return prof(length(p))+fbm(p*22.)*.022+ns(p*70.)*.007;}
vec3 fire(float x){x=clamp(x,0.,1.);
 return vec3(1.35*pow(x,.75),.62*pow(x,1.75),.24*pow(x,3.6));}
/* rising sparks: three depth layers of hashed cells */
vec3 sparks(vec2 q){vec3 c=vec3(0);
 for(int k=0;k<3;k++){float fk=float(k),s=5.+fk*3.5;vec2 u=q*s;
  u.y-=uT*(1.5+fk*.55);u.x+=sin(uT*.8+q.y*3.+fk*2.)*.35;
  vec2 id=floor(u),f=fract(u)-.5;float r=h1(id+fk*17.3);
  if(r>.80){vec2 o=vec2(h1(id+3.1)-.5,h1(id+7.7)-.5)*.7;
   vec2 e=(f-o)*vec2(1.,.62);float tw=.55+.45*sin(uT*(5.+r*9.)+r*40.);
   float g=smoothstep(.055,.0,length(e))+.16*smoothstep(.22,0.,length(e));
   c+=fire(.62+.3*tw)*g*tw;}}
 return c;}
void main(){
 vec2 px=gl_FragCoord.xy,p=(px-uC)/uR;float d=length(p);
 float unit=min(uRes.x,uRes.y);vec2 q=(px-uC)/unit;
 vec3 col=mix(vec3(.012,.022,.018),vec3(.028,.047,.038),px.y/uRes.y*.6);
 float out_=max(d-1.,0.)*uR/unit;
 col+=vec3(.55,.17,.042)*uHeat*(.36*exp(-out_*5.5)+.13*exp(-out_*1.7));
 float smoke=fbm(vec2(q.x*2.2+uT*.05,q.y*1.5-uT*.16));
 col+=vec3(.10,.085,.07)*smoothstep(.45,.9,smoke)*uHeat*exp(-abs(q.x)*2.2)*smoothstep(-.1,.7,q.y);
 float aa=1.5/uR;
 if(d<1.+aa){
  float e=.006;float s0=surf(p);
  vec3 n=normalize(vec3(s0-surf(p+vec2(e,0)),s0-surf(p+vec2(0,e)),e*1.15));
  float tex=fbm(p*9.+3.);
  vec3 L=normalize(vec3(-.55,.75,.62));
  float dif=max(dot(n,L),0.);float spec=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),22.);
  vec3 c=vec3(.030,.031,.030)*(.35+tex)+vec3(.20,.19,.175)*dif*(.35+tex)+vec3(.16)*spec*.5;
  float f=dot(p,normalize(vec2(.82,.57)))*.5+.5+(fbm(p*3.2)-.5)*.42;
  float b=uBurn-f;
  float lit=smoothstep(0.,.16,b);
  /* warp the domain so the cracks wander like real fissures, not a grid */
  vec2 w=p*3.1+vec2(fbm(p*4.+1.7),fbm(p*4.+8.3))*1.5;
  float r1=1.-abs(fbm(w)*2.-.94)*2.6,r2=1.-abs(fbm(w*2.7+4.)*2.-.94)*2.8;
  float crack=pow(clamp(r1,0.,1.),9.)*.80+pow(clamp(r2,0.,1.),11.)*.42;
  float pulse=.74+.26*sin(uT*1.9+tex*11.);
  float hot=smoothstep(.42,.70,fbm(p*2.1+vec2(0.,uT*.07)));
  float well=smoothstep(.66,.74,d)*(1.-smoothstep(.74,.80,d));
  float flare=exp(-max(b,0.)*3.2)*lit;
  float heat=lit*(crack*(.45+.75*hot)*pulse+.17*hot*tex+well*.30*pulse+exp(-(1.-d)*max(42.,uR/unit*32.))*.5)+flare*.34*tex;
  /* grey ash settles on the raised rim behind the burn front */
  c=mix(c,vec3(.23,.215,.20)*(.35+dif*.9)*(.5+tex*.8),lit*(1.-flare)*smoothstep(.45,.75,fbm(p*6.+9.))*.62);
  c+=fire(heat*uHeat);
  float edge=exp(-abs(b)*26.);
  c+=fire(1.)*edge*(.8+1.1*ns(p*30.+uT*9.))*step(uBurn,1.45);
  c+=vec3(1.,.36,.09)*exp(-abs(b)*7.)*.32*step(uBurn,1.45);
  col=mix(col,c,1.-smoothstep(1.-aa,1.+aa,d));
 }
 float reach=exp(-max(q.y,0.)*1.25)*exp(-max(abs(q.x)-uR/unit,0.)*3.2)*smoothstep(-.5,-.1,q.y+uR/unit*.6);
 col+=sparks(q)*uHeat*reach;
 col=col/(1.+max(max(col.r,col.g),col.b)*.18);
 col+=(h1(px+fract(uT))-.5)/200.;
 gl_FragColor=vec4(col,1.);
}`;

export type EmberPose = { x: number; y: number; r: number };

/** Returns a stop function, or null when WebGL is unavailable or the shader fails. */
export function startEmber(canvas: HTMLCanvasElement, getPose: () => EmberPose): (() => void) | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const [uRes, uC, uR, uT, uBurn, uHeat] = ['uRes', 'uC', 'uR', 'uT', 'uBurn', 'uHeat'].map(u);

  // Start near 1x and step down if the device cannot hold the frame rate.
  let scale = Math.min(window.devicePixelRatio || 1, 1.25);
  let slow = 0;
  let raf = 0;
  let last = performance.now();
  const start = last;
  const pose = { ...getPose() };

  const frame = (now: number) => {
    const dt = Math.min(now - last, 100);
    last = now;
    slow = dt > 26 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 8 && scale > 0.4) { scale *= 0.72; slow = 0; }

    const w = Math.max(1, Math.round(canvas.clientWidth * scale));
    const h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    const target = getPose();
    const k = 1 - Math.exp(-dt / 170);
    pose.x += (target.x - pose.x) * k;
    pose.y += (target.y - pose.y) * k;
    pose.r += (target.r - pose.r) * k;

    const t = (now - start) / 1000;
    const p = Math.min(Math.max((t - 0.35) / 1.35, 0), 1);
    gl.uniform2f(uRes, w, h);
    gl.uniform2f(uC, pose.x * scale, h - pose.y * scale);
    gl.uniform1f(uR, pose.r * scale);
    gl.uniform1f(uT, t);
    gl.uniform1f(uBurn, -0.15 + p * p * (3 - 2 * p) * 1.7);
    gl.uniform1f(uHeat, Math.min(Math.max((t - 0.35) / 1.1, 0), 1));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
