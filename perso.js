// Cartes personnelles : photo + voix, gardées uniquement sur cet appareil (IndexedDB).
const Perso = (() => {
  const TAUX = 24000, DUREE_MAX = 5, COTE = 400;
  const cartes = [];
  let base;
  const attendre = r => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });

  async function ouvrir() {
    const r = indexedDB.open('memory-perso', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('cartes', { keyPath: 'id' });
    base = await attendre(r);
    await relire();
  }
  const magasin = mode => {
    if (!base) throw new Error('Stockage indisponible sur ce navigateur.');
    return base.transaction('cartes', mode).objectStore('cartes');
  };
  async function relire() {
    const t = await attendre(magasin('readonly').getAll());
    cartes.splice(0, cartes.length, ...t.sort((a, b) => a.date - b.date));
  }
  function ecrire(fn) {
    return new Promise((ok, ko) => {
      const m = magasin('readwrite'), t = m.transaction;
      t.oncomplete = ok; t.onerror = t.onabort = () => ko(t.error || new Error('Écriture impossible.'));
      fn(m);
    }).then(relire);
  }
  const enregistrer = liste => ecrire(m => liste.forEach(c => m.put(c)));
  const supprimer = id => ecrire(m => m.delete(id));

  // Photo recadrée au carré et réduite.
  async function lirePhoto(fichier) {
    const url = URL.createObjectURL(fichier);
    try {
      const img = new Image();
      img.src = url;
      try { await img.decode(); } catch { throw new Error('Image illisible. Essaie un fichier JPEG ou PNG.'); }
      const c = document.createElement('canvas'), x = c.getContext('2d');
      const w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h);
      c.width = c.height = COTE;
      x.fillStyle = '#fff8e8'; x.fillRect(0, 0, COTE, COTE);
      x.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, COTE, COTE);
      return c.toDataURL('image/jpeg', .85);
    } finally { URL.revokeObjectURL(url); }
  }
  // Tout son devient du PCM mono : lisible partout, silences retirés, volume égalisé.
  async function lireSon(blob) {
    let b;
    try {
      const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      b = await new Off(1, 1, TAUX).decodeAudioData(await blob.arrayBuffer());
    } catch { throw new Error('Son illisible. Essaie un fichier MP3, M4A ou WAV.'); }
    const n = b.length, mono = new Float32Array(n);
    for (let k = 0; k < b.numberOfChannels; k++) {
      const d = b.getChannelData(k);
      for (let i = 0; i < n; i++) mono[i] += d[i] / b.numberOfChannels;
    }
    let max = 0;
    for (const v of mono) max = Math.max(max, Math.abs(v));
    if (max < .004) throw new Error('Aucun son entendu. Vérifie le micro et recommence.');
    const seuil = max * .06, marge = Math.round(b.sampleRate * .08);
    let a = 0, z = n - 1;
    while (Math.abs(mono[a]) < seuil) a++;
    while (Math.abs(mono[z]) < seuil) z--;
    a = Math.max(0, a - marge);
    z = Math.min(n, z + marge, a + DUREE_MAX * b.sampleRate);
    const pcm = new Int16Array(z - a), gain = Math.min(.8 / max, 12) * 32767;
    for (let i = 0; i < pcm.length; i++) pcm[i] = mono[a + i] * gain;
    return { taux: b.sampleRate, pcm };
  }

  const versB64 = pcm => {
    const o = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength); let s = '';
    for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192));
    return btoa(s);
  };
  const depuisB64 = s => new Int16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  const exporter = () => JSON.stringify({
    format: 'memory-cartes', version: 1,
    cartes: cartes.map(c => ({ ...c, son: c.son && { taux: c.son.taux, pcm: versB64(c.son.pcm) } }))
  });
  async function importer(texte) {
    let liste;
    try {
      const j = JSON.parse(texte);
      if (j.format !== 'memory-cartes') throw 0;
      liste = j.cartes.map(c => {
        if (typeof c.id !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(c.image)) throw 0;
        const taux = c.son && +c.son.taux;
        if (c.son && !(taux >= 8000 && taux <= 96000)) throw 0;
        return { id: c.id, date: +c.date || Date.now(), nom: String(c.nom).slice(0, 30), image: c.image,
          son: c.son ? { taux, pcm: depuisB64(c.son.pcm) } : null };
      });
    } catch { throw new Error('Ce fichier n’est pas une sauvegarde de cartes.'); }
    await enregistrer(liste);
    return liste.length;
  }
  return { cartes, ouvrir, enregistrer, supprimer, lirePhoto, lireSon, exporter, importer, DUREE_MAX };
})();

