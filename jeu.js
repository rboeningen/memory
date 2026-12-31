const OBJETS = [
  ['cloche', '🔔'], ['sirene', '🚨'], ['coeur', '❤️'], ['tambour', '🥁'], ['telephone', '☎️'], ['oiseau', '🐦'],
  ['grenouille', '🐸'], ['horloge', '⏰'], ['train', '🚂'], ['vague', '🌊'], ['tonnerre', '⛈️'], ['klaxon', '🚗'],
  ['piano', '🎹'], ['trompette', '🎺'], ['abeille', '🐝'], ['fusee', '🚀'], ['goutte', '💧'], ['chouette', '🦉']
];
const AIDE = {
  images: 'Retrouve les deux images identiques.',
  sons: 'Écoute bien : retrouve les deux sons identiques.',
  mixte: 'Associe chaque image au son qui lui correspond.'
};
const $ = id => document.getElementById(id);
const opts = $('options');
let partie = null;

function melanger(t) {
  for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  return t;
}
// Thèmes : ceux qui ont des médias (themes.js, produit par outils/telecharger.py) et les dessins d'origine.
const NOMS = {
  animaux: ['Animaux', '🦁'], oiseaux: ['Oiseaux', '🐦'], instruments: ['Instruments', '🎻'], vehicules: ['Klaxons et moteurs', '🚗'],
  ferme: ['Ferme', '🐄'], maison: ['Maison', '🏠'], nature: ['Météo et nature', '⛈️'], outils: ['Outils et chantier', '🔨'],
  sports: ['Sports', '⚽'], insectes: ['Petites bêtes', '🐝'], humains: ['Bruits humains', '😂'], fete: ['Fête et ville', '🎆'],
  dessins: ['Dessins', '✏️'], tout: ['Tout mélanger', '🎲'], perso: ['Les miennes', '📷']
};
const DESSINS = OBJETS.map(([nom, image]) => ({ cle: nom, nom, image }));
const ACCENTS = { sirene: 'sirène', coeur: 'cœur', telephone: 'téléphone', fusee: 'fusée' }; // les noms des dessins servent aussi de clés de sons
const titre = c => { const n = c.photo ? c.nom : ACCENTS[c.nom] || c.nom; return n[0].toUpperCase() + n.slice(1); };
const cartesDe = t => (MEDIAS[t] || []).map(([id, nom, sec, np, ns]) =>
  ({ cle: `${t}/${id}`, nom, photo: `medias/${t}/${id}.jpg`, piste: `medias/${t}/${id}.m4a`, sec, unique: [nom, np, 's' + ns] }));
const themesPrets = Object.keys(NOMS).filter(t => MEDIAS[t] && MEDIAS[t].length >= 8);
// Un même sujet, une même photo ou un même son peut figurer dans deux thèmes : on ne le garde qu'une fois.
const sansDoublon = l => {
  const vus = new Set();
  return l.filter(c => !c.unique?.some(x => vus.has(x)) && (c.unique?.forEach(x => vus.add(x)), true));
};
const tout = () => sansDoublon(melanger([...themesPrets.flatMap(cartesDe), ...(themesPrets.length ? [] : DESSINS)]));

const lire = () => {
  const taille = +opts.taille.value;
  return { mode: opts.mode.value, taille, paires: Math.floor(taille * taille / 2), joueurs: +opts.joueurs.value, jeu: opts.jeu.value };
};
const cle = o => { const s = Reglages.signature(o.paires); return `record-${o.jeu}-${o.mode}-${o.taille}${s && '-' + s}`; };
// Mes cartes utilisables dans ce mode (il faut un son dès que le mode en joue).
const miennes = o => Perso.cartes.filter(c => o.mode === 'images' || c.son)
  .map(c => ({ cle: c.id, nom: c.nom, photo: c.image, pcm: c.son }));
