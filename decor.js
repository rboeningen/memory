// Fond animé selon le thème. Mouvements : vole (traverse), monte, tombe, roule (en bas), palpite (sur place).
const DECORS = {
  dessins: [165, ['monte', '🔔⭐💧🎈']],
  animaux: [95, ['roule', '🐘🦁🐕🐎🦊'], ['monte', '🍃🌿']],
  oiseaux: [200, ['vole', '🐦🕊️🦅🦆🦉'], ['tombe', '🪶']],
  instruments: [265, ['monte', '🎵🎶🎼🎵🎶']],
  vehicules: [215, ['roule', '🚗🚌🚒🚲🚜🚓'], ['vole', '✈️☁️🚁']],
  ferme: [75, ['roule', '🐄🐖🐓🐑🚜'], ['tombe', '🌾']],
  maison: [25, ['palpite', '💡🕰️🔑☕🪑🧺']],
  nature: [185, ['tombe', '💧❄️🍂💧🍁'], ['vole', '☁️☁️']],
  outils: [35, ['palpite', '🔧🔨🪛⚙️🪚⚙️'], ['roule', '🚜']],
  sports: [145, ['rebondit', '⚽🏀🎾🏐🏈']],
  insectes: [110, ['vole', '🐝🦋🐞🪰🦋'], ['monte', '🌿']],
  humains: [335, ['monte', '😂👏😴🤧❤️😮']],
  fete: [290, ['monte', '🎈🎈🎈'], ['palpite', '🎆✨🎇🎆']],
  tout: [165, ['vole', '🐦🐝✈️'], ['roule', '🚗🐘'], ['monte', '🎵🎈']],
  perso: [350, ['monte', '❤️⭐📷🎤']]
};
const Decor = (() => {
  let actuel;
  const hasard = (a, b) => a + Math.random() * (b - a);
  return { afficher(theme) {
    if (theme === actuel) return;
    actuel = theme;
    const [teinte, ...groupes] = DECORS[theme] || DECORS.dessins;
    document.documentElement.style.setProperty('--h', teinte);
    const objets = groupes.flatMap(([mouvement, signes]) => {
      const l = [...new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(signes)].map(s => s.segment);
      return [...l, ...l].slice(0, Math.max(l.length, Math.ceil(12 / groupes.length))).map(s => [mouvement, s]);
    });
    document.getElementById('decor').replaceChildren(...objets.map(([mouvement, signe], i) => {
      const e = document.createElement('i'), s = document.createElement('b');
      e.className = mouvement; s.textContent = signe;
      const d = { vole: 24, monte: 20, tombe: 17, roule: 26, palpite: 7, rebondit: 18 }[mouvement] * hasard(.8, 1.4);
      e.style.setProperty('--d', d + 's');
      e.style.setProperty('--r', -hasard(0, d) + 's'); // déjà réparti à l'écran au départ
      // positions étagées pour éviter les paquets
      e.style.setProperty('--x', ((i + hasard(.1, .7)) / objets.length * 94) + 'vw');
      e.style.setProperty('--y', ((i * 5 % objets.length + hasard(.1, .7)) / objets.length * 88) + 'vh');
      e.style.fontSize = hasard(26, 46) + 'px';
      e.append(s);
      return e;
    }));
  } };
})();
