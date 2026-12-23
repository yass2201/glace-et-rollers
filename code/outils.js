'use strict';
/* Outils communs : moteur 3D, assemblage de formes, textures */
const $ = i => document.getElementById(i), T = window.THREE;
$('load').textContent = 'Le village se prépare…';
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0], lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, TAU = Math.PI * 2;
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

let R;
try { R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('load').textContent = "Cet appareil n'arrive pas à afficher la 3D. Essaie avec un autre navigateur, ou recharge la page."; throw e; }
let ratio = Math.min(devicePixelRatio || 1, 2);
R.setPixelRatio(ratio); R.setScissorTest(true); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = .9;
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cams = [0, 1].map(() => new T.PerspectiveCamera(42, 1, .1, 900));
const lin = c => new T.Color(c).convertSRGBToLinear();
const hemi = new T.HemisphereLight(lin('#dff2ff'), lin('#d9ab92'), .62), sun = new T.DirectionalLight(lin('#ffe6c4'), 1.75);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .05; scene.add(hemi, sun, sun.target);
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t; };
const skyTex = (...cols) => canvasTex(8, 256, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); cols.forEach((c, i) => l.addColorStop(i / (cols.length - 1), c)); g.fillStyle = l; g.fillRect(0, 0, w, h); });
/* petit ciel pour les reflets */
const ENV = (() => { const s = new T.Scene(), add = (g, c, x, y, z) => { const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); }; add(new T.SphereGeometry(20, 16, 10), new T.Color(.42, .52, .62), 0, 0, 0); add(new T.PlaneGeometry(12, 12), new T.Color(3.2, 2.9, 2.4), 0, 9, 8); add(new T.PlaneGeometry(5, 14), new T.Color(2.2, 2.4, 2.8), -12, 2, 0); const f = new T.CircleGeometry(19, 20); f.rotateX(-Math.PI / 2); add(f, new T.Color(.55, .47, .42), 0, -5, 0); const g = new T.PMREMGenerator(R), t = g.fromScene(s, .04).texture; g.dispose(); return t; })();
const std = (o = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0, envMap: ENV, envMapIntensity: .55, ...o });
const CLOTHM = std(), SKINM = std({ roughness: .52 }), GLOSS = std({ roughness: .22, envMapIntensity: 1 }), METAL = std({ roughness: .18, metalness: .92, envMapIntensity: 1.5 }), HAIRM = std({ roughness: .42, envMapIntensity: .8 }), WORLD = new T.MeshLambertMaterial({ vertexColors: true }), GLOW = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

const M4 = new T.Matrix4(), Q4 = new T.Quaternion(), E3 = new T.Euler(), V3 = (x, y, z) => new T.Vector3(x, y, z);
/* Assemble beaucoup de formes en un seul objet : léger pour les téléphones */
class Kit {
  constructor() { this.p = []; }
  add(geo, col, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(M4.compose(V3(x, y, z), Q4.setFromEuler(E3.set(rx, ry, rz)), V3(sx, sy, sz))); this.p.push([g, lin(col)]); return this; }
  geo() {
    let n = 0; for (const [g] of this.p) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    for (const [g, c] of this.p) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); const k = g.attributes.position.count, own = g.attributes.color; for (let i = 0; i < k; i++) { C[(o + i) * 3] = c.r * (own ? own.getX(i) : 1); C[(o + i) * 3 + 1] = c.g * (own ? own.getY(i) : 1); C[(o + i) * 3 + 2] = c.b * (own ? own.getZ(i) : 1); } o += k; g.dispose(); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.setAttribute('color', new T.BufferAttribute(C, 3)); G.setAttribute('uv', new T.BufferAttribute(U, 2)); return G;
  }
  mesh(mat = CLOTHM, cast = true, recv = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}
