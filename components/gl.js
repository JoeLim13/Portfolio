// Two small WebGL pieces: the grainy woven backdrop and the ink-printed giant titles.

const NOISE = `
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
`;

const BACKDROP = `precision highp float;
uniform vec2 uRes; uniform float uDpr,uTime,uScroll,uClean,uIntro;
uniform vec4 uTv,uMark,uKeep[6]; uniform float uCap[6]; uniform sampler2D uVideo,uShape,uTrail;
${NOISE}
float inkAt(vec2 frag){
  vec2 p=frag/uRes.y; p.y+=uScroll*.35;
  p+=.35*vec2(noise(p*1.3+uTime*.05),noise(p*1.3+9.-uTime*.04));
  float ridge=1.-abs(noise(p*1.25+vec2(3.4,uTime*.035))*2.-1.)*1.9;
  return smoothstep(.02,.95,ridge);
}
vec3 ramp(float v){
  vec3 c=mix(vec3(.004,.035,.042),vec3(.085,.25,.31),smoothstep(0.,.45,v));
  return mix(c,vec3(.72,.77,.745),smoothstep(.35,1.,v));
}
void main(){
  vec2 frag=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  float v=inkAt(frag)*uIntro;
  float about=smoothstep(.1,1.,uClean);
  v=mix(v,max(v-.6,0.)*.55,about);

  // keep the bright ink away from text: cap it near each text box, with a drifting organic edge
  float drift=(noise(frag/uRes.y*3.+uTime*.06)-.5)*.2+(noise(frag/uRes.y*7.-uTime*.05)-.5)*.06;
  for(int i=0;i<6;i++){
    vec4 k=uKeep[i];
    vec2 away=max(max(k.xy-frag,frag-k.xy-k.zw),0.);
    float d=length(away)/uRes.y;
    if(k.z>0.) v=min(v,uCap[i]+smoothstep(.02,.34,d+drift*smoothstep(0.,.08,d)));
  }

  vec2 m=(frag-uMark.xy)/uMark.zw;
  if(uMark.z>0.) v=all(lessThan(abs(m-.5),vec2(.5)))?texture2D(uShape,m).a*.5:0.;

  float wake=texture2D(uTrail,(frag+(vec2(noise(frag/uDpr*.02),noise(frag/uDpr*.02+50.))-.5)*50.*uDpr)/uRes).a;
  v*=1.-.8*smoothstep(.05,.9,wake);

  if(uTv.z>0.){
    vec2 q=(frag-uTv.xy)/uTv.zw*2.-1.;
    vec2 b=q*(1.+vec2(.035,.045)*q.yx*q.yx);
    vec2 e=abs(b)-vec2(1.)+vec2(.045,.08);
    float d=length(max(e/vec2(.045,.08),0.));
    float inside=1.-smoothstep(.92,1.,d);
    vec2 h=max(abs(b)-1.,0.)*vec2(1.,.56);
    v+=.13*exp(-length(h)*16.);
    float lum=dot(texture2D(uVideo,b*.5+.5).rgb,vec3(.3,.59,.11));
    lum=mix(.12,.92,smoothstep(.02,.95,lum))*(1.-.25*dot(q*q,q*q)*.5);
    v=mix(v,lum,inside);
  }

  // woven screen: warped columns crossed with short rows, broken up by grain
  vec2 px=frag/uDpr;
  float wob=noise(px*.035)*5.;
  float weave=(.5+.5*sin((px.x+wob)*1.15))*(.5+.5*sin(px.y*1.6+floor((px.x+wob)*.183)*3.14));
  float g=hash(floor(frag)+floor(uTime*14.)*17.);
  vec3 c=ramp(v+(g-.5)*.28*(.25+v));
  c*=1.+(weave-.35)*.75*smoothstep(.15,.6,v);
  c*=.72+.56*g;
  gl_FragColor=vec4(c,1.);
}`;

