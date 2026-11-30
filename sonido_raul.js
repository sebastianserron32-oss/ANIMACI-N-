// Pista de sonido sintetizada para raul.html: música de fiesta, scratch, vómito y trombón triste.
// Uso: node sonido_raul.js raul.html raul_audio.wav
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.resolve(process.argv[2] || 'raul.html') + '?export');
  const E = await p.evaluate(() => window.EVENTS); await b.close();
  const SR = 44100, N = Math.ceil(E.DURATION * SR), out = new Float32Array(N), T = E.T;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const add = (t0, len, fn) => { const s = Math.floor(t0 * SR); for (let i = 0; i < len * SR && s + i < N; i++) if (s + i >= 0) out[s + i] += fn(i / SR); };
  const saw = ph => 2 * (ph % 1) - 1;
  // música de fiesta (se corta con el scratch)
  const beat = 60 / E.BPM, chords = [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 294]];
  for (let k = 0, t = 0; t < T.scratch; k++, t = k * beat) {
    const cut = T.scratch - t;
    add(t, Math.min(0.3, cut), x => Math.sin(2 * Math.PI * (50 + 100 * Math.exp(-x * 30)) * x) * Math.exp(-x * 9) * 0.9);
    add(t + beat / 2, Math.min(0.05, Math.max(0, cut - beat / 2)), x => (rnd() * 2 - 1) * 0.18 * Math.exp(-x * 70));
    const ch = chords[Math.floor(k / 4) % 4];
    if (k % 2 === 1) add(t, Math.min(0.22, cut), x => ch.reduce((s, f) => s + saw(f * x) * 0.06, 0) * Math.exp(-x * 9));
    add(t, Math.min(beat, cut), x => saw(ch[0] / 4 * x) * 0.18 * (1 - x / beat));
  }
  // pasos de Raúl
  for (const t of E.steps) { let lp = 0; add(t, 0.09, x => { lp += 0.25 * ((rnd() * 2 - 1) - lp); return lp * 0.9 * Math.exp(-x * 45); }); }
  // tragos
  for (let k = 0; k < 3; k++) add(T.sip[0] + 0.35 + k * 0.22, 0.14, x => Math.sin(2 * Math.PI * (260 - x * 900) * x) * 0.4 * Math.sin(Math.PI * x / 0.14));
  // "ding" al verla
  add(T.notice[0], 0.8, x => (Math.sin(2 * Math.PI * 1320 * x) + 0.5 * Math.sin(2 * Math.PI * 1980 * x)) * 0.25 * Math.exp(-x * 5));
  // "mua" del beso
  add(T.lean[0] + 0.3, 0.35, x => Math.sin(2 * Math.PI * (300 + 500 * x) * x) * 0.3 * Math.sin(Math.PI * x / 0.35));
  // esquive (whoosh)
  { let lp = 0; add(T.dodge[0], 0.35, x => { lp += (0.02 + x * 0.3) * ((rnd() * 2 - 1) - lp); return lp * 1.6 * Math.sin(Math.PI * x / 0.35); }); }
  // scratch de disco
  { let ph = 0; add(T.scratch, 0.55, x => { const f = 900 * Math.abs(Math.sin(x * 9)) + 150; ph += f / SR; return (saw(ph) * 0.3 + (rnd() * 2 - 1) * 0.25) * Math.exp(-x * 3); }); }
  // vaso al piso
  add(T.shock + 0.45, 0.15, x => (rnd() * 2 - 1) * 0.4 * Math.exp(-x * 40) + Math.sin(2 * Math.PI * 600 * x) * 0.2 * Math.exp(-x * 30));
  // arcada + vómito (gorgoteo grave y chapoteo)
  { let ph = 0, lp = 0; const len = T.vomit[1] - T.vomit[0];
    add(T.vomit[0] - 0.3, 0.3, x => saw(110 * x) * 0.2 * Math.sin(Math.PI * x / 0.3));
    add(T.vomit[0], len, x => { const f = 70 + Math.sin(x * 13) * 25; ph += f / SR; lp += 0.06 * ((rnd() * 2 - 1) * 0.8 + saw(ph) - lp);
      const gush = 0.5 + 0.5 * Math.abs(Math.sin((T.vomit[0] + x) * 7)); const env = Math.min(1, x * 8) * Math.min(1, (len - x) * 3);
      return lp * 2.4 * gush * env; });
    for (let i = 0; i < 9; i++) add(T.vomit[0] + 0.3 + i * 0.2 + rnd() * 0.1, 0.08, x => (rnd() * 2 - 1) * 0.25 * Math.exp(-x * 50)); }
  // trombón triste: wah wah wah waaaah
  const notes = [[311, 0.45], [294, 0.45], [277, 0.45], [262, 1.6]]; let tt = T.sad + 0.3;
  for (const [f, len] of notes) { let ph = 0, lp = 0; const last = len > 1; add(tt, len, x => {
      const ff = f * (last ? 1 + Math.sin(x * 2 * Math.PI * 6) * 0.025 * Math.min(1, x * 2) : 1); ph += ff / SR; lp += 0.15 * (saw(ph) - lp);
      const wah = last ? 1 : 0.6 + 0.4 * Math.sin(Math.PI * x / len); return lp * 0.5 * wah * Math.min(1, x * 25) * Math.min(1, (len - x) * 8); });
    tt += len + 0.05; }
  // lluvia
  { let lp = 0; add(T.rain, E.DURATION - T.rain, x => { lp += 0.3 * ((rnd() * 2 - 1) - lp); return lp * 0.07 * Math.min(1, x * 2); }); }
  let m = 0; for (const v of out) m = Math.max(m, Math.abs(v));
  const buf = Buffer.alloc(44 + N * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 2, 40);
  for (let i = 0; i < N; i++) buf.writeInt16LE(Math.round(Math.tanh(out[i] / m * 1.2) * 0.85 * 32767), 44 + i * 2);
  fs.writeFileSync(process.argv[3] || 'raul_audio.wav', buf); console.log('audio ok');
})();