function stockCartes(o) {
  if (o.jeu === 'perso') return [...melanger(miennes(o)), ...tout()];
  return o.jeu === 'tout' ? tout() : o.jeu === 'dessins' ? melanger([...DESSINS]) : sansDoublon(melanger(cartesDe(o.jeu)));
}
const choisir = o => stockCartes(o).slice(0, o.paires);
const jouerSon = c => c.pcm ? Sons.jouerPCM(c.pcm) : c.piste ? Sons.jouerFichier(c.piste) : Sons.jouer(c.nom);
const duree = c => c.pcm ? c.pcm.pcm.length / c.pcm.taux * 1000 + 300 : c.piste ? c.sec * 1000 + 300 : 0;
function dessiner(c, visible) {
  const f = c.el.querySelector('.face');
  if (visible && c.photo) {
    const i = new Image(); i.alt = ''; f.replaceChildren(i);
    if (Reglages.style !== 'console') i.src = c.photo;
    else (c.tramee ||= tramer(c.photo)).then(u => { i.src = u; }).catch(() => { i.src = c.photo; });
  } else if (visible) f.textContent = c.image;
  else f.innerHTML = icone('son', Reglages.style === 'console');
}
const stock = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
function majMenu() {
  // Les grilles trop grandes pour le thème sont désactivées.
  const n = stockCartes(lire()).length;
  let max = 4;
  for (const r of opts.taille) { r.disabled = Math.floor(r.value ** 2 / 2) > n; if (!r.disabled) max = r.value; }
  if (+opts.taille.value > +max) opts.taille.value = max;
  const o = lire(), r = stock.get(cle(o));
  Decor.afficher(o.jeu);
  let aide = AIDE[o.mode];
  if (o.jeu === 'perso') {
    const n = miennes(o).length;
    if (n < o.paires) aide += ` ${n || 'Aucune'} de tes cartes${o.mode === 'images' ? '' : ' avec son'}, le reste est fourni.`;
  }
  $('aide').firstChild.textContent = aide;
  $('resume').firstChild.textContent = Reglages.resume(o.paires);
  $('record').textContent = o.joueurs === 1 && r ? `Record : ${r} coups` : '';
  stock.set('options', JSON.stringify(o));
}

