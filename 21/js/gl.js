'use strict';
/* ============================================================
   GL: soft lines, note heads and silk drawn into one light buffer, then laid on paper (as ink) or on the night (as light)
   ============================================================ */
const VS_COMMON = `#version 300 es
precision highp float;
uniform vec3 cp,cr,cu,cf; uniform float foc,ap,zf,mir,now,fl; uniform vec2 R;
vec3 view(vec3 p){ if(mir>.5) p.y=-p.y; p-=cp; return vec3(dot(p,cr),dot(p,cu),dot(p,cf)); }
vec3 dirv(vec3 d){ if(mir>.5) d.y=-d.y; return vec3(dot(d,cr),dot(d,cu),dot(d,cf)); }
vec4 clip(vec3 v){ return vec4(v.x*foc*R.y/R.x,v.y*foc,v.z*1.0-.2,v.z); }
float nearFade(float z){ return smoothstep(max(.5,zf*.25),max(1.2,zf*.6),z); }
float coc(float z,float y){ return min(ap*abs(1./zf-1./max(z,.2))*R.y+(mir>.5?(.6+abs(y)*5.)*R.y/1080.*9./max(z,1.):0.),R.y*.12); }
`;
const LINE_VS = VS_COMMON + `
layout(location=0) in vec3 P; layout(location=1) in vec3 D; layout(location=2) in vec3 E; layout(location=3) in vec4 C;
out vec4 c; out float d,cap; out vec2 hf;
void main(){
  vec3 v=view(P), q=dirv(D); float z=max(v.z,.05); vec2 s=vec2(q.x*v.z-v.x*q.z,q.y*v.z-v.y*q.z); float l=length(s); s=l>1e-6?s/l:vec2(1.,0.);
  float w=E.y*foc*R.y*.5/z, h=max(w,.55), f=.75+coc(z,P.y); if(E.z<-100.) f+=(-100.-E.z)*foc*R.y*.5/z;  float e=h+f, sd=sign(E.x), kn=abs(E.x)-1.;
  c=C; c.rgb*=min(1.,w/.55)*nearFade(v.z); if(E.z>-50.) c.rgb*=step(E.z,now)*fl;
  float ra=l/(max(length(D),1e-6)*max(length(v),.05)); c.rgb*=mix(1.,smoothstep(E.z<-100.?.25:.05,E.z<-100.?.75:.32,ra),clamp((f-1.)/5.,0.,1.)); // a blurred line seen end on would fan out
  cap=kn>.5?0.:1.; d=sd*e; hf=vec2(h,f); vec4 g=clip(v); g.xy+=(vec2(-s.y,s.x)*d+s*(kn>2.5?f:kn>.5?-f:0.))*2./R*g.w; gl_Position=g;
}`;
const LINE_FS = `#version 300 es
precision highp float; in vec4 c; in float d,cap; in vec2 hf; out vec4 o;
float S(float x){ return smoothstep(-1.,1.,x); }
void main(){ float a=S((hf.x-d)/hf.y)-S((-hf.x-d)/hf.y); o=vec4(c.rgb*a*smoothstep(0.,1.,cap),1.); }`;
const QUAD_VS = VS_COMMON + `
layout(location=0) in vec3 P; layout(location=1) in vec3 A; layout(location=2) in vec3 B; layout(location=3) in vec4 C; layout(location=4) in vec4 K; // K: corner xy, kind, extra
out vec4 c; out vec2 q; flat out vec2 k; out float f; 
void main(){
  vec3 v=view(P); float z=max(v.z,.05), r=foc*R.y*.5/z, b=coc(z,P.y)+.75; float ra=max(length(A)*r,.5), rb=max(length(B)*r,.5);
  vec2 g=vec2(1.+b*1.3/ra,1.+b*1.3/rb); if(K.z>2.5) g=vec2(1.);
  q=K.xy*g; k=K.zw; f=b/rb; c=C; c.rgb*=nearFade(v.z);
  gl_Position=clip(view(P+A*q.x+B*q.y));
}`;
const QUAD_FS = `#version 300 es
precision highp float; in vec4 c; in vec2 q; flat in vec2 k; in float f; out vec4 o; uniform sampler2D AT;
void main(){
  float a;
  if(k.x<1.5){ float l=length(q), w=max(fwidth(l),.001)+f*.85; a=1.-smoothstep(1.-w,1.+w,l); if(k.x>.5){ vec2 p=mat2(.88,.47,-.47,.88)*q; float m=length(p/vec2(.86,.5)); a*=smoothstep(1.-w*1.4,1.+w*1.4,m); } a*=1./(1.+f*f*.9); }
  else if(k.x<2.5){ vec2 uv=vec2((k.y+q.x*.5+.5)/8.,.5-q.y*.5); a=abs(q.x)>1.||abs(q.y)>1.?0.:textureLod(AT,uv,clamp(log2(1.+f*60.),0.,5.)).a; }
  else { float l=dot(q,q); a=exp(-l*5.)-.0067; a=max(a,0.); }
  o=vec4(c.rgb*a,1.);
}`;
const SILK_VS = VS_COMMON + `
layout(location=0) in vec3 P; layout(location=1) in vec3 D; layout(location=2) in vec3 E; layout(location=3) in vec4 C;
out vec4 c; out vec3 n,w; out float v; void main(){ vec3 q=view(P); c=C; n=dirv(D); w=q; v=E.x; c.rgb*=nearFade(q.z); gl_Position=clip(q); }`;
const SILK_FS = `#version 300 es
precision highp float; in vec4 c; in vec3 n,w; in float v; out vec4 o; uniform float night;
void main(){ vec3 N=normalize(n), V=normalize(w); float e=abs(dot(N,V)), k=mix(min(1./max(e,.16),5.),.35+2.4*pow(1.-e,2.2),night), edge=1.-smoothstep(.55,1.,abs(v)); o=vec4(c.rgb*k*edge,1.); }`;
const POST_VS = `#version 300 es
layout(location=0) in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const POST_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D AC,TX,NZ,BL; uniform vec3 cp,cr,cu,cf,wall,floorc,glowA,glowB; uniform vec4 la,lb,tb; uniform float tk; uniform float foc,night,dark,win,winx,T,bloom,gain,flash; uniform vec2 R;
float win1(vec2 p){ // tall windows falling across the floor, soft at the edges
  p=mat2(.80,.60,-.60,.80)*p; p.x+=winx; float x=mod(p.x,5.2)-2.6, s=.16; float a=smoothstep(1.15+s,1.15-s,abs(x)); float m=smoothstep(.02,.02+s,abs(x))*smoothstep(.02,.02+s,abs(mod(p.y+.2,1.9)-.95)); return a*mix(.62,1.,m)*smoothstep(9.5,5.,abs(p.y)); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){
  vec2 s=(uv*2.-1.)*vec2(R.x/R.y,1.); vec3 rd=normalize(cr*s.x+cu*s.y+cf*foc); float up=rd.y; vec3 g=mix(wall,wall*.93,smoothstep(0.,.8,up));
  if(up<-.0005){ float d=-cp.y/up; vec2 q=(cp+rd*d).xz; float fg=exp(-d*.045); vec3 f=floorc; f*=1.+win*win1(q)*.16; f+=glowA*la.w/(1.+dot(q-la.xz,q-la.xz)*.55)+glowB*lb.w/(1.+dot(q-lb.xz,q-lb.xz)*.55); g=mix(g,f,fg*smoothstep(0.,.05,-up)); }
  vec3 a=texture(AC,uv).rgb, b=texture(BL,uv).rgb;
  { vec2 e=(uv-tb.xy)/tb.zw; float m=1.-tk*.9*(1.-smoothstep(.45,1.,length(vec2(e.x*e.x,e.y)))); a*=m; b*=m; }
  vec3 day=g*exp(-(a+b*bloom*.35)*gain), nt=g+(a+b*bloom)*gain; vec3 c=mix(day,nt,night); c*=1.-dark; c+=flash;
  vec2 v=uv-.5; c*=1.-dot(v,v)*mix(.34,.7,night);
  c=mix(c,aces(c*1.05),night); c=pow(max(c,0.),vec3(1./2.2));
  vec4 t=texture(TX,vec2(uv.x,1.-uv.y)); c=c*(1.-t.a)+t.rgb;
  float n=texture(NZ,(mat2(.8,.6,-.6,.8)*gl_FragCoord.xy*.62+vec2(fract(T*7.13)*251.,fract(T*3.77)*241.))/256.).r+texture(NZ,(mat2(.6,-.8,.8,.6)*gl_FragCoord.xy*.58+vec2(fract(T*5.31)*239.,fract(T*9.17)*233.))/256.).r-1.;
  o=vec4(c+n*.024,1.);
}`;

