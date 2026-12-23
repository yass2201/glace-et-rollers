'use strict';
/* Sauvegarde, sons et musique douce */
const KEY = 'glace-rollers-1';
const num = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d, word = v => typeof v === 'string' ? v.replace(/[<>\n]/g, '').trim().slice(0, 12) : '';
const BASE = [
  { name: '', skin: SKINS[1], hair: 'couettes', hc: HAIRC[1], cloth: 'robe', cc: '#ff86b3', pc: '#f6f3ee', gc: '#f6f3ee', hat: 'cache', bc: '#ffffff', wc: '#ff5f7e', lc: '#ff86b3', cuff: '#ff86b3', boot: 'quad', stick: 'coeur', led: true, trail: '#ff5f9e', pet: 'deux', eye: '#6b3f1f' },
  { name: '', skin: SKINS[2], hair: 'court', hc: HAIRC[0], cloth: 'course', cc: '#23a6c4', pc: '#29313d', gc: '#29313d', hat: 'casque', bc: '#29313d', wc: '#ffc93f', lc: '#ffc93f', cuff: '#ffc93f', boot: 'ligne', stick: 'eclair', led: false, trail: '#ffc93f', pet: 'aucun', eye: '#3b2a1c' }];
function cleanLook(l, B = BASE[1]) {
  l = l && typeof l === 'object' ? l : {}; const of = (a, k) => a.includes(l[k]) ? l[k] : B[k], key = (m, k) => has(m, l[k]) ? l[k] : B[k];
  return { name: word(l.name), skin: of(SKINS, 'skin'), hair: key(HAIRS, 'hair'), hc: of(HAIRC, 'hc'), cloth: key(CLOTHS, 'cloth'), cc: of(CLOTH, 'cc'), pc: of(CLOTH, 'pc'), gc: of(CLOTH, 'gc'), hat: key(HATS, 'hat'), bc: of(CLOTH.concat('#ffffff'), 'bc'), wc: of(WHEELC, 'wc'), lc: of(CLOTH, 'lc'), cuff: of(CLOTH, 'cuff'), boot: key(BOOTS, 'boot'), stick: key(STICK, 'stick'), led: typeof l.led === 'boolean' ? l.led : B.led, trail: of(TRAILC, 'trail'), pet: key(PETS, 'pet'), eye: B.eye };
}
const S = { v: 2, looks: BASE.map(b => ({ ...b })), sound: true, music: true, stars: 0, teas: 0, best: {} };
try {
  const o = JSON.parse(localStorage.getItem(KEY));
  if (o && typeof o === 'object') {
    if (Array.isArray(o.looks)) S.looks = BASE.map((b, i) => cleanLook(o.looks[i], b)); S.sound = o.sound !== false; S.music = o.music !== false; S.stars = Math.round(num(o.stars, 0, 1e6)); S.teas = Math.round(num(o.teas, 0, 1e6));
    if (o.best && typeof o.best === 'object') for (const k of ['roller', 'glace']) { const b = o.best[k]; if (b && num(b.t, 10, 3600)) S.best[k] = { t: b.t, lap: num(b.lap, 5, 3600, b.t / 3), g: Array.isArray(b.g) && b.g.length < 9000 && b.g.every(n => typeof n === 'number' && isFinite(n)) ? b.g : null }; }
  }
} catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

let ac, master, musG, sfx, noiseG, noiseF, calm = true;
function audio() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createDynamicsCompressor(); master.connect(ac.destination);
      sfx = ac.createGain(); sfx.connect(master); musG = ac.createGain(); musG.connect(master); vols();
      const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .6 + (Math.random() * 2 - 1) * .4; d[i] = l; }
      const s = ac.createBufferSource(); noiseF = ac.createBiquadFilter(); s.buffer = b; s.loop = true; noiseF.type = 'bandpass'; noiseF.frequency.value = 900; noiseF.Q.value = .5; noiseG = ac.createGain(); noiseG.gain.value = 0; s.connect(noiseF); noiseF.connect(noiseG); noiseG.connect(sfx); s.start(); music();
    }
    if (ac.state !== 'running') ac.resume();
  } catch (e) { ac = null; }
}
const vols = () => { if (!ac) return; sfx.gain.value = S.sound ? .55 : 0; musG.gain.value = S.music ? .3 : 0; };
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function note(f, t, len, vol, type = 'sine', out = sfx, att = .012, to) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .03); }
const jingle = (ms, gap = .08, vol = .16) => { if (ac) ms.forEach((m, i) => note(hz(m), ac.currentTime + i * gap, .5, vol)); };
const gulp = () => { if (!ac) return; const t = ac.currentTime; note(210, t, .11, .3, 'sine', sfx, .01, 120); note(150, t + .1, .12, .26, 'sine', sfx, .02, 330); };
const ahh = () => { if (!ac) return; const t = ac.currentTime; note(hz(76), t, .16, .12, 'sine', sfx, .03, hz(81)); note(hz(81), t + .15, .75, .12, 'sine', sfx, .04, hz(72)); };
const whoosh = () => { if (!ac) return; const t = ac.currentTime; note(180, t, .5, .1, 'triangle', sfx, .05, 620); note(270, t + .03, .5, .07, 'sine', sfx, .05, 930); };
/* Musique : accords lents et doux, quelques notes de boîte à musique, tout filtré pour ne pas piquer les oreilles */
function music() {
  const lp = ac.createBiquadFilter(), dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); lp.type = 'lowpass'; lp.frequency.value = 1300; lp.connect(musG); dl.delayTime.value = .42; fb.gain.value = .32; wet.gain.value = .3; lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(musG);
  const ch = [[53, 60, 64, 69], [50, 57, 60, 65], [55, 58, 62, 65], [48, 55, 58, 64], [53, 60, 64, 67], [57, 60, 64, 67], [58, 62, 65, 69], [48, 58, 62, 64]], pent = [65, 67, 69, 72, 74, 77]; let bar = 0, t = ac.currentTime + .2, last = 3;
  setInterval(() => {
    if (document.hidden || !ac || !S.music) return; if (t < ac.currentTime) t = ac.currentTime + .1;
    while (t < ac.currentTime + 1) {
      const B = calm ? 3.4 : 2.5, c = ch[bar % 8]; c.forEach((m, i) => { note(hz(m), t + i * .04, B * 1.25, i ? .07 : .13, i ? 'triangle' : 'sine', lp, B * .28); });
      for (let i = 0; i < 8; i++) { if (i === 0 || Math.random() < (calm ? .3 : .45)) { last = clamp(last + pick([-1, -1, 0, 1, 1, 2, -2]), 0, 5); note(hz(pent[last]), t + i * B / 8, 1.3, .07, 'sine', lp, .02); } if (!calm && i % 4 === 0) note(92, t + i * B / 8, .22, .2, 'sine', lp, .008, 48); }
      t += B; bar++;
    }
  }, 300);
}