const TITLE = `precision highp float;
uniform vec2 uRes; uniform vec4 uBox; uniform float uDpr,uReveal; uniform sampler2D uText,uTrail;
${NOISE}
void main(){
  vec2 frag=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y), px=frag/uDpr, uv=frag/uRes;
  float g=hash(floor(frag)), k=clamp(uRes.x/uDpr/1200.,.3,1.);
  float trail=texture2D(uTrail,uBox.xy+uv*uBox.zw).a;
  vec2 off=(vec2(noise(px*.09),noise(px*.09+40.))-.5)*1.8*k+(vec2(g,hash(floor(frag)+7.))-.5)*2.*k;
  off+=(vec2(noise(px*.05),noise(px*.05+20.))-.5)*16.*k*trail;
  float a=smoothstep(.35,.6,texture2D(uText,uv+off*uDpr/uRes).a);
  float n=.65*noise(px/k*vec2(.035,.07))+.35*noise(px/k*.35);
  float order=n*.65+abs(uv.x-.55)*.6;
  a*=smoothstep(order-.03,order+.03,uReveal*1.1);
  // the cursor tears a ragged-edged channel that closes up as the trail fades
  float tear=trail+(noise(px/k*.03)-.5)*.5+(noise(px/k*.09)-.5)*.3+(noise(px/k*.4)-.5)*.16;
  a*=1.-smoothstep(.34,.4,tear)*smoothstep(.01,.1,trail);
  a*=step(smoothstep(.05,.4,tear)*step(.03,trail)*.5,g);
  gl_FragColor=vec4(a);
}`;

function program(canvas, source, names, opts) {
  const gl = canvas.getContext("webgl", opts);
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}"],
    [gl.FRAGMENT_SHADER, source],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(prog, shader);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(prog, n)]));
  const texture = (unit, name) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"], ["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"]])
      gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.uniform1i(u[name], unit);
    return (src) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    };
  };
  return { gl, u, texture, draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3), destroy: () => gl.getExtension("WEBGL_lose_context")?.loseContext() };
}

const dpr = () => Math.min(window.devicePixelRatio || 1, 1.5);

// The logo, softly blurred. shadowBlur is used because Safari has no ctx.filter.
function blurredMark(path) {
  const c = Object.assign(document.createElement("canvas"), { width: 512, height: 512 });
  const ctx = c.getContext("2d");
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetX = 1024;
  ctx.translate(46 - 1024, 46);
  ctx.scale(4.2, 4.2);
  ctx.fill(new Path2D(path));
  return c;
}

export function createBackdrop(canvas, { video, tv, services, markPath, trail, keep, still }) {
  const p = program(canvas, BACKDROP, ["uRes", "uDpr", "uTime", "uScroll", "uClean", "uIntro", "uTv", "uMark", "uKeep", "uCap", "uVideo", "uShape", "uTrail"], { alpha: false });
  if (!p) return null;
  const { gl, u } = p;
  const setVideo = p.texture(0, "uVideo");
  p.texture(1, "uShape")(blurredMark(markPath));
  const setTrail = p.texture(2, "uTrail");
  const boxes = new Float32Array(24);
  gl.uniform1fv(u.uCap, keep.map(([, cap]) => cap));
  let ratio = 1;
  const state = { intro: 0 };
  const resize = () => {
    ratio = dpr();
    canvas.width = canvas.clientWidth * ratio;
    canvas.height = canvas.clientHeight * ratio;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uDpr, ratio);
  };
  resize();
  return {
    state,
    resize,
    destroy() {}, // the canvas outlives a re-mount, so its context must too
    render(time) {
      const h = window.innerHeight;
      const casesTop = document.getElementById("cases").getBoundingClientRect().top;
      const s = services.getBoundingClientRect();
      const inServices = s.top < h && casesTop < 0;
      const profileTop = document.getElementById("profile").getBoundingClientRect().top;
      if (casesTop <= 0 && (!inServices || profileTop <= 0)) return; // fully covered
      const t = tv.getBoundingClientRect();
      const tvVisible = t.bottom > -40 && t.top < h + 40;
      if (tvVisible) {
        if (still) video.preload = "auto";
        else if (video.paused) video.play().catch(() => {});
        if (video.readyState >= 2) setVideo(video);
      } else if (!video.paused) video.pause();
      const screens = window.scrollY / h;
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uScroll, screens);
      gl.uniform1f(u.uClean, screens);
      gl.uniform1f(u.uIntro, state.intro);
      gl.uniform4f(u.uTv, t.left * ratio, t.top * ratio, tvVisible ? t.width * ratio : 0, t.height * ratio);
      const size = Math.min(h * 1.45, window.innerWidth * 1.6);
      gl.uniform4f(u.uMark, ((window.innerWidth - size) / 2) * ratio, (Math.max(s.top, 0) + (h - size) / 2) * ratio, inServices ? size * ratio : 0, size * ratio);
      keep.forEach(([el], i) => {
        const r = el.getBoundingClientRect();
        boxes.set([r.left, r.top, r.width, r.height].map((n) => n * ratio), i * 4);
      });
      gl.uniform4fv(u.uKeep, boxes);
      setTrail(trail.canvas);
      p.draw();
    },
  };
}

