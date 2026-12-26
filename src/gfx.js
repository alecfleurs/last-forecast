// Renderer: hard sunlight, one shadow map, instanced ships, soft lines, bloom and grade.
import * as T from 'three';
import { TYPES, BEACON, STORM, EXIT, SITES } from './sim.js';
import { build, plating } from './models.js';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const FRIEND = [.35, .75, 1.25], ENEMY = [1.35, .34, .1];
export const R = new T.WebGLRenderer({ canvas: document.getElementById('gl'), powerPreference: 'high-performance', antialias: false });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.info.autoReset = false;
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 4, 32000), S = { W: 1, H: 1, ratio: 1, dpr: 1 };
const hud = document.getElementById('hud'); export const ctx = hud.getContext('2d');
const SUN = V(-.74, .5, -.2).normalize(), rn = k => (Math.random() - .5) * 2 * k;

// ---------- post ----------
const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const fs = (f, u) => { const m = new T.Mesh(tri, new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D a;uniform vec2 px;' + f })); m.frustumCulled = false; const s = new T.Scene(); s.add(m); return { s, u }; };
const t2 = () => ({ a: { value: null }, px: { value: new T.Vector2() } }), oc = new T.Camera();
const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o }), main = rt({ samples: 4, depthBuffer: true }), dn = [0, 1, 2, 3, 4].map(() => rt()), up = [0, 1, 2, 3].map(() => rt());
const down = fs(`uniform float first;void main(){vec3 c=texture2D(a,u).rgb*4.;c+=texture2D(a,u+px).rgb+texture2D(a,u-px).rgb+texture2D(a,u+vec2(px.x,-px.y)).rgb+texture2D(a,u-vec2(px.x,-px.y)).rgb;c/=8.;if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.8,2.2,l);c=min(c,vec3(9.));}gl_FragColor=vec4(c,1.);}`, { ...t2(), first: { value: 0 } });
const upp = fs(`uniform sampler2D b;void main(){vec3 c=vec3(0.);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)c+=texture2D(a,u+vec2(float(i),float(j))*px).rgb*(i==0?2.:1.)*(j==0?2.:1.);gl_FragColor=vec4(c/16.*.85+texture2D(b,u).rgb,1.);}`, { ...t2(), b: { value: null } });
const comp = fs(`uniform sampler2D b;uniform float t,fl;void main(){vec3 c=texture2D(a,u).rgb+texture2D(b,u).rgb*.34;vec2 q=u-.5;c*=1.-dot(q,q)*.62;c+=vec3(1.,.93,.82)*fl;c*=1.12;
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);float l=dot(c,vec3(.3,.6,.1));c=mix(c,c*mix(vec3(.9,1.,1.08),vec3(1.05,1.,.94),l),.6);
 c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453)-.5)*.022;gl_FragColor=vec4(c,1.);}`, { ...t2(), b: { value: null }, t: { value: 0 }, fl: { value: 0 } });
export const fx = comp.u;
export function resize() {
  S.W = innerWidth; S.H = innerHeight; S.dpr = Math.min(devicePixelRatio || 1, 3); const p = Math.min(S.dpr, 2.25, Math.sqrt(2.3e6 / (S.W * S.H))) * S.ratio; R.setPixelRatio(p); R.setSize(S.W, S.H, false);
  hud.width = S.W * S.dpr; hud.height = S.H * S.dpr; ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); cam.aspect = S.W / S.H; cam.fov = S.W < S.H ? 60 : 44; cam.updateProjectionMatrix();
  const w = Math.floor(S.W * p), h = Math.floor(S.H * p); main.setSize(w, h); dn.forEach((t, i) => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); up.forEach((t, i) => t.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1)));
}
const pass = (p, to) => { R.setRenderTarget(to); R.render(p.s, oc); };
export function render(t) {
  R.info.reset(); R.setRenderTarget(main); R.render(scene, cam); let src = main; const sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
  dn.forEach((d, i) => { down.u.a.value = src.texture; down.u.first.value = i ? 0 : 1; down.u.px.value.set(1 / src.width, 1 / src.height); pass(down, d); src = d; });
  for (let i = 3; i >= 0; i--) { upp.u.a.value = src.texture; upp.u.b.value = dn[i].texture; upp.u.px.value.set(1 / src.width, 1 / src.height); pass(upp, up[i]); src = up[i]; }
  comp.u.a.value = main.texture; comp.u.b.value = src.texture; comp.u.t.value = t * 60 % 997; pass(comp, null); R.shadowMap.autoUpdate = sh;
}

