'use strict';
/* ============================================================
   LIGHT: line lights in haze over a wet floor, reeded glass and film, in WebGL2.
   Pass A draws the lights at half size; pass C adds glass, type, halation and grain.
   State: { tubes: [{ a, b, c, i, r }] (max 36), cam, a: {pass A uniforms}, c: {pass C uniforms}, fx: 2D canvas or null }
   ============================================================ */
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

const FA = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform vec2 R; uniform float T; uniform int N; uniform vec4 A[36], B[36], C[36];
uniform vec3 ro, bg0, bg1, sunc; uniform mat3 cam; uniform vec4 sun; uniform sampler2D NZ;
uniform float foc, haze, fog, gloss, rough, key, soft, core; uniform vec4 arc; uniform vec3 arcs, arcc; // arc: centre, radius (half heights), sweep; arcs: start (turns, clockwise from the top), brightness, line radius
float fbm(vec2 p){ return texture(NZ, p/8.).r; }
vec2 vn(vec2 p){ return texture(NZ, p/64.).gb; }
// distance from the view ray to a light, and how far along the ray that is
vec2 seg(vec3 o0, vec3 d, vec3 a, vec3 b){
  vec3 u=b-a, w=o0-a; float A0=dot(u,u), B0=dot(u,d), D=dot(u,w), E=dot(d,w);
  float s=clamp((D-E*B0)/max(A0-B0*B0,1e-5),0.,1.), t=max(s*B0-E,0.); return vec2(length(w+t*d-s*u), t);
}
// one light bent into an arc, flat on the screen as if it hung 10 units away
vec3 bow(vec2 p){
  vec2 v=p-arc.xy; float a=fract(atan(v.x,v.y)/6.2831853-arcs.x), k0=arcs.x*6.2831853, k1=k0+arc.w*6.2831853;
  float h=5.263*(a<=arc.w?abs(length(v)-arc.z):min(length(v-arc.z*vec2(sin(k0),cos(k0))),length(v-arc.z*vec2(sin(k1),cos(k1))))), r=arcs.z;
  return exp(-10.*fog)*arcs.y*(arcc*(pow(soft/(h+soft),1.55)*.55+pow(.9/(h+.9),2.4)*.2*haze)+mix(arcc,vec3(1.),.82*(1.-key))*smoothstep(r+soft*.5+.016,r*.55,h)*(2.6+key*5.)*core);
}
vec3 lights(vec3 o0, vec3 d, float extra, float q){
  vec3 c=vec3(0.), k=vec3(0.); // glows add up, cores do not: joints stay as bright as the rest of the line
  for(int i=0;i<N;i++){
    vec2 h=seg(o0,d,A[i].xyz,B[i].xyz); float r=A[i].w, e=soft+extra*(1.+h.y*.12), f=exp(-h.y*fog);
    float cr=smoothstep(r+e*.5+h.y*.0016, r*.55, h.x)*q, g1=pow(e/(h.x+e),1.55)*.55, g2=pow(.9/(h.x+.9),2.4)*.2*haze;
    c+=f*C[i].w*C[i].rgb*(g1+g2); k=max(k,f*C[i].w*mix(C[i].rgb,vec3(1.),.82*(1.-key))*cr*(2.6+key*5.)*core);
  }
  return c+k;
}
void main(){
  vec2 p=(uv-.5)*vec2(R.x/R.y,1.)*2.; vec3 d=normalize(cam*vec3(p,foc));
  float n=fbm(p*1.3+vec2(T*.05,-T*.03)), n2=fbm(p*3.1-vec2(T*.03,T*.06)+n);
  vec3 c=mix(bg1,bg0,smoothstep(-1.,1.,p.y));
  if(sun.w>0.){
    float r=length(p-sun.xy), q=max(r-sun.z,0.), disc=sun.z>0.?smoothstep(sun.z+.012,sun.z-.012,r):0.;
    c += sunc*sun.w*(exp(-q*2.1)*.55+exp(-q*7.)*.45) + disc*sun.w*mix(sunc,vec3(1.,.96,.88),.75)*1.3;
  }
  vec3 L=lights(ro,d,0.,1.); if(arcs.y>0.) L+=bow(p); L*=mix(1.,.55+.95*n2,clamp(haze,0.,1.)*.75);
  if(gloss>0. && d.y<0.){
    float th=ro.y/-d.y; vec3 hp=ro+th*d; float w=fbm(hp.xz*vec2(1.4,.5)); vec2 nn=(vn(hp.xz*vec2(9.,3.))-.5)*rough*vec2(.10,.30);
    vec3 rd=normalize(vec3(d.x+nn.x,-d.y+abs(nn.y)*.3,d.z+nn.y)); float fr=.06+.94*pow(1.-clamp(-d.y,0.,1.),5.);
    L += lights(hp,rd,rough*(.5+w),.35)*fr*gloss*(.55+.9*smoothstep(.35,.7,w))*exp(-th*fog*.6);
  }
  if(key>0.){ float m=max(L.r,max(L.g,L.b))+1e-4; c=mix(c+L, c*mix(vec3(1.),L/m,clamp(1.-exp(-m*1.15),0.,1.)), key); } else c+=L;
  c=sqrt(clamp(c/8.,0.,1.)); c+=(texelFetch(NZ,(ivec2(gl_FragCoord.xy)+ivec2(T*997.))&255,0).a-.5)/900.; o=vec4(c,1.);
}`;

const FC = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D LA, TX, TS, FX, NZ; uniform vec2 gx; uniform vec3 hal, wash;
uniform float T, ribs, bend, shade, disp, grain, expo, halo, vig, inv, fxg, white;
vec3 la(vec2 u){ vec3 c=texture(LA,u).rgb; return c*c*8.; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 u=uv; float in_=0., f=0.;
  if(ribs>0.){ in_=smoothstep(gx.x,gx.x+.0006,uv.x)*(1.-smoothstep(gx.y,gx.y+.0006,uv.x)); f=fract(uv.x*ribs)-.5; u.x-=f*bend/ribs*in_; }
  float ds=disp*(1.+in_*abs(f)*7.); vec3 c=vec3(la(u+vec2(ds,0.)).r,la(u).g,la(u-vec2(ds,0.)).b);
  if(fxg>0.){ vec3 q=texture(FX,vec2(u.x,1.-u.y)).rgb; c+=q*q*fxg; }
  if(in_>0.){ float e=abs(f)*2., sh=1.-.34*pow(e,5.)+.10*smoothstep(.55,.0,abs(f+.22)); c*=mix(1.,sh,in_); c+=in_*c*.5*smoothstep(.06,.0,abs(f+.40)); }
  vec2 tu=vec2(uv.x,1.-uv.y); vec4 t=texture(TX,tu), b=texture(TS,tu); // the words lie in front of the glass
  c*=1.-shade*smoothstep(0.,.75,b.a); c=aces(c*expo+wash); c=mix(c,1.-c,inv);
  c=c*(1.-t.a)+t.rgb; c+=b.rgb*hal*halo*(1.-t.a*.6);
  vec2 v=uv-.5; c*=1.-vig*dot(v,v)*1.6; c=mix(c,vec3(1.),white);
  // grain: two turned layers of noise, about 1.6 px coarse like film (single-pixel noise looks digital and no encoder keeps it)
  vec2 q=gl_FragCoord.xy; float g=texture(NZ,(mat2(.8,.6,-.6,.8)*q*.62+vec2(fract(T*7.13)*251.,fract(T*3.77)*241.))/256.).a+texture(NZ,(mat2(.6,-.8,.8,.6)*q*.58+vec2(fract(T*5.31)*239.,fract(T*9.17)*233.))/256.).a-1.;
  float lm=clamp(dot(c,vec3(.3,.59,.11)),0.,1.); c+=g*grain*(.35+.65*sqrt(lm*(1.-lm)*4.)); o=vec4(c,1.);
}`;