function demarrer(o) {
  if (partie) clearTimeout(partie.minuteur);
  Sons.stop();
  const objets = choisir(o);
  Sons.precharger(o.mode === 'images' ? [] : objets.filter(c => c.piste).map(c => c.piste));
  objets.forEach(c => { if (c.photo) new Image().src = c.photo; });
  const n = o.taille, cartes = melanger(objets.flatMap(objet =>
    [0, 1].map(i => ({ ...objet, reste: Reglages.nombre('touches'), son: o.mode === 'sons' || (o.mode === 'mixte' && i === 1) }))));
  if (o.mode !== 'sons' && Reglages.style === 'console') cartes.forEach(c => { if (c.photo && !c.son) (c.tramee ||= tramer(c.photo)).catch(() => {}); });
  const regles = Object.fromEntries(Object.keys(REGLES).map(k => [k, Reglages.a(k) && (Reglages.nombre(k, o.paires) || true)]));
  partie = { ...o, regles, cartes, vues: [], bloque: false, coups: 0, trouvees: 0, perdues: 0, scores: [0, 0], jokers: [1, 1], liens: [], tour: 0, minuteur: 0 };
  const milieu = n % 2 ? (n * n - 1) / 2 : -1; // nombre impair de cases : une case neutre au centre
  const boutons = cartes.map((c, k) => {
    const b = document.createElement('button'), i = milieu >= 0 && k >= milieu ? k + 1 : k;
    b.className = classesCase(i, n);
    b.innerHTML = contenuCase(i, n, Reglages.style);
    b.onclick = () => retourner(c);
    c.el = b; c.num = k + 1;
    return b;
  });
  if (milieu >= 0) {
    const v = document.createElement('div');
    v.className = 'case neutre'; v.textContent = NOMS[o.jeu][1]; v.setAttribute('aria-hidden', 'true');
    boutons.splice(milieu, 0, v);
  }
  $('grille').innerHTML = '<svg class="ciel" aria-hidden="true"></svg>'; $('grille').append(...boutons);
  $('joker').hidden = !regles.joker;
  $('menu').hidden = true; $('jeu').hidden = false; document.body.classList.remove('defile'); scrollTo(0, 0);
  nouveauTour(); disposer(); majEtat();
  if (regles.oeil) {
    const p = partie; p.bloque = true;
    cartes.forEach(c => { dessiner(c, !c.son); c.el.classList.add('vue'); });
    p.minuteur = setTimeout(() => { cartes.forEach(cacher); p.bloque = false; majEtat(); }, 1500 + 200 * p.paires);
  }
}
const cacher = c => c.el.classList.remove('vue');
function montrer(c) {
  dessiner(c, !c.son);
  c.el.classList.add('vue');
  if (c.son) jouerSon(c);
}
const libres = () => partie.cartes.filter(c => !c.trouvee && !c.perdue);
// Cases grisées du tour : il reste toujours au moins une paire entière jouable.
function nouveauTour() {
  const l = libres(), n = partie.regles.gris ? Math.min(partie.regles.gris, l.length / 2 - 1) : 0;
  partie.cartes.forEach(c => { c.gris = false; });
  if (n > 0) melanger(l).slice(0, n).forEach(c => { c.gris = true; });
}
function retourner(c) {
  const p = partie;
  if (c.trouvee) { if (p.mode !== 'images' && !p.bloque) jouerSon(c); return; }
  if (p.bloque || c.gris || c.perdue) return;
  if (p.vues.includes(c)) { if (c.son) jouerSon(c); return; } // réécouter ne coûte rien
  p.cartes.forEach(x => x.el.classList.remove('indice'));
  c.reste--; montrer(c); p.vues.push(c);
  if (p.vues.length === 2) {
    p.bloque = true; p.coups++;
    const [a, b] = p.vues, ok = a.cle === b.cle;
    p.minuteur = setTimeout(() => resoudre(a, b, ok), b.son ? Math.max(1500, duree(b)) : ok ? 450 : 950);
  }
  majEtat();
}
function resoudre(a, b, ok) {
  const p = partie;
  if (ok) {
    [a, b].forEach(x => { x.trouvee = true; x.el.classList.add('trouvee'); dessiner(x, true); });
    p.liens.push([a, b]); p.trouvees++; p.scores[p.tour]++;
  } else {
    [a, b].forEach(cacher);
    if (p.regles.touches) for (const x of [a, b]) if (x.reste <= 0 && !x.perdue) {
      p.cartes.forEach(y => { if (y.cle === x.cle) y.perdue = true; }); p.perdues++;
    }
    if (p.joueurs === 2) p.tour = 1 - p.tour;
  }
  p.vues = [];
  const suite = () => {
    p.bloque = false; nouveauTour(); majEtat();
    if (p.trouvees + p.perdues === p.paires || (p.regles.tours && p.coups >= p.regles.tours)) terminer();
  };
  if (!ok && p.regles.echange && libres().length > 1) { majEtat(); p.minuteur = setTimeout(() => { echanger(); suite(); }, 300); } // une fois les cases refermées
  else suite();
}
function echanger() {
  const [a, b] = melanger(libres()), A = a.el.getBoundingClientRect(), B = b.el.getBoundingClientRect(), r = document.createComment('');
  a.el.replaceWith(r); b.el.replaceWith(a.el); r.replaceWith(b.el);
  const va = (e, x, y) => e.animate([{ transform: `translate(${x}px,${y}px)`, zIndex: 2 }, { transform: 'none', zIndex: 2 }], { duration: 480, easing: 'ease-in-out' });
  va(a.el, A.x - B.x, A.y - B.y); va(b.el, B.x - A.x, B.y - A.y);
}
$('joker').onclick = () => {
  const p = partie, v = p.vues[0];
  if (p.vues.length !== 1 || p.bloque || !p.jokers[p.tour]) return;
  const bonne = p.cartes.find(c => c !== v && c.cle === v.cle);
  p.jokers[p.tour]--; bonne.gris = false; // le joker débloque la bonne case si elle était grisée
  [bonne, ...melanger(libres().filter(c => c !== v && c !== bonne && !c.gris)).slice(0, 2)].forEach(c => c.el.classList.add('indice'));
  majEtat();
};
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
function majEtat() {
  const p = partie, t = p.regles.tours ? pluriel(Math.max(0, p.regles.tours - p.coups), 'tour') : pluriel(p.coups, 'coup');
  const perdues = p.perdues ? `, ${pluriel(p.perdues, 'perdue')}` : '';
  $('etat').innerHTML = p.joueurs === 2
    ? `<b>Joueur ${p.tour + 1}</b><span>${p.scores[0]} – ${p.scores[1]}${p.regles.tours ? `, reste ${t}` : ''}${perdues}</span>`
    : `<b>${t}</b><span>${p.trouvees}/${p.paires} paires${perdues}</span>`;
  $('joker').disabled = p.vues.length !== 1 || p.bloque || !p.jokers[p.tour];
  for (const c of p.cartes) {
    const jeu = !c.trouvee && !c.perdue, pts = c.el.lastChild, vue = c.el.classList.contains('vue');
    c.el.classList.toggle('gris', !!c.gris); c.el.classList.toggle('perdue', !!c.perdue); c.el.disabled = !!(c.gris || c.perdue);
    pts.innerHTML = p.regles.touches && jeu ? '<i></i>'.repeat(Math.max(0, c.reste)) : '';
    pts.classList.toggle('dernier', c.reste === 1);
    c.el.setAttribute('aria-label', `Carte ${c.num}, ` + (c.trouvee ? `${c.nom}, trouvée` : c.perdue ? 'cassée' : c.gris ? 'grisée' : vue ? (c.son ? 'son' : c.nom) : 'cachée')
      + (p.regles.touches && jeu ? `, ${pluriel(c.reste, 'touche')}` : ''));
  }
  tracer();
}
function tracer() { // constellations du planétarium
  const m = c => [c.el.offsetLeft + c.el.offsetWidth / 2, c.el.offsetTop + c.el.offsetHeight / 2];
  $('grille').querySelector('.ciel').innerHTML = Reglages.style !== 'planetarium' ? '' : partie.liens.map(([a, b]) => {
    const [x, y] = m(a), [u, v] = m(b); return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}"/>`;
  }).join('');
}
function terminer() {
  const p = partie, [a, b] = p.scores, tout = p.trouvees === p.paires;
  if (p.joueurs === 2) {
    $('finTitre').textContent = a === b ? 'Égalité !' : `Joueur ${a > b ? 1 : 2} gagne !`;
    $('finTexte').textContent = `${pluriel(Math.max(a, b), 'paire')} à ${Math.min(a, b)}`;
  } else if (!tout) {
    $('finTitre').textContent = p.trouvees + p.perdues === p.paires ? 'Partie finie' : 'Plus de tours !';
    $('finTexte').textContent = `${p.trouvees} sur ${p.paires} paires trouvées`;
  } else {
    const r = +stock.get(cle(p)), nouveau = !r || p.coups < r;
    if (nouveau) stock.set(cle(p), p.coups);
    $('finTitre').textContent = nouveau ? 'Nouveau record !' : 'Bravo !';
    $('finTexte').textContent = pluriel(p.coups, 'coup') + (nouveau ? '' : ` (record : ${r})`);
  }
  if (tout || p.joueurs === 2) Sons.jouer('gagne');
  $('fin').showModal();
}
// Grille aussi grande que l'écran le permet.
function disposer() {
  if (!partie || $('jeu').hidden) return;
  const z = $('zone'), s = getComputedStyle(z);
  poserGrille($('grille'), z.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - 16, z.clientHeight - 16, partie.taille);
  tracer();
}
function menu() {
  if (partie) clearTimeout(partie.minuteur);
  Sons.stop(); $('fin').close(); document.body.classList.add('defile');
  $('jeu').hidden = true; $('menu').hidden = false; majMenu();
}