// ---------- sky ----------
const NOISE = `float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}`;
export const sky = new T.Group(); scene.add(sky);
// every place has its own sun, dust and world. kind 0 = gas giant, 1 = living world, 2 = cracked ice
const SKY = {
  halden: { sun: [-.74, .5, -.2], sc: 0xffead0, si: 5.2, bounce: 0x7fa2c0, dustA: [.010, .013, .02], dustB: [.03, .024, .019], axis: [.42, .78, .46], kind: 0, dir: [.7, -.4, -.6], r: 1, ring: 1, atm: [.35, .5, .68], rot: [.32, 0, -.36] },
  calder: { sun: [-.62, .42, .5], sc: 0xfff1dc, si: 5.0, bounce: 0x8a9cb0, dustA: [.006, .009, .014], dustB: [.014, .013, .016], axis: [.1, .9, -.4], kind: 1, dir: [.55, -.52, -.66], r: .92, ring: 0, atm: [.32, .55, .9], rot: [.2, .6, .3] },
  harbour: { sun: [-.5, .3, -.62], sc: 0xffd2b4, si: 4.6, bounce: 0x5fa79a, dustA: [.004, .022, .024], dustB: [.030, .012, .034], axis: [-.5, .6, .62], kind: 2, dir: [.52, -.62, -.5], r: 1.1, ring: 0, atm: [.3, .55, .6], rot: [.5, .2, .1] },
};
const skyM = new T.ShaderMaterial({ side: T.BackSide, uniforms: { sun: { value: SUN }, dA: { value: V() }, dB: { value: V() }, ax: { value: V() }, sc: { value: new T.Color() } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform vec3 sun,dA,dB,ax,sc;${NOISE}void main(){vec3 p=normalize(d);float b=dot(p,normalize(ax))+(f(p*2.)-.5)*.35;float k=exp(-b*b*16.),q=f(p*4.+3.),l=smoothstep(.42,.72,f(p*6.+11.));vec3 c=vec3(.0016,.0022,.0034)+mix(dA,dB,q)*k*(1.-l*.85);float g=max(dot(p,sun),0.);c+=sc*(pow(g,60.)*.05+pow(g,8.)*.012);gl_FragColor=vec4(c,1.);}` });
const skyS = new T.Scene(), skyC = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType }); skyS.add(new T.Mesh(new T.SphereGeometry(10, 32, 20), skyM)); scene.background = skyC.texture;
let planet, belt, envT = null; const pg0 = new T.PMREMGenerator(R);
{
  // stars as points stay crisp at any resolution
  const n = 2600, p = [], k = [], z = []; for (let i = 0; i < n; i++) { const v = V(rn(1), rn(1), rn(1)); if (v.length() > 1 || v.length() < .1) { i--; continue; } v.normalize(); if (Math.abs(v.dot(V(.42, .78, .46).normalize())) > .3 && Math.random() < .45) { i--; continue; } v.multiplyScalar(26000); p.push(v.x, v.y, v.z); const m2 = Math.pow(Math.random(), 7), q = .16 + m2 * 2.6, w = Math.random(); k.push(q * (w < .5 ? 1 : .75), q * .88, q * (w < .5 ? .74 : 1.05)); z.push(1.1 + m2 * 1.7); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('k', new T.Float32BufferAttribute(k, 3)); g.setAttribute('z', new T.Float32BufferAttribute(z, 1));
  const st = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { r: { value: R.getPixelRatio() } }, vertexShader: 'attribute vec3 k;attribute float z;varying vec3 c;uniform float r;void main(){c=k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=z*r;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c*smoothstep(.5,.15,d),1.);}' })); st.frustumCulled = false; st.onBeforeRender = () => st.material.uniforms.r.value = Math.max(1, R.getPixelRatio()); sky.add(st);
  // the world of this place, half lit
  const P = V(.7, -.4, -.6).normalize().multiplyScalar(15000), Rr = 5600, pm = new T.ShaderMaterial({ uniforms: { sun: { value: SUN }, kind: { value: 0 }, atm: { value: V(.35, .5, .68) } }, vertexShader: 'varying vec3 nn,v,o;void main(){o=normalize(position);nn=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 nn,v,o;uniform vec3 sun,atm;uniform float kind;${NOISE}
    vec3 land(vec3 o,out float sea,out float cl){float h0=f(o*2.3+4.),h1=f(o*6.+h0*2.);float e=h0*.72+h1*.28;sea=1.-smoothstep(.485,.505,e);vec3 c=mix(vec3(.30,.21,.13),vec3(.34,.31,.26),smoothstep(.5,.66,e));c=mix(c,vec3(.17,.17,.11),smoothstep(.55,.4,h1)*.6);c=mix(c,vec3(.035,.075,.10),sea);c=mix(c,vec3(.6,.64,.66),smoothstep(.74,.86,abs(o.y)+h1*.16));cl=smoothstep(.5,.74,f(vec3(o.x*3.,o.y*5.,o.z*3.)+f(o*4.)*1.4));return c;}
    vec3 ice(vec3 o){float a=f(o*3.),w=abs(f(o*4.5+a*1.6)-.5),w2=abs(f(o*12.+7.)-.5);vec3 c=mix(vec3(.38,.46,.50),vec3(.62,.68,.70),a);c=mix(vec3(.12,.27,.31),c,smoothstep(.0,.028,w));c=mix(vec3(.30,.36,.38),c,smoothstep(0.,.035,w2)*.6+.4);return c*(.8+.4*f(o*30.));}
    void main(){float w=f(vec3(o.x*2.,o.y*7.,o.z*2.)),y=o.y*9.+(w-.5)*1.5+(f(o*9.)-.5)*.35;float b=f(vec3(y*1.6,1.,2.)),b2=n(vec3(y*5.,o.x*.6,o.z*.6));vec3 c=mix(vec3(.10,.125,.15),vec3(.37,.36,.33),b);c=mix(c,vec3(.24,.20,.17),b2*.55);float s=f(vec3(o.x*7.,o.y*18.,o.z*7.)+w*3.);c*=.72+s*.55;float l=dot(nn,sun),d=smoothstep(-.06,.5,l);float sea=0.,cl=0.;if(kind>1.5)c=ice(o);else if(kind>.5)c=land(o,sea,cl);vec3 k=c*d*(kind>1.5?.21:.27);if(kind>.5&&kind<1.5){k=mix(k,vec3(.62,.65,.68)*d*.30,cl*.85);vec3 hv=normalize(sun+v);k+=vec3(1.,.85,.65)*pow(max(dot(nn,hv),0.),60.)*sea*(1.-cl)*.5;float ct=smoothstep(.60,.72,f(o*9.+2.))*step(.55,h(floor(o*170.)))*(1.-sea)*(1.-cl*.8);k+=vec3(1.,.62,.28)*ct*smoothstep(.02,-.14,l)*.55;}float r=pow(1.-max(dot(nn,v),0.),3.);k+=atm*r*smoothstep(-.2,.5,l)*.34;gl_FragColor=vec4(k+vec3(.0012,.0017,.0025),1.);}` });
  const pl = new T.Mesh(new T.SphereGeometry(Rr, 72, 48), pm); pl.position.copy(P); pl.rotation.set(.32, 0, -.36); sky.add(pl); planet = pl;
  const rg = new T.RingGeometry(Rr * 1.28, Rr * 2.15, 128, 1); rg.rotateX(-Math.PI / 2); const rmat = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { sun: { value: SUN }, c0: { value: P }, r0: { value: Rr } }, vertexShader: 'varying vec3 w,o;void main(){o=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: `varying vec3 w,o;uniform vec3 sun,c0;uniform float r0;${NOISE}void main(){float r=length(o)/r0,a=f(vec3(r*26.,0.,0.))*.75+n(vec3(r*120.,3.,0.))*.35;a*=smoothstep(1.28,1.36,r)*smoothstep(2.15,2.,r);a*=1.-.9*smoothstep(.018,.008,abs(r-1.72));vec3 q=w-c0;float t=dot(q,sun);float sh=t<0.?smoothstep(r0*.96,r0*1.05,length(q-sun*t)):1.;gl_FragColor=vec4(vec3(.40,.37,.33)*(.02+.27*sh),a*.72);}` });
  const ring = new T.Mesh(rg, rmat); ring.position.copy(P); ring.rotation.copy(pl.rotation); sky.add(ring); belt = ring;
}
const sun = new T.DirectionalLight(0xffead0, 5.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .7; Object.assign(sun.shadow.camera, { left: -330, right: 330, top: 330, bottom: -330, near: 50, far: 2400 }); scene.add(sun, sun.target);
const bounce = new T.DirectionalLight(0x7fa2c0, .85); bounce.position.set(.7, -.5, .5); scene.add(bounce, new T.HemisphereLight(0x8fa3b8, 0x2a2623, .5));
let near = 1;
export function setPlace(id) {
  const p = SKY[id]; SUN.set(...p.sun).normalize(); const u = skyM.uniforms; u.dA.value.set(...p.dustA); u.dB.value.set(...p.dustB); u.ax.value.set(...p.axis); u.sc.value.set(p.sc);
  const t = R.getRenderTarget(); new T.CubeCamera(.1, 50, skyC).update(R, skyS);
  const es = new T.Scene(), l = new T.Mesh(new T.SphereGeometry(5, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(p.sc).multiplyScalar(8.5) })), l2 = new T.Mesh(new T.SphereGeometry(8, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(p.bounce).multiplyScalar(.35) })); es.background = new T.Color(.012, .016, .022); l.position.copy(SUN).multiplyScalar(18); l2.position.set(12, -9, -10); es.add(l, l2); envT?.dispose(); envT = pg0.fromScene(es, .03); scene.environment = envT.texture; R.setRenderTarget(t);
  sun.color.set(p.sc); sun.intensity = p.si; bounce.color.set(p.bounce); bounce.position.set(...p.dir); const m = planet.material.uniforms; m.kind.value = p.kind; m.atm.value.set(...p.atm); planet.position.set(...p.dir).normalize().multiplyScalar(15000); planet.rotation.set(...p.rot); belt.position.copy(planet.position); belt.rotation.copy(planet.rotation); belt.visible = !!p.ring; planet.userData.r = p.r; planet.userData.ring = p.ring; approach(1);
}
// 1 = arrived, towards 0 = the world is only a point ahead of us
export function approach(k) { near = k; const s = Math.max(.004, k) * planet.userData.r; planet.scale.setScalar(s); belt.scale.setScalar(s); belt.material.uniforms.r0.value = 5600 * s; }
export function light(p, d) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(SUN, 1200); const s = clamp(d * .9, 170, 620), c = sun.shadow.camera; if (Math.abs(c.right - s) > s * .12) { c.left = c.bottom = -s; c.right = c.top = s; c.updateProjectionMatrix(); } sky.position.copy(cam.position); sky.children[1].material.uniforms.sun.value = SUN; sky.children[2].material.uniforms.c0.value = sky.children[2].getWorldPosition(new T.Vector3()); }