// the glow: wide blurs of the light buffer, worked out at a quarter of the size
const BLUR_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D AC; uniform vec2 R;
void main(){ vec3 b=vec3(0.); float k=0.; for(int i=0;i<5;i++){ float w=1./float(i+2); vec2 px=exp2(float(i))/R*.5; b+=w*.25*(textureLod(AC,uv+px,float(i)).rgb+textureLod(AC,uv-px,float(i)).rgb+textureLod(AC,uv+vec2(px.x,-px.y),float(i)).rgb+textureLod(AC,uv+vec2(-px.x,px.y),float(i)).rgb); k+=w; } o=vec4(b/k,1.); }`;

class Buf { // growing vertex list
  constructor(stride) { this.s = stride; this.a = new Float32Array(stride * 4096); this.n = 0; }
  reset() { this.n = 0; }
  room(k) { if ((this.n + k) * this.s > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; } }
}
// strips are joined with repeated vertices; vertex = P3 D3 E3 C4
class Strips extends Buf {
  constructor() { super(13); }
  v(p, d, e0, e1, e2, c, k) { this.room(1); const o = this.n++ * 13, a = this.a; a[o] = p[0]; a[o + 1] = p[1]; a[o + 2] = p[2]; a[o + 3] = d[0]; a[o + 4] = d[1]; a[o + 5] = d[2]; a[o + 6] = e0; a[o + 7] = e1; a[o + 8] = e2; a[o + 9] = c[0] * k; a[o + 10] = c[1] * k; a[o + 11] = c[2] * k; a[o + 12] = 1; }
  dup() { this.room(1); const o = this.n++ * 13; this.a.copyWithin(o, o - 13, o); }
  // pts: world points, half: half width (world), al(i): strength, tau(i): appear time
  line(pts, half, c, al, tau) {
    const n = pts.length; if (n < 2) return;
    for (let i = 0; i < n; i++) {
      const d = sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]), k = al ? al(i) : 1, u = tau ? tau(i) : -99;
      if (!i) { if (this.n) { this.dup(); this.v(pts[i], d, -3, half, u, c, k); } this.v(pts[i], d, -3, half, u, c, k); this.v(pts[i], d, 3, half, u, c, k); } // soft ends
      this.v(pts[i], d, -1, half, u, c, k); this.v(pts[i], d, 1, half, u, c, k);
      if (i === n - 1) { this.v(pts[i], d, -5, half, u, c, k); this.v(pts[i], d, 5, half, u, c, k); }
    }
  }
}
class Quads extends Buf {
  constructor() { super(17); }
  q(p, A, B, c, k, kind, ex = 0) {
    this.room(6); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { const o = this.n++ * 17, a = this.a; a.set(p, o); a.set(A, o + 3); a.set(B, o + 6); a[o + 9] = c[0] * k; a[o + 10] = c[1] * k; a[o + 11] = c[2] * k; a[o + 12] = 1; a[o + 13] = x; a[o + 14] = y; a[o + 15] = kind; a[o + 16] = ex; }
  }
}

class Stage {
  constructor(cv) {
    this.cv = cv; this.gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!this.gl) throw new Error('no WebGL2');
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; });
    cv.addEventListener('webglcontextrestored', () => { this.init(); if (this.onrestore) this.onrestore(); });
    this.init();
  }
  get lost() { return !this.ok || this.gl.isContextLost(); }
  async alive(ms = 15000) { for (let i = 0; this.lost && i < ms / 50; i++) await new Promise((r) => setTimeout(r, 50)); if (this.lost) throw new Error('WebGL context lost'); }
  prog(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
    return { p, u };
  }
  vao(sizes) { const gl = this.gl, v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); const st = sizes.reduce((x, y) => x + y) * 4; let o = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, o); o += n * 4; }); return { v, b }; }
  init() {
    const gl = this.gl; if (gl.isContextLost()) return;
    this.L = this.prog(LINE_VS, LINE_FS); this.Q = this.prog(QUAD_VS, QUAD_FS); this.S = this.prog(SILK_VS, SILK_FS); this.P = this.prog(POST_VS, POST_FS); this.B = this.prog(POST_VS, BLUR_FS);
    this.vl = this.vao([3, 3, 3, 4]); this.vf = this.vao([3, 3, 3, 4]); this.vs = this.vao([3, 3, 3, 4]); this.vq = this.vao([3, 3, 3, 4, 4]); this.vp = this.vao([2]);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    const tex = (min, mag, wrap) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; };
    const target = (w, h, min) => { const t = tex(min, gl.LINEAR, gl.CLAMP_TO_EDGE); if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    this.A0 = target(W, H, gl.LINEAR); this.A1 = target(W / 2, H / 2, gl.LINEAR); this.A2 = target(W / 4, H / 4, gl.LINEAR_MIPMAP_LINEAR); this.BL = target(W / 4, H / 4, gl.LINEAR);
    this.tx = tex(gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); this.nz = tex(gl.LINEAR, gl.LINEAR, gl.REPEAT);
    const nd = new Uint8Array(256 * 256); let w = 1; for (let i = 0; i < nd.length; i++) { w = (w * 48271) % 2147483647; nd[i] = (w / 2147483647) * 256; }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, nd);
    this.at = tex(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE); this.atOK = false; this.floorN = 0; this.floorKey = null; this.txKey = null; this.ok = true;
  }
  atlas() { // music glyphs, 256 px cells, drawn once the font is in
    const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.textAlign = 'center';
    GLYPHS.forEach((q, i) => { x.font = `${q.px}px Bravura`; x.fillText(GLYPH[q.g], i * 256 + 128, 128 + q.dy); });
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.at); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); this.atOK = true;
  }
  set(P, v) { const gl = this.gl; for (const k in v) { const e = P.u[k]; if (!e) continue; const [l, t] = e, x = v[k]; if (t === gl.FLOAT) gl.uniform1f(l, x); else if (t === gl.FLOAT_VEC2) gl.uniform2fv(l, x); else if (t === gl.FLOAT_VEC3) gl.uniform3fv(l, x); else if (t === gl.FLOAT_VEC4) gl.uniform4fv(l, x); else gl.uniform1i(l, x); } }
  // F: { cam, night, lines, silk, quads, floor (static Strips), post, text, textKey }
  draw(F, t) {
    if (this.lost) return; const gl = this.gl; if (!this.atOK) this.atlas();
    const c = F.cam, base = { cp: c.p, cr: c.r, cu: c.u, cf: c.f, foc: c.foc, ap: c.ap, zf: c.zf, R: [W, H], now: t, night: F.night, fl: F.fl, AT: 0 };
    const load = (o, b, how) => { gl.bindVertexArray(o.v); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferData(gl.ARRAY_BUFFER, b.a.subarray(0, b.n * b.s), how || gl.STREAM_DRAW); };
    load(this.vl, F.lines); load(this.vs, F.silk); load(this.vq, F.quads);
    if (this.floorKey !== F.floor) { load(this.vf, F.floor, gl.STATIC_DRAW); this.floorKey = F.floor; }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.at);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.A0.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND);
    const pass = (mir) => {
      gl.useProgram(this.S.p); this.set(this.S, { ...base, mir }); gl.bindVertexArray(this.vs.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, F.silk.n);
      gl.useProgram(this.L.p); this.set(this.L, { ...base, mir }); if (!mir) { gl.bindVertexArray(this.vf.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, F.floor.n); } gl.bindVertexArray(this.vl.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, F.lines.n);
      gl.useProgram(this.Q.p); this.set(this.Q, { ...base, mir }); gl.bindVertexArray(this.vq.v); gl.drawArrays(gl.TRIANGLES, 0, F.quads.n);
    };
    if (F.mirror > 0) { gl.blendColor(F.mirror, F.mirror, F.mirror, 1); gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE); pass(1); }
    gl.blendFunc(gl.ONE, gl.ONE); pass(0); gl.disable(gl.BLEND);
    for (const [p, q] of [[this.A0, this.A1], [this.A1, this.A2]]) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, p.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, q.f); gl.blitFramebuffer(0, 0, p.w, p.h, 0, 0, q.w, q.h, gl.COLOR_BUFFER_BIT, gl.LINEAR); }
    gl.bindTexture(gl.TEXTURE_2D, this.A2.t); gl.generateMipmap(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, this.BL.f); gl.viewport(0, 0, W / 4, H / 4); gl.useProgram(this.B.p); this.set(this.B, { AC: 0, R: [W / 4, H / 4] }); gl.bindVertexArray(this.vp.v); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindTexture(gl.TEXTURE_2D, this.A0.t); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this.BL.t);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tx);
    if (F.textKey !== this.txKey) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, F.text); this.txKey = F.textKey; }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.nz);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(this.P.p);
    this.set(this.P, { ...base, AC: 0, TX: 1, NZ: 2, BL: 3, T: Math.floor(t * 20 + 1e-3) / 20 + 0.01, ...F.post }); gl.bindVertexArray(this.vp.v); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