// Bibliothèque : toutes les cartes d'un thème, à regarder et à écouter.
let finEcoute = 0;
const finir = () => { clearTimeout(finEcoute); document.querySelector('#planche .joue')?.classList.remove('joue'); };
function afficherBiblio() {
  finir(); Sons.stop(); Sons.precharger([]);
  const t = $('themeBiblio').value;
  const cartes = t === 'perso' ? miennes({ mode: 'images' }) : t === 'dessins' ? [...DESSINS] : cartesDe(t);
  cartes.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  Decor.afficher(t);
  $('titreBiblio').textContent = `${NOMS[t][0]} : ${cartes.length} carte${cartes.length > 1 ? 's' : ''}`;
  $('planche').replaceChildren(...cartes.map(c => {
    const b = document.createElement('button'), v = document.createElement(c.photo ? 'img' : 'em');
    if (c.photo) { v.loading = 'lazy'; v.alt = ''; v.src = c.photo; } else v.textContent = c.image;
    const muette = t === 'perso' && !c.pcm;
    b.append(v, titre(c) + (muette ? ' (sans son)' : ''));
    b.onclick = () => {
      finir(); Sons.stop();
      if (muette) return;
      b.classList.add('joue'); jouerSon(c);
      finEcoute = setTimeout(finir, duree(c) || 1500);
    };
    return b;
  }));
  scrollTo(0, 0);
}
$('voirBiblio').onclick = () => {
  const l = [...themesPrets, 'dessins', ...(Perso.cartes.length ? ['perso'] : [])];
  $('themeBiblio').replaceChildren(...l.map(t => new Option(`${NOMS[t][1]} ${NOMS[t][0]}`, t)));
  $('themeBiblio').value = l.includes(opts.jeu.value) ? opts.jeu.value : l[0];
  $('menu').hidden = true; $('biblio').hidden = false;
  afficherBiblio();
};
$('themeBiblio').onchange = afficherBiblio;
$('retourBiblio').onclick = () => {
  finir(); Sons.stop(); $('planche').replaceChildren();
  $('biblio').hidden = true; $('menu').hidden = false; majMenu(); scrollTo(0, 0);
};