function program(gl, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h));
    gl.attachShader(p, h);
  }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = [gl.getUniformLocation(p, a.name), a.type]; }
  return { p, u };
}

// 256 x 256 tile: R fractal noise (8 cells), G and B fine noise (64 cells), A white noise
function noiseTile() {
  const n = 256, d = new Uint8Array(n * n * 4), val = (x, y, cells, s) => {
    const u = (x / n) * cells, v = (y / n) * cells, i = Math.floor(u), j = Math.floor(v), f = smooth(u - i), h = smooth(v - j), q = (a, b) => rnd(mod(a, cells) + s * 7.3, mod(b, cells) + s * 3.1);
    return lerp(lerp(q(i, j), q(i + 1, j), f), lerp(q(i, j + 1), q(i + 1, j + 1), f), h);
  };
  let w = 1; const white = () => { w = (w * 48271) % 2147483647; return w / 2147483647; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = (y * n + x) * 4; let s = 0, a = 0.5;
    for (let o = 0; o < 4; o++) { s += a * val(x, y, 8 << o, o + 1); a *= 0.5; }
    d[k] = s * 255; d[k + 1] = val(x, y, 64, 9) * 255; d[k + 2] = val(x, y, 64, 11) * 255; d[k + 3] = white() * 256;
  }
  return d;
}

