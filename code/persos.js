'use strict';
/* Personnages articulés, patins personnalisables, Lapinou et Yassou */
const SKINS = ['#ffe0c7', '#f3c6a0', '#dba477', '#b97b50', '#8a5636', '#5b3724'], HAIRC = ['#1d1614', '#3b2219', '#6e3f25', '#a8683a', '#e3b76a', '#c4502c', '#f08fb4', '#7f63d6'], CLOTH = ['#e8455a', '#ff8a3c', '#ffc93f', '#2fb37a', '#23a6c4', '#2f5fd0', '#8b5bd6', '#ff86b3', '#f6f3ee', '#29313d'];
const HAIRS = { longs: 'Longs', queue: 'Queue de cheval', couettes: 'Couettes', tresses: 'Tresses', chignon: 'Chignon', boucles: 'Bouclés', court: 'Courts', foulard: 'Foulard' };
const CLOTHS = { doudoune: 'Doudoune', sweat: 'Sweat à capuche', robe: 'Robe de patineuse', course: 'Tenue de course' };
const HATS = { aucun: 'Rien', bonnet: 'Bonnet à pompon', casque: 'Casque', cache: 'Cache-oreilles', chat: 'Oreilles de chat', couronne: 'Couronne' };
const BOOTS = { ligne: 'Rollers en ligne', quad: 'Rollers à 4 roues' }, STICK = { aucun: 'Rien', etoile: 'Étoile', eclair: 'Éclair', coeur: 'Cœur', flamme: 'Flamme' }, WHEELC = ['#ffffff', '#ffc93f', '#ff5f7e', '#38d6c4', '#5b8cff', '#b07bff', '#23272f', '#8fe04a'], TRAILC = ['#ffffff', '#ffc93f', '#ff5f9e', '#38d6c4', '#5b8cff', '#b07bff', 'arc'];
const PETS = { deux: 'Les deux', lapinou: 'Lapinou', husky: 'Yassou', aucun: 'Aucun' };

const HY = 1.62; // centre de la tête
const headPt = v => { // visage : front rond, joues, menton fin
  const { x, y, z } = v, f = Math.max(0, z); let rx = .205, ry = .245, rz = .215;
  const low = Math.max(0, -y); rx *= 1 - .3 * low * low - .06 * low; const cheek = Math.exp(-((y + .22) ** 2) / .07) * f; rx += cheek * .016; rz += cheek * .008;
  let X = x * rx, Y = y * ry, Z = z * rz; if (z > 0) Z -= low * low * .028 * z; Z -= Math.exp(-(((Math.abs(x) - .4) ** 2) / .035 + ((y - .04) ** 2) / .03)) * .017 * f; // orbites
  Z += Math.exp(-((x * x) / .011 + ((y + .2) ** 2) / .012)) * .021 * f + Math.exp(-((x * x) / .006 + ((y + .06) ** 2) / .04)) * .008 * f; // nez
  Z += Math.exp(-((x * x) / .07 + ((y + .85) ** 2) / .02)) * .016 * f; v.set(X, Y, Z);
};
const CW = new T.Color(1, 1, 1), CT = new T.Color();
const HEADG = sculpt(headPt, 64, 48, v => { const f = v.z > 0 ? Math.exp(-(((Math.abs(v.x) - .56) ** 2) / .028 + ((v.y + .3) ** 2) / .02)) : 0; return CT.setRGB(1, 1 - .3 * f, 1 - .24 * f); });
const hairCap = (line, puff = 1.1, back = 0) => sculpt(v => { const { x, y, z } = v; headPt(v); const face = smooth(-.12, .12, z + .1 + back) * smooth(line + .1, line - .1, y + x * x * .5 - .04), k = lerp(puff, .86, face); v.multiplyScalar(k); v.z -= .008; v.y += .006 * (1 - face); if (y < -.55) { const q = smooth(-.55, -.9, y); v.multiplyScalar(1 - q * .25); } }, 48, 36);
const CAPG = hairCap(.5), CAPS = hairCap(.42, 1.07);