const SPH = new T.SphereGeometry(1, 24, 18), SPL = new T.SphereGeometry(1, 10, 8), BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 18), CONE = new T.ConeGeometry(1, 1, 14), TOR = new T.TorusGeometry(1, .28, 10, 28);
/* Surface lisse passant par des anneaux [y, rx, rz, x, z, forme(angle)] */
function loft(rings, seg = 28, sub = 4) {
  const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), full = [];
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < sub; j++) { const g = k => rings[clamp(k, 0, rings.length - 1)], t = j / sub, r = []; for (let c = 0; c < 5; c++) r[c] = cr(g(i - 1)[c] || 0, g(i)[c] || 0, g(i + 1)[c] || 0, g(i + 2)[c] || 0, t); r[5] = g(i)[5]; full.push(r); }
  full.push(rings[rings.length - 1]); const P = [], U = [], I = [];
  full.forEach((r, i) => { for (let s = 0; s <= seg; s++) { const a = s / seg * TAU, k = r[5] ? r[5](a, i / full.length) : 1; P.push(Math.sin(a) * Math.max(r[1], .0005) * k + (r[3] || 0), r[0], Math.cos(a) * Math.max(r[2], .0005) * k + (r[4] || 0)); U.push(s / seg, i / full.length); } });
  const up = full[full.length - 1][0] > full[0][0];
  for (let i = 0; i < full.length - 1; i++) for (let s = 0; s < seg; s++) { const a = i * (seg + 1) + s, b = a + seg + 1; up ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals();
  const n = G.attributes.normal; for (let i = 0; i < full.length; i++) { const a = i * (seg + 1), b = a + seg, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } return G;
}
/* Mèche ou tube effilé le long de points [x,y,z,rayon], aplati */
function tube(pts, flat = 1, seg = 10, sub = 5) {
  const c = new T.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], p[2]))), n = (pts.length - 1) * sub, P = [], I = [], U = [], up = V3(0, 0, 1), q = V3(0, 0, 0), a = V3(0, 0, 0), b = V3(0, 0, 0), t = V3(0, 0, 0);
  for (let i = 0; i <= n; i++) { const u = i / n; c.getPoint(u, q); c.getTangent(u, t); a.crossVectors(t, Math.abs(t.z) > .95 ? V3(0, 1, 0) : up).normalize(); b.crossVectors(a, t).normalize(); const f = u * (pts.length - 1), k = Math.min(f | 0, pts.length - 2), r = Math.max(.001, lerp(pts[k][3], pts[k + 1][3], f - k)); for (let s = 0; s <= seg; s++) { const w = s / seg * TAU, x = Math.cos(w) * r, y = Math.sin(w) * r * flat; P.push(q.x + a.x * x + b.x * y, q.y + a.y * x + b.y * y, q.z + a.z * x + b.z * y); U.push(s / seg, u); } }
  for (let i = 0; i < n; i++) for (let s = 0; s < seg; s++) { const e = i * (seg + 1) + s, f = e + seg + 1; I.push(e, f, e + 1, e + 1, f, f + 1); }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setIndex(I); G.computeVertexNormals(); return G;
}
/* Sphère remodelée : f(direction) donne la position */
function sculpt(f, w = 40, h = 30, paint) { const g = new T.SphereGeometry(1, w, h), p = g.attributes.position, v = V3(0, 0, 0), C = paint && new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); if (paint) paint(v).toArray(C, i * 3); f(v); p.setXYZ(i, v.x, v.y, v.z); } if (C) g.setAttribute('color', new T.BufferAttribute(C, 3)); g.computeVertexNormals(); const n = g.attributes.normal; for (let y = 0; y <= h; y++) { const a = y * (w + 1), b = a + w; for (const [c, d] of [[a, b]]) { const X = n.getX(c) + n.getX(d), Y = n.getY(c) + n.getY(d), Z = n.getZ(c) + n.getZ(d), l = Math.hypot(X, Y, Z) || 1; n.setXYZ(c, X / l, Y / l, Z / l); n.setXYZ(d, X / l, Y / l, Z / l); } } return g; }
function flatShape(pts, depth, bevel = 0) { const s = new T.Shape(); pts.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p[0], p[1])); s.closePath(); return new T.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 }); }
const starPts = (r, q = .46) => Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + Math.PI / 2, d = i % 2 ? r * q : r; return [Math.cos(a) * d, Math.sin(a) * d]; });
const star = (g, x, y, r, n = 5, q = .45) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, d = i % 2 ? r * q : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); };
function label(txt, y, k = 1) {
  const s = new T.Sprite(new T.SpriteMaterial({ depthTest: false, toneMapped: false, map: canvasTex(320, 72, (g, w, h) => { g.font = '700 42px Fredoka, "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#12384a'; g.strokeText(txt, w / 2, h / 2); g.fillStyle = '#fff'; g.fillText(txt, w / 2, h / 2); }) }));
  s.scale.set(2.6 * k, .585 * k, 1); s.position.y = y; s.renderOrder = 5; return s;
}
/* Fourrure : des couches fines superposées, comme sur une vraie peluche */
const FURTEX = (() => { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), a = new Float32Array(n * n); for (let i = 0; i < 5200; i++) { const x = Math.random() * n | 0, y = Math.random() * n | 0, h = rnd(.5, 1); for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const k = ((y + v + n) % n) * n + (x + u + n) % n; a[k] = Math.max(a[k], h * (1 - Math.hypot(u, v) / 2.6)); } } for (let u = -3; u < 4; u++) for (let v = -3; v < 4; v++) a[((v + n) % n) * n + (u + n) % n] = 1; for (let i = 0; i < n * n; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = a[i] * 255; } g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
const FURM = new T.MeshStandardMaterial({ vertexColors: true, map: FURTEX, alphaTest: .32, transparent: false, roughness: .95, envMap: ENV, envMapIntensity: .4 });
function furry(kit, len, dens = 2.6, layers = 9, droop = .5) {
  const uv = 1, g = kit.geo(), n = g.attributes.position.count, P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, U = g.attributes.uv.array, L = layers + 1; for (let i = 0; i < n; i += 3) { let X = 0, Y = 0, Z = 0; for (let j = 0; j < 3; j++) { X += Math.abs(N[(i + j) * 3]); Y += Math.abs(N[(i + j) * 3 + 1]); Z += Math.abs(N[(i + j) * 3 + 2]); } const [a, b] = X > Y && X > Z ? [2, 1] : Y > Z ? [0, 2] : [0, 1]; for (let j = 0; j < 3; j++) { U[(i + j) * 2] = P[(i + j) * 3 + a] * dens + .5; U[(i + j) * 2 + 1] = P[(i + j) * 3 + b] * dens * .72 + .5; } }
  const p = new Float32Array(n * 3 * L), nn = new Float32Array(n * 3 * L), c = new Float32Array(n * 4 * L), u = new Float32Array(n * 2 * L);
  for (let l = 0; l < L; l++) { const t = l / layers, h = len * t, sh = lerp(.62, 1.08, t); for (let i = 0; i < n; i++) { const k = (l * n + i); p[k * 3] = P[i * 3] + N[i * 3] * h; p[k * 3 + 1] = P[i * 3 + 1] + N[i * 3 + 1] * h - droop * h * t; p[k * 3 + 2] = P[i * 3 + 2] + N[i * 3 + 2] * h; nn.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], k * 3); c.set([C[i * 3] * sh, C[i * 3 + 1] * sh, C[i * 3 + 2] * sh, l ? lerp(1, .36, t) : 9], k * 4); u[k * 2] = U[i * 2] * uv; u[k * 2 + 1] = U[i * 2 + 1] * uv; } }
  if (true) for (let i = 0; i < n; i++) { u[i * 2] = u[i * 2 + 1] = 0; } // la couche du fond est pleine
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('normal', new T.BufferAttribute(nn, 3)); G.setAttribute('color', new T.BufferAttribute(c, 4)); G.setAttribute('uv', new T.BufferAttribute(u, 2)); g.dispose(); const m = new T.Mesh(G, FURM); m.receiveShadow = true; m.castShadow = true; return m;
}
const free = o => o.traverse(m => { if (m.geometry && !m.isSprite) m.geometry.dispose(); if (m.isSprite) { m.material.map.dispose(); m.material.dispose(); } });