const CAM = { pos: [0, 1.6, -7], yaw: 0, pitch: 0, roll: 0, foc: 1.9 };
function basis(cam) {
  const c = { ...CAM, ...cam }, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cr = Math.cos(c.roll), sr = Math.sin(c.roll);
  const r0 = [cy, 0, -sy], u0 = [-sy * sp, cp, -cy * sp];
  return { pos: c.pos, foc: c.foc, fw: [sy * cp, sp, cy * cp], rt: r0.map((v, i) => v * cr + u0[i] * sr), up: u0.map((v, i) => v * cr - r0[i] * sr) };
}
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// world point -> [x, y, depth] on the 1920 x 1080 frame, and back
function proj(p, cam) { const b = basis(cam), v = p.map((x, i) => x - b.pos[i]), z = Math.max(0.05, dot3(v, b.fw)); return [CX + (dot3(v, b.rt) / z) * b.foc * CY, CY - (dot3(v, b.up) / z) * b.foc * CY, z]; }
function unproj(x, y, z, cam) { const b = basis(cam), u = ((x - CX) / CY / b.foc) * z, v = ((CY - y) / CY / b.foc) * z; return b.pos.map((q, i) => q + b.rt[i] * u + b.up[i] * v + b.fw[i] * z); }

const A0 = { haze: 1, fog: 0.03, gloss: 0, rough: 0.3, key: 0, soft: 0.05, core: 1, bg0: [0, 0, 0], bg1: [0, 0, 0], sun: [0, 0, 0, 0], sunc: [1, 0.6, 0.3], arc: [0, 0, 0, 0], arcs: [0, 0, 0.02], arcc: [1, 1, 1] };
const C0 = { ribs: 0, bend: 0, gx: [0, 1], shade: 0.5, disp: 0.0005, grain: 0.055, expo: 1, wash: [0, 0, 0], halo: 0.25, hal: [1, 0.5, 0.3], vig: 0.35, inv: 0, white: 0, fxg: 0 };

class Light {
  constructor(cv, aw = 960, ah = 540) {
    this.cv = cv; this.aw = aw; this.ah = ah; this.ok = false;
    this.gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!this.gl) throw new Error('no WebGL2');
    this.tiny = document.createElement('canvas'); this.tiny.width = 96; this.tiny.height = 54; this.tg = this.tiny.getContext('2d');
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; console.warn('WebGL context lost', e.statusMessage); });
    cv.addEventListener('webglcontextrestored', () => { this.init(); if (this.onrestore) this.onrestore(); });
    this.init();
  }
  get lost() { return !this.ok || this.gl.isContextLost(); }
  // resolves when there is a context to draw with (browsers take it away now and then and give it back)
  async alive(ms = 15000) { for (let i = 0; this.lost && i < ms / 50; i++) await new Promise((r) => setTimeout(r, 50)); if (this.lost) throw new Error('WebGL context lost'); }
  init() {
    const gl = this.gl; this.A = program(gl, FA); this.C = program(gl, FC);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = (unit, min, ws, wt) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, ws], [gl.TEXTURE_WRAP_T, wt]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    // units: 0 lights, 1 type, 2 blurred type, 3 noise, 4 extra lights
    this.la = tex(0, gl.LINEAR, gl.MIRRORED_REPEAT, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB10_A2, this.aw, this.ah, 0, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, null);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.la, 0);
    tex(1, gl.LINEAR, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE); tex(2, gl.LINEAR, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
    tex(3, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseTile()); gl.generateMipmap(gl.TEXTURE_2D);
    tex(4, gl.LINEAR, gl.MIRRORED_REPEAT, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); this.ok = !gl.isContextLost();
  }
  set(P, v) {
    const gl = this.gl;
    for (const k in v) {
      const e = P.u[k]; if (!e) continue; const [l, t] = e, x = v[k];
      if (t === gl.FLOAT) gl.uniform1f(l, x); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, x); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, x);
      else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, x); else if (t === gl.FLOAT_MAT3) gl.uniformMatrix3fv(l, false, x); else gl.uniform1i(l, x);
    }
  }
  draw(s, t, text) {
    if (this.lost) return;
    const gl = this.gl, V = s.tubes.filter((q) => q.i > 0.002).slice(0, 36), A = new Float32Array(144), B = new Float32Array(144), C = new Float32Array(144), b = basis(s.cam), up = (unit, src) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
    V.forEach((q, i) => { A.set(q.a, i * 4); A[i * 4 + 3] = q.r || 0.022; B.set(q.b, i * 4); C.set(q.c, i * 4); C[i * 4 + 3] = q.i; });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.aw, this.ah); gl.useProgram(this.A.p);
    this.set(this.A, { R: [this.aw, this.ah], T: t, N: V.length, NZ: 3, A, B, C, ro: b.pos, cam: new Float32Array([...b.rt, ...b.up, ...b.fw]), foc: b.foc, ...A0, ...s.a });
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, this.la);
    this.tg.clearRect(0, 0, 96, 54); this.tg.imageSmoothingQuality = 'high'; this.tg.drawImage(text, 0, 0, 96, 54);
    up(1, text); up(2, this.tiny); if (s.fx) up(4, s.fx);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); gl.useProgram(this.C.p);
    this.set(this.C, { LA: 0, TX: 1, TS: 2, NZ: 3, FX: 4, T: Math.floor(t * 20 + 1e-3) / 20 + 0.01, ...C0, // the grain changes 20 times a second, as on film, and that also compresses well
      ...s.c, ...(s.fx ? { fxg: s.fxg || 1 } : {}) });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

