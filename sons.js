// Sons synthétisés : aucun fichier audio, donc aucun droit à gérer.
const Sons = (() => {
  let ctx, sortie, bruitBlanc, demande = 0, niveau = 1;
  function init() {
    // iOS : joue même si l'iPhone est en mode silencieux (Safari récent).
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      bruitBlanc = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = bruitBlanc.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx.state === 'running' ? Promise.resolve() : ctx.resume();
  }
  function enveloppe(t, d, g) {
    const n = ctx.createGain(), a = Math.min(.015, d / 4);
    n.gain.setValueAtTime(.0001, t);
    n.gain.linearRampToValueAtTime(g, t + a);
    n.gain.exponentialRampToValueAtTime(.0001, t + d);
    n.connect(sortie);
    return n;
  }
  // t : départ, d : durée, f → vers : fréquence, g : volume
  function note(t, d, f, { vers = f, type = 'sine', g = .4 } = {}) {
    t += ctx.currentTime + .02;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(vers, t + d);
    o.connect(enveloppe(t, d, g)); o.start(t); o.stop(t + d);
  }
  function bruit(t, d, f, { vers = f, type = 'lowpass', q = 1, g = .5 } = {}) {
    t += ctx.currentTime + .02;
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter();
    s.buffer = bruitBlanc; b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, t);
    b.frequency.exponentialRampToValueAtTime(vers, t + d);
    s.connect(b).connect(enveloppe(t, d, g)); s.start(t); s.stop(t + d);
  }
  const fois = (n, pas, fn) => { for (let i = 0; i < n; i++) fn(i * pas, i); };
  const recettes = {
    cloche: () => [1, 2, 2.76, 5.4].forEach((k, i) => note(0, 1.3 - i * .25, 620 * k, { g: .3 / (i + 1) })),
    sirene: () => fois(2, .6, t => { note(t, .32, 660, { type: 'square', g: .15 }); note(t + .3, .32, 495, { type: 'square', g: .15 }); }),
    coeur: () => fois(2, .65, t => { note(t, .16, 95, { vers: 50, type: 'triangle', g: .9 }); note(t + .2, .18, 75, { vers: 42, type: 'triangle', g: .7 }); }),
    tambour: () => [0, .25, .5, .625, .75].forEach(t => { note(t, .22, 190, { vers: 60, g: .8 }); bruit(t, .08, 1800, { g: .3 }); }),
    telephone: () => fois(2, .65, t => fois(9, .05, (u, i) => note(t + u, .06, i % 2 ? 1250 : 1000, { type: 'triangle', g: .35 }))),
    oiseau: () => [0, .16, .32, .7, .86].forEach(t => note(t, .13, 2300, { vers: 3900, g: .3 })),
    grenouille: () => fois(2, .6, t => { fois(6, .03, u => note(t + u, .035, 210, { type: 'sawtooth', g: .35 })); fois(8, .025, u => note(t + .2 + u, .03, 340, { type: 'sawtooth', g: .35 })); }),
    horloge: () => fois(4, .3, (t, i) => bruit(t, .05, i % 2 ? 1500 : 2600, { type: 'bandpass', q: 9, g: 2.5 })),
    train: () => { [523, 622, 784].forEach(f => { note(0, .3, f, { type: 'triangle', g: .18 }); note(.35, .85, f, { type: 'triangle', g: .18 }); }); bruit(0, 1.1, 2500, { type: 'highpass', g: .06 }); },
    vague: () => { bruit(0, 1.4, 350, { vers: 2600, g: .35 }); bruit(.5, .9, 3500, { vers: 500, g: .4 }); },
    tonnerre: () => { bruit(0, .15, 5000, { vers: 500, g: .9 }); bruit(.1, 1.3, 260, { vers: 60, g: 1.6 }); },
    klaxon: () => [[0, .18], [.28, .7]].forEach(([t, d]) => [392, 494].forEach(f => note(t, d, f, { type: 'sawtooth', g: .2 }))),
    piano: () => [262, 330, 392, 523].forEach((f, i) => { note(i * .2, .7, f, { type: 'triangle', g: .45 }); note(i * .2, .3, f * 2, { g: .15 }); }),
    trompette: () => [[0, .14, 392], [.16, .14, 392], [.32, .14, 392], [.48, .75, 523]].forEach(([t, d, f]) => { note(t, d, f, { type: 'sawtooth', g: .22 }); note(t, d, f, { type: 'square', g: .1 }); }),
    abeille: () => fois(12, .1, (t, i) => note(t, .14, i % 2 ? 215 : 240, { type: 'sawtooth', g: .25 })),
    fusee: () => { bruit(0, 1.4, 200, { vers: 4500, g: .6 }); note(0, 1.4, 70, { vers: 500, type: 'sawtooth', g: .12 }); },
    goutte: () => [0, .4, .8].forEach(t => note(t, .12, 480, { vers: 1500, g: .5 })),
    chouette: () => { note(0, .25, 400, { vers: 370, g: .5 }); note(.4, .15, 400, { g: .45 }); note(.6, .65, 410, { vers: 340, g: .5 }); },
    gagne: () => [523, 659, 784, 1047].forEach((f, i) => note(i * .12, .35, f, { type: 'triangle', g: .3 }))
  };
  function stop() {
    demande++;
    if (sortie) { sortie.gain.setTargetAtTime(0, ctx.currentTime, .015); sortie = null; }
  }
  // Lance un son ; « fabrique » le construit une fois la sortie prête.
  async function lancer(fabrique) {
    try {
      await init();
      stop();
      sortie = ctx.createGain(); sortie.gain.value = .8 * niveau; sortie.connect(ctx.destination);
      fabrique();
    } catch (e) { console.error('Son impossible', e); }
  }
  function regler(v) { niveau = v; if (sortie) sortie.gain.setTargetAtTime(.8 * v, ctx.currentTime, .015); }
  const jouer = nom => lancer(recettes[nom]);
  const jouerPCM = ({ taux, pcm }) => lancer(() => {
    const b = ctx.createBuffer(1, pcm.length, taux), d = b.getChannelData(0), s = ctx.createBufferSource();
    for (let i = 0; i < pcm.length; i++) d[i] = pcm[i] / 32768;
    s.buffer = b; s.connect(sortie); s.start();
  });
  // Fichiers audio des thèmes, décodés une seule fois.
  const pistes = new Map();
  function charger(url) {
    if (!pistes.has(url)) {
      const p = fetch(url).then(r => { if (!r.ok) throw new Error(url + ' : ' + r.status); return r.arrayBuffer(); })
        .then(a => { init().catch(() => {}); return ctx.decodeAudioData(a); });
      p.catch(() => pistes.delete(url)); // nouvel essai possible
      pistes.set(url, p);
    }
    return pistes.get(url);
  }
  function precharger(urls) {
    for (const u of pistes.keys()) if (!urls.includes(u)) pistes.delete(u);
    urls.forEach(u => charger(u).catch(e => console.error('Son non chargé', e)));
  }
  async function jouerFichier(url) {
    const d = ++demande;
    try {
      const b = await charger(url);
      if (d !== demande) return; // une autre carte a été touchée entre-temps
      await lancer(() => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(sortie); s.start(); });
    } catch (e) { console.error('Son impossible', e); }
  }
  return { init, regler, jouer, jouerPCM, jouerFichier, precharger, stop, recettes };
})();
