/* 오르골 배경음악과 효과음. 전부 Web Audio로 만들어요 (음원 파일 없음) */
const PREF = 'seola-music';
const BEAT = .56;
/* We Wish You a Merry Christmas → Happy Birthday to You (둘 다 저작권 만료곡) */
export const CAROL = 'D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:3 R:2';
const BIRTHDAY = 'D4:.75 D4:.25 E4:1 D4:1 G4:1 F#4:2 D4:.75 D4:.25 E4:1 D4:1 A4:1 G4:2 D4:.75 D4:.25 D5:1 B4:1 G4:1 F#4:1 E4:1 C5:.75 C5:.25 B4:1 G4:1 A4:1 G4:3 R:4';
function frequency(name) {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  if (!m) return 0;
  return 440 * Math.pow(2, (12 * (Number(m[3]) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0) - 69) / 12);
}
/* 음을 +로 이으면 함께 울려요 (예: E4+C3:1) */
const parse = (text) => text.trim().split(/\s+/).map((token) => { const [n, b] = token.split(':'); return { freqs: n.split('+').map(frequency).filter(Boolean), beats: Number(b) }; });
const carol = parse(CAROL), VILLAGE_TUNE = [...carol, ...parse(BIRTHDAY)];

const readPref = () => { try { return localStorage.getItem(PREF); } catch { return null; } };
const writePref = (v) => { try { localStorage.setItem(PREF, v); } catch { /* 저장이 막힌 브라우저 */ } };

export function createAudio(onChange, tune) {
  const TUNE = tune ? parse(tune) : VILLAGE_TUNE;
  let engine = null, ctx = null, musicOut, fxOut, noise, timer = 0, index = 0, nextAt = 0, on = false;
  function setup() {
    if (ctx) return true;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    ctx = new Ctx();
    musicOut = ctx.createGain(); musicOut.gain.value = .13;
    fxOut = ctx.createGain(); fxOut.gain.value = .3; fxOut.connect(ctx.destination);
    const delay = ctx.createDelay(), feedback = ctx.createGain(), wet = ctx.createGain();
    delay.delayTime.value = .27; feedback.gain.value = .25; wet.gain.value = .3;
    musicOut.connect(ctx.destination); musicOut.connect(delay); delay.connect(feedback); feedback.connect(delay); delay.connect(wet); wet.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noise = buf;
    return true;
  }
  function tone(out, freq, at, peak, decay, type = 'sine', slide = 1) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, at);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, at + decay);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + .012); g.gain.exponentialRampToValueAtTime(.0001, at + decay);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + decay + .05);
  }
  function hiss(freq, peak, decay, at = ctx.currentTime, q = 1) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(.0001, at + decay);
    s.connect(f); f.connect(g); g.connect(fxOut); s.start(at, Math.random() * .5); s.stop(at + decay);
  }
  const chime = (freq, at) => [[1, .5, 1.6], [2, .12, .7], [3, .05, .35]].forEach(([m, p, d]) => tone(musicOut, freq * m, at, p, d));
  function schedule() {
    while (nextAt < ctx.currentTime + .35) {
      const n = TUNE[index];
      n.freqs.forEach((f) => chime(f, nextAt));
      nextAt += n.beats * BEAT;
      index = (index + 1) % TUNE.length;
    }
  }
  function play() {
    if (on || !setup()) return;
    on = true; ctx.resume(); nextAt = ctx.currentTime + .15;
    timer = setInterval(schedule, 120);
    onChange(on);
  }
  function stop() { if (!on) return; on = false; clearInterval(timer); onChange(on); }
  document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });
  /* 음악을 꺼도 효과음은 작게 남아요. 소리를 끈 상태에서는 둘 다 조용해요 */
  const fx = (fn) => (...a) => { if (on && ctx && !document.hidden) fn(ctx.currentTime, ...a); };
  return {
    get on() { return on; },
    autoStart() { if (readPref() !== 'off') play(); },
    toggle() { if (on) { stop(); writePref('off'); } else { play(); writePref('on'); } },
    birthday() { if (on) { index = carol.length; nextAt = ctx.currentTime + .4; } },
    blip: fx((t, pitch) => tone(fxOut, pitch * (.9 + Math.random() * .3), t, .16, .07, 'triangle', .92)),
    step: fx((t, ice) => hiss(ice ? 3800 : 1500, .06, .07, t, .7)),
    pop: fx((t) => tone(fxOut, 320, t, .3, .14, 'sine', 2.2)),
    rustle: fx((t) => { for (let i = 0; i < 4; i++) hiss(2400 + i * 300, .22, .12, t + i * .09, .8); }),
    pick: fx((t) => [784, 988, 1175, 1568].forEach((f, i) => tone(fxOut, f, t + i * .08, .3, .4))),
    paper: fx((t) => hiss(3000, .25, .2, t, .5)),
    blow: fx((t) => hiss(900, .6, .6, t, .4)),
    puff: fx((t) => hiss(1000 + Math.random() * 600, .38, .2, t, .5)),
    /* 수상비행기: 프로펠러 소리와 물 튀는 소리 */
    plane: fx((t, sec) => {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(104, t); o.frequency.linearRampToValueAtTime(60, t + sec);
      f.type = 'lowpass'; f.frequency.value = 460; l.frequency.setValueAtTime(24, t); l.frequency.linearRampToValueAtTime(9, t + sec); lg.gain.value = .05;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.2, t + sec * .45); g.gain.linearRampToValueAtTime(.12, t + sec * .8); g.gain.linearRampToValueAtTime(.0001, t + sec);
      l.connect(lg); lg.connect(g.gain); o.connect(f); f.connect(g); g.connect(fxOut);
      o.start(t); l.start(t); o.stop(t + sec); l.stop(t + sec); engine = { o, l };
    }),
    planeStop() { if (engine) { try { engine.o.stop(); engine.l.stop(); } catch { /* 이미 멈춤 */ } engine = null; } },
    splash: fx((t) => { hiss(1300, .5, .9, t, .4); hiss(2600, .3, .6, t + .08, .5); }),
    /* 종이섬: 동전, 낚시찌, 입질, 바위 두드리기 */
    coin: fx((t) => [1319, 1760].forEach((f, i) => tone(fxOut, f, t + i * .07, .2, .28, 'triangle'))),
    nibble: fx((t) => tone(fxOut, 520, t, .16, .09, 'sine', .7)),
    bite: fx((t) => { hiss(1500, .5, .4, t, .5); tone(fxOut, 880, t, .3, .16, 'square', 1.5); }),
    knock: fx((t) => { tone(fxOut, 210, t, .4, .12, 'triangle', .6); hiss(2600, .25, .07, t, 1); }),
    boom: fx((t) => { tone(fxOut, 150, t, .5, .5, 'sine', .35); hiss(1800, .3, .8, t + .03, .4); }),
    fanfare: fx((t) => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(fxOut, f, t + i * .13, .32, .55, 'triangle')))
  };
}