function eyes(S, G, W, look) {
  for (const s of [-1, 1]) {
    const x = s * .08, y = HY - .012, z = .1765, ry = s * .32;
    W.add(SPH, '#ffffff', x, y, z, .047, .056, .03, 0, ry);
    G.add(SPH, look.eye || '#6b3f1f', x + s * .003, y - .002, z + .0135, .0375, .0455, .0225, 0, ry).add(SPH, '#140c0a', x + s * .002, y - .001, z + .0205, .0225, .0295, .0185, 0, ry).add(SPH, '#c98a4f', x + s * .003, y - .027, z + .0195, .019, .011, .0145, .25, ry);
    W.add(SPL, '#ffffff', x + .013, y + .02, z + .035, .0105, .0125, .006).add(SPL, '#ffffff', x - .012, y - .018, z + .036, .005, .006, .004);
    G.add(tube([[x - s * .046, y + .012, z + .02, .002], [x - s * .03, y + .043, z + .0235, .005], [x, y + .057, z + .0205, .0072], [x + s * .032, y + .043, z + .009, .008], [x + s * .056, y + .022, z - .008, .0065], [x + s * .07, y + .03, z - .014, .001]], 1, 8), '#1a100d');
    G.add(tube([[x + s * .03, y + .046, z + .012, .0045], [x + s * .054, y + .058, z + .006, .001]], 1, 6), '#1a100d');
    G.add(tube([[x - s * .036, y + .087, z + .034, .005], [x + s * .002, y + .103, z + .027, .0085], [x + s * .056, y + .085, z + .002, .002]], .55, 8), look.hair === 'foulard' ? '#2d1b14' : look.hc);
  }
  G.add(tube([[-.046, HY - .117, .18, .002], [-.024, HY - .1305, .192, .0048], [0, HY - .135, .196, .0056], [.024, HY - .1305, .192, .0048], [.046, HY - .117, .18, .002]], .9, 8), '#8e3230');
}
function hairOf(L, H) {
  const c = L.hc, d = '#' + new T.Color(c).multiplyScalar(.8).getHexString(), y = HY, k = L.hair, lock = (p, f = .5, col = c) => H.add(tube(p, f, 9), col);
  if (k === 'foulard') {
    H.add(hairCap(.62, 1.13, -.02), c, 0, y, 0).add(loft([[y - .24, .15, .16, 0, .012], [y - .2, .172, .19, 0, -.002], [y - .13, .19, .2, 0, -.022]], 28), c).add(loft([[1.3, .2, .165, 0, -.01], [1.36, .17, .155, 0, 0], [1.42, .15, .15, 0, .005], [1.47, .14, .14, 0, -.01]], 28), c);
    H.add(tube([[-.13, 1.42, .1, .03], [-.03, 1.36, .165, .05], [.08, 1.3, .17, .045], [.13, 1.16, .17, .02]], .4, 10), d); return;
  }
  H.add(k === 'court' ? CAPS : CAPG, c, 0, y, 0);
  // frange coiffée sur le côté
  if (k !== 'boucles') { const n = k === 'court' ? 7 : 6; for (let i = 0; i < n; i++) { const t = i / (n - 1), X = lerp(.07, -.175, t); lock([[.075, y + .222, .075, .03], [lerp(.07, -.1, t), y + .2, .165 - t * .03, .036], [X, y + .135 - t * .035, .192 - t * t * .075, .026], [X - .025, y + .085 - t * .055, .186 - t * t * .1, .003]], .42, i % 2 ? d : c); } for (let i = 0; i < 3; i++) { const t = i / 2; lock([[.08, y + .222, .07, .028], [.13 + t * .02, y + .19, .125 - t * .03, .034], [.18 + t * .012, y + .1, .1 - t * .045, .024], [.196, y + .02 - t * .02, .075 - t * .05, .003]], .42, i % 2 ? d : c); } }
  for (const s of [-1, 1]) lock([[s * .185, y + .07, .075, .02], [s * .2, y - .03, .08, .019], [s * .188, y - (k === 'court' ? .07 : .14), .09, .003]], .5);
  if (k === 'longs') for (let i = 0; i < 13; i++) { const a = lerp(-1.75, 1.75, i / 12), X = Math.sin(a), Z = -Math.cos(a) * .9; lock([[X * .17, y + .13, Z * .17, .05], [X * .225, y - .06, Z * .2, .062], [X * .225, y - .27, Z * .2 - .025, .06], [X * .205, y - .44 - (i % 3) * .02, Z * .21 - .045, .045], [X * .185, y - .56 - (i % 2) * .035, Z * .2 - .03, .004]], .6, i % 2 ? d : c); }
  if (k === 'queue') { H.add(TOR, L.cc, 0, y + .15, -.215, .045, .045, .05, .6); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, X = Math.cos(a) * .03, Y = Math.sin(a) * .03; lock([[X * .5, y + .15 + Y * .5, -.2, .025], [X * 1.3, y + .17 + Y, -.3, .045], [X * 1.9, y + .02 + Y, -.37, .048], [X * 1.8, y - .2 + Y, -.36, .038], [X, y - .4 + Y * 1.5, -.31, .004]], .9, i % 2 ? d : c); } }
  if (k === 'couettes') for (const s of [-1, 1]) { H.add(TOR, L.cc, s * .205, y - .02, -.07, .038, .038, .045, 0, Math.PI / 2); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, X = Math.cos(a) * .025, Z = Math.sin(a) * .025; lock([[s * .2, y - .01, -.07, .022], [s * .27 + X, y - .03, -.065 + Z, .042], [s * .295 + X * 1.5, y - .17, -.045 + Z * 1.5, .044], [s * .275 + X, y - .33 - (i % 2) * .03, -.02 + Z, .004]], .95, i % 2 ? d : c); } }
  if (k === 'tresses') for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) { const t = i / 7, X = s * (.19 + Math.sin(t * 2.4) * .035), Y = y - .1 - t * .4, Z = -.02 + t * .1, r = .043 - t * .012; H.add(SPH, i % 2 ? d : c, X + (i % 2 ? .014 : -.014), Y, Z, r, r * .95, r * .85, 0, 0, i % 2 ? .6 : -.6); } H.add(TOR, L.cc, s * .215, y - .53, .085, .022, .022, .03, Math.PI / 2); H.add(CONE, c, s * .215, y - .575, .09, .026, .08, .026, Math.PI); }
  if (k === 'chignon') { H.add(sculpt(v => { const a = Math.atan2(v.z, v.x), r = 1 + .05 * Math.sin(a * 5 + v.y * 6); v.set(v.x * .098 * r, v.y * .085, v.z * .098 * r); }, 36, 20), c, 0, y + .275, -.055).add(TOR, L.cc, 0, y + .213, -.045, .066, .066, .05, Math.PI / 2 - .15); }
  if (k === 'boucles') for (let i = 0; i < 74; i++) { const v = 1 - (i + .5) / 74 * 1.62, u = i * 2.39996, q = Math.sqrt(1 - v * v), X = Math.cos(u) * q, Z = Math.sin(u) * q; if (Z > .25 && v < .42) continue; const r = .05 + (i * 7 % 5) * .005; H.add(TOR, i % 3 ? c : d, X * .235, y + .02 + v * .255, Z * .23 - .02, r * .72, r * .72, r * 1.35, u, v * 3, i).add(SPL, d, X * .21, y + .02 + v * .235, Z * .2 - .02, r); }
}
function hatOf(L, B, y = HY) {
  const h = L.hat, d = '#' + new T.Color(L.cc).multiplyScalar(.75).getHexString();
  if (h === 'bonnet') { const rib = (a) => 1 + .02 * Math.cos(a * 26); B.add(loft([[y + .1, .245, .25, 0, -.012, rib], [y + .125, .252, .257, 0, -.012, rib], [y + .185, .25, .255, 0, -.014, rib], [y + .2, .242, .247, 0, -.015, rib]], 78, 2), '#fff6ea').add(loft([[y + .19, .235, .24, 0, -.015, rib], [y + .27, .21, .215, 0, -.02, rib], [y + .335, .13, .135, 0, -.026, rib], [y + .36, .002, .002, 0, -.03]], 78, 4), L.cc); for (let i = 0; i < 40; i++) { const v = 1 - 2 * (i + .5) / 40, u = i * 2.4, q = Math.sqrt(1 - v * v); B.add(SPL, i % 2 ? '#fffaf2' : '#f1e6d8', Math.cos(u) * q * .055, y + .4 + v * .055, -.03 + Math.sin(u) * q * .055, .024); } }
  if (h === 'casque') { B.add(sculpt(v => { const f = v.z > 0 ? smooth(.3, .1, v.y) : smooth(-.2, -.5, v.y); v.set(v.x * .255, Math.max(v.y, -.16 + (v.z > 0 ? .42 * v.z : 0)) * .285, v.z * .275 - .01); }, 40, 26), L.cc, 0, y + .06, 0); for (const X of [-.11, 0, .11]) B.add(tube([[X * .9, y + .2, .22, .006], [X, y + .325 - Math.abs(X) * .3, .09, .017], [X, y + .325 - Math.abs(X) * .3, -.09, .017], [X * .9, y + .2, -.24, .006]], .5, 8), '#1d232c'); for (const s of [-1, 1]) B.add(tube([[s * .235, y + .03, .03, .008], [s * .2, y - .13, .055, .008], [0, y - .262, .075, .008]], .5, 6), '#1d232c'); }
  if (h === 'cache') { B.add(tube([[-.235, y, -.01, .013], [-.2, y + .2, -.01, .013], [0, y + .29, -.01, .013], [.2, y + .2, -.01, .013], [.235, y, -.01, .013]], .6, 8), '#f6f3ee'); for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * .07; B.add(SPL, i % 2 ? L.cc : d, s * (.262 - r * .25), y - .01 + Math.cos(a) * r, -.01 + Math.sin(a) * r, .028); } }
  if (h === 'chat') for (const s of [-1, 1]) B.add(loft([[y + .2, .062, .035, s * .12, -.01], [y + .27, .043, .026, s * .135, -.012], [y + .345, .002, .002, s * .155, -.014]], 16), L.cc).add(loft([[y + .212, .04, .02, s * .121, .01], [y + .27, .026, .014, s * .134, .007], [y + .322, .001, .001, s * .148, .002]], 12), '#ffd0dc');
  if (h === 'couronne') B.p.crown = 1;
}
/* Un patin : chaussure, lacets, autocollant, et lame ou roues */
const BOOTG = loft([[-.47, .052, .118, 0, .042], [-.462, .064, .134, 0, .043], [-.42, .067, .137, 0, .042], [-.385, .064, .125, 0, .035], [-.35, .06, .1, 0, .018], [-.3, .058, .076, 0, -.002], [-.22, .062, .069, 0, -.008], [-.14, .069, .072, 0, -.012], [-.1, .071, .073, 0, -.013]], 32, 4);
function skate(L, ice, side) {
  const g = new T.Group(), dk = '#23272f', A = new Kit(), M = new Kit(), wheel = L.wc;
  A.add(BOOTG, L.bc).add(loft([[-.125, .073, .076, 0, -.013], [-.105, .083, .086, 0, -.013], [-.08, .08, .083, 0, -.013], [-.07, .066, .069, 0, -.013]], 26, 3), L.cuff || '#fff6ea').add(loft([[-.492, .06, .13, 0, .042], [-.485, .068, .14, 0, .042], [-.462, .068, .14, 0, .042], [-.455, .06, .13, 0, .042]], 28, 2), dk);
  A.add(tube([[0, -.4, .152, .014], [0, -.35, .108, .022], [0, -.25, .068, .023], [0, -.13, .062, .022]], .5, 8), '#fffaf2');
  for (let i = 0; i < 6; i++) { const t = i / 5, Y = -.375 + t * .23, z = lerp(.134, .07, Math.pow(t, .55)), w = .034; A.add(tube([[-w, Y, z - .012, .0055], [0, Y + .012, z + .012, .0065], [w, Y, z - .012, .0055]], 1, 6), L.lc); } for (const s of [-1, 1]) A.add(tube([[0, -.128, .068, .005], [s * .03, -.112, .088, .006], [s * .04, -.14, .092, .006], [0, -.13, .07, .005]], 1, 6), L.lc);
  const shape = { etoile: starPts(.034), eclair: [[.006, .042], [-.024, -.006], [-.003, -.004], [-.01, -.042], [.026, .01], [.004, .008]], coeur: Array.from({ length: 24 }, (_, i) => { const t = i / 24 * TAU; return [16 * Math.sin(t) ** 3 * .0021, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * .0021]; }), flamme: [[-.045, -.02], [.03, -.024], [.044, -.004], [.02, .002], [.03, .022], [.002, .01], [-.004, .034], [-.018, .008], [-.036, .018]] }[L.stick];
  if (shape) for (const s of [-1, 1]) A.add(flatShape(shape, .006, .002), L.wc === L.bc ? '#ffc93f' : L.wc, s * .0615, -.24, -.005, s, 1, 1, 0, s * Math.PI / 2);
  if (ice) { M.add(flatShape([[-.12, 0], [.17, 0], [.196, .02], [.2, .045], [.17, .035], [-.11, .035], [-.135, .02]], .008, .002), '#e6eef4', -.004, -.578, .04, 1, 1, 1, 0, -Math.PI / 2); for (const z of [-.045, .115]) M.add(loft([[-.552, .011, .035, 0, z], [-.52, .015, .028, 0, z], [-.488, .03, .045, 0, z]], 14, 2), '#cfdbe4'); }
  else if (L.boot === 'quad') { M.add(BOX, '#c9d3dc', 0, -.505, .045, .07, .022, .2); for (const z of [-.045, .135]) { M.add(CYL, '#aeb9c4', 0, -.535, z, .011, .17, .011, 0, 0, Math.PI / 2); for (const s of [-1, 1]) A.add(new T.TorusGeometry(.03, .021, 10, 22), wheel, s * .072, -.54, z, 1, 1, 1.35, 0, Math.PI / 2).add(CYL, dk, s * .09, -.54, z, .014, .035, .014, 0, 0, Math.PI / 2); } A.add(CYL, wheel, 0, -.525, .2, .026, .035, .026, .9); }
  else { M.add(flatShape([[-.135, 0], [-.1, -.045], [.165, -.045], [.2, 0]], .05, .003), '#c9d3dc', .025, -.49, .042, 1, 1, 1, 0, -Math.PI / 2); for (const z of [-.075, .003, .081, .159]) A.add(new T.TorusGeometry(.026, .0155, 10, 22), wheel, 0, -.54, z, 1, 1, 1, 0, Math.PI / 2).add(CYL, dk, 0, -.54, z, .014, .046, .014, 0, 0, Math.PI / 2); }
  g.add(A.mesh(GLOSS), M.mesh(METAL)); if (L.led && !ice) { const G = new Kit(); const zs = L.boot === 'quad' ? [-.045, .135] : [-.075, .003, .081, .159], X = L.boot === 'quad' ? .101 : .024; for (const z of zs) for (const s of [-1, 1]) G.add(new T.TorusGeometry(.021, .005, 6, 18), wheel === '#23272f' ? '#7fe8ff' : wheel, s * X, -.54, z, 1, 1, 1, 0, Math.PI / 2); g.add(G.mesh(GLOW, false, false)); } return g;
}
class Perso {
  constructor(look, ice) { this.g = new T.Group(); this.rig = new T.Group(); this.g.add(this.rig); scene.add(this.g); this.ph = rnd(0, 6); this.ice = !!ice; this.k = 0; this.set(look); }
  set(L) {
    free(this.rig); this.rig.clear(); this.L = L; const dk = '#' + new T.Color(L.cc).multiplyScalar(.72).getHexString(), pant = L.pc, robe = L.cloth === 'robe', white = '#fff6ea';
    const S = new Kit(), G = new Kit(), W = new Kit(), H = new Kit(), B = new Kit(), X = new Kit();
    this.up = new T.Group(); this.rig.add(this.up); this.up.position.y = .88; const at = m => { m.position.y = -.88; this.up.add(m); return m; }; this.head = new T.Group(); this.head.position.y = 1.4 - .88; this.up.add(this.head); const hd = m => { m.position.y = -1.4; this.head.add(m); };
    // tête
    S.add(HEADG, L.skin, 0, HY, 0); for (const s of [-1, 1]) if (!/foulard|longs|boucles/.test(L.hair)) S.add(SPH, L.skin, s * .198, HY - .01, -.012, .02, .045, .034, 0, s * .4, s * -.12); eyes(S, G, W, L);
    hairOf(L, H); hatOf(L, B); hd(S.mesh(SKINM)); hd(G.mesh(GLOSS, false)); hd(W.mesh(GLOSS, false)); hd(H.mesh(L.hair === 'foulard' ? CLOTHM : HAIRM)); if (B.p.length) hd(B.mesh(L.hat === 'casque' ? GLOSS : CLOTHM));
    if (L.hat === 'couronne') { const C = new Kit(); C.add(new T.CylinderGeometry(.13, .12, .05, 28, 1, true), '#ffc93f', 0, HY + .265, -.02).add(new T.CylinderGeometry(.122, .112, .05, 28, 1, true), '#e0a020', 0, HY + .265, -.02); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; C.add(CONE, '#ffc93f', Math.cos(a) * .127, HY + .32, -.02 + Math.sin(a) * .127, .03, .075, .012, 0, -a + Math.PI / 2).add(SPL, i % 2 ? '#ff5f7e' : '#5b8cff', Math.cos(a) * .13, HY + .362, -.02 + Math.sin(a) * .13, .014); } hd(C.mesh(METAL)); }
    // buste
    const N = new Kit().add(loft([[1.28, .075, .07, 0, -.01], [1.36, .056, .056, 0, -.008], [1.44, .058, .06, 0, 0]], 20), L.skin); at(N.mesh(SKINM));
    if (L.cloth === 'doudoune') {
      const r = []; for (let i = 0; i <= 5; i++) { const y = .84 + i * .092, w = [.188, .187, .19, .2, .2, .172][i], z = [.148, .15, .152, .15, .138, .12][i]; r.push([y, w * .93, z * .93, 0, -.004], [y + .046, w * 1.07, z * 1.1, 0, -.004]); } r.push([1.385, .1, .092, 0, -.008]); X.add(loft(r, 36, 4), L.cc).add(loft([[.8, .172, .135], [.815, .186, .15], [.845, .188, .152], [.86, .17, .134]], 32, 2), dk);
      X.add(loft([[1.345, .118, .112, 0, -.006], [1.37, .128, .122, 0, -.004], [1.43, .124, .12, 0, 0], [1.455, .112, .108, 0, 0], [1.44, .096, .094, 0, 0]], 30, 3), dk); X.add(tube([[0, .84, .164, .007], [0, 1.02, .172, .007], [0, 1.2, .16, .007], [0, 1.34, .118, .007], [0, 1.43, .122, .007]], .6, 6), white); for (const s of [-1, 1]) X.add(tube([[s * .07, .96, .163, .006], [s * .12, 1.03, .138, .006]], .6, 6), dk);
    } else if (L.cloth === 'sweat') {
      X.add(loft([[.8, .168, .132], [.815, .178, .142], [.85, .176, .14], [.88, .19, .156], [.98, .186, .154], [1.1, .188, .148], [1.22, .192, .138], [1.3, .165, .12], [1.36, .1, .092, 0, -.008]], 34, 4), L.cc); X.add(loft([[1.31, .15, .13, 0, -.035], [1.35, .158, .145, 0, -.045], [1.41, .135, .13, 0, -.055], [1.42, .1, .1, 0, -.03]], 28, 4), dk); X.add(tube([[-.095, .9, .137, .008], [-.06, .99, .152, .008], [.06, .99, .152, .008], [.095, .9, .137, .008]], .6, 6), dk); for (const s of [-1, 1]) X.add(tube([[s * .035, 1.33, .1, .006], [s * .04, 1.25, .137, .006], [s * .038, 1.17, .15, .007]], 1, 6), white); X.add(flatShape(starPts(.045), .004, .002), white, 0, 1.09, .147);
    } else if (robe) {
      X.add(loft([[.84, .145, .118], [.92, .13, .104], [1.0, .134, .108], [1.12, .16, .128], [1.22, .172, .12], [1.3, .14, .1], [1.355, .08, .078, 0, -.008]], 34, 4), L.cc); const pl = (a, t) => 1 + .075 * Math.cos(a * 11); X.add(loft([[.915, .133, .107], [.88, .17, .145], [.82, .235, .212, 0, 0, pl], [.765, .285, .265, 0, 0, pl], [.76, .28, .26, 0, 0, pl], [.8, .22, .2, 0, 0, pl], [.87, .13, .11]], 88, 4), L.cc); X.add(loft([[.768, .292, .272, 0, 0, pl], [.758, .296, .276, 0, 0, pl], [.752, .288, .268, 0, 0, pl]], 88, 2), white); X.add(loft([[.9, .139, .113], [.915, .145, .12], [.945, .141, .115], [.955, .134, .108]], 30, 2), white); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * .075; X.add(new T.OctahedronGeometry(.0085), i % 2 ? white : '#ffe9a8', Math.cos(a) * r, 1.16 + Math.sin(a) * r * .8, .128 - r * r * 2.6); }
    } else {
      X.add(loft([[.785, .15, .12], [.79, .157, .127], [.83, .154, .124], [.9, .146, .118], [1.0, .148, .118], [1.12, .168, .13], [1.22, .176, .124], [1.3, .145, .104], [1.36, .082, .08, 0, -.008], [1.4, .072, .072, 0, -.006]], 34, 4), L.cc); for (const s of [-1, 1]) X.add(tube([[s * .155, .84, .03, .012], [s * .152, 1.0, .035, .012], [s * .17, 1.15, .04, .012], [s * .135, 1.29, .045, .01]], .5, 8), white); X.add(new T.CircleGeometry(.062, 28), white, 0, 1.12, .1335, 1, 1, 1, -.05); X.add(flatShape(starPts(.038), .003, .001), dk, 0, 1.12, .1335, 1, 1, 1, -.05);
    }
    X.add(loft([[.72, .06, .08], [.75, .125, .115], [.8, .144, .115], [.86, .136, .106]], 28, 3), robe ? L.cc : pant); at(X.mesh(L.cloth === 'course' ? GLOSS : CLOTHM));
    // bras articulés
    const puff = L.cloth === 'doudoune', tight = robe || L.cloth === 'course';
    this.arm = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .176, 1.27 - .88, 0); this.up.add(g); const a = new Kit(), r = [[.068, .004, .004, -s * .03], [.06, .034, .04, -s * .022]]; if (puff) { for (let i = 0; i < 3; i++) r.push([.03 - i * .09, .062 - i * .002, .064], [-.015 - i * .09, .076 - i * .003, .078 - i * .003]); r.push([-.25, .055, .056]); } else r.push([.022, .058, .064], [-.06, tight ? .05 : .062, tight ? .053 : .064], [-.15, tight ? .043 : .056, tight ? .045 : .058], [-.25, tight ? .039 : .052, tight ? .04 : .053]); a.add(loft(r, 20, 4), L.cc); const m = a.mesh(L.cloth === 'course' ? GLOSS : CLOTHM); g.add(m);
      const e = new T.Group(); e.position.y = -.235; g.add(e); const f = new Kit(), q = puff ? [[.05, .004, .004], [.03, .05, .052], [-.01, .068, .07], [-.05, .054, .055], [-.095, .062, .064], [-.14, .05, .05], [-.175, .054, .054], [-.2, .042, .042]]   : [[.055, .004, .004], [.035, tight ? .036 : .046, tight ? .037 : .047], [-.02, tight ? .04 : .053, tight ? .041 : .054], [-.12, tight ? .033 : .047, tight ? .034 : .048], [-.185, tight ? .028 : .05, tight ? .029 : .05], [-.2, tight ? .025 : .04, tight ? .026 : .04]]; f.add(loft(q, 18, 4), L.cc).add(loft([[-.185, .034, .034], [-.195, .041, .041], [-.215, .041, .041], [-.225, .034, .034]], 18, 2), white);
      f.add(sculpt(v => v.set(v.x * .03, v.y * .055 - .012 * Math.max(0, -v.y), v.z * .04), 18, 14), L.gc, 0, -.265, .002).add(tube([[0, -.24, .025, .014], [0, -.262, .045, .015], [0, -.285, .05, .011], [0, -.295, .05, .003]], 1, 8), L.gc); e.add(f.mesh()); g.el = e; return g; });
    // jambes articulées et patins
    this.leg = [-1, 1].map(s => { const g = new T.Group(); g.position.set(s * .082, .8, 0); this.rig.add(g); const loose = L.cloth === 'sweat', c = pant, a = new Kit().add(loft([[.03, .062, .078], [-.03, .083, .092], [-.14, loose ? .08 : .072, loose ? .086 : .08], [-.26, loose ? .068 : .055, loose ? .072 : .06], [-.33, .05, .054]], 22, 4), c); g.add(a.mesh()); const kn = new T.Group(); kn.position.y = -.3; g.add(kn); const b = new Kit().add(loft([[.04, .047, .05], [-.02, loose ? .066 : .055, loose ? .068 : .058], [-.08, .052, .056, 0, -.006], [-.2, .036, .038, 0, -.006]], 20, 4), c); kn.add(b.mesh()); kn.position.y = -.27; kn.blade = skate(L, true, s); kn.wheel = skate(L, false, s); for (const m of [kn.blade, kn.wheel]) { m.position.y = .045; kn.add(m); } g.kn = kn; return g; });
    this.rig.position.y = 0; this.skate(this.ice); this.cup = null;
  }
  skate(ice) { this.ice = !!ice; for (const l of this.leg) { l.kn.blade.visible = this.ice; l.kn.wheel.visible = !this.ice; } }
  /* o : v vitesse, max, air, turbo, turn (-1..1), idle, wave, cheer, tuck */
  anim(dt, o) {
    const v = clamp((o.v || 0) / (o.max || 10), 0, 1.3), k = this.k += ((o.v > .6 ? Math.min(1, .35 + v) : 0) - this.k) * Math.min(1, dt * 7), push = o.glide ? .25 : 1; this.ph += dt * (o.v > .6 ? 3.6 + v * 4.6 : 0); const t = performance.now() / 1000 + this.ph, s = Math.sin(this.ph), c = Math.cos(this.ph), [l, r] = this.leg, [a, b] = this.arm, e = Math.min(1, dt * 14);
    const P = { hip: .1 * (1 - k) * 0 + .62 * k, crouch: .3 * k, torso: .06 + .62 * k, ly: 0, lx: [0, 0], lz: [0, 0], kn: [.06, .06], ax: [0, 0], az: [.16, -.16], el: [-.25, -.25], tz: 0 };
    if (o.air) Object.assign(P, { torso: .1, lx: [-.75, .35], kn: [1.3, .9], lz: [-.08, .08], ax: [-.3, -.3], az: [o.spin ? .5 : 1.75, o.spin ? -.5 : -1.75], el: o.spin ? [-1.9, -1.9] : [-.2, -.2] });
    else if (k > .03) { const A = Math.max(0, s), D = Math.max(0, -s), f = push * k; P.lx = [-.62 * k + A * .75 * f, -.62 * k + D * .75 * f]; P.kn = [1.02 * k - A * .72 * f + D * .2 * f, 1.02 * k - D * .72 * f + A * .2 * f]; P.lz = [-A * .52 * f, D * .52 * f]; P.tz = s * .09 * f; P.ax = [lerp(0, s * .95, f) - .1 * k, lerp(0, -s * .95, f) - .1 * k]; P.az = [.2 + .22 * k, -.2 - .22 * k]; P.el = [-.3 - .7 * k, -.3 - .7 * k]; if (o.tuck) { P.torso = 1.02; P.ax = [.2, .2]; P.az = [.28, -.28]; P.el = [-.35, -.35]; P.lx = [-.85, -.85]; P.kn = [1.35, 1.35]; P.lz = [-.05, .05]; } }
    else { P.torso = .015 * Math.sin(t * 1.8); P.az = [.17 + .02 * Math.sin(t * 1.8), -.17 - .02 * Math.sin(t * 1.8)]; if (o.wave) { P.az[1] = -2.55; P.el[1] = 0; P.ez = Math.sin(t * 7) * .38; } if (o.cheer) { P.az = [2.65 + Math.sin(t * 9) * .15, -2.65 - Math.sin(t * 9) * .15]; P.el = [-.15, -.15]; P.hop = Math.abs(Math.sin(t * 5)) * .16; } }
    const q = (o3, ax, v3) => { o3.rotation[ax] += (v3 - o3.rotation[ax]) * e; };
    [l, r].forEach((L3, i) => { q(L3, 'x', P.lx[i]); q(L3, 'z', P.lz[i]); q(L3.kn, 'x', P.kn[i]); }); [a, b].forEach((A3, i) => { q(A3, 'x', P.ax[i]); q(A3, 'z', -P.az[i]); q(A3.el, 'x', P.el[i]); }); this.arm[1].el.rotation.z = P.ez || 0;
    q(this.up, 'x', P.torso); q(this.up, 'z', P.tz); q(this.head, 'x', (P.hd != null ? P.hd : -P.torso * .82)); q(this.head, 'y', (o.turn || 0) * .35);
    if (this.cup) this.sip(this.drink || 0);
    const low = i => .3 * 0 + .27 * Math.cos(this.leg[i].rotation.x) + .47 * Math.cos(this.leg[i].rotation.x + this.leg[i].kn.rotation.x) * 1; const y = Math.max(low(0) * Math.cos(l.rotation.z), low(1) * Math.cos(r.rotation.z)); this.up.position.y = .88; this.rig.position.y = o.air ? 0 : y - .8 + (P.hop || 0) + .055; this.rig.rotation.z += (-(o.turn || 0) * .42 * k - this.rig.rotation.z) * Math.min(1, dt * 7);
  }
  /* Le bras va chercher la bouche : la main suit vraiment le gobelet */
  sip(u) {
    const C = this.cup, w = smooth(0, .7, u), tilt = smooth(.55, 1, u); C.position.set(lerp(.1, .005, w), lerp(1.13, HY - .165, w) - .88, lerp(.3, .272, w)); C.rotation.set(-tilt * 1.05, 0, 0); this.up.rotation.x = .02; this.head.rotation.x = -tilt * .2; this.head.rotation.y = 0;
    const A = this.arm[1], S3 = A.position, h = V3(.05, -.01, -.005).add(C.position), d = h.clone().sub(S3), L1 = .235, L2 = .265, D = clamp(d.length(), .08, L1 + L2 - .005); d.normalize(); const a = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), pole = V3(.75, -1, -.25), n = pole.sub(d.clone().multiplyScalar(pole.dot(d))).normalize(), u1 = d.clone().multiplyScalar(Math.cos(a)).add(n.multiplyScalar(Math.sin(a))), el = S3.clone().addScaledVector(u1, L1), u2 = h.sub(el).normalize(), dn = V3(0, -1, 0); A.quaternion.setFromUnitVectors(dn, u1); A.el.quaternion.setFromUnitVectors(dn, u2.applyQuaternion(A.quaternion.clone().invert())); }
  hold(cup) { if (this.cup) this.cup.parent.remove(this.cup); this.cup = cup; if (cup) this.up.add(cup); else { this.arm[1].rotation.set(0, 0, 0); this.arm[1].el.rotation.set(0, 0, 0); this.drink = 0; } }
  dispose() { scene.remove(this.g); free(this.g); }
}

