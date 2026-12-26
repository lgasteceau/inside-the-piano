// The same phase and orthographic camera drive the board, live links and checks.
export const views = [
  {
    id: "rangee",
    name: "La ligne des marteaux",
    short: "Rangée",
    query:
      "mode=anatomie&piece=strings&isoler=1&configuration=demonte&cadre=.595,.832,.323,1.44,.15,18.3",
    photo:
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b6/Grand_piano_action_-_Piano_Hammers%2C_at_piano_shop_Steinway_Pianos_of_Calgary.jpg/500px-Grand_piano_action_-_Piano_Hammers%2C_at_piano_shop_Steinway_Pianos_of_Calgary.jpg",
    source:
      "https://commons.wikimedia.org/wiki/File:Grand_piano_action_-_Piano_Hammers,_at_piano_shop_Steinway_Pianos_of_Calgary.jpg",
    credit: "Rhona-Mae Arca",
    license: "https://creativecommons.org/licenses/by/2.0/",
    model: "Calgary, 2013",
    desc: "Rangée de marteaux dans le magasin Steinway Pianos of Calgary. À l’avant, la laine entoure une couche rouge et l’âme en bois.",
    note: "Suivez le manche jusqu’à la première tête. En C, les épaules s’arrondissent et la coupe laisse voir le bois et le sous-feutre.",
    limit:
      "La photo montre une mécanique sortie du meuble. Sur le modèle D, la rangée isolée reste solidaire des cordes. Les têtes statiques ont un profil simplifié. Les couches sont dessinées sur leur face.",
  },
  {
    id: "profil",
    name: "Le marteau à la frappe",
    short: "Profil",
    query:
      "mode=comprendre&parcours=geste&reperes=0&plan=detail&detail=strike&phase=frappe&cadre=-.03354,.862,.312,1.475,.036,2.31",
    photo:
      "https://rennerusa.com/wp-content/uploads/2018/09/renner-piano-hammers_2.jpg",
    source: "https://rennerusa.com/renner-piano-hammerheads/",
    credit: "Renner USA",
    model: "Têtes de rechange",
    desc: "Deux têtes de marteaux Renner vues de profil, puis de chant. Le sous-feutre bleu épouse l’âme en bois.",
    note: "Regardez la courbe au-dessus du liseré et le point le plus haut du feutre. La tête du Do4 change de profil en C et atteint la même ligne de frappe dans les trois rendus.",
    limit:
      "La photo présente des têtes démontées, avec sous-feutre bleu. Notre Do4 utilise un liseré rouge. La forme, le bois et la fixation varient selon les fabrications.",
  },
  {
    id: "couronne",
    name: "L’empreinte des trois cordes",
    short: "Couronne",
    query:
      "mode=comprendre&parcours=geste&reperes=0&plan=detail&detail=strike&phase=repos&cadre=-.03354,.84,.293,1.02,1.08,5.08",
    photo:
      "https://rvpianotuner.com/wp-content/uploads/hammers_before_after_close.jpg",
    source: "https://rvpianotuner.com/reconditioning/",
    credit: "Scott Cole, RPT",
    model: "Avant et après ponçage",
    desc: "Têtes de marteaux photographiées à l’atelier. Les couronnes de droite portent de profonds sillons, celles de gauche viennent d’être reprofilées.",
    note: "Au repos, trois traces mates suivent l’oblique des cordes sur le sommet du Do4. Comparez B et C au bord du feutre, là où les fibres se détachent sur le fond.",
    limit:
      "L’usure marquée de la photo sert à localiser les appuis. Le modèle évoque un feutre peu marqué. Les traces restent superficielles et ne se creusent pas à chaque frappe.",
  },
  {
    id: "etouffoir",
    name: "Les deux patins de l’étouffoir",
    short: "Étouffoir",
    query:
      "mode=comprendre&parcours=geste&reperes=0&plan=detail&detail=mute&phase=frappe&cadre=-.04662,.899,.281,1.38,-.24,4.53",
    photo:
      "https://www.pianodescharentes.fr/wp-content/uploads/2022/02/ettoufoir-piano-queue-ancien.webp",
    source: "https://www.pianodescharentes.fr/letouffoir-du-piano/",
    credit: "Piano des Charentes",
    model: "Érard, 1929",
    desc: "Trois étouffoirs déposés avec deux patins de laine blanche sous une fine garniture rouge, de formes différentes.",
    note: "Lors de la frappe, les patins sont déjà levés. Sous le liseré rouge, le feutre clair et plus aéré laisse voir les découpes des trois cordes.",
    limit:
      "Les têtes anciennes sont en bois apparent. Celle du Do4 est noire. Le profil des encoches est propre à ce modèle. Les découpes varient selon les unissons et les pianos.",
  },
];
export const app = "http://127.0.0.1:5710/";
export const link = (query, variant) => `${app}?${query}&rendu=${variant}`;
export const stroke = (phase) =>
  `mode=comprendre&parcours=geste&plan=detail&detail=strike&reperes=0&cadre=-.039,.857,.305,1.30,.074,1.25&phase=${phase}`;
