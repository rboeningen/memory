// Styles visuels, communs au jeu et aux maquettes. L'habillage est dans styles.css.
const ICONES = { // tracés 24x24, habillés par chaque style
  note: 'M9 18V5l11-2v13 M9 18a3 3 0 1 1-3-3a3 3 0 0 1 3 3 M20 16a3 3 0 1 1-3-3a3 3 0 0 1 3 3',
  etoile: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.4 6.4 20.4l1.1-6.3L3 9.700l6.200-.9z',
  lune: 'M19 15A8.500 8.500 0 1 1 10 4A7 7 0 0 0 19 15z',
  coeur: 'M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0 1 12 7A4.500 4.500 0 0 1 21 8.500C21 12 19 15 12 20z',
  son: 'M4 9h4l5-5v16l-5-5H4z M16.500 9a4 4 0 0 1 0 6 M19 6a8 8 0 0 1 0 12',
  image: 'M3 5h18v14H3z M3 16l5-5 4 4 3-3 6 5 M16 9h.01',
  mixte: 'M3 4h10v10H3z M3 12l4-4 6 6 M14 20a2 2 0 1 1-2-2a2 2 0 0 1 2 2V11l6-2',
  tours: 'M19 8A8 8 0 1 0 20 13 M20 3v6h-6',
  touches: 'M9 12V5a2 2 0 0 1 4 0v6l5 1.500q2 .6 1.500 2.700L18 21H10L5.500 15q1.500-2 3.500 0z',
  gris: 'M6 11h12v9H6z M8.500 11V8a3.500 3.500 0 0 1 7 0v3',
  echange: 'M4 8h15l-4-4 M20 16H5l4 4',
  oeil: 'M2 12Q12 1 22 12Q12 23 2 12z M12 9a3 3 0 1 1 0 6a3 3 0 1 1 0-6',
  joker: 'M12 2v6 M12 16v6 M2 12h6 M16 12h6 M5 5l4 4 M15 15l4 4 M19 5l-4 4 M9 15l-4 4',
  menu: 'M4 6h16 M4 12h16 M4 18h16'
};
const PIX = {};
function icone(nom, pixel) {
  if (!pixel) return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONES[nom]}"/></svg>`;
  if (!PIX[nom]) { // même tracé, réduit à 13 pixels de côté
    const c = document.createElement('canvas'); c.width = c.height = 13;
    const x = c.getContext('2d', { willReadFrequently: true }); x.scale(13 / 24, 13 / 24); x.lineWidth = 2.300; x.stroke(new Path2D(ICONES[nom]));
    const d = x.getImageData(0, 0, 13, 13);
    let r = ''; for (let i = 0; i < 169; i++) if (d.data[i * 4 + 3] > 105) r += `M${i % 13} ${Math.floor(i / 13)}h1v1h-1z`;
    PIX[nom] = `<svg viewBox="0 0 13 13" shape-rendering="crispEdges" aria-hidden="true"><path d="${r}"/></svg>`;
  }
  return PIX[nom];
}
// Photo en quatre teintes tramées, pour la console.
function tramer(url) {
  return new Promise((ok, ko) => {
    const im = new Image();
    im.onload = () => {
      const N = 44, c = document.createElement('canvas'); c.width = c.height = N;
      const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, N, N);
      const d = x.getImageData(0, 0, N, N), p = d.data, L = [];
      for (let i = 0; i < p.length; i += 4) L.push(.3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2]);
      const tri = [...L].sort((a, b) => a - b), bas = tri[N * N * .04 | 0], haut = tri[N * N * .96 | 0];
      const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], T = [[31, 36, 28], [77, 87, 60], [139, 152, 109], [202, 211, 168]];
      L.forEach((l, i) => {
        const v = Math.max(0, Math.min(.999, (l - bas) / (haut - bas || 1))) * 3, s = (B[(i / N | 0) % 4 * 4 + i % N % 4] + .5) / 16;
        const t = T[Math.min(3, Math.floor(v) + (v % 1 > s ? 1 : 0))]; [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]] = t;
      });
      x.putImageData(d, 0, 0); ok(c.toDataURL());
    };
    im.onerror = ko; im.src = url;
  });
}
// Toiles de fond dessinées ; (L, H) : taille de la zone à couvrir.
const au = n => Math.floor(Math.random() * n);
const TOILES = {
  papier: () => `<svg viewBox="0 0 340 660" preserveAspectRatio="none"><g class="feuilles">
    <path fill="#1f45b5" d="M-20-10L150-14 128 40 170 78 96 96 104 150 40 128-20 170z"/>
    <path fill="#f0662a" d="M360 60L300 84 316 128 258 150 296 190 262 236 318 244 360 300z"/>
    <path fill="#157a4a" d="M-10 420q30-50 24-96q34 30 28 84q30-26 66-22q-22 44-60 52q40 6 58 40q-46 14-74-10q6 50-20 82z"/>
    <path fill="#f5b81f" d="M360 470L280 452 292 510 214 528 262 572 206 612 268 624 250 680 360 680z"/>
    <path fill="#1f45b5" d="M-10 600L60 574 84 616 132 604 140 680-10 680z"/></g></svg>`,
  planetarium: (L, H) => {
    let s = '';
    for (let i = 0; i < L * H / 1700; i++) {
      const X = au(L), Y = Math.round(Math.random() ** 2 * H * .8); if (Y < 105 && Math.abs(X - L / 2) < 110) continue;
      s += `<circle cx="${X}" cy="${Y}" r="${[.5, .7, .9, 1.4][au(4)]}" opacity="${(.35 + Math.random() * .65).toFixed(2)}"/>`;
    }
    return `<svg viewBox="0 0 ${L} ${H}"><g stroke="none" fill="#fff3d9">${s}</g><svg y="${H - 110}" width="${L}" height="110" viewBox="0 550 340 110" preserveAspectRatio="none"><g stroke="none"><path fill="#16283f" d="M0 588q50-30 104-12t96-14 140 8v90H0z"/><path fill="#0a1626" d="M0 622q70-34 150-10t190-16v64H0z"/></g></svg>
      <g transform="translate(${L * .75 - 20} ${H - 70})" fill="#0a1626" stroke="none"><path d="M0 14a20 20 0 0 1 40 0v14H0z"/><path stroke="#0a1626" stroke-width="5" d="M20 6L38-14"/></g></svg>`;
  },
  jukebox: () => `<svg viewBox="0 0 340 660" preserveAspectRatio="none"><g fill="none">
    <path fill="#8d2020" stroke="none" d="M0 0h340v660H0z"/><path fill="#2a0a0e" d="M24 670V190Q24 100 170 100T316 190V670z" stroke="#d9d3c5" stroke-width="3" vector-effect="non-scaling-stroke"/>
    <path stroke="#e8892b" stroke-width="9" vector-effect="non-scaling-stroke" d="M11 670V186Q11 87 170 87T329 186V670"/><path stroke="#ffe6ad" stroke-width="3" vector-effect="non-scaling-stroke" d="M11 670V186Q11 87 170 87T329 186V670"/></g></svg>`,
  vitrail: (L, H) => { // rosace : couronnes de verre autour du centre de l'écran
    const C = ['#8f1d35', '#1f3f8a', '#1d6b4f', '#b8791a', '#5a2a78', '#2b7390'], R = [0, 70, 150, 240, 340, 460, 620, 900, 1300], x = L / 2, y = H * .46;
    const p = (r, a) => `${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`;
    let s = '';
    for (let k = 1; k < R.length && R[k - 1] < Math.hypot(L, H) / 1.8; k++) {
      const n = k < 3 ? 12 : k < 5 ? 16 : 24, d = k % 2 * Math.PI / n;
      for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI + d, b = a + 2 * Math.PI / n, m = (a + b) / 2; s += `<path fill="${C[(i * (k % 3 + 1) + k * 2) % 6]}" d="M${p(R[k - 1], a)}L${p(R[k], a)}Q${p(R[k] * 1.13, m)} ${p(R[k], b)}L${p(R[k - 1], b)}z"/>`; }
    }
    return `<svg viewBox="0 0 ${L} ${H}"><g stroke="#0c0a10" stroke-width="5">${s}</g></svg>`;
  },
  azulejos: () => `<svg><defs><pattern id="faience" width="76" height="76" patternUnits="userSpaceOnUse"><path fill="#eef2f1" stroke="none" d="M0 0h76v76H0z"/><g fill="none" stroke="#7fa0cf" stroke-width="5"><circle r="26"/><circle cx="76" r="26"/><circle cy="76" r="26"/><circle cx="76" cy="76" r="26"/></g><path fill="#7fa0cf" stroke="none" d="M38 14q5 19 24 24q-19 5-24 24q-5-19-24-24q19-5 24-24z"/><circle cx="38" cy="38" r="5" fill="#f0c96a" stroke="none"/><path stroke="#c9d3d6" stroke-width="1.500" d="M0 0h76M0 0v76"/></pattern></defs><rect width="100%" height="100%" fill="url(#faience)" stroke="none"/></svg>`
};
const STYLES = [
  { id: 'timbres', couleurs: '#1b1d1f #a63324 #f7f4ea', valide: true, nom: 'Album de timbres', media: 'oiseaux', toile: 'Pages noires d’un album, bandes de cristal', boutons: 'Étiquettes dentelées', police: 'Zilla Slab', pictos: 'Gravés, trait fin', volume: 'Plat, papier posé', plus: 'Une paire trouvée reçoit le cachet de la poste.' },
  { id: 'cubes', couleurs: '#dcb279 #d5402b #2368a8', valide: true, nom: 'Cubes en bois', media: 'ferme', toile: 'Plateau de hêtre veiné', boutons: 'Blocs peints à tranche épaisse', police: 'Caprasimo', pictos: 'Pleins, arrondis', volume: 'Très fort, on voit la tranche', plus: 'Le cube s’enfonce sous le doigt.' },
  { id: 'console', couleurs: '#cad3a8 #8b986d #1f241c', valide: true, nom: 'Console de poche', media: 'vehicules', toile: 'Écran à cristaux liquides, pixels visibles', boutons: 'Cadres carrés, inversés à l’appui', police: 'Pixelify Sans', pictos: 'Pixels, 13 × 13', volume: 'Aucun', plus: 'Les photos passent en quatre teintes : plus difficile.' },
  { id: 'papier', couleurs: '#f6c3bd #1f45b5 #f5b81f', valide: true, nom: 'Papier découpé', media: 'animaux', toile: 'Grandes formes découpées et superposées', boutons: 'Coupés aux ciseaux, jamais droits', police: 'Bowlby One', pictos: 'Très épais, anguleux', volume: 'Léger, feuilles empilées', plus: 'Chaque case a sa propre découpe.' },
  { id: 'planetarium', couleurs: '#071327 #3f6a7c #fff3d9', valide: true, nom: 'Planétarium', media: 'nature', toile: 'Ciel étoilé au-dessus des collines', boutons: 'Contours fins, bouts ronds', police: 'Josefin Sans', pictos: 'Filaires, un seul trait', volume: 'Lumière au lieu d’ombre', plus: 'Les paires trouvées dessinent des constellations.' },
  { id: 'jukebox', couleurs: '#8d2020 #f7a82e #2a0a0e', valide: true, nom: 'Juke-box', media: 'instruments', toile: 'Arches lumineuses, bordeaux et ambre', boutons: 'Touches ivoire bombées', police: 'Pacifico et Barlow', pictos: 'Trait moyen, rouge', volume: 'Fort et brillant', plus: 'Le disque tourne dans sa pochette quand on le choisit.' },
  { id: 'vitrail', valide: true, nom: 'Vitrail', media: 'fete', couleurs: '#17131f #a3203a #e8b23a', toile: 'Rosace de verre sertie de plomb', boutons: 'Verre teinté, cases en ogive', police: 'Cinzel', pictos: 'Trait moyen, couleur du plomb', volume: 'Transparent, la lumière vient de derrière', plus: 'Une paire trouvée s’illumine.' },
  { id: 'ardoise', valide: true, nom: 'Tableau d’école', media: 'humains', couleurs: '#2b4a3d #f4f1e4 #f5dd6b', toile: 'Tableau vert mal effacé, cadre en bois', boutons: 'Tracés à la craie, un peu de travers', police: 'Gochi Hand', pictos: 'À la craie de couleur', volume: 'Aucun, tout est dessiné', plus: 'Une case grisée est un coup d’éponge.' },
  { id: 'azulejos', valide: true, nom: 'Azulejos', media: 'maison', couleurs: '#f4f6f3 #1d4e9e #f0b52c', toile: 'Mur de faïence portugaise', boutons: 'Plaques émaillées', police: 'Cormorant', pictos: 'Peints en bleu', volume: 'Émail brillant, joints fins', plus: 'Les cases se touchent et forment un seul motif.' },
  { id: 'jean', valide: true, nom: 'Jean et boutons', media: 'outils', couleurs: '#2f4b73 #e0912f #b5713a', toile: 'Toile de jean, poche surpiquée', boutons: 'Pièces de cuir cousues', police: 'Alfa Slab One', pictos: 'Brodés, trait épais', volume: 'Moyen, matières cousues', plus: 'Les cases sont de vrais boutons, le volume une fermeture éclair.' },
  { id: 'bonbons', valide: true, nom: 'Bonbons', media: 'sports', couleurs: '#f9b4cc #e0245e #7cb518', toile: 'Papier rayé de confiserie', boutons: 'Gelée brillante, très ronde', police: 'Chango', pictos: 'Pleins, blancs', volume: 'Très fort, gélatineux', plus: 'La case s’écrase et rebondit quand on la touche.' },
  { id: 'gare', valide: true, nom: 'Tableau de gare', media: 'vehicules', couleurs: '#17468c #17191c #f7c600', toile: 'Panneau bleu émaillé et rivets', boutons: 'Plaques de signalisation', police: 'Barlow Condensed', pictos: 'Trait net, jaunes', volume: 'Léger, volets mécaniques', plus: 'Les cases basculent comme les volets des départs.' }
];
const STYLES_VALIDES = STYLES.filter(s => s.valide);
// Taille des cases : la plus grande possible dans L x H. Les proportions viennent du style (styles.css).
function poserGrille(grille, L, H, n, max = 170) {
  const s = getComputedStyle(grille), v = (k, d) => parseFloat(s.getPropertyValue(k)) || d, ex = v('--ex', .12), ey = v('--ey', .12), pad = v('--pad', 0);
  const t = Math.min(L / (n + (n - 1) * ex + 2 * pad), H / (n * v('--hr', 1) + (n - 1) * ey + 2 * pad + .16), max);
  grille.style.setProperty('--t', Math.max(20, Math.floor(t * 2) / 2) + 'px');
  grille.style.gridTemplateColumns = `repeat(${n}, var(--t))`;
}
// Intérieur d'une case ; le motif du dos dépend seulement de la position, il ne trahit rien.
const classesCase = (i, n) => `case c${(i % n + Math.floor(i / n)) % 4} d${(i * 7) % 5}`;
const contenuCase = (i, n, style) => `<span class="boite"><span class="dos">${icone(['note', 'etoile', 'lune', 'coeur'][(i % n + Math.floor(i / n)) % 4], style === 'console')}<small>${style === 'jukebox' || style === 'gare' ? 'ABCDEFGH'[Math.floor(i / n)] + (i % n + 1) : i + 1}</small></span><span class="face"></span><span class="cachet"></span></span><span class="pts"></span>`;
