// Réglages de l'utilisateur : style visuel, règles bonus, volume. Gardés sur l'appareil.
const REGLES = {
  tours: { nom: 'Tours limités', aide: 'La partie s’arrête quand il n’en reste plus. Le nombre suit la taille de la grille.' },
  touches: { nom: 'Touches par case', aide: 'Une case épuisée casse et sa paire est perdue.', min: 2, max: 8 },
  gris: { nom: 'Cases grisées', aide: 'Bloquées au hasard, elles changent à chaque tour.', min: 1, max: 6 },
  echange: { nom: 'Cases qui bougent', aide: 'Après une erreur, deux cases échangent leur place.' },
  oeil: { nom: 'Coup d’œil', aide: 'Tout est visible quelques secondes au départ.' },
  joker: { nom: 'Joker', aide: 'Une fois par joueur : trois cases s’allument, dont la bonne.' }
};
const Reglages = (() => {
  const $ = id => document.getElementById(id);
  // ratio : tours accordés par paire, pour rester jouable quand la grille change
  const r = { style: 'classique', volume: 1, ratio: 2, n: { touches: 4, gris: 1 }, actives: [] };
  try {
    const l = JSON.parse(localStorage.getItem('reglages')) || {};
    if (l.style === 'classique' || STYLES_VALIDES.some(s => s.id === l.style)) r.style = l.style;
    if (l.volume >= 0 && l.volume <= 1) r.volume = l.volume;
    if (l.ratio >= 1 && l.ratio <= 6) r.ratio = l.ratio;
    for (const k in r.n) if (l.n?.[k] >= REGLES[k].min && l.n[k] <= REGLES[k].max) r.n[k] = l.n[k];
    if (Array.isArray(l.actives)) r.actives = Object.keys(REGLES).filter(k => l.actives.includes(k));
  } catch {}
  const garder = () => { try { localStorage.setItem('reglages', JSON.stringify(r)); } catch {} };
  let paires = 8, fini = () => {};
  const tours = p => Math.max(p, Math.round(r.ratio * p));
  const nombre = (k, p) => k === 'tours' ? tours(p) : r.n[k];
  const actives = () => r.actives.map(k => k === 'tours' || r.n[k] ? `${REGLES[k].nom.toLowerCase()} (${nombre(k, paires)})` : REGLES[k].nom.toLowerCase());

  function toile() { $('toile').innerHTML = TOILES[r.style]?.(innerWidth, innerHeight) || ''; }
  function habiller() {
    const b = document.body;
    b.classList.remove('classique', ...STYLES.map(s => s.id)); b.classList.add(r.style);
    b.classList.toggle('touches', r.actives.includes('touches'));
    toile();
    document.querySelectorAll('[data-ic]').forEach(e => { e.innerHTML = icone(e.dataset.ic, r.style === 'console'); });
    document.querySelector('meta[name=theme-color]').content = STYLES.find(s => s.id === r.style)?.couleurs.split(' ')[0] || '#12382f';
  }
  function volume(v) {
    r.volume = v; Sons.regler(v);
    document.querySelectorAll('.vol input').forEach(i => { i.value = v * 100; i.style.setProperty('--v', v * 100 + '%'); });
  }
  function afficher() {
    $('styles').replaceChildren(...[{ id: 'classique', nom: 'Classique', couleurs: '#12382f #f4b942 #fff8e8' }, ...STYLES_VALIDES].map(s => {
      const l = document.createElement('label');
      l.innerHTML = `<input type="radio" name="style" value="${s.id}"${s.id === r.style ? ' checked' : ''}><span class="bt"><span class="pastille">${s.couleurs.split(' ').map(c => `<i style="background:${c}"></i>`).join('')}</span>${s.nom}</span>`;
      l.firstChild.onchange = () => { r.style = s.id; garder(); habiller(); };
      return l;
    }));
    $('regles').replaceChildren(...Object.entries(REGLES).map(([k, g]) => {
      const d = document.createElement('div'); d.className = 'regle';
      d.innerHTML = `<label><input type="checkbox"${r.actives.includes(k) ? ' checked' : ''}><span class="bt"><span data-ic="${k}" style="display:flex"></span>${g.nom}</span></label>`
        + (k === 'tours' || g.min ? `<div class="pas lis"><button type="button" class="bt" aria-label="Moins : ${g.nom}">−</button><output>${nombre(k, paires)}</output><button type="button" class="bt" aria-label="Plus : ${g.nom}">+</button></div>` : '')
        + `<p><span class="lis">${g.aide}</span></p>`;
      const c = d.querySelector('input'), basculer = oui => { c.checked = oui; r.actives = Object.keys(REGLES).filter(x => x === k ? oui : r.actives.includes(x)); garder(); document.body.classList.toggle('touches', r.actives.includes('touches')); };
      c.onchange = () => basculer(c.checked);
      d.querySelectorAll('.pas .bt').forEach((b, i) => { b.onclick = () => {
        const s = i ? 1 : -1;
        if (k === 'tours') r.ratio = Math.min(5 * paires, Math.max(paires, tours(paires) + s)) / paires;
        else r.n[k] = Math.min(g.max, Math.max(g.min, r.n[k] + s));
        d.querySelector('output').textContent = nombre(k, paires); basculer(true);
      }; });
      return d;
    }));
    habiller();
  }
  $('retourReglages').onclick = () => { $('reglages').hidden = true; $('menu').hidden = false; scrollTo(0, 0); fini(); };
  document.querySelectorAll('.vol input').forEach(i => { i.oninput = () => volume(i.value / 100); i.onchange = garder; });
  let attente; addEventListener('resize', () => { clearTimeout(attente); attente = setTimeout(toile, 200); });
  volume(r.volume); habiller();
  return {
    get style() { return r.style; },
    a: k => r.actives.includes(k), nombre,
    // Signature des règles : un record n'est comparé qu'à des parties jouées avec les mêmes.
    signature: p => r.actives.map(k => k + (k === 'tours' || r.n[k] ? nombre(k, p) : '')).join('+'),
    resume(p) { paires = p; const l = actives(); return `Style : ${STYLES.find(s => s.id === r.style)?.nom || 'Classique'}. ${l.length ? 'Bonus : ' + l.join(', ') + '.' : 'Aucun bonus.'}`; },
    ouvrir(p, retour) { paires = p; fini = retour; $('menu').hidden = true; $('reglages').hidden = false; afficher(); scrollTo(0, 0); }
  };
})();
