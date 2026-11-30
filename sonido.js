// Genera la pista de sonido sintetizada (pasos, tragos, eructo, pedo, música del club) a partir de window.EVENTS.
// Uso: node sonido.js daniela.html daniela_audio.wav
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.resolve(process.argv[2] || 'daniela.html') + '?export');
  const E = await p.evaluate(() => window.EVENTS); await b.close();
  const SR = 44100, N = Math.ceil(E.DURATION * SR), out = new Float32Array(N);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const add = (t0, len, fn) => { const s = Math.floor(t0 * SR); for (let i = 0; i < len * SR && s + i < N; i++) out[s + i] += fn(i / SR); };
  const T = E.T;
  // pasos
  for (const t of E.steps) { let lp = 0; add(t, 0.09, x => { lp += 0.25 * ((rnd() * 2 - 1) - lp); return lp * 0.9 * Math.exp(-x * 45) + Math.sin(2 * Math.PI * 90 * x) * 0.35 * Math.exp(-x * 40); }); }
  // tragos (glu glu)
  for (let k = 0; k < 3; k++) { const t = T.drink[0] + 0.35 + k * 0.22; add(t, 0.14, x => Math.sin(2 * Math.PI * (260 - x * 900) * x) * 0.4 * Math.sin(Math.PI * x / 0.14)); }
  // eructo: sierra grave con vibrato y "gorgoteo"
  const burp = (t0, len, vol, f0) => { let ph = 0, lp = 0; add(t0, len, x => {
    const f = f0 * (1 - 0.25 * x / len) + Math.sin(x * 2 * Math.PI * 7) * 6; ph += f / SR;
    const saw = 2 * (ph % 1) - 1; lp += 0.08 * (saw - lp);
    const flutter = 0.6 + 0.4 * Math.sin(x * 2 * Math.PI * 23 + Math.sin(x * 40)); const env = Math.min(1, x * 20) * Math.min(1, (len - x) * 6);
    return lp * 2.2 * flutter * env * vol; }); };
  burp(T.burp[0] + 0.05, 0.85, 1, 95);
  // pedo: tono grave inestable + ruido, con "aleteo"
  { let ph = 0, lp = 0, nl = 0; const len = 0.95; add(T.fart[0] + 0.05, len, x => {
    const f = 75 + Math.sin(x * 9) * 25 + (rnd() - 0.5) * 30; ph += f / SR;
    const sq = (ph % 1) < 0.35 ? 1 : -1; lp += 0.12 * (sq - lp); nl += 0.05 * ((rnd() * 2 - 1) - nl);
    const flap = 0.55 + 0.45 * Math.sign(Math.sin(x * 2 * Math.PI * (38 - x * 15)));
    const env = Math.min(1, x * 30) * Math.min(1, (len - x) * 5);
    return (lp * 1.3 + nl * 2.5) * flap * env; }); }
  // música del club: bombo 124 bpm, más fuerte con la puerta abierta
  const beat = 60 / 124, doorOpen = T.doorOpen[0], doorClose = T.doorClose[1];
  for (let t = 5; t < E.DURATION; t += beat) {
    const open = t > doorOpen && t < doorClose; const v = open ? 0.9 : t < doorOpen ? 0.12 + 0.2 * (t - 5) / (doorOpen - 5) : 0.3;
    add(t, 0.3, x => Math.sin(2 * Math.PI * (55 + 90 * Math.exp(-x * 30)) * x) * Math.exp(-x * 10) * v);
    if (open) add(t + beat / 2, 0.06, x => (rnd() * 2 - 1) * 0.15 * Math.exp(-x * 60));
  }
  // portazo
  add(doorClose - 0.05, 0.25, x => Math.sin(2 * Math.PI * 70 * x) * Math.exp(-x * 18) * 0.8);
  // eructo desde adentro (con algo de eco)
  burp(T.inBurp, 0.7, 0.75, 85); burp(T.inBurp + 0.18, 0.7, 0.25, 85);
  // normalizar y escribir WAV 16 bits
  let m = 0; for (const v of out) m = Math.max(m, Math.abs(v));
  const buf = Buffer.alloc(44 + N * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
  for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(Math.tanh(out[i] / m * 1.2) * 0.85 * 32767), 44 + i * 2);
  fs.writeFileSync(process.argv[3] || 'daniela_audio.wav', buf); console.log('audio ok', E.steps.length, 'pasos');
})();