// Écran « Mes cartes »
const EcranPerso = (() => {
  const $ = id => document.getElementById(id);
  let fiche, micro = null;
  const dire = t => { $('message').textContent = t; };
  const essayer = fn => async e => {
    try { dire(''); await fn(e); } catch (x) { console.warn(x); dire(x.message || 'Une erreur est survenue.'); }
  };
  function vider() {
    arreter(false);
    fiche = { id: null, date: 0, image: null, son: null };
    $('nomCarte').value = '';
    afficherFiche();
  }
  function afficherFiche() {
    $('apercu').hidden = !fiche.image;
    if (fiche.image) $('apercu').src = fiche.image; else $('apercu').removeAttribute('src');
    $('libPhoto').textContent = fiche.image ? 'Changer la photo' : 'Choisir une photo';
    $('ecouter').hidden = $('retirer').hidden = !fiche.son;
    $('garder').disabled = !fiche.image;
    $('garder').textContent = fiche.id ? 'Enregistrer les modifications' : 'Ajouter la carte';
    $('annuler').hidden = !fiche.id;
  }
  function bouton(texte, fn) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'bt'; b.textContent = texte; b.onclick = fn;
    return b;
  }
  function lister() {
    const l = Perso.cartes;
    $('titreListe').textContent = l.length ? `Mes cartes (${l.length})` : 'Aucune carte pour l’instant';
    $('exporter').hidden = !l.length;
    $('liste').replaceChildren(...l.map(c => {
      const li = document.createElement('li'), img = document.createElement('img'), t = document.createElement('span');
      img.src = c.image; img.alt = '';
      t.textContent = c.nom + (c.son ? '' : ' (sans son)');
      li.append(img, t,
        ...(c.son ? [bouton('Écouter', () => Sons.jouerPCM(c.son))] : []),
        bouton('Modifier', () => {
          vider(); fiche = { ...c }; $('nomCarte').value = c.nom; afficherFiche(); dire('');
          $('fiche').scrollIntoView({ block: 'start' });
        }),
        bouton('Supprimer', essayer(async () => {
          if (!confirm(`Supprimer la carte « ${c.nom} » ?`)) return;
          await Perso.supprimer(c.id);
          if (fiche.id === c.id) vider();
          lister();
        })));
      return li;
    }));
  }

  async function enregistrerVoix() {
    if (micro) return arreter(true);
    if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('Micro indisponible : il faut une adresse HTTPS et un navigateur récent.');
    const m = micro = { garder: false };
    Sons.stop();
    session('play-and-record'); // iOS : le mode lecture seule interdit le micro
    try {
      m.flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (micro !== m) return m.flux.getTracks().forEach(t => t.stop()); // écran quitté entre-temps
      const r = m.r = new MediaRecorder(m.flux), morceaux = [];
      r.ondataavailable = e => { if (e.data.size) morceaux.push(e.data); };
      r.onstop = essayer(async () => {
        if (!m.garder) return;
        const cible = fiche, son = await Perso.lireSon(new Blob(morceaux, { type: r.mimeType }));
        if (cible !== fiche) return;
        fiche.son = son; afficherFiche(); Sons.jouerPCM(son);
      });
      r.start();
      $('voix').textContent = 'Arrêter'; $('voix').classList.add('rec');
      dire(`Parle maintenant (${Perso.DUREE_MAX} secondes maximum).`);
      m.minuteur = setTimeout(() => arreter(true), Perso.DUREE_MAX * 1000);
    } catch (e) {
      arreter(false);
      throw new Error(e.name === 'NotAllowedError' ? 'Accès au micro refusé. Autorise-le dans les réglages du navigateur.'
        : e.name === 'NotFoundError' ? 'Aucun micro trouvé.' : 'Enregistrement impossible.');
    }
  }
  function session(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {} }
  function arreter(garder) {
    if (!micro) return;
    const m = micro; micro = null;
    clearTimeout(m.minuteur); m.garder = garder;
    if (m.r && m.r.state !== 'inactive') m.r.stop();
    if (m.flux) m.flux.getTracks().forEach(t => t.stop());
    session('playback');
    $('voix').textContent = 'Enregistrer ma voix'; $('voix').classList.remove('rec');
    dire('');
  }
  const fichier = (id, fn) => {
    $(id).onchange = essayer(async e => { const f = e.target.files[0]; e.target.value = ''; if (f) await fn(f); });
  };

  fichier('photo', async f => { const c = fiche, i = await Perso.lirePhoto(f); if (c === fiche) { c.image = i; afficherFiche(); } });
  fichier('sonFichier', async f => {
    arreter(false);
    const c = fiche, s = await Perso.lireSon(f);
    if (c === fiche) { c.son = s; afficherFiche(); Sons.jouerPCM(s); }
  });
  fichier('importer', async f => {
    const n = await Perso.importer(await f.text());
    vider(); lister(); dire(`${n} carte${n > 1 ? 's' : ''} importée${n > 1 ? 's' : ''}.`);
  });
  $('voix').onclick = essayer(enregistrerVoix);
  $('ecouter').onclick = () => Sons.jouerPCM(fiche.son);
  $('retirer').onclick = () => { fiche.son = null; Sons.stop(); afficherFiche(); };
  $('annuler').onclick = vider;
  $('fiche').onsubmit = essayer(async e => {
    e.preventDefault();
    if (!fiche.image) return;
    arreter(false);
    await Perso.enregistrer([{ ...fiche, id: fiche.id || crypto.randomUUID(), date: fiche.date || Date.now(),
      nom: $('nomCarte').value.trim() || 'Ma carte' }]);
    try { navigator.storage?.persist?.().catch(() => {}); } catch {}
    vider(); lister(); dire('Carte enregistrée.');
  });
  $('exporter').onclick = essayer(async () => {
    const f = new File([Perso.exporter()], 'memory-mes-cartes.json', { type: 'application/json' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); } catch (x) { if (x.name !== 'AbortError') throw x; }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  });
  return {
    ouvrir() { vider(); lister(); dire(''); $('menu').hidden = true; $('mescartes').hidden = false; scrollTo(0, 0); },
    fermer() { vider(); Sons.stop(); $('mescartes').hidden = true; $('menu').hidden = false; }
  };
})();
