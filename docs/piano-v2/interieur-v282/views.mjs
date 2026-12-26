// The interactive board and the headless checks share exactly these poses.
export const views = [
  {
    id: "cadre",
    name: "Le cadre en fonte",
    short: "Fonte",
    query:
      "configuration=demonte&piece=frame&macro=1&cadre=.024,.886,-.045,0,1.151,.698",
    photo: "https://toyo-piano.com/wp-content/uploads/304.jpg",
    credit: "Toyo Piano",
    source: "https://toyo-piano.com/used/gb1k/",
    model: "Yamaha GB1K · 2013",
    desc: "Nervures claires, ombre à leur naissance et bord arrondi des ouïes, autour des deux nappes de cordes.",
    note: "Suivre le dégradé du sommet des nervures à leur flanc, puis le bord de chaque ouïe.",
    limit:
      "Le GB1K sert de repère de proportions. Le couvercle est retiré sur D. Le nombre d’ouïes, leur emplacement et le plan de cordage diffèrent.",
  },
  {
    id: "table",
    name: "La table d’harmonie",
    short: "Table",
    query:
      "configuration=demonte&piece=board&macro=1&calques=022000002&cadre=-.067,.824,-.145,1.016,.784,1.463",
    portrait: true,
    photo:
      "https://piano.co.nz/assets/lllWorkshop/C2restring__ScaleMaxWidthWzcyMF0.jpg",
    credit: "Hoekstra Pianos",
    source: "https://piano.co.nz/about-us/workshop/",
    model: "Yamaha C2 · en atelier",
    desc: "Bois verni découvert et deux chevalets vus depuis le côté aigu, avant la pose des cordes.",
    note: "Regarder le fil de l’épicéa, l’ombre au pied des chevalets et le reflet sur le vernis.",
    limit:
      "Le C2 est en préparation pour le remontage. Dans D, cadre, cordes et chevilles sont masqués. La courbure des chevalets, les supports et la marque de table diffèrent.",
  },
  {
    id: "chevilles",
    name: "Les chevilles d’accord",
    short: "Chevilles",
    query:
      "configuration=demonte&piece=pins&macro=1&cadre=.312,.888,.439,-.56,.881,1.194",
    photo:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Steinway_grand_piano_strings_and_keys.JPG/960px-Steinway_grand_piano_strings_and_keys.JPG",
    credit: "Wingchi Poon",
    license: "https://creativecommons.org/licenses/by-sa/3.0/",
    source:
      "https://commons.wikimedia.org/wiki/File:Steinway_grand_piano_strings_and_keys.JPG",
    model: "Steinway · Austin",
    desc: "Têtes des chevilles éclairées sur le panneau d’accord, en rangées au-dessus du clavier.",
    note: "Comparer les faces planes et les flancs des chevilles avec le fil qui les entoure.",
    limit:
      "La photo du Steinway est prise dans une lumière plus chaude et couvre une plus grande largeur. Les rangées et l’orientation des chevilles restent celles de D.",
  },
  {
    id: "appuis",
    name: "Chevalets et fixations",
    short: "Appuis",
    query:
      "configuration=demonte&piece=frame&macro=1&cadre=.097,.886,-.222,-2.71,1.08,1.216",
    portrait: true,
    photo:
      "https://piano.co.nz/assets/lllWorkshop/SteinwayB-BoysHigh68__ScaleMaxWidthWzcyMF0.jpg",
    credit: "Hoekstra Pianos",
    source: "https://piano.co.nz/about-us/workshop/",
    model: "Steinway B · cordé à neuf",
    desc: "Vue depuis la queue sur le cadre, les chevilles d’accroche, les chevalets et le croisement des cordes.",
    note: "Repérer le bois des chevalets, leur sommet sombre et les vis sur les bossages de fonte.",
    limit:
      "La plongée est plus forte dans D pour dégager les deux appuis. Le Steinway B a une autre fonderie, un autre dessin de chevalets et davantage de feutre visible.",
  },
];
