'use strict';
/* Chacun sur son appareil, sans compte : les appareils se parlent directement (WebRTC).
   La bibliothèque TRYS n'est là que sur le site gratuit. Tout ce qui arrive est vérifié. */
const NET = { room: null, code: '', o: new Map(), t: 0, start: null, here: !!self.TRYS };
const netOn = () => !!NET.room, r2 = v => Math.round(v * 100) / 100;
function netJoin(code) {
  netLeave(); NET.code = code; const room = TRYS.joinRoom({ appId: 'glace-et-rollers-yassou', password: 'patins-' + code, ...(self.RELAIS ? { relayConfig: { urls: self.RELAIS } } : {}) }, 'partie-' + code); NET.room = room;
  NET.look = room.makeAction('look'); NET.etat = room.makeAction('etat'); NET.ordre = room.makeAction('ordre');
  const ok = f => (d, c) => { if (NET.room === room && c && c.peerId) try { f(d, c.peerId); } catch (e) { console.warn(e); } };
  NET.look.onMessage(ok((d, id) => { const o = netPeer(id); if (!o) return; const L = cleanLook(d), s = JSON.stringify(L); if (o.sig === s) return; const first = !o.sig; o.sig = s; o.look = L; o.h.set(L); o.h.skate(o.ice); if (o.tag) { o.h.g.remove(o.tag); free(o.tag); } o.tag = label(L.name || 'Ami', 2.45); o.h.g.add(o.tag); if (first) { say(`${L.name || 'Un ami'} arrive !`); jingle([72, 79, 84]); } lobbyUI(); }));
  NET.etat.onMessage(ok((d, id) => { const o = netPeer(id); if (!o || !Array.isArray(d)) return; o.at = performance.now(); o.m = d[0] === 'r' || d[0] === 'b' ? d[0] : 'l';
    if (o.m === 'r') { o.race = typeof d[1] === 'string' ? d[1].slice(0, 12) : ''; o.ts = num(d[2], -60, 1e4); o.td = num(d[3], -9, 9); o.ty = num(d[4], 0, 20); o.v = num(d[5], 0, 80); o.air = !!d[6]; o.spin = num(d[7], -60, 60); o.boost = !!d[8]; o.fin = num(d[9], 0, 3600); o.turn = num(d[10], -1, 1); }
    if (o.m === 'b') { o.tx = num(d[1], -45, 45); o.ty = num(d[2], 0, 12); o.tz = num(d[3], -20, 20); o.vx = num(d[4], -20, 20); o.vz = num(d[5], -20, 20); o.a = num(d[6], -1e4, 1e4); o.air = !!d[7]; o.spin = num(d[8], -60, 60); const T0 = num(d[9], -1, 9, -1) | 0; if (T0 >= 0 && TEAS[T0]) { if (o.cupI !== T0) { o.cupI = T0; o.h.hold(cup(TEAS[T0].c)); } o.h.drink = num(d[10], 0, 1); o.h.cup.level(num(d[11], 0, 1)); } else if (o.cupI >= 0) { o.cupI = -1; o.h.hold(null); } } }));
  NET.ordre.onMessage(ok((d, id) => { if (!Array.isArray(d)) return; const o = netPeer(id);
    if (d[0] === 'go' && (d[1] === 'balade' || has(DEFS, d[1])) && typeof d[2] === 'string') netGo(d[1], d[2].slice(0, 12), id, Array.isArray(d[3]) ? d[3].filter(x => typeof x === 'string').slice(0, 8) : []);
    else if (d[0] === 'pret' && NET.start && NET.start.host && d[1] === NET.start.id) { NET.start.ok.add(id); netReady(); }
    else if (d[0] === 'feu' && NET.start && d[1] === NET.start.id && !NET.start.host) netFire(); if (o) lobbyUI(); }));
  room.onPeerJoin(c => { if (NET.room !== room) return; netPeer(c.peerId); NET.look.send(S.looks[0], { target: c.peerId }).catch(() => {}); lobbyUI(); });
  room.onPeerLeave(c => { if (NET.room === room) netGone(c.peerId); });
  room.onError && room.onError(e => { if (NET.room === room && e.code === 'peer-connect-failed') { NET.bad = true; lobbyUI(); } });
  room.getSelf().then(s => { NET.me = s.peerId; }).catch(() => {});
}
function netPeer(id) { let o = NET.o.get(id); if (!o) { if (NET.o.size >= 5) return null; o = { id, h: new Perso(cleanLook({}), false), sig: '', m: 'l', s: -6, d: 0, x: 0, z: 0, y: 0, face: 0, ice: false, trail: null, cupI: -1 }; o.h.g.visible = false; o.trail = new Trail(); NET.o.set(id, o); } return o; }
function netGone(id) { const o = NET.o.get(id); if (!o) return; NET.o.delete(id); o.h.dispose(); o.trail.free(); if (o.sig) say(`${o.look.name || 'Un ami'} est parti`); if (NET.start) { NET.start.want.delete(id); if (NET.start.host) netReady(); else if (NET.start.from === id) netFire(); } lobbyUI(); }
function netLeave() { if (!NET.room) return; const r = NET.room; NET.room = null; NET.start = null; NET.bad = false; for (const id of [...NET.o.keys()]) netGone(id); try { r.leave(); } catch (e) {} }
const netLook = () => { if (netOn()) NET.look.send(S.looks[0]).catch(() => {}); };
/* Départ synchronisé : tout le monde charge la piste, puis le compte à rebours part partout en même temps */
function netAsk(where) { const id = Math.random().toString(36).slice(2, 10), order = [NET.me || '', ...NET.o.keys()].slice(0, 6); NET.ordre.send(['go', where, id, order]).catch(() => {}); netGo(where, id, null, order); }
function netGo(where, id, from, order) {
  if (where === 'balade') { NET.start = null; closeBox(); return startWalk(); }
  const st = NET.start = { id, host: !from, from, ok: new Set(), want: new Set(NET.o.keys()), t: performance.now() }; NET.race = id; closeBox(); say('La piste se prépare…');
  setTimeout(() => { if (NET.start !== st) return; startRace(where, { net: true, slot: Math.max(0, order.indexOf(NET.me)), n: Math.max(1, order.length) }); if (st.host) netReady(); else NET.ordre.send(['pret', id], { target: from }).catch(() => {}); setTimeout(() => { if (NET.start === st) netFire(); }, st.host ? 12000 : 16000); }, 60);
}
function netReady() { const s = NET.start; if (!s || !s.host || !race || !race.wait) return; for (const id of s.want) if (!s.ok.has(id)) return; netFire(); }
function netFire() { const s = NET.start; if (!s) return; NET.start = null; if (s.host) NET.ordre.send(['feu', s.id]).catch(() => {}); if (race && race.wait) { race.wait = false; race.cd = 3.6; } }
function netTick(dt) {
  if (!netOn()) return; const now = performance.now(), p = P[0];
  if ((NET.t -= dt) < 0) { NET.t = .07; let m = ['l']; if (mode === 'race' || mode === 'fini') m = ['r', NET.race, r2(p.s), r2(p.d), r2(p.y), r2(p.v), +p.air, r2(p.air ? p.spin : 0), +(p.boost > 0), r2(p.fin || 0), r2(p.turn || 0)]; else if (mode === 'balade' || mode === 'the') m = ['b', r2(p.x), r2(p.y), r2(p.z), r2(p.vx), r2(p.vz), r2(p.face % TAU), +p.air, r2(p.air ? p.spin : 0), p.h.cup ? p.teaI : -1, r2(p.h.drink || 0), r2(p.lvl || 0)]; if (NET.o.size) NET.etat.send(m).catch(() => {}); }
  for (const o of NET.o.values()) {
    const g = o.h.g, k = 1 - Math.exp(-dt * 10), late = clamp((now - (o.at || 0)) / 1000, 0, .35); let vis = false;
    if (o.sig && race && (mode === 'race' || mode === 'fini') && o.m === 'r' && o.race === NET.race) {
      vis = true; const X = o.ts + o.v * late; if (Math.abs(X - o.s) > 25) { o.s = X; o.d = o.td; } o.s += o.v * dt; o.s += (X - o.s) * k; o.d += (o.td - o.d) * k; o.y += (o.ty - o.y) * k; if (o.ice !== race.t.D.ice) o.h.skate(o.ice = race.t.D.ice);
      poseRace(o.h, o, race.t); o.h.anim(dt, { v: o.v, max: 31, air: o.air, spin: o.spin, turn: o.turn, tuck: o.boost, cheer: o.fin && o.v < 2 }); o.trail.add(o.h.g, o.look.trail, !o.air && o.v > 5, dt);
    } else if (o.sig && (mode === 'balade' || mode === 'the') && o.m === 'b') {
      vis = true; const X = o.tx + o.vx * late, Z = o.tz + o.vz * late; if (Math.hypot(X - o.x, Z - o.z) > 8) { o.x = X; o.z = Z; } o.x += (X - o.x) * k; o.z += (Z - o.z) * k; o.y += (o.ty - o.y) * k; const ice = sdf(ICE, o.x, o.z) < 0; if (o.ice !== ice) o.h.skate(o.ice = ice);
      let a = o.a - o.face; a = Math.atan2(Math.sin(a), Math.cos(a)); o.face += a * k; g.position.set(o.x, o.y, o.z); g.rotation.set(0, o.face + (o.air ? o.spin : 0), 0); o.h.anim(dt, { v: Math.hypot(o.vx, o.vz), max: 12, air: o.air, spin: o.spin });
    }
    if (g.visible && !vis) o.trail.clear(); g.visible = vis;
  }
}
/* Écran de la partie en ligne */
let lobby = false;
function openNet(code) {
  if (!NET.here) { const u = 'yass2201.github.io/glace-et-rollers'; return box(`<h2>Chacun son appareil</h2><p>Pour jouer avec tes sœurs, chacun sur son appareil, il faut ouvrir le jeu sur son site internet.</p>${u ? `<p><b>${u}</b></p>` : '<p>Ici, tu peux déjà faire la course à deux sur le même écran.</p>'}`, [["D'accord", closeBox, 1]]); }
  if (netOn()) return showLobby(); if (code) { netJoin(code); return showLobby(); }
  box('<h2>Chacun son appareil</h2><p>Une personne crée la partie. Les autres tapent son numéro.</p>', [['Créer une partie', () => { netJoin(String(10000 + Math.random() * 90000 | 0)); showLobby(); }, 1], ["J'ai un numéro", askCode], ['Retour', closeBox]]);
}
function askCode() {
  let c = ''; const sec = box('<h2>Tape le numéro</h2><div class="code" aria-live="polite"></div><div class="pad"></div>', [['Retour', () => openNet()]]), show = () => { sec.querySelector('.code').textContent = c.padEnd(5, '·'); }, pad = sec.querySelector('.pad'); show();
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Efface', '0']) { const b = document.createElement('button'); b.textContent = k; if (k === 'Efface') b.style.fontSize = '17px'; b.onclick = () => { audio(); jingle([76], 0, .1); c = k === 'Efface' ? c.slice(0, -1) : (c + k).slice(0, 5); show(); if (c.length === 5) { netJoin(c); showLobby(); } }; pad.append(b); }
}
function showLobby() { lobby = true; goTitle(true); lobby = true; lobbyUI(); }
function lobbyUI() {
  if (!lobby || !netOn() || mode !== 'menu') return; const o = [...NET.o.values()].filter(x => x.sig), n = o.length + 1;
  const sec = box(`<h2>La partie</h2><p>Les autres ouvrent le même site, touchent « En ligne », puis tapent :</p><div class="code">${NET.code}</div><ol></ol><p class="st"></p>`, [...(n > 1 ? [['Course de rollers', () => netAsk('roller'), 1], ['Course sur glace', () => netAsk('glace'), 1], ['Balade ensemble', () => netAsk('balade')]] : []), ['Quitter la partie', () => { netLeave(); closeBox(); }]]);
  const li = (t, me) => { const e = document.createElement('li'); e.textContent = t; if (me) e.className = 'me'; sec.querySelector('ol').append(e); }; li((S.looks[0].name || 'Toi') + ' (toi)', 1); o.forEach(x => li(x.look.name || 'Ami')); sec.querySelector('.st').textContent = n > 1 ? 'Tout le monde est là ? Choisis un jeu.' : NET.bad ? "Les appareils n'arrivent pas à se parler. Mettez-les sur le même Wi-Fi." : 'En attente des autres…';
}
