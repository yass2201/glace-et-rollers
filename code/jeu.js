'use strict';
/* Le jeu : menu, courses, balade, thé, personnages */
const TEAS = [{ n: 'Menthe', c: '#8fae3a' }, { n: 'Citron', c: '#e0a52f' }, { n: 'Fruits rouges', c: '#c23a4a' }, { n: 'Miel', c: '#b8741f' }, { n: 'Pêche', c: '#e88a4f' }];
const LAPS = 3, VMAX = 32, NOMS = { roller: 'Bord de mer', glace: 'Rivière gelée' };
let mode = 'boot', nP = 1, race = null, clock = 0, edit = 0, tab = 'perso', here = '', yaw = 0, party = 0;
const show = (id, on = true) => { $(id).hidden = !on; }, land = () => innerWidth > innerHeight;
const fmt = t => { const m = t / 60 | 0, s = t - m * 60; return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1).replace('.', ',')}`; };

/* ---------- Traînée de couleur et étincelles ---------- */
const TRM = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false });
class Trail {
  constructor() { const n = this.n = 34, g = this.g = new T.BufferGeometry(); this.P = new Float32Array(n * 6); this.C = new Float32Array(n * 8); g.setAttribute('position', new T.BufferAttribute(this.P, 3)); g.setAttribute('color', new T.BufferAttribute(this.C, 4)); const I = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I); this.m = new T.Mesh(g, TRM); this.m.frustumCulled = false; scene.add(this.m); this.h = []; this.t = 0; }
  add(o, col, on, dt) {
    if ((this.t -= dt) < 0) { this.t = .026; const c = col === 'arc' ? new T.Color().setHSL(clock * .55 % 1, .85, .6) : lin(col), a = o.rotation.y; this.h.unshift({ x: o.position.x, y: o.position.y + .06, z: o.position.z, ux: Math.cos(a) * .2, uz: -Math.sin(a) * .2, c, on }); if (this.h.length > this.n) this.h.pop(); }
    if (!this.h.length) return; const H = this.h, L = H.length; for (let i = 0; i < this.n; i++) { const q = H[Math.min(i, L - 1)], f = i < L && q.on ? (1 - i / this.n) * .8 : 0, w = 1 - i / this.n * .6; this.P.set([q.x + q.ux * w, q.y, q.z + q.uz * w, q.x - q.ux * w, q.y, q.z - q.uz * w], i * 6); this.C.set([q.c.r, q.c.g, q.c.b, f, q.c.r, q.c.g, q.c.b, f], i * 8); }
    this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; this.m.visible = true;
  }
  clear() { this.h.length = 0; this.m.visible = false; }
  free() { scene.remove(this.m); this.g.dispose(); }
}
const NS = 420, SPk = Array.from({ length: NS }, () => ({ t: 0 })), SG = new T.BufferGeometry(), SPO = new Float32Array(NS * 3), SCO = new Float32Array(NS * 4); let sN = 0;
SG.setAttribute('position', new T.BufferAttribute(SPO, 3)); SG.setAttribute('color', new T.BufferAttribute(SCO, 4));
const spk = new T.Points(SG, new T.PointsMaterial({ size: .2, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, map: canvasTex(32, 32, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, TAU); g.fill(); }) })); spk.frustumCulled = false; scene.add(spk);
function spark(x, y, z, n, cols, sp = 3, up = 3, life = .7, gv = 9) { for (let i = 0; i < n; i++) { const q = SPk[sN = (sN + 1) % NS], a = rnd(0, TAU), v = rnd(.2, 1) * sp; Object.assign(q, { x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(.3, 1) * up, t: life * rnd(.6, 1.2), l: life, gv, c: lin(pick(cols)) }); } }
function sparks(dt) { for (let i = 0; i < NS; i++) { const q = SPk[i]; if (q.t > 0) { q.t -= dt; q.vy -= q.gv * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; SPO.set([q.x, q.y, q.z], i * 3); SCO.set([q.c.r, q.c.g, q.c.b, clamp(q.t / q.l * 2, 0, 1)], i * 4); } else SCO[i * 4 + 3] = 0; } SG.attributes.position.needsUpdate = SG.attributes.color.needsUpdate = true; }
const FETE = ['#ff5f7e', '#ffc93f', '#38d6c4', '#5b8cff', '#ffffff', '#b07bff'];

/* ---------- Joueurs et compagnons ---------- */
const P = [0, 1].map(i => ({ i, h: new Perso(S.looks[i], true), trail: new Trail(), x: i ? 1.4 : 0, y: 0, z: 3, vx: 0, vz: 0, vy: 0, face: 0, spin: 0, air: false, jx: 0, jz: 0, s: 0, d: 0, v: 0, vd: 0, turbo: 1, boost: 0, lvl: 0, teaI: 0 }));
const PET = { lapinou: null, husky: null }, pets = [];
function setPets() { for (const q of pets) scene.remove(q.m); pets.length = 0; const k = S.looks[0].pet; for (const n of ['lapinou', 'husky']) if (k === n || k === 'deux') { PET[n] = PET[n] || (n === 'husky' ? husky() : lapinou()); const m = PET[n]; m.scale.setScalar(.92); scene.add(m); pets.push({ m, n, x: P[0].x - 1, z: P[0].z + 1, y: 0, a: 0, ph: 0, sp: 0 }); } }
function petTick(dt, vis) {
  pets.forEach((q, i) => {
    q.m.visible = vis; if (!vis) return; const p = P[0]; let tx, tz, face = null;
    if (mode === 'balade') { const b = p.face + Math.PI + (i ? -.55 : .55); tx = p.x + Math.sin(b) * 1.8; tz = p.z + Math.cos(b) * 1.8; }
    else { const s = i || pets.length === 1 ? 1 : -1; tx = p.x + s * 1.05; tz = p.z + (mode === 'the' ? -.05 : .15); face = p.h.g.rotation.y - s * .16; }
    const dx = tx - q.x, dz = tz - q.z, d = Math.hypot(dx, dz); if (d > 16 || face !== null) { q.x = tx; q.z = tz; q.sp = 0; } else { const w = d > .35 ? Math.min(d * 3.2, 15) : 0; q.sp += (w - q.sp) * Math.min(1, dt * 8); if (d > .02) { q.x += dx / d * Math.min(d, q.sp * dt); q.z += dz / d * Math.min(d, q.sp * dt); } }
    const want = face !== null ? face : q.sp > .4 ? Math.atan2(dx, dz) : q.a; let a = want - q.a; a = Math.atan2(Math.sin(a), Math.cos(a)); q.a += a * Math.min(1, dt * 9); const mv = clamp(q.sp / 5, 0, 1); q.ph += dt * (q.n === 'husky' ? 13 : 9); const hop = Math.abs(Math.sin(q.ph)) * mv * (q.n === 'husky' ? .13 : .38), br = Math.sin(clock * 2.2 + i) * .012;
    q.m.position.set(q.x, ground(q.x, q.z) + hop, q.z); q.m.rotation.set(q.n === 'husky' ? Math.sin(q.ph) * .09 * mv : -hop * .5, q.a, Math.sin(clock * 1.7 + i * 2) * .03 * (1 - mv)); q.m.scale.set(.92 - br * .5, .92 + br + hop * .1, .92 - br * .5);
  });
}

/* ---------- Lieux ---------- */
const SK = { village: skyTex('#4fb4dc', '#a9def0', '#ffe6d3'), roller: skyTex('#2f9fe0', '#9fdcf2', '#ffe9c4'), glace: skyTex('#3f7fc4', '#9fd0ee', '#fbe3ea') };
function place(id) { if (here === id) return; here = id; village.visible = id === 'village'; for (const k in TR) TR[k].g.visible = k === id; scene.background = SK[id]; scene.fog = id === 'village' ? new T.Fog(lin('#dff0f5'), 60, 190) : new T.Fog(lin(id === 'glace' ? '#d6e8f5' : '#e9eed8'), 110, 420); }
const SH = sun.shadow.camera; function sunAt(x, y, z, r) { sun.target.position.set(x, y, z); sun.position.set(x - 26, y + 46, z + 30); if (SH.right !== r) { SH.left = SH.bottom = -r; SH.right = SH.top = r; SH.near = 5; SH.far = 130; SH.updateProjectionMatrix(); } }

/* ---------- Affichage par joueur ---------- */
const H = [0, 1].map(i => { const e = $('h' + i); e.innerHTML = `<div class="inf"></div><div class="msg" aria-live="polite"></div><button class="go use" hidden></button><button class="act tb">Turbo<i><b></b><b></b><b></b></i></button><button class="act jp">Saute</button>`; const q = s => e.querySelector(s); return { e, inf: q('.inf'), msg: q('.msg'), use: q('.use'), tb: q('.tb'), jp: q('.jp'), cups: [...e.querySelectorAll('b')], txt: '', last: '' }; });
function say(t, i, big) { for (const k of i == null ? [0, 1] : [i]) { const m = H[k].msg; m.textContent = t; m.classList.toggle('big', !!big); m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); } }
const views = () => { const W = innerWidth, Hh = innerHeight; if (nP === 1 || mode === 'menu' || mode === 'look' || mode === 'the' || mode === 'fini') return [[0, 0, W, Hh]]; return land() ? [[0, 0, W / 2, Hh], [W / 2, 0, W / 2, Hh]] : [[0, 0, W, Hh / 2], [0, Hh / 2, W, Hh / 2]]; };
function layout() {
  const play = mode === 'race' || mode === 'balade' || mode === 'fini', V = views(); document.body.classList.toggle('two', nP === 2 && play);
  H.forEach((h, i) => { const v = V[i]; h.e.hidden = !play || !v; if (v) Object.assign(h.e.style, { left: v[0] + 'px', top: v[1] + 'px', width: v[2] + 'px', height: v[3] + 'px' }); h.tb.hidden = h.jp.hidden = mode === 'fini'; h.tb.hidden = mode !== 'race'; h.inf.hidden = mode === 'fini'; if (mode !== 'balade') h.use.hidden = true; });
  const c = $('cut'); c.hidden = !(V.length > 1 && play); Object.assign(c.style, land() ? { left: innerWidth / 2 - 3 + 'px', top: 0, width: '6px', height: '100%' } : { top: innerHeight / 2 - 3 + 'px', left: 0, height: '6px', width: '100%' }); show('map', mode === 'race'); show('title', mode === 'menu' && !lobby); show('look', mode === 'look'); show('tea', mode === 'the'); show('bP', play && mode !== 'fini'); R.setSize(innerWidth, innerHeight, false);
}
addEventListener('resize', layout);
function box(html, btns = [], cls = 'dim') { const b = $('box'); b.className = cls; b.innerHTML = `<section role="dialog">${html}</section>`; const s = b.firstChild; const w = btns.length > 3 ? document.createElement('div') : s; if (w !== s) { w.className = 'two2'; s.append(w); } for (const [t, f, go] of btns) { const e = document.createElement('button'); e.textContent = t; e.className = go ? 'go' : ''; if (!go) e.style.background = 'var(--ice)'; e.onclick = () => { audio(); jingle([79], 0, .1); f(); }; w.append(e); } b.hidden = false; return s; }
function closeBox() { $('box').hidden = true; $('box').innerHTML = ''; lobby = false; paused = false; if (mode === 'menu') layout(); }
let paused = false;

/* ---------- Course ---------- */
const O = {};
function poseRace(h, p, t) { t.at(p.s, p.d, O); h.g.position.set(O.x, O.y + p.y, O.z); h.g.rotation.set(p.air ? 0 : -Math.atan(O.sl), O.a + (p.air ? p.spin : -(p.vd || 0) * .022), p.stun > 0 ? Math.sin(p.stun * 20) * .3 : -O.b, 'YXZ'); }
const GHM = new T.MeshBasicMaterial({ color: lin('#8fe6ff'), transparent: true, opacity: .3, depthWrite: false }); let ghost = null;
function startRace(id, o = {}) {
  audio(); calm = false; if (!o.net && netOn()) netLeave(); if (o.net) nP = 1; const t = track(id); place(id); for (const it of t.items) { it.m.visible = true; it.off = 0; it.m.position.y = it.y0 = it.y0 == null ? it.m.position.y : it.y0; }
  race = { id, t, time: 0, cd: 3.9, wait: !!o.net, net: !!o.net, rec: [], rt: 0, best: S.best[id] || null, order: [], shown: false, bestLap: 1e9 }; const n = o.net ? o.n : nP, sl = o.net ? o.slot : 0, gap = Math.min(3, (t.D.W - 3) / Math.max(1, n - 1));
  P.forEach((p, i) => { const on = i < nP, k = o.net ? sl : i; Object.assign(p, { s: -5 - (k % 2) * 1.2 * (n > 2), d: n > 1 ? (k - (n - 1) / 2) * gap : 0, y: 0, vy: 0, v: 0, vd: 0, air: false, spin: 0, boost: 0, stun: 0, turbo: p.warm ? 2 : 1, lap: 0, lapT: 0, fin: 0, turn: 0, tilt: 0, camS: 0, fov: 0 }); p.warm = false; p.h.hold(null); p.h.skate(t.D.ice); p.h.g.visible = on; p.trail.clear(); });
  if (ghost) { ghost.dispose(); ghost = null; } if (!o.net && nP === 1 && race.best && race.best.g) { ghost = new Perso(S.looks[0], t.D.ice); ghost.g.traverse(m => { if (m.isMesh) { m.material = GHM; m.castShadow = m.receiveShadow = false; } }); }
  mode = 'race'; pathMap(t); closeBox(); layout();
}
function stepRace(p, dt) {
  const t = race.t, D = t.D, ice = D.ice, W2 = D.W / 2 - .55, go = race.cd <= 0; t.at(p.s, p.d, O); const k = O.k;
  p.boost = Math.max(0, p.boost - dt); p.stun = Math.max(0, (p.stun || 0) - dt); const steer = go && !p.fin ? p.jx : clamp(-p.d * .2, -1, 1) * (p.fin ? 1 : 0); p.turn += (-steer - p.turn) * Math.min(1, dt * 9);
  let max = go ? VMAX : 0; if (p.boost > 0) max = 47; if (p.stun > 0) max = 9; if (p.jz > .8 && !p.boost) max *= .55; if (p.fin) max = Math.max(0, 16 - (race.time - p.fin) * 6);
  p.v += (max - p.v) * (1 - Math.exp(-dt * (p.v > max ? (p.fin ? 1.4 : 1.6) : p.boost > 0 ? 3.4 : 1.25)));
  const grip = (p.air ? .6 : ice ? 3.1 : 8.5), want = steer * (ice ? 15.5 : 13.5) * smooth(0, 14, p.v) - (Math.abs(steer) < .08 ? p.d * .35 : 0); p.vd += (want - p.vd) * (1 - Math.exp(-dt * grip)); if (!p.air) p.vd -= k * p.v * p.v * (ice ? .34 : .3) * dt; // force vers l'extérieur du virage
  p.d += p.vd * dt; if (Math.abs(p.d) > W2) { const s = Math.sign(p.d); if (p.vd * s > 5 && !p.air) { t.at(p.s, s * D.W / 2, O); spark(O.x, O.y + .5, O.z, 8, ice ? ['#fff', '#bfeeff'] : ['#ffd86b', '#fff'], 3, 3, .5); p.v *= .93; } p.d = s * W2; p.vd = -s * Math.min(2.5, Math.abs(p.vd) * .25); }
  p.s += p.v * dt / clamp(1 - k * p.d, .75, 1.3);
  // saut et figures
  if (p.air) { p.vy -= 23 * dt; p.y += p.vy * dt; p.spin += p.spinV * dt; if (p.y <= 0) { p.y = 0; p.air = false; const full = Math.round(p.spin / TAU); p.spin = 0; t.at(p.s, p.d, O); spark(O.x, O.y + .1, O.z, 10, ice ? ['#fff', '#cdf3ff'] : ['#ffe1b0', '#fff'], 2.6, 2, .5); if (full > 0) { p.boost = Math.max(p.boost, .55 * full); say(['', 'Vrille !', 'Double vrille !', 'Triple vrille !'][Math.min(3, full)], p.i); jingle([76, 81, 85 + full], .05); whoosh(); } } }
  const len = t.len; for (const it of t.items) {
    if (it.off > 0) continue; let ds = (p.s - it.s) % len; if (ds < -len / 2) ds += len; if (ds > len / 2) ds -= len; const dd = Math.abs(p.d - it.d); if (Math.abs(ds) > 4) continue;
    if (it.type === 'boost' && Math.abs(ds) < 3 && dd < 2.1 && p.y < .5 && !p.fin) { if (p.boost < .9) { whoosh(); p.v = Math.max(p.v, 36); } p.boost = Math.max(p.boost, 1.25); }
    else if (it.type === 'ramp' && ds > -3 && ds < 1 && dd < 2.2 && !p.air) { const h = clamp((ds + 3) / 4, 0, 1) * 1.15; p.y = h; if (ds > .35) { p.air = true; p.vy = 10.5; p.spin = 0; p.spinV = TAU / 1.02; p.y = h; whoosh(); } }
    else if (it.type === 'tea' && Math.abs(ds) < 1.4 && dd < 1.5 && p.y < 1.9) { it.off = 4; it.m.visible = false; if (p.turbo < 3) p.turbo++; jingle([72, 79, 84], .05); const g = it.m.position; spark(g.x, g.y + 1, g.z, 14, ['#ffc93f', '#fff', '#d2332c'], 3, 4, .6); }
    else if (it.type === 'obst' && Math.abs(ds) < 1.1 && dd < 1.05 && p.y < 1.1 && !p.fin) { it.off = 3.5; it.hit = 0; it.hx = p.vd; p.stun = .55; p.v *= .45; note(140, ac ? ac.currentTime : 0, .25, .25, 'triangle', sfx, .01, 60); const g = it.m.position; spark(g.x, g.y + 1, g.z, 20, ice ? ['#fff', '#e4f6ff'] : ['#ff6a2b', '#fff'], 4, 5, .8); }
  }
  if (!p.air && !race.t.items.some(it => { if (it.type !== 'ramp') return false; let ds = (p.s - it.s) % len; if (ds < -len / 2) ds += len; if (ds > len / 2) ds -= len; return ds > -3 && ds < 1 && Math.abs(p.d - it.d) < 2.2; })) p.y = Math.max(0, p.y - dt * 9);
  if (go && !p.fin) { const L = Math.floor(p.s / len); if (L > p.lap) { p.lap = L; const lt = race.time - p.lapT; p.lapT = race.time; race.bestLap = Math.min(race.bestLap, lt); if (L >= LAPS) { p.fin = race.time; race.order.push(p.i); finish(p); } else { say(L === LAPS - 1 ? 'Dernier tour !' : `Tour ${L + 1}`, p.i); jingle([72, 76, 79], .07); } } }
  poseRace(p.h, p, t); p.h.anim(dt, { v: p.v, max: VMAX, air: p.air, spin: p.spin, turn: p.turn, tuck: p.boost > 0 && !p.air, glide: ice ? false : false, cheer: p.fin && p.v < 2 });
  p.trail.add(p.h.g, p.h.L.trail, !p.air && p.v > 5, dt); if (!p.air && p.v > 12 && Math.random() < dt * (p.boost > 0 ? 60 : Math.abs(p.vd) > 5 ? 32 : 8)) { const g = p.h.g.position; spark(g.x, g.y + .1, g.z, 1, p.boost > 0 ? ['#ffc93f', '#ff8a3c', '#fff'] : ice ? ['#ffffff', '#cdf3ff'] : ['#ffe1b0', '#ffffff'], 1.6, 2.2, .5); }
}
function jump(p) { if (mode === 'balade') return hop(p); if (mode !== 'race' || race.cd > 0 || p.fin) return; if (!p.air) { p.air = true; p.vy = 8.2; p.spin = 0; p.spinV = 0; p.y = Math.max(p.y, .02); jingle([74, 81], .04, .1); } else if (p.spinV < TAU * 2.6) { p.spinV = p.spinV < 1 ? TAU / clamp((p.vy + Math.sqrt(Math.max(0, p.vy * p.vy + 46 * p.y))) / 23, .3, 1.2) : p.spinV + TAU / 1.05; jingle([83], 0, .1); } }
function turbo(p) { if (mode !== 'race' || race.cd > 0 || p.fin || p.turbo < 1 || p.boost > 1.4) return; p.turbo--; p.boost = 2.1; whoosh(); say('Turbo !', p.i); }
const rankOf = p => 1 + [...P.slice(0, nP), ...(race.net ? [...NET.o.values()].filter(o => o.race === NET.race && o.m === 'r') : [])].filter(q => q !== p && (q.fin ? !p.fin || q.fin < p.fin : !p.fin && q.s > p.s)).length;
const ORD = n => n === 1 ? '1er' : n + 'e';
function finish(p) {
  const g = p.h.g.position; for (let i = 0; i < 4; i++) spark(g.x + rnd(-2, 2), g.y + 2, g.z + rnd(-2, 2), 24, FETE, 6, 8, 1.6, 7); jingle([72, 76, 79, 84, 88, 91], .09, .18); const solo = nP === 1 && !race.net, b = race.best; p.rec = nP === 1 && (!b || p.fin < b.t); say(p.rec && b ? 'Nouveau record !' : solo ? 'Arrivée !' : `${ORD(rankOf(p))} !`, p.i);
  if (nP === 1) { if (p.rec) S.best[race.id] = { t: Math.round(p.fin * 100) / 100, lap: Math.round(race.bestLap * 100) / 100, g: race.rec }; S.stars += solo ? 3 : 5; save(); }
}
function result() {
  mode = 'fini'; race.shown = true; for (const it of race.t.items) if (it.type !== 'boost') it.m.visible = false; layout(); drawResult();
}
function drawResult() {
  const rows = P.slice(0, nP).map(p => ({ n: S.looks[p.i].name || (nP > 1 ? 'Joueur ' + (p.i + 1) : 'Toi'), t: p.fin, me: 1, s: p.s })); if (race.net) for (const o of NET.o.values()) if (o.race === NET.race) rows.push({ n: o.look.name || 'Ami', t: o.fin || 0, s: o.ts || 0 }); rows.sort((a, b) => (a.t || 1e6 - a.s) - (b.t || 1e6 - b.s)); const solo = rows.length === 1, sig = JSON.stringify(rows.map(r => [r.n, r.t])); if (race.sig === sig) return; race.sig = sig;
  const b = S.best[race.id], other = race.id === 'roller' ? 'glace' : 'roller', id = race.id, net = race.net && netOn();
  const s = box(`<h2></h2><ol></ol>`, net ? [['Encore une course !', () => netAsk(id), 1], ['Changer de jeu', showLobby]] : [['Encore !', () => startRace(id), 1], [other === 'glace' ? 'Aller sur la glace' : 'Aller au bord de mer', () => startRace(other)], ['Menu', () => goTitle()]], 'low'); s.querySelector('h2').textContent = solo ? (P[0].rec && race.best ? 'Nouveau record !' : 'Bravo !') : `${rows[0].n} gagne la course\u00a0!`;
  const li = (a, c, me) => { const e = document.createElement('li'), x = document.createElement('span'), y = document.createElement('span'); x.textContent = a; y.textContent = c; e.append(x, y); if (me) e.className = 'me'; s.querySelector('ol').append(e); };
  if (solo) { li('Ton temps', fmt(P[0].fin), 1); li('Ton meilleur tour', fmt(race.bestLap)); if (race.best && !P[0].rec) li('Ton record', fmt(b.t)); } else rows.forEach((r, i) => li(`${ORD(i + 1)}  ${r.n}`, r.t ? fmt(r.t) : 'en course', r.me && race.net));
}
/* petite carte */
let mapBg = null, mapQ = null; function pathMap(t) { const c = mapBg = document.createElement('canvas'); c.width = c.height = 208; const g = c.getContext('2d'), xs = t.P.map(p => p.x), zs = t.P.map(p => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), k = 172 / Math.max(x1 - x0, z1 - z0); mapQ = (x, z) => [104 - (x - (x0 + x1) / 2) * k, 104 - (z - (z0 + z1) / 2) * k]; g.lineJoin = 'round'; for (const [w, col] of [[22, '#12384a'], [13, '#ffffff']]) { g.beginPath(); t.P.forEach(p => g.lineTo(...mapQ(p.x, p.z))); g.closePath(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); } const [a, b] = mapQ(t.P[0].x, t.P[0].z); g.fillStyle = '#e8455a'; g.fillRect(a - 9, b - 3, 18, 6); }
const mapG = $('map').getContext('2d'), DOT = ['#ff3f5e', '#1597b8'];
function drawMap() { mapG.clearRect(0, 0, 208, 208); mapG.drawImage(mapBg, 0, 0); const dot = (s, c, r) => { race.t.at(s, 0, O); const [x, y] = mapQ(O.x, O.z); mapG.beginPath(); mapG.arc(x, y, r, 0, TAU); mapG.fillStyle = c; mapG.fill(); mapG.lineWidth = 4; mapG.strokeStyle = '#12384a'; mapG.stroke(); }; if (ghost && ghost.g.visible) dot(ghost.s, '#8fe6ff', 9); if (race.net) for (const o of NET.o.values()) if (o.race === NET.race) dot(o.s, o.look ? o.look.cc : '#fff', 11); for (let i = nP - 1; i >= 0; i--) dot(P[i].s, DOT[i], 13); }
let hudT = 0;
function raceTick(dt) {
  const r = race; if (r.wait) { P.slice(0, nP).forEach(p => stepRace(p, dt)); H[0].inf.innerHTML = 'On attend<br>les autres'; return; }
  if (r.cd > 0) { const a = Math.ceil(r.cd); r.cd -= dt; const b = Math.ceil(r.cd); if (r.cd <= 0) { say('Partez !', null); jingle([84, 91], .02, .2); } else if (b !== a || !r.first) { r.first = true; if (b <= 3) { say(String(b), null, true); jingle([72], 0, .2); } } } else { r.time += dt; for (const it of r.t.items) { if (it.type === 'tea') { it.m.rotation.y = clock * 2; it.m.position.y = it.y0 + Math.sin(clock * 3 + it.s) * .12; } if (it.off > 0) { it.off -= dt; if (it.type === 'obst') { it.hit += dt; it.m.visible = it.hit < .7; it.m.position.y = it.y0 + it.hit * 9 - it.hit * it.hit * 8; it.m.rotation.x += dt * 9; } if (it.off <= 0) { it.m.visible = true; it.m.position.y = it.y0; it.m.rotation.x = 0; } } } }
  r.t.bt.offset.y = -clock * 1.4 % 1; for (let i = 0; i < nP; i++) stepRace(P[i], dt);
  const p = P[0]; if (nP === 1 && !p.fin && r.cd <= 0 && (r.rt -= dt) <= 0) { r.rt += .125; r.rec.push(Math.round(p.s * 10) / 10, Math.round(p.d * 10) / 10, Math.round(p.y * 10) / 10); }
  if (ghost) { const g = r.best.g, f = r.time / .125, i = Math.min(f | 0, g.length / 3 - 1), j = Math.min(i + 1, g.length / 3 - 1), q = clamp(f - i, 0, 1), s = { s: lerp(g[i * 3], g[j * 3], q), d: lerp(g[i * 3 + 1], g[j * 3 + 1], q), y: lerp(g[i * 3 + 2], g[j * 3 + 2], q), spin: 0 }; ghost.s = s.s; ghost.g.visible = Math.abs(s.s - p.s) > 2.5 || Math.abs(s.d - p.d) > 1.6; poseRace(ghost, s, r.t); ghost.anim(dt, { v: r.cd > 0 ? 0 : 30, max: 31, air: s.y > .4 }); }
  if ((hudT -= dt) < 0) { hudT = .1; for (let i = 0; i < nP; i++) { const q = P[i], h = H[i], L = Math.min(LAPS, Math.max(1, q.lap + 1)), many = nP > 1 || (r.net && NET.o.size); h.inf.innerHTML = `<b>${many ? ORD(rankOf(q)) : fmt(q.fin || r.time)}</b>Tour ${L} sur ${LAPS}${many ? '<br>' + fmt(q.fin || r.time) : ''}`; h.cups.forEach((c, j) => c.classList.toggle('on', j < q.turbo)); h.tb.classList.toggle('no', q.turbo < 1); } drawMap(); }
  if (!r.shown && P.slice(0, nP).every(q => q.fin && r.time - q.fin > 2.6)) result();
}

/* ---------- Balade au village ---------- */
const STARS = []; let starM;
function startWalk() { audio(); calm = true; if (netOn()) nP = 1; race = null; place('village'); mode = 'balade'; P.forEach((p, i) => { Object.assign(p, { x: (netOn() ? rnd(-3, 3) : i * 2 - (nP - 1)), z: 3, y: 0, vx: 0, vz: 0, vy: 0, face: Math.PI, air: false, spin: 0, near: '' }); p.h.hold(null); p.h.g.visible = i < nP; p.trail.clear(); }); setPets(); closeBox(); layout(); H.slice(0, nP).forEach(h => { h.inf.innerHTML = `<b>${S.stars}</b>étoiles`; }); }
function hop(p) { if (!p.air) { p.air = true; p.vy = 8; p.spin = 0; p.spinV = 0; jingle([74, 81], .04, .1); } else if (p.spinV < TAU * 3) { p.spinV = p.spinV ? p.spinV + TAU / .75 : TAU / .72; jingle([83], 0, .1); } }
function stepWalk(p, dt) {
  const ice = sdf(ICE, p.x, p.z) < 0, rol = sdf(ROL, p.x, p.z) < 0, max = ice ? 13 : rol ? 14 : 8, jx = p.jx, jz = p.jz, j = Math.hypot(jx, jz), gr = p.air ? .5 : ice ? 1.5 : rol ? 2.6 : 6; if ((ice || rol) && p.h.ice !== ice) p.h.skate(ice);
  p.vx += (jx * max - p.vx) * (1 - Math.exp(-dt * gr * (j > .1 ? 1 : ice ? .45 : .7))); p.vz += (jz * max - p.vz) * (1 - Math.exp(-dt * gr * (j > .1 ? 1 : ice ? .45 : .7))); const x0 = p.x, z0 = p.z; let x = x0 + p.vx * dt, z = z0 + p.vz * dt; const v = Math.hypot(p.vx, p.vz);
  const bump = (nx, nz, f = 1.35) => { const q = p.vx * nx + p.vz * nz; if (q < 0) { p.vx -= nx * q * f; p.vz -= nz * q * f; } }, grad = k => { const e = .05, a = sdf(k, x + e, z) - sdf(k, x - e, z), b = sdf(k, x, z + e) - sdf(k, x, z - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
  for (const k of [ICE, ROL]) { const f = sdf(k, x, z), m = .62; if (Math.abs(f) < m && !(inGap(k, x, z) && Math.abs(x - k.x) > k.hx - 1.5)) { const s = sdf(k, x0, z0) < 0 ? -1 : 1, [a, b] = grad(k); x += a * (s * m - f); z += b * (s * m - f); bump(a * s, b * s); } }
  { const f = sdf(OUT, x, z); if (f > -.8) { const [a, b] = grad(OUT); x -= a * (f + .8); z -= b * (f + .8); bump(-a, -b); } }
  for (const s of SOLID) { const a = x - s.x, b = z - s.z, d = Math.hypot(a, b), m = s.r + .4; if (d < m) { x = s.x + a / d * m; z = s.z + b / d * m; bump(a / d, b / d); } }
  for (const w of WALLS) { const a = x - w.x, b = z - w.z, u = w.hx + .5 - Math.abs(a), t = w.hz + .5 - Math.abs(b); if (u > 0 && t > 0) { if (u < t) { x += Math.sign(a) * u; bump(Math.sign(a), 0); } else { z += Math.sign(b) * t; bump(0, Math.sign(b)); } } }
  p.x = x; p.z = z; const g1 = ground(x, z), up = (g1 - ground(x0, z0)) / Math.max(dt, .001);
  if (p.air) { p.vy -= 22 * dt; p.y += p.vy * dt; p.spin += (p.spinV || 0) * dt; if (p.y <= g1 && p.vy < 3) { p.y = g1; p.air = false; const n = Math.round(p.spin / TAU); p.spin = 0; if (n > 0) { say(['', 'Pirouette !', 'Double pirouette !', 'Triple pirouette !'][Math.min(3, n)], p.i); jingle([76, 81, 85], .05); } spark(x, g1 + .1, z, 8, ['#fff', '#dff6ff'], 2, 2, .5); } }
  else if (p.up > 2 && up < p.up - 1.8) { p.air = true; p.vy = Math.min(10, p.up * 1.3 + 3); p.spin = 0; p.spinV = 0; whoosh(); } else p.y = g1; p.up = up;
  if (v > .5) { let a = Math.atan2(p.vx, p.vz) - p.face; a = Math.atan2(Math.sin(a), Math.cos(a)); const q = a * Math.min(1, dt * 10); p.face += q; p.tr = lerp(p.tr || 0, clamp(q / Math.max(dt, .001) * .35, -1, 1), .15); } else p.tr = 0;
  p.h.g.position.set(x, p.y, z); p.h.g.rotation.set(0, p.face + (p.air ? p.spin : 0), 0); p.h.anim(dt, { v, max: 13, air: p.air, spin: p.spin, turn: p.tr }); p.v = v; p.trail.add(p.h.g, p.h.L.trail, !p.air && (ice || rol) && v > 3, dt); if (!p.air && ice && v > 6 && Math.random() < dt * 14) spark(x, .1, z, 1, ['#fff', '#cdf3ff'], 1.4, 2, .4);
  const near = Math.hypot(x - STAND.x, z - STAND.z) < 3 ? 'the' : Math.hypot(x - 7, z + 11.7) < 3 ? 'look' : ''; if (near !== p.near) { p.near = near; const u = H[p.i].use; u.hidden = !near; u.textContent = near === 'the' ? 'Boire un thé' : 'Changer de look'; }
  for (const s of STARS) if (s.on && Math.hypot(s.x - x, s.z - z) < 1.3 && Math.abs(s.y - p.y - .9) < 1.5) { s.on = false; s.t = 9; s.m.visible = false; S.stars++; save(); jingle([84, 91], .07); spark(s.x, s.y, s.z, 12, ['#ffc93f', '#fff'], 3, 3, .6); H.slice(0, nP).forEach(h => { h.inf.innerHTML = `<b>${S.stars}</b>étoiles`; }); }
}

/* ---------- Le thé : on appuie, le bras lève le gobelet, le niveau descend ---------- */
let back = 'menu', who = 0;
function openTea(from, i = 0) { audio(); calm = true; back = from; who = i; race = null; place('village'); P.forEach((p, k) => { const on = from === 'balade' ? k === i : k < nP; p.h.g.visible = on; p.vx = p.vz = 0; if (on) { p.x = STAND.x + (from !== 'balade' && nP === 2 ? (k ? .75 : -.75) : 0); p.z = STAND.z + 1.1; p.y = 0; p.face = 0; p.hold = false; } p.trail.clear(); }); mode = 'the'; setPets(); drinkers().forEach(p => pour(p, p.teaI)); teaUI(); closeBox(); layout(); }
const drinkers = () => P.filter(p => p.h.g.visible);
function pour(p, k) { p.teaI = k; p.h.hold(cup(TEAS[k].c)); p.lvl = 1; p.h.drink = 0; p.gl = 0; p.h.cup.level(1); }
function teaUI() { $('tt').textContent = S.teas ? `Thés bus : ${S.teas}. Un thé te donne un turbo de plus à la prochaine course.` : 'Choisis ton thé, puis garde le doigt sur le bouton rouge.'; const r = $('teas'); r.innerHTML = ''; TEAS.forEach((t, k) => { const b = document.createElement('button'); b.textContent = t.n; b.setAttribute('aria-pressed', drinkers()[0].teaI === k); b.onclick = () => { audio(); jingle([74, 78], .06, .1); drinkers().forEach(p => pour(p, k)); teaUI(); }; r.append(b); }); $('hold').textContent = drinkers()[0].lvl > .01 ? 'Appuie longtemps pour boire' : 'Un autre thé !'; }
function teaTick(dt) {
  for (const p of drinkers()) {
    const h = p.h, on = p.hold && p.lvl > 0; h.drink = clamp((h.drink || 0) + (on ? dt * 1.5 : -dt * 1.8), 0, 1);
    if (on && h.drink > .92) { p.lvl = Math.max(0, p.lvl - dt / 3.4); h.cup.level(p.lvl); if ((p.gl -= dt) <= 0) { p.gl = .55; gulp(); } if (p.lvl <= 0) { p.hold = false; p.warm = true; S.teas++; save(); ahh(); p.joy = 2.2; const g = h.g.position; spark(g.x, 1.9, g.z + .3, 26, ['#ff86b3', '#ffc93f', '#fff'], 2, 3, 1, 4); netOn(); teaUI(); $('tt').textContent = 'Ahh, ça fait du bien ! Ton turbo est prêt pour la prochaine course.'; } }
    if (p.joy > 0) p.joy -= dt; h.g.position.set(p.x, 0, p.z); h.g.rotation.set(0, lerp(h.g.rotation.y, 0, .2), 0); h.anim(dt, { v: 0 }); if (p.joy > 0) h.g.position.y = Math.abs(Math.sin(p.joy * 7)) * .12;
    if (p.lvl > .05 && h.drink < .5 && Math.random() < dt * 9) spark(p.x + .1 + rnd(-.03, .03), 1.28, p.z + .33, 1, ['#ffffff'], .05, .5, .9, -.1);
  }
}

/* ---------- Personnage et patins ---------- */
function openLook(i, from = 'menu') { audio(); calm = true; back = from; edit = i; yaw = 0; race = null; place('village'); mode = 'look'; P.forEach((p, k) => { p.h.hold(null); p.h.g.visible = k === i; p.trail.clear(); p.vx = p.vz = 0; }); const p = P[i]; Object.assign(p, { x: 7, y: 0, z: -10.2, face: 0 }); p.h.skate(tab !== 'patins' || p.h.ice); setPets(); drawOpts(); closeBox(); layout(); }
const TABS = { perso: 'Moi', habits: 'Habits', patins: 'Patins', amis: 'Compagnon' };
function drawOpts() {
  const L = S.looks[edit], o = $('opts'), n = $('tabs'), sc = o.scrollTop; n.innerHTML = ''; o.innerHTML = ''; for (const k in TABS) { if (k === 'amis' && edit) continue; const b = document.createElement('button'); b.textContent = TABS[k]; b.setAttribute('aria-pressed', tab === k); b.onclick = () => { tab = k; o.scrollTop = 0; jingle([76], 0, .1); drawOpts(); }; n.append(b); }
  const upd = () => { P[edit].h.set(L); save(); netLook(); drawOpts(); }, sec = t => { const d = document.createElement('div'), h = document.createElement('h3'), r = document.createElement('div'); h.textContent = t; r.className = 'row'; d.append(h, r); o.append(d); return r; };
  const sw = (t, k, list) => { const r = sec(t); list.forEach((c, i) => { const b = document.createElement('button'); b.className = 'sw'; b.style.background = c === 'arc' ? 'conic-gradient(#ff5f7e,#ffc93f,#8fe04a,#38d6c4,#5b8cff,#b07bff,#ff5f7e)' : c; b.setAttribute('aria-label', `${t} ${i + 1}`); b.setAttribute('aria-pressed', L[k] === c); b.onclick = () => { L[k] = c; jingle([79], 0, .1); upd(); }; r.append(b); }); };
  const ch = (t, k, m) => { const r = sec(t); for (const id in m) { const b = document.createElement('button'); b.textContent = m[id]; b.setAttribute('aria-pressed', L[k] === id); b.onclick = () => { L[k] = id; jingle([79], 0, .1); if (k === 'pet') { setPets(); save(); drawOpts(); } else { if (k === 'boot') P[edit].h.skate(false); upd(); } }; r.append(b); } };
  if (tab === 'perso') { const d = document.createElement('div'), i = document.createElement('input'), h = document.createElement('h3'); h.textContent = 'Ton prénom'; i.maxLength = 12; i.value = L.name; i.setAttribute('aria-label', 'Ton prénom'); i.autocomplete = 'off'; i.oninput = () => { L.name = word(i.value); save(); }; i.onchange = netLook; i.onkeydown = e => { if (e.key === 'Enter') i.blur(); }; d.append(h, i); o.append(d); sw('Peau', 'skin', SKINS); ch('Coiffure', 'hair', HAIRS); sw(L.hair === 'foulard' ? 'Couleur du foulard' : 'Couleur des cheveux', 'hc', HAIRC); }
  if (tab === 'habits') { ch('Tenue', 'cloth', CLOTHS); sw('Couleur de la tenue', 'cc', CLOTH); sw('Pantalon ou collant', 'pc', CLOTH); sw('Gants', 'gc', CLOTH); ch('Sur la tête', 'hat', HATS); }
  if (tab === 'patins') { const r = sec('Regarder'); for (const [t, ice] of [['Patins à glace', true], ['Rollers', false]]) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', P[edit].h.ice === ice); b.onclick = () => { P[edit].h.skate(ice); jingle([79], 0, .1); drawOpts(); }; r.append(b); } sw('Couleur des patins', 'bc', [...new Set(['#ffffff', ...CLOTH])]); sw('Lacets', 'lc', CLOTH); sw('Revers', 'cuff', CLOTH); if (!P[edit].h.ice) { ch('Forme des rollers', 'boot', BOOTS); sw('Roues', 'wc', WHEELC); const q = sec('Roues qui brillent'); for (const [t, v] of [['Oui', true], ['Non', false]]) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', L.led === v); b.onclick = () => { L.led = v; upd(); }; q.append(b); } } ch('Autocollant', 'stick', STICK); sw('Traînée derrière toi', 'trail', TRAILC); }
  if (tab === 'amis') ch('Qui vient avec toi ?', 'pet', PETS); o.scrollTop = sc; $('ok').textContent = nP === 2 && back === 'menu' && !edit ? 'Au joueur 2' : "C'est bon";
}
$('ok').onclick = () => { audio(); if (document.activeElement) document.activeElement.blur(); netLook(); jingle([72, 79, 84]); if (back === 'menu' && nP === 2 && !edit) return openLook(1); leave(); };
function leave() { if (back === 'balade') { const keep = P.map(p => [p.x, p.z]); const i = mode === 'look' ? edit : who; mode = 'balade'; P.forEach((p, k) => { p.h.g.visible = k < nP; p.h.hold(null); p.near = ''; if (k === i) { p.z = -8.6; p.face = 0; } }); layout(); } else goTitle(); }
$('tok').onclick = () => { audio(); leave(); };
const holdOn = e => { e.preventDefault(); audio(); const D = drinkers(); if (D[0].lvl <= .01) { D.forEach(p => pour(p, (p.teaI + 1) % TEAS.length)); jingle([74, 78], .06, .1); return teaUI(); } D.forEach(p => { p.hold = true; }); }, holdOff = () => P.forEach(p => { p.hold = false; });
$('hold').addEventListener('pointerdown', holdOn); for (const t of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) $('hold').addEventListener(t, holdOff); $('hold').addEventListener('keydown', e => { if (!e.repeat && (e.code === 'Space' || e.code === 'Enter')) holdOn(e); }); $('hold').addEventListener('keyup', holdOff);

/* ---------- Menu ---------- */
function goTitle(keep) { calm = true; race = null; if (ghost) { ghost.dispose(); ghost = null; } place('village'); mode = 'menu'; closeBox(); if (!keep && netOn()) return showLobby(); P.forEach((p, i) => { p.h.hold(null); p.h.g.visible = i < nP; Object.assign(p, { x: nP === 2 ? i * 1.5 - .75 : 0, y: 0, z: 4, face: 0, air: false, vx: 0, vz: 0 }); p.h.skate(i === 0); p.trail.clear(); }); setPets(); menuUI(); layout(); }
function menuUI() { for (const [k, id] of [['roller', 'bR'], ['glace', 'bG']]) $(id).textContent = NOMS[k] + (S.best[k] ? ` · record ${fmt(S.best[k].t)}` : ''); $('n1').setAttribute('aria-pressed', nP === 1); $('n2').setAttribute('aria-pressed', nP === 2); }
const heavy = f => () => { audio(); if (mode !== 'menu') return; const b = $('boot'); $('load').textContent = 'La piste se prépare…'; b.hidden = false; setTimeout(() => { f(); b.hidden = true; }, 40); };
$('mR').onclick = heavy(() => startRace('roller')); $('mG').onclick = heavy(() => startRace('glace')); $('mL').onclick = () => openLook(0); $('mT').onclick = () => openTea('menu'); $('mB').onclick = startWalk; $('mN').onclick = () => { audio(); openNet(); };
for (const n of [1, 2]) $('n' + n).onclick = () => { audio(); jingle([76, 79], .05, .1); nP = n; goTitle(); };
const sndUI = () => { $('bM').classList.toggle('off', !S.music); $('bS').classList.toggle('off', !S.sound); vols(); }; $('bM').onclick = () => { S.music = !S.music; audio(); sndUI(); save(); }; $('bS').onclick = () => { S.sound = !S.sound; audio(); sndUI(); save(); };
$('bP').onclick = () => { audio(); if (mode === 'fini') return; const net = netOn(); box('<h2>Pause</h2>', [['Continuer', closeBox, 1], ...(mode === 'race' && !net ? [['Recommencer', () => startRace(race.id)]] : []), [net ? 'Retour à la partie' : 'Menu', () => goTitle()]]); paused = !net; };

/* ---------- Commandes ---------- */
const joy = [null, null], side = e => nP === 1 ? 0 : land() ? +(e.clientX > innerWidth / 2) : +(e.clientY > innerHeight / 2); let drag = null;
$('c').addEventListener('pointerdown', e => { audio(); if (mode === 'look' || mode === 'menu') { drag = { x: e.clientX, y: yaw }; return; } if ((mode !== 'race' && mode !== 'balade') || paused) return; const i = side(e); if (joy[i]) return; joy[i] = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { $('c').setPointerCapture(e.pointerId); } catch (_) {} const j = $('j' + i); j.hidden = false; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.firstChild.style.transform = ''; });
$('c').addEventListener('pointermove', e => { if (drag) yaw = drag.y + (e.clientX - drag.x) * .012; for (const i of [0, 1]) if (joy[i] && joy[i].id === e.pointerId) { let x = e.clientX - joy[i].x, y = e.clientY - joy[i].y; const d = Math.hypot(x, y), m = 48; if (d > m) { x *= m / d; y *= m / d; } P[i].jx = x / m; P[i].jz = y / m; $('j' + i).firstChild.style.transform = `translate(${x}px,${y}px)`; } });
const upJ = e => { drag = null; for (const i of [0, 1]) if (joy[i] && joy[i].id === e.pointerId) { joy[i] = null; P[i].jx = P[i].jz = 0; $('j' + i).hidden = true; } }; for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('c').addEventListener(t, upJ);
H.forEach((h, i) => { for (const [b, f] of [[h.jp, jump], [h.tb, turbo]]) { b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (!paused) f(P[i]); }); b.addEventListener('click', e => { if (e.detail === 0) f(P[i]); }); } h.use.onclick = () => { if (P[i].near === 'the') openTea('balade', i); else if (P[i].near === 'look') openLook(i, 'balade'); }; });
document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
const keys = {}, KM = [['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'], ['KeyA', 'KeyD', 'KeyW', 'KeyS']], keyMove = () => { for (const i of [0, 1]) { if (joy[i]) continue; let x = 0, z = 0; KM.forEach((m, j) => { if (nP === 2 && j === i) return; x += !!keys[m[1]] - !!keys[m[0]]; z += !!keys[m[3]] - !!keys[m[2]]; }); const d = Math.hypot(x, z) || 1; P[i].jx = x / d; P[i].jz = z / d; } };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || (mode !== 'race' && mode !== 'balade') || paused) return; if (/^Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = 1; keyMove(); const o = P[nP - 1]; if (e.code === 'Space') jump(P[0]); if (e.code === 'ShiftLeft' || e.code === 'KeyE') turbo(P[0]); if (e.code === 'Enter' && e.target.tagName !== 'BUTTON') jump(o); if (e.code === 'ShiftRight') turbo(o); });
addEventListener('keyup', e => { keys[e.code] = 0; if (/^(Arrow|Key[WASD])/.test(e.code)) keyMove(); }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; keyMove(); });

/* ---------- Caméras ---------- */
const WIND = cams.map(c => { const g = new T.BufferGeometry(), p = []; for (let i = 0; i < 46; i++) { const a = rnd(0, TAU), r = rnd(2.4, 5), z = rnd(-16, -4), l = rnd(1.2, 3); p.push(Math.cos(a) * r, Math.sin(a) * r, z, Math.cos(a) * r, Math.sin(a) * r, z - l); } g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false })); m.frustumCulled = false; c.add(m); scene.add(c); return m; });
const vA = V3(0, 0, 0), vB = V3(0, 0, 0);
function raceCam(p, c, asp, dt) { const t = race.t, tall = asp < .85, B = 6.7 + (tall ? 1 : 0); p.camS += ((p.boost > 0 ? 1 : 0) - p.camS) * Math.min(1, dt * 4); const intro = Math.max(0, race.cd - 2.6) / 1.3; const a = t.at(p.s - B - p.camS * .8, p.d * .82, {}), b = t.at(p.s + 10, p.d * .55, {}); c.position.set(a.x, a.y + 3.05 + p.y * .45 + intro * 5, a.z); vB.set(b.x, b.y + 1.1 + p.y * .4, b.z); c.lookAt(vB); c.rotateZ(-p.turn * -.035); c.fov = (tall ? 74 : 62) + p.camS * 14; WIND[p.i].material.opacity = clamp((p.v - 34) / 26, 0, .5); WIND[p.i].position.z = (clock * 40) % 7; }
function frame(c, x, y, z, h, w, panel, dirY = 0, up = .12) { // cadre le sujet dans la partie libre de l'écran
  const W = innerWidth, Hh = innerHeight, r = panel && !panel.hidden ? panel.getBoundingClientRect() : null; let X0 = 0, X1 = W, Y0 = 0, Y1 = Hh; if (r && r.width) { if (land()) { if (r.left > W * .4) X1 = r.left; else X0 = r.right; } else { Y1 = r.top; if (panel.id === 'menu') Y0 = $('title').firstChild.getBoundingClientRect().bottom; } }
  c.fov = 30; const tn = Math.tan(c.fov * Math.PI / 360) * 2, d = Math.max(h / tn * Hh / Math.max(60, (Y1 - Y0) * .92), w / tn * Hh / Math.max(60, (X1 - X0) * .92)); c.position.set(x + Math.sin(dirY) * d, y + d * up, z + Math.cos(dirY) * d); c.lookAt(x, y, z); c.aspect = W / Hh; c.setViewOffset(W, Hh, W / 2 - (X0 + X1) / 2, Hh / 2 - (Y0 + Y1) / 2, W, Hh);
}
/* ---------- Boucle ---------- */
function update(dt) {
  clock += dt; const V = views();
  if (mode === 'race') { if (!paused) raceTick(dt); } else if (mode === 'fini') { race.time += dt; P.slice(0, nP).forEach(p => stepRace(p, dt)); if (race.net) drawResult(); if (Math.random() < dt * 3) { const g = P[0].h.g.position; spark(g.x + rnd(-3, 3), g.y + 4, g.z + rnd(-3, 3), 14, FETE, 3, 2, 1.8, 4); } }
  else if (mode === 'balade' && !paused) { for (let i = 0; i < nP; i++) stepWalk(P[i], dt); for (const s of STARS) { if (!s.on && (s.t -= dt) < 0) { s.on = true; s.m.visible = true; } s.m.rotation.y = clock * 2 + s.x; } }
  else if (mode === 'the') teaTick(dt); else if (mode === 'menu' || mode === 'look') for (const p of P) if (p.h.g.visible) { p.h.g.position.set(p.x, 0, p.z); p.h.g.rotation.set(0, yaw, 0); p.h.anim(dt, { v: 0, wave: mode === 'menu' && clock % 7 < 2.2 }); }
  petTick(dt, here === 'village' && !(mode === 'look' && (edit || tab === 'patins'))); sparks(dt); netTick(dt); if (noiseG) { let s = 0; if (!paused && (mode === 'race' || mode === 'balade')) for (let i = 0; i < nP; i++) if (!P[i].air) s = Math.max(s, P[i].v); noiseG.gain.setTargetAtTime(Math.min(.09, s * .0022), ac.currentTime, .1); noiseF.frequency.setTargetAtTime(500 + s * 22, ac.currentTime, .15); }
  R.setScissorTest(true);
  V.forEach((v, i) => {
    const c = cams[i], p = P[i], asp = v[2] / v[3]; c.clearViewOffset(); c.aspect = asp; WIND.forEach((w, k) => { w.visible = k === i && mode === 'race'; });
    if (mode === 'race') { raceCam(p, c, asp, dt); sunAt(p.h.g.position.x, p.h.g.position.y, p.h.g.position.z, 26); }
    else if (mode === 'fini') { const w = P.slice(0, nP).sort((a, b) => a.fin - b.fin)[0], g = w.h.g.position; frame(c, g.x, g.y + 1.05, g.z, 2.6, 2.4, $('box').firstChild, w.h.g.rotation.y + Math.sin(clock * .4) * .6, .1); sunAt(g.x, g.y, g.z, 16); }
    else if (mode === 'balade') { const k = asp < .85 ? 1.25 : 1; vA.set(p.x + p.vx * .12, p.y * .5 + 1.1, p.z + p.vz * .12); p.cx = lerp(p.cx == null ? vA.x : p.cx, vA.x, Math.min(1, dt * 6)); p.cz = lerp(p.cz == null ? vA.z : p.cz, vA.z, Math.min(1, dt * 6)); c.position.set(p.cx, 5.4 * k, p.cz + 9.6 * k); c.fov = 46; c.lookAt(p.cx, 1.2, p.cz - .6); sunAt(p.cx, 0, p.cz - 4, 24); }
    else if (mode === 'the') { frame(c, STAND.x, 1.32, STAND.z + 1.1, 1.75, nP === 2 && back === 'menu' ? 3.2 : pets.length ? 2.7 : 1.5, $('tea'), .12, .06); sunAt(STAND.x, 0, STAND.z, 12); }
    else if (mode === 'look') { const f = tab === 'patins'; frame(c, p.x, f ? .27 : 1.05, p.z, f ? .8 : 2.35, f ? .95 : tab === 'amis' ? 3.1 : 1.5, $('look'), f ? -.5 : 0, f ? .22 : .08); sunAt(p.x, 0, p.z, 10); }
    else { frame(c, 0, 1.0, 4, 2.5, nP === 2 ? 4 : 3.2, $('menu'), 0, .1); sunAt(0, 0, 2, 14); }
    c.updateProjectionMatrix(); c.updateMatrixWorld(); const y = innerHeight - v[1] - v[3]; R.setViewport(v[0], y, v[2], v[3]); R.setScissor(v[0], y, v[2], v[3]); R.render(scene, c);
  });
}
/* Qualité adaptée à l'appareil */
let last = 0, slow = 0, seen = 0; function loop(t) { requestAnimationFrame(loop); const d = Math.min(.05, (t - last) / 1000 || .016), raw = t - last; last = t; if (document.hidden) return; if (!self.TEST) { seen++; slow += raw > 27 && raw < 300 ? 1 : 0; if (seen > 90) { if (slow > 45) { if (ratio > 1) { ratio = Math.max(1, ratio - .4); R.setPixelRatio(ratio); R.setSize(innerWidth, innerHeight, false); } else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } else R.shadowMap.enabled && (sun.castShadow = false); } seen = slow = 0; } } update(d); }

buildVillage(); { const g = flatShape(starPts(.42), .12, .05), m = new T.MeshStandardMaterial({ color: lin('#ffc93f'), roughness: .3, metalness: .3, envMap: ENV }); for (const k of [ICE, ROL]) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, x = k.x + Math.cos(a) * (k.hx - 4), z = k.z + Math.sin(a) * (k.hz - 3.6), s = { x, z, y: 1.1, on: true, t: 0, m: new T.Mesh(g, m) }; STARS.push(s); } for (const r of RAMPS) STARS.push({ x: r.x, z: r.z, y: 3.3, on: true, t: 0, m: new T.Mesh(g, m) }); for (const s of STARS) { s.m.position.set(s.x, s.y, s.z); s.m.castShadow = true; village.add(s.m); } }
sndUI(); goTitle(); show('tools'); show('boot', false); if (document.fonts && document.fonts.load) document.fonts.load('700 40px Fredoka').catch(() => {});
{ const m = /^#(\d{5})$/.exec(location.hash); if (m && NET.here) openNet(m[1]); }
if (!self.TEST) requestAnimationFrame(loop);
