// Un jeu de prises partagé par toutes les DA. Faire une NOUVELLE édition pour chaque nouvelle série.
const studio = {
  source: 'D',
  root: 'assets/D/photod-',
  // Repères dans le cadre source 1440 × 900. Cible, abscisse et ordonnée en pixels.
  points: {
    open: [['cover',766,228],['strings',845,408],['keys',531,491],['lyre',637,737]],
    side: [['cover',772,228],['keys',434,507],['lyre',515,812]],
    top: [['strings',686,324],['pins',791,621],['keys',586,794]],
    closed: [['cover',780,165],['keys',466,377],['lyre',635,687]]
  },
  views: {open:'de trois quarts',side:'de profil',top:'du dessus',closed:'fermé'},
  photo(name){return this.root + name + '.png'}
}
