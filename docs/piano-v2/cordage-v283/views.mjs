// The interactive views and the comparison use the same camera anchors.
export const views = [
  {
    id: "nappes",
    name: "Cuivre sur acier",
    short: "Croisement",
    query:
      "configuration=demonte&piece=strings&macro=1&cadre=-0.261,0.907,-0.056,-1.167,0.978,15.7",
    photo:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Grand_piano_string_-_Copper_and_Steel_Strings%2C_at_piano_shop_Steinway_Pianos_of_Calgary.jpg/960px-Grand_piano_string_-_Copper_and_Steel_Strings%2C_at_piano_shop_Steinway_Pianos_of_Calgary.jpg",
    credit: "Rhona-Mae Arca",
    license: "https://creativecommons.org/licenses/by/2.0/",
    source:
      "https://commons.wikimedia.org/wiki/File:Grand_piano_string_-_Copper_and_Steel_Strings,_at_piano_shop_Steinway_Pianos_of_Calgary.jpg",
    model: "Piano à queue · Calgary",
    desc: "Cordes graves filées passant au-dessus de groupes de cordes plus fines.",
    note: "Suivez une corde cuivrée au-dessus des fils d’acier. Le filage doit rester lisible dans le reflet, même en rotation.",
    limit:
      "La photo est prise presque dans le plan des cordes. Le modèle D est vu de plus haut et de plus près. La disposition des unissons varie selon le piano.",
  },
  {
    id: "filage",
    name: "Là où le cuivre commence",
    short: "Filage",
    query:
      "configuration=demonte&piece=strings&macro=1&cadre=-0.3019,0.909,-0.502,-1.934,1.155,28.2",
    photo: "https://piano-strings.com/gallerypics/CIMG0111.JPG",
    credit: "Deben Wire Co. Ltd.",
    source: "https://piano-strings.com/gallery",
    model: "Atelier · CIMG0111",
    desc: "Corde isolée sur fond clair. Le diamètre augmente à la jonction de l’acier et de deux épaisseurs de filage.",
    note: "Comparez le bord supérieur de la corde. Sur C, le profil de chaque tour découpe la silhouette jusque dans la lumière.",
    limit:
      "Le La0 de D n’a qu’une couche illustrée. La photo montre un départ étagé, sans note identifiée. Les trois rendus présentent le même recadrage sur la corde centrale.",
    crop: {
      left: 184,
      top: 16,
      width: 656,
      height: 492,
    },
  },
  {
    id: "appui",
    name: "Sur le chevalet",
    short: "Appui",
    query:
      "configuration=demonte&piece=strings&macro=1&cadre=-0.288,0.909,-0.521,1.212,0.9,16.75",
    photo: "https://piano-strings.com/gallerypics/CIMG0143.JPG",
    credit: "Deben Wire Co. Ltd.",
    source: "https://piano-strings.com/gallery",
    model: "Atelier · CIMG0143",
    desc: "Plusieurs fins de filage, puis les âmes nues au contact des pointes du chevalet.",
    note: "Le fil de cuivre s’arrête. L’âme en acier repose sur le dessus du chevalet et passe entre deux pointes. Repérez la petite ombre au contact.",
    limit:
      "Le diamètre change par paliers sur la photo. D garde un seul calibre de filage par corde. Le type et le registre du piano photographié ne sont pas établis.",
  },
  {
    id: "tours",
    name: "Autour de la cheville",
    short: "Cheville",
    query:
      "configuration=demonte&piece=pins&macro=1&cadre=-0.103,0.896,0.396,2.19,0.67,8",
    photo:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Steinway_grand_piano_strings_and_keys.JPG/960px-Steinway_grand_piano_strings_and_keys.JPG",
    credit: "Wingchi Poon",
    license: "https://creativecommons.org/licenses/by-sa/3.0/",
    source:
      "https://commons.wikimedia.org/wiki/File:Steinway_grand_piano_strings_and_keys.JPG",
    model: "Steinway · Austin",
    desc: "Vue du panneau d’accord d’un Steinway à queue. Rangées de chevilles sous la bande de feutre rouge.",
    note: "Suivez le fil qui arrive à la cheville. En C, il s’enroule et remonte le long de la tige jusqu’à son extrémité.",
    limit:
      "La photo couvre une plus grande largeur depuis le clavier. D est vu depuis les cordes. Le trajet dans le métal et le perçage restent simplifiés.",
  },
];
export const notes = [
  {
    name: "La0",
    query:
      "configuration=demonte&piece=strings&macro=1&cadre=-0.3019,0.909,-0.502,-1.934,1.155,28.2",
  },
  {
    name: "Do3",
    query:
      "configuration=demonte&piece=strings&macro=1&cadre=-0.51652,0.888,-0.4154,2.25,0.84,20",
  },
  {
    name: "La5",
    query:
      "configuration=demonte&piece=strings&macro=1&cadre=0.0932,0.888,-0.0933,-1.095,0.804,23.5",
  },
];
export const app = "http://127.0.0.1:5708/";
export const link = (query, variant) => `${app}?${query}&rendu=${variant}`;