$('themes').replaceChildren(...[...themesPrets, 'dessins', ...(themesPrets.length ? ['tout'] : []), 'perso'].map((t, i) => {
  const l = document.createElement('label');
  l.innerHTML = `<input type="radio" name="jeu" value="${t}"${i ? '' : ' checked'}><span class="bt"><em>${NOMS[t][1]}</em>${NOMS[t][0]}</span>`;
  return l;
}));
$('lienCredits').hidden = !themesPrets.length;
try {
  const o = JSON.parse(stock.get('options'));
  if (o) for (const k of ['mode', 'taille', 'joueurs', 'jeu']) if (o[k]) opts[k].value = o[k];
} catch {}
document.body.classList.add('defile');
opts.onchange = majMenu;
opts.onsubmit = e => { e.preventDefault(); Sons.init().catch(() => {}); demarrer(lire()); };
$('voirReglages').onclick = () => Reglages.ouvrir(lire().paires, majMenu);
$('gerer').onclick = EcranPerso.ouvrir;
$('retourCartes').onclick = () => {
  EcranPerso.fermer();
  if (Perso.cartes.length) opts.jeu.value = 'perso';
  majMenu();
};
$('retour').onclick = $('finMenu').onclick = menu;
$('rejouer').onclick = () => demarrer(lire());
$('encore').onclick = () => { $('fin').close(); demarrer(lire()); };
new ResizeObserver(disposer).observe($('zone'));
majMenu();
Perso.ouvrir().then(majMenu).catch(e => console.error('Cartes personnelles indisponibles', e));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.error('Hors ligne indisponible', e));
// Copie les médias en arrière-plan pour jouer hors ligne, un par un, sauf en mode économie de données.
async function toutGarder() {
  if (!('serviceWorker' in navigator) || navigator.connection?.saveData) return;
  await navigator.serviceWorker.ready;
  const c = await caches.open('medias-2'), deja = new Set((await c.keys()).map(r => new URL(r.url).pathname));
  for (const x of themesPrets.flatMap(cartesDe)) for (const u of [x.photo, x.piste])
    if (!deja.has(new URL(u, location.href).pathname)) await c.add(u);
}
setTimeout(() => toutGarder().catch(e => console.warn('Copie hors ligne interrompue', e)), 4000);