// ---------- ships ----------
const geo = build(), [tc, tn, tw] = plating(), views = {}, MAX = 36;
const hull = (win, rim, k, e = 1) => { const m = new T.MeshStandardMaterial({ vertexColors: true, map: tc, normalMap: tn, normalScale: new T.Vector2(.8, .8), roughness: .56, metalness: .45, emissive: new T.Color(...win), emissiveMap: tw, emissiveIntensity: e });
  m.onBeforeCompile = s => { s.uniforms.rimC = { value: new T.Color(...rim) }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat rf=1.-max(dot(normalize(vNormal),normalize(vViewPosition)),0.);totalEmissiveRadiance+=rimC*rf*rf*rf*${k};`); }; return m; };
const hF = hull([1, .8, .5], [.3, .55, .85], '.32', 1.5), hE = hull([1, .4, .18], [1.1, .3, .1], '.55', 1.2), hN = hull([1, .8, .5], [.4, .5, .6], '.12', 1.6), hR = new T.MeshStandardMaterial({ vertexColors: true, map: tc, normalMap: tn, roughness: .95 });
const gm = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, color: new T.Color(2.4, 2.4, 2.4) });
for (const k of [...Object.keys(TYPES), 'drum']) { const foe = ['needle', 'lurch', 'cutter', 'sable'].includes(k); views[k] = geo[k].map((g, i) => { const m = new T.InstancedMesh(g, i ? gm : foe ? hE : hF, MAX); m.frustumCulled = false; m.count = 0; if (!i) { m.castShadow = m.receiveShadow = true; m.setColorAt(0, new T.Color(1, 1, 1)); } scene.add(m); return m; }); }
// Forecaster: nine floating ribs that open and turn, with threads between them and a slit of another sky
export const door = new T.Group(), ribs = [], core = new T.Mesh(geo.seed[0], hN), lampGlow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
for (let i = 0; i < 9; i++) { const later = i % 9 === 1 || i % 9 === 3 || i % 9 === 6 || i % 9 === 8, k = geo[later ? 'ribB' : 'ribA'], h = new T.Group(), v = new T.Group(); for (const [n, m] of [[0, hN], [1, lampGlow]]) { const q = new T.Mesh(k[n], m); q.castShadow = q.receiveShadow = !n; v.add(q); } h.add(v); door.add(h); ribs.push({ h, v, later, s: later ? .78 + (i % 4) * .1 : .84 + (i % 5) * .06, y: ((i * 37) % 9 - 4) * 5 }); v.scale.setScalar(ribs[i].s); }
core.castShadow = true; door.add(core); door.position.copy(BEACON); scene.add(door);
const slit = new T.Mesh(new T.PlaneGeometry(150, 330), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, uniforms: { o: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 p;varying vec3 d;void main(){p=uv*2.-1.;vec4 w=modelMatrix*vec4(position,1.);d=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `varying vec2 p;varying vec3 d;uniform float o,t;${NOISE}void main(){float yy=max(0.,1.-p.y*p.y);if(yy<.012)discard;float w=(pow(yy,.7)*(.62+.34*n(vec3(p.y*2.6,step(0.,p.x)*7.,t*.12)))+(n(vec3(p.y*13.,step(0.,p.x)*5.,t*.5))-.5)*.12*yy)*o,e=w-abs(p.x);if(o<.01||e<0.)discard;vec3 q=normalize(d);float c=f(q*5.+vec3(0.,t*.01,3.)),k=f(q*11.+c*2.);vec3 s=mix(mix(vec3(.008,.02,.03),vec3(.06,.42,.34),smoothstep(.34,.66,c)),vec3(.42,.36,.62),smoothstep(.6,.86,c+k*.2))*(.35+k);vec3 g=floor(q*150.);float h1=h(g);if(h1>.988)s+=vec3(1.2,1.5,1.5)*smoothstep(.45,0.,length(fract(q*150.)-.5));float r=exp(-e*22.);gl_FragColor=vec4(s+vec3(2.6,2.2,1.6)*r,min(1.,e*30.));}` })); slit.position.copy(BEACON); slit.renderOrder = 2; scene.add(slit);
let rocks; // a flat cloud of ring debris or ice
{ const n = 420, m = new T.InstancedMesh(geo.rock[0], hR, n), x = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.pow(Math.random(), .55), y = rn(1) * Math.sqrt(Math.max(0, 1 - r * r)); const s = 2 + Math.pow(Math.random(), 5) * 24; x.compose(V(Math.cos(a) * r * 235, y * 95 * .85, Math.sin(a) * r * 235), q.setFromEuler(e.set(rn(3), rn(3), rn(3))), V(s, s * .8, s)); m.setMatrixAt(i, x); m.setColorAt(i, new T.Color().setScalar(.6 + Math.random() * .6)); } m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); rocks = m; }
// the wreck at Cold Harbour: a third builder's ship, a broken spiral of plates
export const wreck = new T.Group(), wreckGlow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); { const a = new T.Mesh(geo.wreck[0], hN), b = new T.Mesh(geo.wreck[1], wreckGlow); a.castShadow = a.receiveShadow = true; wreck.add(a, b); scene.add(wreck); }
export const buoys = [0, 1, 2].map(() => { const m = new T.Mesh(geo.buoy[0], hN); m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
// put the scenery of the current mission in place, or hide it all for journeys and the ship guide
let doorAt = BEACON;
export function scenery(id) {
  const h = id === 'halden', c = id === 'harbour'; door.visible = h || c; slit.visible = false; rocks.visible = pool.haze.m.visible = h || c; wreck.visible = c; buoys.forEach((b, i) => { b.visible = c; if (c) b.position.copy(SITES[i]); });
  if (!h && !c) return; doorAt = c ? EXIT : BEACON; door.position.copy(doorAt); slit.position.copy(doorAt); if (c) wreck.position.copy(BEACON); for (const m of [rocks, pool.haze.m]) { m.position.copy(STORM); m.scale.set(STORM.a / 235, STORM.b / 95, STORM.a / 235); } hR.color.set(c ? 0xbfe6f2 : 0xffffff); hR.roughness = c ? .35 : .95;
}

// ---------- particles, flares, soft lines ----------
const add = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false };
const PM = () => new T.ShaderMaterial({ ...add, uniforms: { k: { value: 600 } }, vertexShader: 'attribute float size;attribute vec3 k3;varying vec3 c;uniform float k;void main(){c=k3;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*k/-p.z,420.);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);gl_FragColor=vec4(c*(a*a*a+.22*a*a),1.);}' });
const pool = n => { const g = new T.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('k3', new T.BufferAttribute(c, 3)); g.setAttribute('size', new T.BufferAttribute(s, 1)); const m = new T.Points(g, PM()); m.frustumCulled = false; scene.add(m); return { g, p, c, s, m, n }; };
const PN = 2200, pt = pool(PN), pv = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), p0 = new Float32Array(PN), pl = new Float32Array(PN), pL = new Float32Array(PN); let pi = 0;
export function puff(x, y, z, vx, vy, vz, size, life, r, g, b) { const i = pi = (pi + 1) % PN, j = i * 3; pt.p[j] = x; pt.p[j + 1] = y; pt.p[j + 2] = z; pv[j] = vx; pv[j + 1] = vy; pv[j + 2] = vz; p0[i] = size; pl[i] = pL[i] = life; pc[j] = r; pc[j + 1] = g; pc[j + 2] = b; }
const fl = pool(260); let fn = 0; export function flare(p, size, c) { if (fn >= 260) return; const j = fn * 3; fl.p[j] = p.x; fl.p[j + 1] = p.y; fl.p[j + 2] = p.z; fl.c.set(c, j); fl.s[fn++] = size; }
{ const n = 160, d = pool(n); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()); d.p.set([Math.cos(a) * r * 235, rn(47), Math.sin(a) * r * 235], i * 3); d.c.set([.020, .016, .012], i * 3); d.s[i] = 170; } d.haze = 1; pool.haze = d; }
const DN = 220, du = pool(DN), dr = new Float32Array(DN * 3).map(() => Math.random() * 700); for (let i = 0; i < DN; i++) { du.s[i] = 1.5; du.c.set([.5, .55, .6], i * 3); }
const CN = 260, cg = new T.BoxGeometry(1, 1, 1), chunkM = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ map: tc, normalMap: tn, roughness: .7, metalness: .4 }), CN), chunks = Array.from({ length: CN }, () => ({ l: 0 })); let ci = 0; chunkM.frustumCulled = false; chunkM.castShadow = chunkM.receiveShadow = true; for (let i = 0; i < CN; i++) { chunkM.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0)); chunkM.setColorAt(i, new T.Color(1, 1, 1)); } scene.add(chunkM);
const shells = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.SphereGeometry(1, 32, 20), new T.ShaderMaterial({ ...add, uniforms: { c: { value: new T.Vector3() } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;uniform vec3 c;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*f*f*f*f,1.);}' })); m.visible = false; m.l = 0; scene.add(m); return m; }); let si = 0;
export function boom(s) {
  const z = s.T.size, big = z > 25, foe = s.side; puff(s.x, s.y, s.z, s.vx, s.vy, s.vz, z * 13, big ? .5 : .28, 4, 3.7, 3.3); if (big) puff(s.x, s.y, s.z, s.vx, s.vy, s.vz, z * 26, .22, 1.6, 1.6, 1.7);
  if (z > 10) { const m = shells[si = (si + 1) % 8]; m.position.set(s.x, s.y, s.z); m.l = m.L = big ? 2.4 : 1.1; m.v = big ? 150 : 90; m.r = z * .5; m.vel = V(s.vx, s.vy, s.vz); }
  const n = Math.min(240, 24 + z * 3); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.acos(rn(1)), k = (12 + Math.random() * 70) * (big ? 1.25 : 1), d = [Math.sin(b) * Math.cos(a) * k, Math.cos(b) * k, Math.sin(b) * Math.sin(a) * k]; puff(s.x + rn(z * .4), s.y + rn(z * .3), s.z + rn(z * .4), s.vx + d[0], s.vy + d[1], s.vz + d[2], 1.3 + z * .035, 1 + Math.random() * (big ? 4 : 1.6), 2.6, 1.7, .9); }
  for (let i = 0, c = Math.min(70, 4 + z * .9 | 0); i < c; i++) { const w = chunks[ci = (ci + 1) % CN], k = big ? 24 : 34; Object.assign(w, { x: s.x + rn(z * .6), y: s.y + rn(z * .35), z: s.z + rn(z * .6), vx: s.vx + rn(k), vy: s.vy + rn(k), vz: s.vz + rn(k), ax: V(rn(1), rn(1), rn(1)).normalize(), a: rn(3), w: rn(3.4), s: [z * (.03 + Math.random() * .2), z * (.02 + Math.random() * .07), z * (.04 + Math.random() * .3)], l: 16 + Math.random() * 14, heat: 1, foe }); }
}
export const smoke = s => { const a = s.id * 2.4, z = s.T.size, d = V(Math.cos(a), Math.sin(a), 0).applyAxisAngle(UP2, Math.atan2(s.fx, s.fz)); for (let i = 0; i < 2; i++) puff(s.rx + d.x * z * .2, s.ry + d.y * z * .2, s.rz + d.z * z * .2, s.vx + d.x * 46 + rn(5), s.vy + d.y * 46 + rn(5), s.vz + d.z * 46 + rn(5), z * .16 + 1.5, .9, .16, .18, .2); if (Math.random() < .12) puff(s.rx + d.x * z * .2, s.ry + d.y * z * .2, s.rz + d.z * z * .2, s.vx + rn(40), s.vy + rn(40), s.vz + rn(40), 1.6, .7, 2.4, 1.5, .7); };
const UP2 = V(0, 1, 0);
function wreckage(dt) {
  for (let i = 0; i < CN; i++) { const c = chunks[i]; if (c.l <= 0) continue; c.l -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; c.heat = Math.max(0, c.heat - dt * .35); const k = Math.min(1, Math.max(0, c.l) / 2); chunkM.setMatrixAt(i, wm.compose(wp.set(c.x, c.y, c.z), wq.setFromAxisAngle(c.ax, c.a), ws.set(c.s[0] * k, c.s[1] * k, c.s[2] * k))); const b = c.foe ? .3 : .62, h = c.heat * c.heat; chunkM.setColorAt(i, wc.setRGB(b + h * 5, b + h * 1.8, b + h * .5)); }
  chunkM.instanceMatrix.needsUpdate = chunkM.instanceColor.needsUpdate = true;
  for (const m of shells) { if (m.l <= 0) { m.visible = false; continue; } m.l -= dt; m.r += m.v * dt; m.position.addScaledVector(m.vel, dt); m.scale.setScalar(m.r); m.visible = true; const f = Math.max(0, m.l / m.L); m.material.uniforms.c.value.set(.9, .95, 1.1).multiplyScalar(f * f * .8); }
}
const wm = new T.Matrix4(), wp = V(), wq = new T.Quaternion(), ws = V(), wc = new T.Color();
const LN = 2600, lg = new T.InstancedBufferGeometry(), la = {}; lg.setAttribute('position', new T.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, -1, 0, 1, 1, 0, 0, 1, 0], 3)); for (const [k, s] of [['A', 3], ['B', 3], ['C', 3], ['D', 3], ['w', 1]]) { la[k] = new T.InstancedBufferAttribute(new Float32Array(LN * s), s); lg.setAttribute(k, la[k]); }
const lm = new T.Mesh(lg, new T.ShaderMaterial({ ...add, uniforms: { px: { value: new T.Vector2() } }, vertexShader: 'attribute vec3 A,B,C,D;attribute float w;varying vec3 c;varying float e;uniform vec2 px;void main(){vec4 a=viewMatrix*vec4(A,1.),b=viewMatrix*vec4(B,1.);float n=-5.;if(a.z>n&&b.z>n){gl_Position=vec4(2.,2.,2.,1.);return;}if(a.z>n)a=mix(a,b,(a.z-n)/(a.z-b.z));if(b.z>n)b=mix(b,a,(b.z-n)/(b.z-a.z));vec4 p=projectionMatrix*a,q=projectionMatrix*b;vec2 d=(q.xy/q.w-p.xy/p.w)*px;d=length(d)>1e-4?normalize(d):vec2(1.,0.);vec4 r=mix(p,q,position.x);r.xy+=vec2(-d.y,d.x)/px*position.y*w*r.w;gl_Position=r;c=mix(C,D,position.x);e=position.y;}', fragmentShader: 'varying vec3 c;varying float e;void main(){float k=1.-abs(e);gl_FragColor=vec4(c*k*(.6+k),1.);}' })); lm.frustumCulled = false; scene.add(lm); let ln = 0;
export function seg(a, b, c0, c1, w = 1.4) { if (ln >= LN) return; const j = ln * 3; la.A.array[j] = a.x; la.A.array[j + 1] = a.y; la.A.array[j + 2] = a.z; la.B.array[j] = b.x; la.B.array[j + 1] = b.y; la.B.array[j + 2] = b.z; la.C.array.set(c0, j); la.D.array.set(c1, j); la.w.array[ln++] = w; }
export function ring(c, r, col, n = 24, w = 1.4) { let a = { x: c.x + r, y: c.y, z: c.z }; for (let i = 1; i <= n; i++) { const t = i / n * 6.2832, b = { x: c.x + Math.cos(t) * r, y: c.y, z: c.z + Math.sin(t) * r }; seg(a, b, col, col, w); a = b; } }

// ---------- per frame ----------
const mx = new T.Matrix4(), X = V(), Y = V(), Z = V(), UP = V(0, 1, 0), x1 = V(), cl = new T.Color(), trails = new Map(), sc = V(), dm = new T.Matrix4(), rz = new T.Matrix4();
export const drop = id => { if (id !== undefined) return trails.delete(id); trails.clear(); for (const c of chunks) if (c.l > 0) c.l = .01; };
export function ships(B, a, dt, now) {
  const n = {}; for (const k in views) n[k] = 0; ln = 0; fn = 0; const pxu = S.H / (2 * Math.tan(cam.fov * Math.PI / 360));
  for (const s of B.ships) {
    const x = s.rx = s.px + (s.x - s.px) * a, y = s.ry = s.py + (s.y - s.py) * a, z = s.rz = s.pz + (s.z - s.pz) * a, T0 = s.T, d = Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z);
    Z.set(s.pfx + (s.fx - s.pfx) * a, s.pfy + (s.fy - s.pfy) * a, s.pfz + (s.fz - s.pfz) * a).normalize(); X.crossVectors(UP, Z); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X);
    const b = clamp(s.bank, -1.1, 1.1) * (T0.size > 15 ? .3 : 1), c = Math.cos(b), q = Math.sin(b); x1.copy(X).multiplyScalar(c).addScaledVector(Y, q); Y.multiplyScalar(c).addScaledVector(X, -q);
    // small craft never shrink below a readable size
    s.px2 = T0.size / d * pxu; const g = T0.size < 20 ? clamp((T0.size < 10 ? 8 : 12) / s.px2, 1, 2.6) : 1; s.g = g;
    mx.makeBasis(x1, Y, Z).scale(sc.set(g, g, g)).setPosition(x, y, z); const i = n[s.type]++, v = views[s.type], h = 1 + s.hot * .5; for (const m of v) m.setMatrixAt(i, mx); v[0].setColorAt(i, cl.setRGB(h, h, h));
    if (s.type === 'ever') { dm.copy(mx).multiply(rz.makeRotationZ(now * .28)); dm.multiply(rz.makeTranslation(0, 0, 22)); for (const m of views.drum) m.setMatrixAt(n.drum, dm); n.drum++; }
    const e = T0.size * .92 * g, sp = Math.hypot(s.vx, s.vy, s.vz), k = clamp(sp / T0.speed, 0, 1), col = s.side ? ENEMY : FRIEND, tail = V(x - Z.x * e, y - Z.y * e, z - Z.z * e); flare(tail, T0.size * g * (1 + k * 1.1), col.map(v => v * (.25 + k * .9)));
    let t = trails.get(s.id); if (!t) trails.set(s.id, t = []); if (dt > 0) { t.acc = (t.acc || 0) + dt; if (t.acc > .06 || !t.length) { t.acc = 0; t.unshift(tail); if (t.length > (T0.size > 20 ? 26 : 17)) t.pop(); } }
    let last = tail; const w = clamp(T0.size * g / d * pxu * .16, 1, 7); for (let j = 0; j < t.length; j++) { const f = (1 - j / t.length) ** 2 * k * .8, f2 = (1 - (j + 1) / t.length) ** 2 * k * .8; seg(last, t[j], col.map(v => v * f), col.map(v => v * f2), w * (1 - j / t.length * .6)); last = t[j]; }
  }
  for (const k in views) for (const m of views[k]) { m.count = n[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  for (const b of B.shots) { const c = b.side ? [2.6, .8, .25] : [1, 1.9, 3], l = Math.max(.001, Math.hypot(b.x - b.sx, b.y - b.sy, b.z - b.sz)), k = Math.min(1, 20 / l); seg(b, { x: b.x + (b.sx - b.x) * k, y: b.y + (b.sy - b.y) * k, z: b.z + (b.sz - b.z) * k }, c, [0, 0, 0], 1.7); }
}
const ra = V(), rb = V();
export function lamp(l, lit, now, fire) {
  if (!door.visible) { slit.visible = false; return; }
  const o = clamp(l * 1.2, 0, 1), e = o * o * (3 - 2 * o), f = lit && l < 1 ? .85 + .15 * Math.sin(now * 5) * Math.sin(now * 1.7) : 1; door.rotation.y = now * .02 + e * now * .05;
  ribs.forEach((r, i) => { const a = i * .6981 + (1 - e) * (i % 2 ? .22 : -.16); r.h.rotation.y = a; r.v.position.set(0, r.y * (1 - e * .7) + Math.sin(now * .35 + i * 2.1) * 2.5, -26 + e * 44 + fire * 26); r.v.rotation.x = (1 - e) * (r.later ? -.1 : .07); r.v.rotation.y = (1 - e) * (i % 3 - 1) * .5; });
  core.rotation.y = -now * .4; core.position.y = Math.sin(now * .5) * 3; core.scale.setScalar(1 - fire * .98); lampGlow.color.setScalar((.18 + l * 2.6 + fire * 3) * f); door.updateMatrixWorld();
  if (l > .02) { const k = l * .55 * f + fire * .8; ribs.forEach((r, i) => { r.v.localToWorld(ra.set(0, -10 + Math.sin(now * .6 + i) * 60, 46)); seg(ra, doorAt, [k * 1.1, k, k * .8], [k * .1, k * .1, k * .08], 1.6); const n = ribs[(i + 4) % 9]; n.v.localToWorld(rb.set(0, Math.cos(now * .5 + i) * 90, 46)); seg(ra, rb, [k * .5, k * .45, k * .36], [k * .5, k * .45, k * .36], 1.2); }); flare(doorAt, 70 + l * 240, [k * .3, k * .26, k * .2]); }
  slit.material.uniforms.o.value = fire; slit.material.uniforms.t.value = now; slit.visible = fire > .01; slit.rotation.y = Math.atan2(cam.position.x - doorAt.x, cam.position.z - doorAt.z);
}
export function dead(l, scan, now) { if (!wreck.visible) return; wreck.rotation.set(.18, now * .008, .3); wreckGlow.color.setScalar(.12 + l * 2.6); buoys.forEach((b, i) => { b.rotation.set(now * .1 + i, now * .16, 0); if (scan[i] < 1) { const k = Math.max(0, Math.sin(now * 2 + i * 2.1)) ** 8; flare(b.position, 46 * k + 6, [.35 * k + .1, 1.1 * k + .3, .85 * k + .24]); } }); if (l > 0 && l < 1) flare(BEACON, 60 + l * 160, [.10, .3, .24]); }
let flow = 0; export const setFlow = v => { flow = v; };
export function effects(dt, focus) {
  wreckage(dt);
  for (let i = 0; i < PN; i++) { if (pl[i] <= 0) { pt.s[i] = 0; continue; } pl[i] -= dt; const j = i * 3, f = Math.max(0, pl[i] / pL[i]), d = 1; for (let k = 0; k < 3; k++) { pt.p[j + k] += pv[j + k] * dt; pv[j + k] *= d; pt.c[j + k] = pc[j + k] * f * f; } pt.s[i] = p0[i] * (1.4 - f * .4); }
  if (flow) for (let i = 2; i < DN * 3; i += 3) dr[i] -= flow * dt;
  for (let i = 0; i < DN * 3; i++) { const o = focus.getComponent(i % 3) - 350; du.p[i] = ((dr[i] - o) % 700 + 700) % 700 + o; }
  fl.g.setDrawRange(0, fn); lg.instanceCount = ln; for (const k in la) la[k].needsUpdate = true; lm.material.uniforms.px.value.set(S.W / 2, S.H / 2);
  for (const p of [pt, fl, du]) for (const k of ['position', 'k3', 'size']) p.g.attributes[k].needsUpdate = true; const k = S.H * R.getPixelRatio() / (2 * Math.tan(cam.fov * Math.PI / 360)); for (const p of [pt, fl, du, pool.haze]) p.m.material.uniforms.k.value = k;
}
setPlace('halden'); scenery('halden');
resize(); addEventListener('resize', resize);
