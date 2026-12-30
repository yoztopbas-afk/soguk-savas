// V0.11 WebGL 2 harita çizimi: düz harita ile dönen küre aynı veriden, tek izdüşüm formülüyle (T=0 düz, T=1 küre) çizilir.
// Ülkeler, kabartma, kıyı ışığı, sınırlar, cephe, ticaret hatları ve ülke adları ekran kartında; başkentler, denizler ve işaretler üstteki canvas'ta.
// Hareket yoksa çizim yapılmaz. WebGL 2 yoksa ya da bağlam kaybolursa CW.Map yedek SVG haritayı kullanır (ui/map.js).
(function () {
  'use strict';
  var G = CW.MapGL = { on: false, res: true, trade: true }, Mp = CW.Map, Gm = CW.MapGeo, Gy = CW.MapGlyph, Lg = CW.MapLogic, MC = CW.MapColor;
  var PI = Math.PI, RAD = PI / 180, TAU = 2 * PI, W = 512, clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); }, wrap = Gm.wrap;
  var wrapEl, cv, ov, cx, gl, P = {}, V = {}, B = {}, TX = {}, calm = false, raf = 0, last = 0, dirty = true;
  var vw = 0, vh = 0, dpr = 1, now = { lon: 0.55, lat: 0.6, R: 200, T: 0 }, to = { lon: 0.55, lat: 0.6, R: 200, T: 0 }, spin = { x: 0, y: 0 };
  var tex = new Float32Array(W * 6 * 4), goal = new Float32Array(W * 3), base = new Float32Array(W * 3), keys = [], KEY = {}, TONE = {}, NM = {}, queue = [], marks = [], arrows = [], dots = [], flows = [], eco = 0, phase = 0, half = false, nF = 0, nC = 0, bench = null, tri = null, hov = null, selSet = {};
  var FONT = 'Georgia,"Times New Roman","Liberation Serif",serif', SANS = '"Segoe UI",system-ui,Roboto,"Noto Sans",Arial,sans-serif';

  // ---------- Gölgelendiriciler ----------
  var HEAD = '#version 300 es\nprecision highp float;\n';
  var PRJ = HEAD + 'uniform vec2 C,V;uniform float R,T,O;' +
    'float mil(float f){return 1.25*asinh(tan(.8*f));}' +
    'vec4 prj(vec2 l){float a=l.x-C.x+O,w=mix(1.,cos(l.y),T),x=T<.002?a:w*sin(a*T)/T,z=(T<.002?0.:w*(cos(a*T)-1.)/T)+w*T,y=mix(mil(l.y),sin(l.y),T),r=C.y*T,' +
    'y0=mix(mil(C.y),sin(C.y),T),z0=mix(1.,cos(C.y),T)*T;return vec4(x,y*cos(r)-z*sin(r)-(y0*cos(r)-z0*sin(r)),y*sin(r)+z*cos(r),a);}\n';
  var FR = HEAD + 'uniform float T;out vec4 o;\n';
  var HID = 'if(T>.002&&T<.998&&abs(q.y)>3.14160)discard;if(q.x<mix(-9.,0.,smoothstep(.35,1.,T)))discard;';
  var SRC = {
    land: [PRJ + 'layout(location=0)in vec2 l;layout(location=1)in float i;flat out int id;out vec2 q,g;void main(){vec4 p=prj(l);gl_Position=vec4(p.xy*R/V*2.,0,1);id=int(i);q=p.zw;g=l;}',
      FR + 'uniform sampler2D P,H;uniform float D;uniform float R,Y;flat in int id;in vec2 q,g;\n' +
      'float cub(vec2 u){vec2 z=vec2(textureSize(H,0)),p=u*z-.5,f=fract(p);p-=f;vec2 a=1./6.*(1.-f)*(1.-f)*(1.-f),b=2./3.-.5*f*f*(2.-f),d=1./6.*f*f*f,c=1.-a-b-d,s=a+b,t=c+d,m=(p-.5+b/s)/z,n=(p+1.5+d/t)/z;' +
      'return mix(mix(textureLod(H,n,0.).r,textureLod(H,vec2(m.x,n.y),0.).r,s.x),mix(textureLod(H,vec2(n.x,m.y),0.).r,textureLod(H,m,0.).r,s.x),s.y);}\n' +
      'float band(float x,float w){float t=fract(x/D/w);return smoothstep(0.,.12,t)*(1.-smoothstep(.36,.48,t));}\n' +
      'void main(){' + HID + 'vec4 pc=texelFetch(P,ivec2(id,0),0),w1=texelFetch(P,ivec2(id,1),0),w2=texelFetch(P,ivec2(id,2),0);vec3 c=pc.rgb;c=.93*mix(vec3(dot(c,vec3(.299,.587,.114))),c,1.1);' +
      'if(pc.a>1.5)c=mix(c,vec3(.10,.14,.19),.5*band(gl_FragCoord.x+gl_FragCoord.y,7.));else if(pc.a>.5)c=mix(c,vec3(1.,.98,.94),.34*band(gl_FragCoord.x-gl_FragCoord.y,9.));' + // işgal koyu, sömürge açık tarama
      'float sd=dot(g,w1.xy)-w1.z,px=sd/max(fwidth(sd),1e-9);' +
      'if(w1.w>.5){c=mix(c,vec3(.48,.07,.09),.42*band(gl_FragCoord.x+gl_FragCoord.y,8.));c=mix(c,w2.rgb,.66*(1.-smoothstep(-.7,.7,px)));}' +
      'vec2 uv=vec2(g.x/6.2831853+.5,.5-g.y/3.14159265);float k=float(textureSize(H,0).x)/6.2831853,hb=R>k*.8?cub(uv):texture(H,uv).r,h=hb*2.-1.;c*=1.+h*mix(.78,.5,smoothstep(k,k*3.,R))*(1.-.6*Y*texelFetch(P,ivec2(id,5),0).x);' + // Y: yakınlık; kabartma küçük ülkelerde yakından hafifler +
      'if(w1.w>1.5){float ax=abs(px)/D,v=(g.x*w2.w*-w1.y+g.y*w1.x/w2.w)*R/9.;c=mix(c,vec3(.96,.945,.93),1.-smoothstep(2.2,3.,ax));c=mix(c,vec3(.35,.05,.06),(1.-smoothstep(1.,1.7,ax))*step(fract(v),.62));}' +
      'c*=mix(1.,.42+.62*sqrt(max(q.x,0.)),T);o=vec4(c,1);}'],
    ocean: [PRJ + 'layout(location=0)in vec2 l;out vec2 q,g;void main(){vec4 p=prj(l);gl_Position=vec4(p.xy*R/V*2.,0,1);q=p.zw;g=l;}',
      FR + 'in vec2 q,g;void main(){' + HID + 'vec2 d=g*57.29578/15.,w=fwidth(d),k=abs(fract(d-.5)-.5)/w;float n=1.-min(min(k.x,k.y),1.);vec3 c=mix(vec3(.105,.17,.21),vec3(.15,.235,.275),cos(g.y));c+=n*.035;c*=mix(1.,.35+.75*sqrt(max(q.x,0.)),T);o=vec4(c,1);}'],
    line: [PRJ + 'layout(location=0)in vec2 e;layout(location=1)in vec4 s;uniform float W;out vec2 q;void main(){vec4 a=prj(s.xy),b=prj(s.zw);vec2 d=b.xy-a.xy;d=length(d)>0.?normalize(d):vec2(1,0);vec4 p=e.x<.5?a:b;vec2 x=p.xy*R+(vec2(-d.y,d.x)*e.y+d*(e.x*2.-1.)*.5)*W;gl_Position=vec4(x/V*2.,0,1);q=p.zw;}',
      FR + 'uniform vec4 K;in vec2 q;void main(){' + HID + 'o=K;o.a*=mix(1.,smoothstep(0.,.25,q.x),T);}'],
    // d: başı ve sonu (radyan), tür (0 bizim, 1 ABD, 2 diğer, 3 talep çerçevesi), saydamlık
    flow: [PRJ + 'layout(location=0)in vec2 e;layout(location=1)in vec4 s;layout(location=2)in vec4 d;uniform float W;out vec2 q,v;out float n;flat out vec2 k;void main(){vec4 a=prj(s.xy),b=prj(s.zw);vec2 r=b.xy-a.xy;r=length(r)>0.?normalize(r):vec2(1,0);vec4 p=e.x<.5?a:b;vec2 x=p.xy*R+vec2(-r.y,r.x)*e.y*(W+1.5);gl_Position=vec4(x/V*2.,0,1);q=p.zw;n=e.y*2.;v=vec2(mix(d.x,d.y,e.x)*R,0);k=d.zw;}',
      FR + 'uniform float A,M;in vec2 q,v;in float n;flat in vec2 k;void main(){' + HID + 'float x=abs(n),e=1.-smoothstep(.72,1.,x),f=fract((v.x-M)/17.),b=smoothstep(.0,.07,f)*(1.-smoothstep(.42,.5,f))*(1.-smoothstep(.3,.5,x));' +
      'if(k.x>2.5){o=vec4(mix(vec3(.1,.09,.08),vec3(.98,.95,.9),1.-smoothstep(.45,.7,x)),e*step(fract(v.x/11.),.58)*A);}' +
      'else{vec3 u=k.x>1.5?vec3(.2,.2,.19):k.x>.5?vec3(.11,.18,.29):vec3(.36,.06,.09),w=k.x>1.5?vec3(.86,.85,.82):k.x>.5?vec3(.7,.8,.93):vec3(1.,.8,.73);o=vec4(mix(u,w,b),e*A*k.y);}o.a*=mix(1.,smoothstep(0.,.2,q.x),T);}'],
    // Ülke adları: her harf haritaya bağlı bir dörtgen (s: köşeler, derece, yazı ekseninde; d: dokudaki yeri; n: adın sırası). Adın eğimi, boyu, ortası ve rengi P'nin 4. ve 5. satırında.
    name: [PRJ + 'uniform highp sampler2D P;uniform float Z;layout(location=0)in vec2 e;layout(location=1)in vec4 s;layout(location=2)in vec4 d;layout(location=3)in vec4 n;out vec2 q,u;flat out vec3 k;void main(){int i=int(n.x);vec4 a=texelFetch(P,ivec2(i,3),0),b=texelFetch(P,ivec2(i,4),0);' +
      'float x=a.w*R*.017453293,U=x<11.?min(1.3,11./max(x,.01)):1.;x*=U;vec2 w=vec2(e.x,e.y+.5),g=mix(s.xy,s.zw,w);vec4 m=prj(b.xy),p=prj(b.xy+(vec2((g.x*a.x-g.y*a.y)/a.z,g.x*a.y+g.y*a.x)*.017453293-b.xy)*U);gl_Position=x<8.||(T>.5&&m.z<.1)?vec4(2.,2.,0.,1.):vec4(p.xy*R/V*2.,0.,1.);' +
      'q=p.zw;u=mix(d.xy,d.zw,w);k=vec3(b.z,b.w,clamp((x-7.)/2.5,0.,1.)*(x>90.?clamp(1.6-x/150.,.35,1.):1.)*(b.w>.5?.96:.93)*Z);}',
      FR + 'uniform sampler2D A;in vec2 q,u;flat in vec3 k;void main(){' + HID + 'float S=float(textureSize(A,0).x),r=length(vec2(length(dFdx(u)),length(dFdy(u))))*S*.7071;float d=(texture(A,u).r-.5)*2.*' + Gy.PAD + '.,f=mix(clamp(d/r+.5,0.,1.),texture(A,u,-.5).g,smoothstep(.8,1.5,r));' +
      'float s=k.y>.5?clamp((d+' + (Gy.E / 16) + '.)/r+.5,0.,1.)*.565*(1.-f):smoothstep(-min(r*2.4,'+(Gy.PAD-1)+'.),0.,d)*mix(.5,.78,smoothstep(1.,1.8,r))*(1.-f),a=f+s;if(a<.004)discard;vec3 c=k.x>.5?vec3(.984,.965,.937):vec3(.141,.114,.102);o=vec4(mix(k.y<.5&&k.x<.5?vec3(.96,.93,.88):vec3(.078,.094,.11),c,f/a),a*k.z*mix(1.,clamp((q.x-.06)*5.,0.,1.),T));}'],
    glow: [HEAD + 'in vec2 l;out vec2 p;void main(){p=l;gl_Position=vec4(l,0,1);}',
      FR + 'uniform vec2 V;uniform float R;in vec2 p;void main(){float d=length(p*V*.5)/R;vec3 b=vec3(.055,.082,.106);b+=vec3(.16,.24,.3)*exp(-max(d-1.,0.)*9.)*T*step(.9,d);o=vec4(b,1);}']
  };
  var sh = function (t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
  var prog = function (d) {
    var p = gl.createProgram(), u = {}, i; gl.attachShader(p, sh(gl.VERTEX_SHADER, d[0])); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, d[1])); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'WebGL programı bağlanamadı');
    for (i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { var n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p: p, u: u };
  };
  var QUAD = [0, -0.5, 1, -0.5, 0, 0.5, 1, 0.5];
  var buf = function (d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d instanceof Float32Array ? d : new Float32Array(d), gl.STATIC_DRAW); return b; };
  var att = function (i, n, d) { buf(d); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); };
  var vao = function (f) { var v = gl.createVertexArray(); gl.bindVertexArray(v); f(); return v; };
  // Örneklenmiş çizgi tamponu: alanlar 4'er sayılık (çizgi: 1, hat: 2)
  var inst = function (name, parts) { V[name] = vao(function () { att(0, 2, QUAD); B[name] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, B[name]); for (var i = 1; i <= parts; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, parts * 16, (i - 1) * 16); gl.vertexAttribDivisor(i, 1); } }); };
  var fill = function (name, data) { gl.bindBuffer(gl.ARRAY_BUFFER, B[name]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); };
  var N = { coast: 0, state: 0, terr: 0, region: 0, sel: 0, rsel: 0 };

  var setup = function () {
    Object.keys(SRC).forEach(function (k) { P[k] = prog(SRC[k]); });
    if (!tri) tri = Gm.tris();
    V.land = vao(function () { att(0, 2, tri.pos); att(1, 1, tri.id); });
    var sea = [], i, j; for (i = 0; i < 120; i++) for (j = 0; j < 60; j++) { var a = -PI + i * 3 * RAD, b = a + 3 * RAD, c = -PI / 2 + j * 3 * RAD, d = c + 3 * RAD; sea.push(a, c, b, c, b, d, a, c, b, d, a, d); }
    V.ocean = vao(function () { att(0, 2, sea); }); V.glow = vao(function () { att(0, 2, [-1, -1, 3, -1, -1, 3]); });
    Object.keys(N).forEach(function (k) { inst(k, 1); }); inst('flow', 2); inst('claim', 2); inst('name', 3);
    CELL = {}; cells = 0; nd = true; TX.A = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TX.A); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, AW, AW, 0, gl.RG, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    TX.P = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX.P); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    TX.H = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, TX.H); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    if (!CW.RELIEF) return;
    var im = new Image(), h = TX.H; im.onload = function () {
      if (TX.H !== h || gl.isContextLost()) return; var src = im, mx = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      if (im.width > mx) { src = document.createElement('canvas'); src.width = mx; src.height = mx / 2; src.getContext('2d').drawImage(im, 0, 0, mx, mx / 2); }
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, h); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      var an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      G.relief = true; redraw();
    }; im.src = CW.RELIEF;
  };

  // ---------- Görünüm ----------
  var mil = function (f) { return 1.25 * Math.asinh(Math.tan(0.8 * f)); }, imil = function (y) { return Math.atan(Math.sinh(y / 1.25)) / 0.8; };
  var minR = function (T) { return T > 0.5 ? Math.min(vw, vh) * 0.42 : Math.max(vw / TAU, vh / 3.35); };
  var fix = function (o) { o.R = clamp(o.R, minR(to.T), 4200); if (to.T < 0.5) { var h = vh / 2 / o.R, hi = Math.max(mil(1.44) - h, -0.2), lo = Math.min(-1.25 + h, hi); o.lat = imil(clamp(mil(clamp(o.lat, -1.4, 1.44)), lo, hi)); } else o.lat = clamp(o.lat, -1.35, 1.35); };
  // Derece → ekran [x, y, derinlik (1 ön, 0 kenar), açı]
  var prj = function (lon, lat, ref) {
    lon *= RAD; lat *= RAD; var a = ref === undefined ? wrap(lon - now.lon) : ref + wrap(lon - now.lon - ref), T = now.T, w = 1 + (Math.cos(lat) - 1) * T, x = T < 0.002 ? a : w * Math.sin(a * T) / T, z = (T < 0.002 ? 0 : w * (Math.cos(a * T) - 1) / T) + w * T;
    var y = mil(lat) * (1 - T) + Math.sin(lat) * T, r = now.lat * T, c = Math.cos(r), s = Math.sin(r), y0 = mil(now.lat) * (1 - T) + Math.sin(now.lat) * T, z0 = (1 + (Math.cos(now.lat) - 1) * T) * T;
    return [vw / 2 + x * now.R, vh / 2 - (y * c - z * s - (y0 * c - z0 * s)) * now.R, T < 0.5 ? 1 : y * s + z * c, a];
  };
  // Ekran → derece (küre dışında null)
  var inv = function (px, py) {
    var x = (px - vw / 2) / now.R, y = (vh / 2 - py) / now.R; if (now.T < 0.5) { var la = imil(mil(now.lat) + y); return [wrap(now.lon + x) / RAD, la / RAD]; }
    var r = x * x + y * y; if (r > 1) return null; var z = Math.sqrt(1 - r), s = Math.sin(now.lat), c = Math.cos(now.lat), Y = y * c + z * s, Z = z * c - y * s; return [wrap(now.lon + Math.atan2(x, Z)) / RAD, Math.asin(clamp(Y, -1, 1)) / RAD];
  };
  G.prj = prj; G.inv = inv; G.view = function () { return { now: now, to: to, w: vw, h: vh, k: G.k() }; };
  G.k = function () { return now.R / minR(0); };
  var stop = function () { spin.x = spin.y = 0; };
  G.focus = function (t, k) { var a = Gm.at0(t); if (!a) return; to.lon = now.lon + wrap(a.lon * RAD - now.lon); to.lat = a.lat * RAD; to.R = minR(0) * (k || 2.5); stop(); fix(to); redraw(); };
  G.fit = function () { stop(); to.lon = now.lon + wrap(0.55 - now.lon); to.lat = 0.6; to.R = minR(to.T) * (to.T > 0.5 ? 1.04 : 1); fix(to); redraw(); };
  G.jump = function () { eco = Mp.mode === 'economic' ? 1 : 0; now.lon = to.lon; now.lat = to.lat; now.R = to.R; now.T = to.T; for (var i = 0; i < Gm.PC.length; i++) for (var j = 0; j < 3; j++) tex[i * 4 + j] = goal[i * 3 + j]; G.names(); redraw(); G.drawNow(); }; // testler: hareketi beklemeden son hâl
  G.zoomAt = function (px, py, f) { var a = inv(px, py), R = to.R; to.R *= f; fix(to); if (a && f > 1) { var g = 1 - R / to.R; to.lon += wrap(a[0] * RAD - to.lon) * g; to.lat += (a[1] * RAD - to.lat) * g; fix(to); } redraw(); };
  G.setT = function (v, keep) { var far = now.R < minR(v ? 0 : 1) * 1.35 || to.R < minR(to.T) * 1.2; to.T = v ? 1 : 0; if (far) to.R = v ? minR(1) * 1.04 : minR(0); fix(to); if (!keep) try { localStorage.setItem('sogukSavas.harita', v ? 'kure' : 'duz'); } catch (e) { } G.bar(); redraw(); };
  G.bar = function () { document.querySelectorAll('#proj button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.v === to.T)); }); };
  var pan = function (dx, dy) { var k = 1 / now.R; now.lon -= dx * k / (now.T > 0.5 ? Math.max(0.35, Math.cos(now.lat)) : 1); to.lon = now.lon; now.lat = now.T > 0.5 ? now.lat + dy * k : imil(mil(now.lat) + dy * k); to.R = now.R; fix(now); to.lat = now.lat; redraw(); };

  // ---------- Oyunun durumundan çizim verisi (ay sonunda ve kip değişince) ----------
  var rgb = function (h) { return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]; };
  var lum = function (c) { return c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114; };
  var nameOf = function (s, key) { if (key.indexOf('x:') === 0) return ''; if (key.indexOf('col:') === 0) return s.colonies[key.slice(4)].name.replace(/ \(.*\)/, ''); if (key.indexOf('reg:') === 0) return CW.Land.name(s, key.slice(4)); if (key === 'far:GRL') return 'Grönland'; if (key === 'SU') return (s.countries.SU && s.countries.SU.name) || 'Sovyetler Birliği'; return CW.UI.shortName(s, key); };
  var seg = function (out, f) { var n = 0, i, L = Gm.LN; for (i = 0; i < L.length; i++) if (f(L[i])) { out.push(L[i].s); n += L[i].s.length; } var r = new Float32Array(n), p = 0; out.forEach(function (x) { r.set(x, p); p += x.length; }); return r; };
  var put = function (name, f) { var d = seg([], f); N[name] = d.length / 4; fill(name, d); };
  var ADJ = {}, owners = function (s) {
    var nk = Gm.owners(s), ch = nk.length !== keys.length, touched = {}; nk.forEach(function (k, i) { if (keys[i] !== k) { ch = true; touched[k] = 1; if (keys[i]) touched[keys[i]] = 1; } });
    if (ch) {
      keys = nk; KEY = {}; nk.forEach(function (k, i) { (KEY[k] = KEY[k] || []).push(i); });
      var PC = Gm.PC;
      ADJ = {}; Gm.LN.forEach(function (l) { var a = nk[l.a], b = l.b >= 0 ? nk[l.b] : a; if (a === b) return; (ADJ[a] = ADJ[a] || {})[b] = 1; (ADJ[b] = ADJ[b] || {})[a] = 1; });
      PC.forEach(function (p, i) { tex[(5 * W + i) * 4] = Lg.small(area(nk[i])); });
      put('coast', function (l) { return l.b < 0; });
      put('state', function (l) { return l.b >= 0 && nk[l.a] !== nk[l.b]; });
      put('terr', function (l) { return l.b >= 0 && nk[l.a] === nk[l.b] && PC[l.a].t !== PC[l.b].t; });
      put('region', function (l) { return l.b >= 0 && nk[l.a] === nk[l.b] && PC[l.a].t === PC[l.b].t; });
    }
    Object.keys(NM).forEach(function (k) { if (!KEY[k]) { delete NM[k]; nd = true; } });
    Object.keys(KEY).forEach(function (k) { var n = nameOf(s, k); if (!n) return; if (touched[k] || !NM[k] || NM[k].nm !== n) { NM[k] = { nm: n, l: null }; nd = true; if (queue.indexOf(k) < 0) queue.push(k); } });
    if (queue.length > 1) queue.sort(function (a, b) { return area(b) - area(a); });
  };
  var area = function (k) { return (KEY[k] || []).reduce(function (a, i) { return a + Gm.PC[i].a; }, 0); };
  // Harf genişliği bir kez ölçülür
  var GW = {}, mc = null; G.gw = function (ch, b) { var k = (b ? 'b' : 'n') + ch; if (GW[k] === undefined) { mc = mc || document.createElement('canvas').getContext('2d'); mc.font = (b ? '700 ' : '') + '40px ' + FONT; GW[k] = mc.measureText(ch).width / 40; } return GW[k]; };
  var capOf = function (k) { return CW.MAPLL.cap[k === 'DRV' ? 'VNN' : k === 'DDR' ? 'BERLIN' : k]; };
  var nextName = function () {
    var k = queue.shift(), n = NM[k], l; if (!n || !KEY[k]) return; l = n.l = Gm.place(n.nm, KEY[k], k === 'SU' || k === 'USA' ? k : 0, G.gw, capOf(k)); n.g = l ? Gm.glyphs(l, G.gw) : null; nd = true; if (!l) return;
    // q: adın ortası ve çakışma kutularının uçları (derece); eğik ad daha çok parçaya bölünür
    var c = Math.abs(l.sn) < 0.06 ? 2 : clamp(Math.ceil(l.w / l.s / 1.6), 1, 6), i; n.q = [Gm.unrot(l, l.x, l.y)]; for (i = 0; i <= c; i++) n.q.push(Gm.unrot(l, l.x + l.w * (i / c - 0.5), l.y));
  };
  // ---------- Harf dokusu ve harf tamponu: yalnız sahiplik ya da ad değişince (ve bağlam geri gelince) kurulur ----------
  var AW = 2048, CELL = {}, cells = 0, nd = true, NL = [], nB = 0; G.letterBuilds = 0;
  var cell = function (ch, st) {
    var k = st + ch, n = AW / Gy.C; if (CELL[k] !== undefined) return CELL[k]; if (cells >= n * n) return null;
    var x = cells % n * Gy.C, y = Math.floor(cells / n) * Gy.C; cells++; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TX.A); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, Gy.C, Gy.C, gl.RG, gl.UNSIGNED_BYTE, Gy.make(ch, st, FONT));
    return CELL[k] = [x + Gy.C / 2, y + Gy.C / 2];
  };
  var letters = function () {
    var o = [], c0 = cells; NL = []; nd = false; G.letterBuilds++;
    Object.keys(NM).forEach(function (key) {
      var n = NM[key], l = n.l, i = NL.length; if (!l || i >= W) return; NL.push(key); var st = l.big ? 'b' : /^(col|reg):/.test(key) ? 'i' : 'n', u = l.s / Gy.E, h = 58;
      n.g.forEach(function (c) { if (c.c === ' ') return; var q = cell(c.c, st), w = Math.min(63, c.w / u / 2 + (st === 'i' ? 24 : 14)); if (q) o.push(c.x - w * u, l.y - h * u, c.x + w * u, l.y + h * u, (q[0] - w) / AW, (q[1] + h) / AW, (q[0] + w) / AW, (q[1] - h) / AW, i, 0, 0, 0); });
    });
    nB = o.length / 12; fill('name', new Float32Array(o)); if (cells !== c0) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TX.A); gl.generateMipmap(gl.TEXTURE_2D); } nameRows();
  };
  // Adların durumu (P dokusu): ülkenin rengi değişince yalnız burası yenilenir, harfler kurulmaz
  var nameRows = function () { NL.forEach(function (key, i) { var n = NM[key], l = n && n.l; if (!l) return; tex.set([l.cs, l.sn, l.k, l.s], (3 * W + i) * 4); tex.set([n.q[0][0] * RAD, n.q[0][1] * RAD, l.big || (TONE[key] && TONE[key][0] < 0.53) ? 1 : 0, l.big ? 1 : 0], (4 * W + i) * 4); }); };
  G.names = function () { while (queue.length) nextName(); if (nd && G.on) letters(); return NM; };
  G.keys = function () { return keys; };

  var ids = [];
  G.update = function () {
    var s = CW.UI.s; if (!s || !G.on) return; owners(s);
    var PC = Gm.PC, mode = Mp.mode, col = mode === 'political' || mode === 'influence', occ = Lg.occ(s), z = {}, ct = {}, sel = Mp.sel ? Mp.group(s, Mp.sel) : [];
    selSet = {}; sel.forEach(function (t) { selSet[t] = 1; });
    arrows = []; G.fronts = 0;
    Lg.zones(s).forEach(function (q) {
      var a = Gm.at0(q.t); if (!a) return; var f = q.from && Gm.at0(q.from), b = Gm.at0(q.to) || a, k = Math.cos(a.lat * RAD), ux = 0, uy = -1;
      if (f) { var dx = wrap((b.lon - f.lon) * RAD) / RAD * k, dy = b.lat - f.lat, L = Math.hypot(dx, dy); if (L > 0.5) { ux = dx / L; uy = dy / L; } }
      var bb = Gm.box(q.t), pr = [[bb[0], bb[1]], [bb[2], bb[1]], [bb[2], bb[3]], [bb[0], bb[3]]].map(function (p) { return p[0] * k * ux + p[1] * uy; }), mn = Math.min.apply(null, pr), mx = Math.max.apply(null, pr), cut = mn + (mx - mn) * q.ctrl, front = q.ctrl > 0.03 && q.ctrl < 0.97; if (front) G.fronts++;
      z[q.t] = [ux * k, uy, (q.ctrl > 0.02 ? cut : mn - 9) * RAD, front ? 2 : 1].concat(rgb(q.col), [k]);
      if (front && Math.abs(q.trend) > 0.004) { var dir = q.trend > 0 ? 1 : -1, cx0 = (bb[0] + bb[2]) / 2, cy0 = (bb[1] + bb[3]) / 2, m = cut - (cx0 * k * ux + cy0 * uy); arrows.push({ lon: cx0 + m * ux / k, lat: cy0 + m * uy, dx: ux * dir / k, dy: uy * dir, col: dir > 0 ? q.col : '#1E2B3A' }); }
    });
    TONE = {}; var kc = {}, big = {}, tn = {};
    ids = PC.map(function (p) { return CW.Land.piece(s, p.t, p.r); }); // parçanın sahiplik birimi: kaydı olan bölge kendi başına, öteki toprağıyla
    PC.forEach(function (p, i) { var k = keys[i], q = ids[i]; if (!ct[q]) ct[q] = q === 'x' ? [0.74, 0.71, 0.66] : rgb(CW.Land.owner(s, q) ? MC.color(s, q, mode, Mp.repMetric) : '#cccccc'); if (!kc[k] || p.a > big[k]) { kc[k] = ct[q]; big[k] = p.a; } });
    if (mode !== 'internal') tn = G.shades = Lg.shades(kc, ADJ);
    PC.forEach(function (p, i) {
      var c = ct[ids[i]], j, le = CW.Land.at(s, ids[i]); if (tn[keys[i]]) c = Lg.tone(c, tn[keys[i]]);
      if (TONE[keys[i]] === undefined || p.a > TONE[keys[i]][1]) TONE[keys[i]] = [lum(c), p.a];
      for (j = 0; j < 3; j++) base[i * 3 + j] = c[j];
      tex[i * 4 + 3] = occ.r[p.r] || occ.t[ids[i]] ? 2 : col && (le ? le.kol : s.colonies[p.t]) ? 1 : 0;
      var q = z[p.r] || z[ids[i]]; for (j = 0; j < 4; j++) { tex[(W + i) * 4 + j] = q ? q[j] : 0; tex[(2 * W + i) * 4 + j] = q ? q[4 + j] : 0; }
    });
    nameRows(); tint();
    if (!G.first) { G.first = true; for (var i = 0; i < PC.length; i++) for (var j = 0; j < 3; j++) tex[i * 4 + j] = goal[i * 3 + j]; }
    marks = Lg.marks(s, mode);
    put('sel', function (l) { var a = !!selSet[ids[l.a]], b = l.b >= 0 && !!selSet[ids[l.b]]; return a !== b; });
    var ri = Mp.rsel && selSet[CW.Land.piece(s, (Lg.region(Mp.rsel) || {}).t, Mp.rsel)] ? Gm.RP[Mp.rsel] : -1; put('rsel', function (l) { return ri >= 0 && (l.a === ri) !== (l.b === ri); });
    claims(s); if (mode === 'economic') economy(s); redraw();
  };
  // Seçili toprak (ve seçili bölge daha çok) ile üzerine gelinen toprak aydınlanır; yalnız renk hedefi değişir
  var tint = function () { Gm.PC.forEach(function (p, i) { var li = (selSet[ids[i]] ? (p.r && p.r === Mp.rsel ? 0.42 : 0.2) : 0) + (hov && hov === ids[i] ? 0.1 : 0); for (var j = 0; j < 3; j++) goal[i * 3 + j] = base[i * 3 + j] + (1 - base[i * 3 + j]) * li; }); };
  // Talep çerçevesi: bölgenin sınır çizgileri, kesik (yalnız Siyasi ve Krizler; koşulu maplogic.claims)
  var claims = function (s) {
    var out = [], C = {}; if (Mp.mode === 'political' || Mp.mode === 'crisis') Lg.claims(s).forEach(function (id) { C[Gm.RP[id]] = 1; });
    if (Object.keys(C).length) Gm.LN.forEach(function (l) { if (!C[l.a] === !C[l.b]) return; var d = 0, S = l.s; for (var i = 0; i < S.length; i += 4) { var e = d + Math.hypot((S[i + 2] - S[i]) * Math.cos(S[i + 1]), S[i + 3] - S[i + 1]); out.push(S[i], S[i + 1], S[i + 2], S[i + 3], d, e, 3, 1); d = e; } });
    nC = out.length / 8; fill('claim', new Float32Array(out)); G.claimed = Object.keys(C).length;
  };
  // ---------- Ekonomi haritası: hat uçları başkent (yoksa en büyük parça) ----------
  var where = function (s, id) { var c = CW.MAPLL.cap[id]; if (id === 'DRV') c = CW.MAPLL.cap.VNN; if (c) return [c[0], c[1]]; var t = Lg.big(s, id), a = t && Gm.at0(t); return a ? [a.lon, a.lat] : null; };
  var arc = function (A, B2) {
    var v = function (p) { var a = p[0] * RAD, b = p[1] * RAD; return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]; }, a = v(A), b = v(B2), w = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)) || 1e-6, n = Math.max(12, Math.ceil(w * 30)), r = [];
    for (var i = 0; i <= n; i++) { var t = i / n, k = Math.sin((1 - t) * w) / Math.sin(w), m = Math.sin(t * w) / Math.sin(w), x = a.map(function (q, j) { return q * k + b[j] * m; }); r.push([Math.atan2(x[1], x[0]), Math.asin(clamp(x[2], -1, 1))]); }
    return { p: r, len: w };
  };
  var ARC = {};
  // Seçim yoksa önem sırasıyla dizilir ve yakınlık kadarı çizilir (tampon yeniden kurulmaz); ülke seçiliyse yalnız onun hatları
  var ends = [], extra = 0, pick = null, economy = function (s) {
    pick = (Mp.sel && CW.Land.owner(s, Mp.sel)) || null;
    flows = G.trade ? Lg.flowsFor(s, pick).map(function (f) { var a = where(s, f.a), b = where(s, f.b); if (!a || !b) return null; var k = a + '|' + b, c = ARC[k] = ARC[k] || arc(a, b); return { a: f.a, b: f.b, c: f.c, p: c.p, len: c.len }; }).filter(Boolean) : [];
    extra = bench ? bench.extra.length : 0; if (bench) flows = bench.extra.concat(flows);
    var out = []; ends = [0];
    flows.forEach(function (f) {
      var d = 0, A = f.p[0], st = f.len / (f.p.length - 1);
      for (var i = 1; i < f.p.length; i++) { var x = A[0] + wrap(f.p[i][0] - A[0]), q = [x, f.p[i][1]]; out.push(A[0], A[1], q[0], q[1], d, d + st, f.c, 0.95); d += st; A = q; }
      ends.push(out.length / 8);
    });
    fill('flow', new Float32Array(out)); nF = ends[G.flowShown()];
  };
  G.flowShown = function () { return pick ? flows.length : Math.min(flows.length, extra + Lg.flowCap(now.R / minR(now.T))); };
  G.flowCount = function () { return flows.length; };
  G.toggle = function (k) { G[k] = !G[k]; G.update(); };

  // ---------- Çizim ----------
  var use = function (q, O) { gl.useProgram(q.p); var u = q.u; if (u.C) gl.uniform2f(u.C, now.lon, now.lat); if (u.V) gl.uniform2f(u.V, vw, vh); if (u.R) gl.uniform1f(u.R, now.R); if (u.T) gl.uniform1f(u.T, now.T); if (u.O) gl.uniform1f(u.O, O); };
  var drawGL = function () {
    if (nd) letters();
    var R = now.R, hw = vw / 2 / R, off = now.T > 0.998 ? [0] : [-TAU, 0, TAU].filter(function (o) { return -PI - now.lon + o < hw && PI + 0.4 - now.lon + o > -hw; });
    gl.viewport(0, 0, cv.width, cv.height); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, TX.H); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, TX.P); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, W, 6, 0, gl.RGBA, gl.FLOAT, tex);
    gl.disable(gl.BLEND); use(P.glow, 0); gl.bindVertexArray(V.glow); gl.drawArrays(gl.TRIANGLES, 0, 3);
    off.forEach(function (o) { use(P.ocean, o); gl.bindVertexArray(V.ocean); gl.drawArrays(gl.TRIANGLES, 0, 43200); });
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
    var line = function (k, w, r, g, b, a) { if (!N[k] || a < 0.004) return; off.forEach(function (o) { use(P.line, o); gl.uniform1f(P.line.u.W, w); gl.uniform4f(P.line.u.K, r, g, b, a); gl.bindVertexArray(V[k]); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, N[k]); }); };
    line('coast', clamp(R / 42, 3, 14), 0.36, 0.5, 0.55, 0.22);
    off.forEach(function (o) { use(P.land, o); gl.uniform1i(P.land.u.P, 0); gl.uniform1i(P.land.u.H, 1); gl.uniform1f(P.land.u.D, dpr); gl.uniform1f(P.land.u.Y, clamp((G.k() - 1.4) / 1.6, 0, 1)); gl.bindVertexArray(V.land); gl.drawArrays(gl.TRIANGLES, 0, tri.id.length); });
    var inner = Mp.mode === 'internal' || (Mp.mode === 'risk' && Mp.riskMetric === 'secession'); // cumhuriyet sınırı bu sekmelerde uzaktan da görünür
    line('region', clamp(R / 900, 0.8, 1.2), 0.1, 0.09, 0.08, 0.42 * clamp((R - 330) / 250, 0, 1)); line('terr', clamp(R / 600, 0.7, 1.4), 0.1, 0.09, 0.08, inner ? 0.6 : 0.42 * clamp((R - 230) / 200, 0, 1));
    var zk = G.k(), sw = clamp(R / 420, 0.8, 2); line('state', sw + clamp((zk - 1.2) * 0.7, 0, 2.6), 0.97, 0.95, 0.91, 0.5 * clamp((zk - 1.2) / 0.8, 0, 1)); // V0.11.1: yakından koyu sınırın iki yanında ince açık kenar
    line('state', sw, 0.1, 0.09, 0.08, 0.62); line('coast', clamp(R / 480, 0.7, 1.5), 0.06, 0.08, 0.1, 0.75);
    line('sel', 4.2, 0.1, 0.09, 0.08, 0.85); line('sel', 2, 1, 1, 1, 1); line('rsel', 1.4, 1, 1, 1, 0.8);
    if (nC) flow('claim', nC, 1, 0, off, 2.6);
    nF = ends.length ? ends[G.flowShown()] : 0; if (eco > 0.01 && nF) flow('flow', nF, eco, phase * 26, off, 3.4);
    if (nB && !G.noNames) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TX.A); gl.bindVertexArray(V.name); off.forEach(function (o) { use(P.name, o); gl.uniform1i(P.name.u.P, 0); gl.uniform1i(P.name.u.A, 2); gl.uniform1f(P.name.u.Z, 1 - 0.15 * eco); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nB); }); }
  };
  var flow = function (v, n, a, m, off, w) { gl.bindVertexArray(V[v]); off.forEach(function (o) { use(P.flow, o); gl.uniform1f(P.flow.u.W, w); gl.uniform1f(P.flow.u.A, a); gl.uniform1f(P.flow.u.M, m); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }); };

  // ---------- Yazılar ve işaretler ----------
  var P2 = {}, path = function (d) { return P2[d] || (P2[d] = new Path2D(d)); };
  var glyph = function (k, x, y, r) {
    var c = Lg.RES[k][1], u = r / 10, i; cx.fillStyle = '#ECE7E1'; cx.strokeStyle = c; cx.lineWidth = 1.6; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); cx.stroke(); cx.fillStyle = c; cx.beginPath();
    if (k === 'petrol') { cx.moveTo(x, y - 7 * u); cx.bezierCurveTo(x + 7 * u, y + u, x + 5 * u, y + 6 * u, x, y + 6 * u); cx.bezierCurveTo(x - 5 * u, y + 6 * u, x - 7 * u, y + u, x, y - 7 * u); }
    if (k === 'demir') { cx.moveTo(x - 6 * u, y + 4 * u); cx.lineTo(x - 3.5 * u, y - 4 * u); cx.lineTo(x + 3.5 * u, y - 4 * u); cx.lineTo(x + 6 * u, y + 4 * u); }
    if (k === 'metal') for (i = 0; i < 6; i++) cx.lineTo(x + Math.cos(i * PI / 3) * 6 * u, y + Math.sin(i * PI / 3) * 6 * u);
    if (k === 'uran') for (i = 0; i < 3; i++) { var a = i * TAU / 3 - PI / 2; cx.moveTo(x, y); cx.arc(x, y, 6.5 * u, a - 0.5, a + 0.5); cx.lineTo(x, y); }
    if (k === 'is') { cx.rect(x - 5.5 * u, y - u, 4 * u, 6 * u); cx.rect(x - 1.5 * u, y - 6 * u, 4 * u, 11 * u); cx.rect(x + 2.5 * u, y - 3 * u, 3 * u, 8 * u); }
    if (k === 'tahil') for (i = -1; i < 2; i++) { cx.moveTo(x + 1.4 * u, y + i * 4 * u); cx.ellipse(x - 1.6 * u, y + i * 4 * u, 3 * u, 1.6 * u, 0.6, 0, TAU); cx.moveTo(x + 4.8 * u, y + i * 4 * u); cx.ellipse(x + 1.8 * u, y + i * 4 * u, 3 * u, 1.6 * u, -0.6, 0, TAU); }
    cx.fill();
  };
  var IMG = {}, flag = function (s, id) {
    var b = CW.FLAG.body(s, id), k = CW.FLAG.key(s, id) + '|' + b.length, im = IMG[k];
    if (!im) { im = IMG[k] = new Image(); im.onload = function () { im.ok = true; redraw(); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40" viewBox="0 0 30 20">' + b + '</svg>'); }
    return im.ok ? im : null;
  };
  // Adların ekrandaki yeri: ad başına en çok altı kutu (işaret ve etiketler bunların üstüne gelmez). Harfleri ekran kartı çizer.
  var nameBoxes = function (box) {
    NL.forEach(function (key) {
      var n = NM[key], l = n && n.l; if (!l) return; var px = l.s * RAD * now.R; px *= Lg.nameUp(px); if (px < 8) return;
      var m = prj(n.q[0][0], n.q[0][1]); if (m[2] < 0.1 || m[0] < -vw || m[0] > 2 * vw || m[1] < -vh || m[1] > 2 * vh) return;
      var h = px * 0.42, a = null, i, p; for (i = 1; i < n.q.length; i++) { p = prj(n.q[i][0], n.q[i][1], m[3]); if (a && a[2] > 0.02 && p[2] > 0.02) box.push([Math.min(a[0], p[0]) - 1, Math.min(a[1], p[1]) - h, Math.max(a[0], p[0]) + 1, Math.max(a[1], p[1]) + h]); a = p; }
    });
  };
  // Kayan simgenin denediği yerler: yakından uzağa on altı yön
  var SHIFT = [], hitIn = function (B, x, y, h) { return B.some(function (q) { return x - h < q[2] && x + h > q[0] && y - h < q[3] && y + h > q[1]; }); };
  for (var sd = 10; sd <= 60; sd += 5) for (var sa = 0; sa < 16; sa++) SHIFT.push([Math.cos(sa * PI / 8) * sd, Math.sin(sa * PI / 8) * sd]);
  var drawOv = function () {
    var s = CW.UI.s, k = G.k(), box = [], hit = function (a, b, c, d) { return box.some(function (q) { return a < q[2] && c > q[0] && b < q[3] && d > q[1]; }); };
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, vw, vh); dots = []; if (!s || (now.T > 0.02 && now.T < 0.98)) return;
    cx.textBaseline = 'middle'; cx.lineJoin = 'round';
    if (k <= 4) { cx.textAlign = 'center'; cx.font = 'italic ' + (12.5 * Math.pow(k, 0.25)).toFixed(1) + 'px ' + FONT; cx.fillStyle = '#93A3B1'; if ('letterSpacing' in cx) cx.letterSpacing = '3px'; Object.keys(CW.MAPLL.sea).forEach(function (id) { var q = CW.MAPLL.sea[id], p = prj(q[0], q[1]); if (p[2] < 0.35) return; cx.globalAlpha = clamp((p[2] - 0.35) * 5, 0, 1); cx.fillText(q[2], p[0], p[1]); }); if ('letterSpacing' in cx) cx.letterSpacing = '0px'; cx.globalAlpha = 1; }
    if (!G.noNames) nameBoxes(box); G.nameBox = box.slice(); G.capAt = []; var see = function (p, m) { return p[2] > 0.12 && p[0] > -m && p[0] < vw + m && p[1] > -m && p[1] < vh + m; }, on = function (x, y, h) { return hit(x - h, y - h, x + h, y + h); };
    // Üretim merkezleri: uzaktan yalnız büyükler. Ülke adına binen simge en yakın boş yere kayar, asıl yerini ince bir çizgi gösterir.
    G.siteAt = []; if (eco > 0.01 && G.res) {
      cx.globalAlpha = eco; var r = clamp(now.R / 34, 7, 13), h = r + 1, S = Lg.sites(s).filter(function (q) { return q.buyuk || now.R >= 430; }).map(function (q) { return { q: q, p: prj(q.lon, q.lat) }; }).filter(function (o) { return see(o.p, 20); }), add = function (o, x, y, m) { glyph(o.q.k, x, y, r); box.push([x - h, y - h, x + h, y + h]); G.siteAt.push([x - h, y - h, x + h, y + h, m]); };
      S = S.filter(function (o) { if (hitIn(G.nameBox, o.p[0], o.p[1], h)) return true; add(o, o.p[0], o.p[1], 0); return false; }); // yerinde duranlar önce, kayanlar kalan boşluğa
      S.forEach(function (o) {
        var p = o.p, m = SHIFT.filter(function (d) { return !on(p[0] + d[0], p[1] + d[1], h); })[0]; if (!m) { add(o, p[0], p[1], 2); return; } var x = p[0] + m[0], y = p[1] + m[1];
        cx.beginPath(); cx.moveTo(p[0], p[1]); cx.lineTo(x, y); cx.strokeStyle = 'rgba(25,22,22,.8)'; cx.lineWidth = 1; cx.stroke(); cx.beginPath(); cx.arc(p[0], p[1], 1.8, 0, TAU); cx.fillStyle = '#ECE7E1'; cx.fill(); cx.stroke(); add(o, x, y, 1);
      });
      cx.globalAlpha = 1;
    }
    // Çok küçük bölgeler: tıklanabilir nokta
    (CW.REGIONS || []).forEach(function (q) { if (!q.nokta) return; var i = Gm.RP[q.id], pc = Gm.PC[i], sz = Math.sqrt(pc.a) * RAD * now.R; if (sz > 16) return; var p = prj(pc.lon, pc.lat); if (!see(p, 5) || on(p[0], p[1], 3) || dots.some(function (d) { return Math.hypot(d[0] - p[0], d[1] - p[1]) < 9; })) return; dots.push([p[0], p[1], i]); cx.beginPath(); cx.arc(p[0], p[1], 2.3, 0, TAU); cx.fillStyle = Mp.rsel === q.id ? '#FFFFFF' : 'rgba(240,235,228,.85)'; cx.strokeStyle = 'rgba(25,22,22,.85)'; cx.lineWidth = 1; cx.fill(); cx.stroke(); });
    // Başkentler
    cx.font = '12px ' + SANS;
    var caps = Lg.caps(s, k).map(function (c) {
      var p = prj(c.lon, c.lat), q = c.id === 'SU' ? 3.6 : 2.8; if (!see(p, 60) || p[2] < 0.15 || on(p[0], p[1], q)) return null; // adın altında kalan başkent, yakınlaşıp açığa çıkınca görünür
      cx.beginPath(); if (c.sq) cx.rect(p[0] - q, p[1] - q, q * 2, q * 2); else cx.arc(p[0], p[1], q, 0, TAU); cx.fillStyle = '#FFFFFF'; cx.strokeStyle = '#211E1F'; cx.lineWidth = 1.2; cx.fill(); cx.stroke(); return { c: c, p: p, q: q };
    }).filter(Boolean);
    caps.forEach(function (o) { var b = [o.p[0] - o.q, o.p[1] - o.q, o.p[0] + o.q, o.p[1] + o.q]; box.push(b); G.capAt.push(b); });
    drawMarks(box, see, on, k);
    cx.font = '12px ' + SANS;
    caps.forEach(function (e) {
      var c = e.c, p = e.p, fx = 0;
      if (c.flag) {
        var im = flag(s, c.id), g = im && [[-19, -4.5], [6, -4.5], [-6.5, -15], [-6.5, 6]].filter(function (o) { return !hit(p[0] + o[0], p[1] + o[1], p[0] + o[0] + 13, p[1] + o[1] + 9); })[0];
        if (g) { cx.drawImage(im, p[0] + g[0], p[1] + g[1], 13, 9); cx.lineWidth = 0.8; cx.strokeStyle = 'rgba(0,0,0,.55)'; cx.strokeRect(p[0] + g[0], p[1] + g[1], 13, 9); g[2] = [p[0] + g[0], p[1] + g[1], p[0] + g[0] + 13, p[1] + g[1] + 9]; box.push(g[2]); G.capAt.push(g[2]); fx = g[0]; }
      }
      if (!c.label) return; var w = cx.measureText(c.name).width, L = fx === -19 ? 22 : 8, o = [[fx === 6 ? 22 : 8, 0], [-w - L, 0], [-w / 2, -14], [-w / 2, 15], [8, -12], [8, 13], [-w - 8, -13], [-w - 8, 14]].filter(function (o) { return !hit(p[0] + o[0] - 1, p[1] + o[1] - 7, p[0] + o[0] + w + 1, p[1] + o[1] + 7); })[0]; if (!o) return;
      box.push([p[0] + o[0] - 1, p[1] + o[1] - 7, p[0] + o[0] + w + 1, p[1] + o[1] + 7]); cx.textAlign = 'left'; cx.lineWidth = 3; cx.strokeStyle = '#14181cc8'; cx.strokeText(c.name, p[0] + o[0], p[1] + o[1]); cx.fillStyle = '#FFFFFF'; cx.fillText(c.name, p[0] + o[0], p[1] + o[1]);
    });
    // Cephe okları
    arrows.forEach(function (a) { var p = prj(a.lon, a.lat), q = prj(a.lon + a.dx * 0.3, a.lat + a.dy * 0.3), L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!see(p, 10) || !L) return; var x = (q[0] - p[0]) / L * 8, y = (q[1] - p[1]) / L * 8; cx.beginPath(); cx.moveTo(p[0] + x, p[1] + y); cx.lineTo(p[0] - y * 0.7, p[1] + x * 0.7); cx.lineTo(p[0] + y * 0.7, p[1] - x * 0.7); cx.closePath(); cx.fillStyle = a.col; cx.strokeStyle = '#F4F1EE'; cx.lineWidth = 0.9; cx.fill(); cx.stroke(); });
  };
  // Savaş, kriz, blok, üs ve risk işaretleri: toprağın boş yerinde durur; aynı toprağınkiler yan yana. Uzakta yine de ada değerse en yakın boş yere kayar.
  var SPOT = {}, NEAR = []; [12, 20, 30, 42, 56].forEach(function (d) { [[0, -1], [0, 1], [1, 0], [-1, 0], [0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]].forEach(function (q) { NEAR.push([q[0] * d, q[1] * d]); }); });
  var spotOf = function (t) {
    var K = Gm.of(t).length && keys[Gm.of(t)[0]], l = K && NM[K] && NM[K].l, g = t + (l ? l.nm + l.x + ',' + l.y : '-'); if (!SPOT[t] || SPOT[t].g !== g) { SPOT[t] = Gm.spot(t, l, capOf(K)); SPOT[t].g = g; } return SPOT[t];
  };
  var drawMarks = function (box, see, on, k) {
    var z = Math.pow(k, 0.15), n = {}, i = {}; cx.lineCap = 'round'; G.markAt = [];
    marks.forEach(function (m) { var a = m.cap || m.t; n[a] = (n[a] || 0) + 1; });
    marks.forEach(function (m) {
      var id = m.cap || m.t, c = m.cap && CW.MAPLL.cap[m.cap], a = c ? { lon: c[0], lat: c[1] } : Gm.at0(m.t) && spotOf(m.t); if (!a) return; var p = prj(a.lon, a.lat), j = i[id] = (i[id] || 0) + 1; if (!see(p, 20)) return;
      var h = 8 * z, x = p[0] + (j - (n[id] + 1) / 2) * 17 * z, y = p[1], q;
      if (on(x, y, h)) { q = NEAR.filter(function (o) { return !on(x + o[0], y + o[1], h); })[0]; if (!q) return; x += q[0]; y += q[1]; }
      box.push([x - h, y - h, x + h, y + h]); G.markAt.push([x - h, y - h, x + h, y + h]);
      cx.setTransform(dpr * z, 0, 0, dpr * z, x * dpr, y * dpr); Lg.SHAPE[m.kind].forEach(function (g) { if (g[1]) { cx.fillStyle = g[1]; cx.fill(path(g[0])); } cx.strokeStyle = g[2]; cx.lineWidth = g[3]; cx.stroke(path(g[0])); });
    });
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.lineCap = 'butt';
  };
  G.drawNow = function () { if (!G.on || !vw || !vh) return; var T = now.T; now.T = T * T * (3 - 2 * T); drawGL(); drawOv(); now.T = T; };

  // ---------- Döngü: yalnız hareket varken sürer ----------
  var kick = function () { if (!raf && G.on) raf = requestAnimationFrame(frame); };
  var redraw = G.redraw = function () { dirty = true; kick(); };
  var frame = function (t) {
    raf = 0; if (!G.on) return; var dt = Math.min(100, t - last); if (!(dt > 0) || t - last > 250) dt = 16; last = t;
    if (bench) benchStep(t, dt);
    var k = 1 - Math.pow(calm ? 0 : 0.86, dt / 16.7), m = false, q, i, d;
    if (!ptn() && Math.abs(spin.x) + Math.abs(spin.y) > 0.08) { var f = dt / 16.7; pan(spin.x * f, spin.y * f); q = Math.pow(0.94, f); spin.x *= q; spin.y *= q; m = true; }
    ['lon', 'lat', 'R'].forEach(function (n) { var e = to[n] - now[n]; if (Math.abs(e) > (n === 'R' ? 0.05 : 1e-5)) { now[n] += e * k; m = true; } else now[n] = to[n]; });
    if (now.T !== to.T) { d = calm ? 1 : dt / 900; now.T = to.T > now.T ? Math.min(1, now.T + d) : Math.max(0, now.T - d); m = true; }
    if (Math.abs(now.lon) > PI) { d = wrap(now.lon) - now.lon; now.lon += d; to.lon += d; }
    var eg = Mp.mode === 'economic' ? 1 : 0; if (eco !== eg) { eco = calm ? eg : clamp(eco + (eg > eco ? 1 : -1) * dt / 350, 0, 1); m = true; }
    for (i = 0; i < Gm.PC.length * 3; i++) { var j = Math.floor(i / 3) * 4 + i % 3; d = goal[i] - tex[j]; if (Math.abs(d) > 0.002) { tex[j] += d * k * 0.8; m = true; } else tex[j] = goal[i]; }
    if (queue.length && !bench) { var t0 = performance.now(); while (queue.length && performance.now() - t0 < 10) nextName(); m = true; }
    var fl = eco > 0 && nF > 0 && !calm, show = m || dirty || !!bench; if (fl) { phase += dt / 1000; half = !half; if (half) show = true; } // yalnız hatlar akarken kare hızının yarısı yeter
    if (show) { dirty = false; G.drawNow(); G.frames = (G.frames || 0) + 1; }
    if (m || fl || dirty || bench) kick();
  };

  // ---------- Girdi ----------
  var pt = {}, ptn = function () { return Object.keys(pt).length; };
  var XY = function (e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  // Tıklanan parça: önce nokta bölgeler ve ekranda çok küçük kalan ülkeler (en yakın olan), sonra tam altındaki parça
  G.pick = function (x, y) {
    var q = inv(x, y); if (!q) return -1; var i = Gm.at(q[0], q[1]), best = 8, b = -1;
    dots.forEach(function (d) { var L = Math.hypot(d[0] - x, d[1] - y); if (L < best) { best = L; b = d[2]; } });
    Object.keys(Gm.anc).forEach(function (t) { var a = Gm.anc[t]; if (t === 'x' || Math.sqrt(a.a) * RAD * now.R > 9) return; var p = prj(a.lon, a.lat); if (p[2] < 0.1) return; var L = Math.hypot(p[0] - x, p[1] - y); if (L < best) { best = L; b = Gm.TP[t][0]; } });
    if (b >= 0) return b; return i >= 0 && Gm.PC[i].t === 'x' ? -1 : i;
  };
  var bind = function () {
    var moved = 0, pd = 0, lt = 0, tip = document.getElementById('tip');
    cv.addEventListener('wheel', function (e) { e.preventDefault(); var p = XY(e); G.zoomAt(p[0], p[1], Math.pow(1.0016, -e.deltaY * (e.deltaMode ? 30 : 1))); }, { passive: false });
    cv.addEventListener('dblclick', function (e) { e.preventDefault(); var p = XY(e); G.zoomAt(p[0], p[1], 1.8); });
    cv.addEventListener('pointerdown', function (e) { if (e.button) return; e.preventDefault(); var ws = window.getSelection && window.getSelection(); if (ws && ws.rangeCount) ws.removeAllRanges(); try { cv.setPointerCapture(e.pointerId); } catch (err) { } pt[e.pointerId] = XY(e); moved = 0; stop(); });
    cv.addEventListener('pointermove', function (e) {
      var o = pt[e.pointerId], n = XY(e);
      if (!o) { G.hover(e, n); return; }
      if (ptn() === 1) { var dx = n[0] - o[0], dy = n[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 4) { cv.classList.add('drag'); tip.style.display = 'none'; pan(dx, dy); var t = performance.now(), h = Math.max(8, t - lt); lt = t; spin.x = spin.x * 0.6 + dx / h * 6.4; spin.y = spin.y * 0.6 + dy / h * 6.4; } }
      pt[e.pointerId] = n;
      if (ptn() === 2) { var A = Object.keys(pt).map(function (k) { return pt[k]; }), d = Math.hypot(A[0][0] - A[1][0], A[0][1] - A[1][1]); if (pd) G.zoomAt((A[0][0] + A[1][0]) / 2, (A[0][1] + A[1][1]) / 2, d / pd); pd = d; moved = 99; }
    });
    var up = function (e) {
      if (!pt[e.pointerId]) return; delete pt[e.pointerId]; pd = 0; cv.classList.remove('drag'); if (performance.now() - lt > 70 || calm) stop();
      if (moved <= 4 && e.type === 'pointerup' && !ptn()) { stop(); var p = XY(e), i = G.pick(p[0], p[1]); if (i >= 0) Mp.click(Gm.PC[i].t, Gm.PC[i].r); }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', function () { tip.style.display = 'none'; if (hov) { hov = null; tint(); redraw(); } });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); G.on = false; if (raf) cancelAnimationFrame(raf); raf = 0; bench = null; G.noNames = false; Mp.useSvg(); });
    cv.addEventListener('webglcontextrestored', function () { try { keys = []; setup(); G.on = true; Mp.useGl(); } catch (err) { console.error('Harita yeniden kurulamadı', err); G.on = false; Mp.useSvg(); } });
  };
  G.hover = function (e, n) { var i = G.pick(n[0], n[1]), t = i < 0 ? null : Gm.PC[i].t, h = i < 0 ? null : ids[i] || t; Mp.tip(e, t, i < 0 ? '' : Gm.PC[i].r); if (h !== hov) { hov = h; tint(); redraw(); } };

  // ---------- Hız testi (Kayıt ve ayarlar) ----------
  G.bench = function (done) {
    if (bench || !G.on) return false; var s = CW.UI.s, T = Object.keys(Gm.anc), x = [], i;
    for (i = 0; i < 200; i++) { var a = Gm.anc[T[i * 37 % T.length]], b = Gm.anc[T[(i * 71 + 13) % T.length]]; if (a === b) continue; var c = arc([a.lon, a.lat], [b.lon, b.lat]); x.push({ a: '?', b: '?', c: i % 2, p: c.p, len: c.len }); }
    G.names(); bench = { extra: x, d: [], keep: { lon: to.lon, lat: to.lat, R: to.R, T: to.T }, mode: Mp.mode, done: done, t0: 0, out: [] }; Mp.setMode('economic'); redraw(); return !!s;
  };
  var benchStep = function (t, dt) {
    var b = bench; if (!b.t0) { b.t0 = b.p = t; return; } b.d.push(t - b.p); b.p = t; var e = (t - b.t0) / 1000; to.T = e > 4 ? 1 : 0; now.lon += dt * 0.0006; to.lon = now.lon; to.lat = 0.45 + Math.sin(e) * 0.25; to.R = 420 + Math.sin(e * 1.6) * 220; fix(to); if (e < 8) return;
    var d = b.d.slice(Math.min(20, b.d.length >> 1)).sort(function (x, y) { return x - y; }); if (!d.length) d = [e * 1000];
    b.out.push([1000 / (d.reduce(function (x, y) { return x + y; }, 0) / d.length), 1000 / d[Math.floor(d.length * 0.95)]]);
    ['lon', 'lat', 'R', 'T'].forEach(function (n) { to[n] = b.keep[n]; }); if (b.out.length < 2) { ['lon', 'lat', 'R', 'T'].forEach(function (n) { now[n] = to[n]; }); b.d = []; b.t0 = 0; G.noNames = true; return; } // ikinci tur aynı yoldan, adlar kapalı
    bench = null; G.noNames = false; G.bar(); Mp.setMode(b.mode);
    var x = gl.getExtension('WEBGL_debug_renderer_info'), g = x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : 'ekran kartı okunamadı', L = function (ad, r) { return 'Harita hız testi (V' + (CW.VERSION || '0.11') + '), ' + ad + ': ortalama ' + Math.round(r[0]) + ', en yavaş anlarda ' + Math.round(r[1]) + ' kare/sn; ' + cv.width + '×' + cv.height + '; ' + g; };
    b.done(L('adlar açık', b.out[0]) + '\n' + L('adlar kapalı', b.out[1]), b.out);
  };

  // ---------- Kurulum ----------
  G.size = function () { var r = wrapEl.getBoundingClientRect(); if (!r.width || !r.height || (r.width === vw && r.height === vh && dpr === Math.min(window.devicePixelRatio || 1, 2))) return; var first = !vw, wasMin = !first && to.R <= minR(to.T) * 1.05; vw = r.width; vh = r.height; dpr = Math.min(window.devicePixelRatio || 1, 2); [cv, ov].forEach(function (c) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); }); if (first || wasMin) to.R = minR(to.T); fix(to); fix(now); if (first) { now.R = to.R; now.lat = to.lat; } if (G.on) { G.drawNow(); redraw(); } };
  // Tarayıcı yazılım çizimini her zaman "yavaş" diye bildirmez; çizicinin adına da bakılır
  G.soft = function (g) { var x = g.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER))); };
  G.init = function (el) {
    if (typeof Path2D === 'undefined' || typeof ResizeObserver === 'undefined' || !CW.GEO) return false;
    wrapEl = el; cv = document.createElement('canvas'); cv.id = 'mapgl'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Dünya haritası');
    // Ekran kartı hızlandırması yoksa tarayıcı WebGL'i işlemciyle taklit eder ve oyun donar: o durumda yedek harita açılır (CW_HARITA_ZORLA yalnız testler içindir)
    try { gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: !window.CW_HARITA_ZORLA }); } catch (e) { gl = null; }
    if (gl && !window.CW_HARITA_ZORLA && G.soft(gl)) { var lc = gl.getExtension('WEBGL_lose_context'); if (lc) lc.loseContext(); gl = null; }
    if (!gl) return false;
    try { calm = matchMedia('(prefers-reduced-motion:reduce)').matches; Gm.load(); setup(); } catch (e) { console.error('WebGL harita kurulamadı; yedek harita açılıyor', e); return false; }
    ov = document.createElement('canvas'); ov.id = 'mapov'; ov.setAttribute('aria-hidden', 'true'); cx = ov.getContext('2d'); el.insertBefore(ov, el.firstChild); el.insertBefore(cv, ov);
    var T = 0; try { T = localStorage.getItem('sogukSavas.harita') === 'kure' ? 1 : 0; } catch (e) { } now.T = to.T = T;
    G.on = true; G.lose = gl.getExtension('WEBGL_lose_context'); bind(); new ResizeObserver(G.size).observe(el); G.size(); return true;
  };
  G.show = function (v) { cv.hidden = ov.hidden = !v; };
})();