// One screen-sized cursor trail, shared by the backdrop and the titles.
export function createTrail() {
  const canvas = Object.assign(document.createElement("canvas"), { width: 480, height: 270 });
  const ctx = canvas.getContext("2d");
  ctx.lineCap = "round";
  let last = null;
  const move = (e) => {
    const p = [(e.clientX / window.innerWidth) * canvas.width, (e.clientY / window.innerHeight) * canvas.height];
    if (last && e.timeStamp - last.time < 200) {
      for (const [width, alpha] of [[40, 0.05], [28, 0.1], [17, 0.16], [8, 0.22]]) {
        ctx.lineWidth = width;
        ctx.strokeStyle = `rgba(0,0,0,${alpha})`;
        ctx.beginPath();
        ctx.moveTo(...last.p);
        ctx.lineTo(...p);
        ctx.stroke();
      }
    }
    last = { p, time: e.timeStamp };
  };
  window.addEventListener("pointermove", move, { passive: true });
  let before = 0;
  return {
    canvas,
    resize() {},
    render(time) {
      // 8-bit alpha cannot fade by tiny steps, so fade in 30ms ticks
      if (time - before < 0.03) return;
      before = time;
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,.03)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";
    },
    destroy() { window.removeEventListener("pointermove", move); },
  };
}

export function createTitle(el, trail) {
  const canvas = document.createElement("canvas");
  const p = program(canvas, TITLE, ["uRes", "uDpr", "uBox", "uReveal", "uText", "uTrail"], { premultipliedAlpha: true });
  if (!p) return null;
  const { gl, u } = p;
  const label = el.textContent.toUpperCase();
  el.append(canvas);
  el.classList.add("inked");
  const setText = p.texture(0, "uText");
  const setTrail = p.texture(1, "uTrail");
  const text = document.createElement("canvas");
  const state = { reveal: 0 };
  let visible = false;
  let pad = 0;

  const resize = () => {
    const ratio = dpr();
    const css = getComputedStyle(el);
    const size = parseFloat(css.fontSize);
    pad = size * 0.2;
    const w = el.clientWidth + pad * 2;
    const h = el.clientHeight + pad * 2;
    Object.assign(canvas.style, { left: `${-pad}px`, top: `${-pad}px`, width: `${w}px`, height: `${h}px` });
    canvas.width = text.width = w * ratio;
    canvas.height = text.height = h * ratio;
    const ctx = text.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
    ctx.letterSpacing = css.letterSpacing;
    const m = ctx.measureText(label);
    // flush left, capitals centred in the box, whatever the font's metrics
    ctx.fillText(label, pad + m.actualBoundingBoxLeft, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    setText(text);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uDpr, ratio);
  };
  resize();

  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  io.observe(canvas);

  return {
    state,
    resize,
    render() {
      if (!visible) return;
      const r = canvas.getBoundingClientRect();
      gl.uniform4f(u.uBox, r.left / window.innerWidth, r.top / window.innerHeight, r.width / window.innerWidth, r.height / window.innerHeight);
      setTrail(trail.canvas);
      gl.uniform1f(u.uReveal, state.reveal);
      p.draw();
    },
    destroy() {
      io.disconnect();
      p.destroy();
      canvas.remove();
      el.classList.remove("inked");
    },
  };
}