// Browsers without WebGL2: the same lights as soft strokes on a plain gradient.
class Flat {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d', { alpha: false }); }
  async alive() {}
  draw(s, t, text) {
    const x = this.x, a = { ...A0, ...s.a }, c = { ...C0, ...s.c }, css = (v, k = 1) => `rgba(${v.map((q) => Math.round(255 * Math.pow(clamp(q * 0.8), 1 / 2.2))).join(',')},${k})`, gr = x.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, css(a.bg0.map((v) => v * c.expo))); gr.addColorStop(1, css(a.bg1.map((v) => v * c.expo)));
    x.globalCompositeOperation = 'source-over'; x.fillStyle = gr; x.fillRect(0, 0, W, H);
    if (a.sun[3] > 0 && a.sun[2] > 0) { x.fillStyle = css([1, 0.9, 0.75]); x.beginPath(); x.arc(CX + a.sun[0] * CY, CY - a.sun[1] * CY, a.sun[2] * CY, 0, TAU); x.fill(); }
    x.globalCompositeOperation = a.key ? 'multiply' : 'lighter'; x.lineCap = 'round';
    for (const q of s.tubes) { const A = proj(q.a, s.cam), B = proj(q.b, s.cam), w = ((q.r || 0.022) * 1000) / Math.min(A[2], B[2]); for (const [m, k] of a.core ? [[9, 0.1], [4, 0.2], [1.4, 1]] : [[6, 0.06], [5, 0.06], [4, 0.07], [3, 0.08], [2, 0.09], [1, 0.1]]) { x.strokeStyle = css(q.c, clamp(k * (a.core ? q.i * 1.8 : Math.min(1.2, q.i)))); x.lineWidth = Math.max(1.5, w * m); x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.stroke(); } }
    if (a.arcs[1] > 0) { x.strokeStyle = css(a.arcc); x.lineWidth = 6; x.beginPath(); x.arc(CX + a.arc[0] * CY, CY - a.arc[1] * CY, a.arc[2] * CY, (a.arcs[0] - 0.25) * TAU, (a.arcs[0] + a.arc[3] - 0.25) * TAU); x.stroke(); }
    if (s.fx) x.drawImage(s.fx, 0, 0, W, H);
    x.globalCompositeOperation = 'source-over';
    if (c.inv > 0.5) { x.globalCompositeOperation = 'difference'; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
    x.drawImage(text, 0, 0);
    if (c.white > 0) { x.fillStyle = `rgba(255,255,255,${clamp(c.white)})`; x.fillRect(0, 0, W, H); }
  }
}