/* Lapinou, le doudou : fourrure beige épaisse, grandes oreilles tombantes doublées de tissu lisse, nez beige foncé */
function lapinou() {
  const g = new T.Group(), c = '#c9ab84', li = '#dcc4a2', F = new Kit(), N = new Kit(), E = new Kit();
  F.add(loft([[.03, .004, .004, 0, .02], [.05, .13, .12, 0, .02], [.11, .215, .2, 0, .02], [.22, .245, .23, 0, .025], [.35, .215, .205, 0, .015], [.47, .15, .15, 0, 0], [.55, .1, .1, 0, 0]], 32, 4), c);
  F.add(sculpt(v => { const f = Math.max(0, v.z), k = 1 + .12 * Math.exp(-((v.y + .35) ** 2) / .16); v.set(v.x * .252 * k, v.y * .228, v.z * .222 + f * f * .03 * Math.exp(-((v.y + .3) ** 2) / .14)); }, 40, 28), c, 0, .745, .03);
  for (const s of [-1, 1]) {
    F.add(sculpt(v => v.set(v.x * .05, v.y * .042, v.z * .035), 18, 12), li, s * .036, .667, .268);
    F.add(tube([[s * .1, .49, .03, .02], [s * .15, .465, .04, .062], [s * .235, .37, .1, .072], [s * .285, .26, .155, .072], [s * .29, .2, .17, .045], [s * .29, .175, .172, .004]], .95, 16), c);
    F.add(sculpt(v => v.set(v.x * .092, v.y * .085, v.z * .15), 22, 16), c, s * .155, .1, .235, 1, 1, 1, -.15, s * .28).add(SPH, li, s * .19, .115, .355, .06, .055, .03, -.15, s * .28);
    const ear = (r, dz, w = 0) => tube([[s * .1, .93, -.01 + dz * .3, .02 * r], [s * .19, .955, 0 + dz * .7, .055 * r], [s * (.285 + w), .85, .015 + dz, .082 * r], [s * (.335 + w), .66, .03 + dz, .1 * r], [s * (.345 + w), .47, .05 + dz, .1 * r], [s * (.335 + w), .36, .06 + dz, .066 * r], [s * (.33 + w), .325, .063 + dz, .006 * r]], .32, 18, 7);
    F.add(ear(1, 0), c); N.add(ear(.74, .048), '#cf9c80');
    E.add(SPH, '#2d170d', s * .102, .775, .254, .036, .039, .026, 0, s * .35).add(SPH, '#6f4020', s * .102, .763, .262, .025, .02, .02, 0, s * .35).add(SPH, '#1a0c07', s * .101, .777, .264, .021, .024, .0195, 0, s * .35).add(SPL, '#ffffff', s * .1 + .012, .792, .281, .0098).add(SPL, '#ffffff', s * .1 - .011, .764, .28, .0045);
  }
  F.add(SPH, li, 0, .2, -.24, .085);
  E.add(sculpt(v => v.set(v.x * .036 * (1 + .45 * v.y), v.y * .024, v.z * .02), 18, 12), '#8a5f3c', 0, .715, .33).add(tube([[0, .696, .336, .004], [0, .672, .338, .004]], 1, 6), '#74502f').add(tube([[-.036, .665, .322, .002], [-.016, .655, .336, .004], [0, .667, .339, .004], [.016, .655, .336, .004], [.036, .665, .322, .002]], 1, 6), '#74502f');
  g.add(furry(F, .04, 2.5, 10, .5), N.mesh(CLOTHM), E.mesh(GLOSS, false)); return g;
}
/* Yassou, le husky : masque blanc, yeux bleus, queue en panache */
function husky() {
  const g = new T.Group(), k = '#4a5563', w = '#fbfaf7', ck = lin(k), cw = lin(w), mix = t => CT.copy(ck).lerp(cw, clamp(t, 0, 1)), F = new Kit(), E = new Kit();
  F.add(sculpt(v => { const q = 1 - .12 * v.z; v.set(v.x * .185 * q, v.y * .178 + .015 * v.z, v.z * .36); }, 40, 28, v => mix(smooth(.02, -.22, v.y - .55 * Math.max(0, v.z - .55)))), '#fff', 0, .44, -.04);
  F.add(sculpt(v => v.set(v.x * .15, v.y * .22, v.z * .14), 28, 22, v => mix(smooth(-.1, .3, v.z - .12))), '#fff', 0, .6, .225, 1, 1, 1, .38);
  F.add(sculpt(v => { const f = Math.max(0, v.z), ch = Math.exp(-((v.y + .25) ** 2) / .14); v.set(v.x * (.202 + .026 * ch), v.y * .178, v.z * .175 + f * .012 * ch); }, 56, 40, v => { const X = Math.abs(v.x), m = v.z < -.1 ? 0 : smooth(.05, -.12, v.y - .12 * smooth(.25, .6, X) - .1 * (1 - smooth(0, .3, X))), b = Math.exp(-(((X - .36) ** 2) / .016 + ((v.y - .46) ** 2) / .012)) * 1.3; return mix(Math.max(m * smooth(-.1, .1, v.z), v.z > 0 ? b : 0)); }), '#fff', 0, .86, .34);
  F.add(sculpt(v => v.set(v.x * .088, v.y * .066, v.z * .095), 26, 18), w, 0, .805, .505);
  for (const s of [-1, 1]) {
    F.add(loft([[.955, .07, .045, s * .1, .315], [1.02, .058, .036, s * .118, .31], [1.1, .03, .02, s * .133, .303], [1.14, .003, .003, s * .138, .3]], 18, 4), k); E.add(loft([[.97, .042, .016, s * .101, .357], [1.02, .034, .014, s * .117, .347], [1.085, .012, .008, s * .13, .328]], 12, 3), '#eab4ae');
    E.add(SPH, '#14161c', s * .083, .885, .5, .039, .041, .024, -.05, s * .38).add(SPH, '#3aa7e6', s * .0825, .884, .509, .031, .034, .0205, -.05, s * .38).add(SPH, '#8fdcff', s * .0825, .87, .513, .02, .014, .0175, -.05, s * .38).add(SPH, '#0c0e13', s * .082, .886, .517, .0165, .02, .0165, 0, s * .38).add(SPL, '#ffffff', s * .081 + .011, .902, .533, .0095).add(SPL, '#ffffff', s * .081 - .011, .872, .533, .0045);
    for (const z of [-.24, .17]) { const back = z < 0; F.add(tube(back ? [[s * .06, .5, z, .02], [s * .1, .43, z, .1], [s * .13, .3, z + .02, .085], [s * .125, .17, z - .035, .055], [s * .123, .06, z, .052]] : [[s * .07, .47, z, .02], [s * .1, .4, z, .07], [s * .112, .25, z, .06], [s * .112, .06, z + .005, .054]], 1, 16), back ? k : w).add(SPH, w, s * .118, .05, z + .035, .066, .05, .085); }
  }
  F.add(tube([[0, .5, -.34, .03], [0, .62, -.43, .085], [0, .78, -.42, .11], [0, .87, -.3, .1], [0, .82, -.2, .06], [0, .79, -.17, .01]], 1, 18), k).add(tube([[0, .76, -.345, .055], [0, .8, -.26, .072], [0, .765, -.175, .05], [0, .74, -.15, .008]], 1, 14), w);
  E.add(sculpt(v => v.set(v.x * .036 * (1 + .25 * v.y), v.y * .027, v.z * .022), 18, 12), '#17171b', 0, .842, .604).add(SPL, '#ffffff', .008, .857, .618, .007, .004, .004).add(tube([[-.052, .795, .588, .002], [-.026, .781, .607, .0045], [0, .797, .614, .0045], [.026, .781, .607, .0045], [.052, .795, .588, .002]], 1, 7), '#2a2024').add(tube([[0, .825, .617, .004], [0, .797, .616, .004]], 1, 6), '#2a2024').add(sculpt(v => v.set(v.x * .021, v.y * .03, v.z * .009), 14, 10), '#f27a86', 0, .765, .606, 1, 1, 1, -.12);
  const C = new Kit().add(tube(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * TAU; return [Math.sin(a) * .175, .665 - Math.cos(a) * .045, .27 + Math.cos(a) * .165, .022]; }), .8, 10), '#e8455a').add(CYL, '#ffc93f', 0, .585, .455, .034, .012, .034, Math.PI / 2 - .3);
  g.add(furry(F, .024, 2.8, 7, .3), E.mesh(GLOSS, false), C.mesh(CLOTHM)); return g;
}
/* Gobelet écossais rouge plein de thé */
const cupTex = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#d2332c'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { g.fillStyle = '#1b151866'; g.fillRect(x, 0, 22, h); g.fillStyle = '#ffcb3d'; g.fillRect(x + 42, 0, 4, h); } for (let y = 12; y < h; y += 52) { g.fillStyle = '#1b151866'; g.fillRect(0, y, w, 20); g.fillStyle = '#ffcb3d'; g.fillRect(0, y + 34, w, 4); } }), CUPM = new T.MeshStandardMaterial({ map: cupTex, roughness: .5, side: T.DoubleSide, envMap: ENV, envMapIntensity: .6 });
const cup = (tea = '#c98a2b', k = 1) => { const G = new T.Group(), side = new T.Mesh(new T.CylinderGeometry(.052, .037, .12, 26, 1, true), CUPM); side.castShadow = true; G.add(side, new Kit().add(CYL, '#fff6ea', 0, -.058, 0, .037, .004, .037).add(new T.TorusGeometry(.052, .0045, 8, 26), '#ffffff', 0, .06, 0, 1, 1, 1, Math.PI / 2).mesh(GLOSS)); const t = new Kit().add(new T.CircleGeometry(.05, 24), tea, 0, 0, 0, 1, 1, 1, -Math.PI / 2).mesh(GLOSS, false); G.add(t); G.level = v => { t.position.y = lerp(-.052, .042, v); t.scale.setScalar(lerp(.72, .97, v)); t.visible = v > .02; }; G.level(1); G.scale.setScalar(k); return G; };
