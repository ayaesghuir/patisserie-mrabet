// Données de départ : servent au mode démo du site ET au bouton
// "Importer les données de départ" du dashboard (Paramètres > Données).
// Les images "img/..." sont hébergées avec le site sur Firebase Hosting.

export const DEFAULT_SETTINGS = {
  shopName: "Pâtisserie Mrabet",
  tagline: "Pâtisserie & Pains Spéciaux",
  phone1: "26 089 707",
  phone2: "99 444 976",
  whatsapp: "21626089707",
  address: "116 Avenue Habib Thameur, Lahouech / Afh 2, Nabeul",
  instagram: "patisserie_mrabet_nabeul",
  hours: "",
  mapsQuery: "Pâtisserie Mrabet, Avenue Habib Thameur, Nabeul",
  ordersOpen: true,
  closedMessage: "Les commandes en ligne sont momentanément fermées. Appelez-nous au 26 089 707.",
  minDelayDays: 1,
  deliveryEnabled: true,
  announcement: { active: false, text: "Spécial Ramadan : commandez vos bouza et pains spéciaux dès maintenant !" }
};

export const DEFAULT_CATEGORIES = [
  { id: "gateaux", name: "Gâteaux", order: 1, visible: true },
  { id: "tunisiens", name: "Douceurs tunisiennes", order: 2, visible: true },
  { id: "viennoiseries", name: "Viennoiseries & pains", order: 3, visible: true },
  { id: "glaces", name: "Glaces & verrines", order: 4, visible: true },
  { id: "evenements", name: "Événements", order: 5, visible: true }
];

const p = (id, name, desc, categoryId, image, layout = "normal", order = 0, extra = {}) =>
  ({ id, name, desc, categoryId, image, layout, order, price: null, unit: "pièce", visible: true, trompe: false, question: "", reveal: "", ...extra });

export const DEFAULT_PRODUCTS = [
  p("entremets-miroir", "Entremets miroir", "Glaçage brillant, croustillant praliné", "gateaux", "img/entremets-rouge.webp", "big", 1),
  p("korean-fraise", "Korean cake fraise", "Crème légère & biscuit cacao", "gateaux", "img/korean-fraise.webp", "normal", 2, { unit: "part" }),
  p("korean-caramel", "Korean cake caramel", "Coulis caramel, éclats chocolat", "gateaux", "img/korean-caramel.webp", "normal", 3, { unit: "part" }),
  p("kounefa-pistache", "Kounefa pistache", "Le classique de la maison", "tunisiens", "img/kounefa-pistache.webp", "normal", 4),
  p("croissants", "Croissants gourmands", "Chocolat & noisettes torréfiées", "viennoiseries", "img/viennoiseries.webp", "normal", 5),
  p("plateaux-tunisiens", "Plateaux gâteaux tunisiens", "Pour vos fêtes, fiançailles et Aïd", "tunisiens", "img/gateaux-tunisiens.webp", "wide", 6, { unit: "kg" }),
  p("individuelles", "Pâtisseries individuelles", "Chocolat, framboise, noisette", "gateaux", "img/gateaux-individuels.webp", "tall", 7),
  p("bouza-noisette", "Bouza noisette", "Spécialité du Ramadan", "glaces", "img/bouza-noisette.webp", "normal", 8),
  p("glace-tiramisu", "Glace tiramisu", "Glaces artisanales du jour", "glaces", "img/glace-tiramisu.webp", "normal", 9),
  p("millefeuilles", "Millefeuilles", "Réputés les meilleurs de Nabeul", "tunisiens", "img/millefeuilles.webp", "normal", 10),
  p("savarins", "Savarins chocolat", "Copeaux de chocolat noir", "gateaux", "img/savarin-chocolat.webp", "normal", 11),
  p("verrines-chocolat", "Verrines chocolat-noisette", "Idéales pour vos buffets", "glaces", "img/verrines-chocolat.webp", "wide", 12),
  p("pains-speciaux", "Pains spéciaux", "Pain olive, sans gluten, semoule, baguette", "viennoiseries", "img/petit-dejeuner.webp", "normal", 13),
  p("coupes-fete", "Coupes de fête", "Assida & crèmes du Mouled", "glaces", "img/creme-mouloud.webp", "normal", 14),
  p("piece-montee", "Pièce montée", "Mariages & fiançailles, sur commande", "evenements", "img/piece-montee.webp", "normal", 15, { visible: true }),
  p("gateau-enfant", "Gâteau d'anniversaire", "Personnalisé selon le thème", "evenements", "img/gateau-enfant.webp", "normal", 16),
  p("verrines-salees", "Verrines salées", "Pour vos buffets et réceptions", "evenements", "img/verrines-salees.webp", "normal", 17),
  // Trompe-l'œil : affichés dans la section "Fruit… ou gâteau ?"
  p("trompe-corbeille", "Corbeille trompe-l'œil", "Poire, pomme, pêche, mangue en entremets", "gateaux", "img/trompe-loeil-table.webp", "normal", 20,
    { trompe: true, question: "Une corbeille de fruits ?", reveal: "Raté, ce sont des gâteaux.", desc: "Poire, pomme, pêche, mangue : chaque fruit est un entremets glacé, avec un cœur crémeux et un fond sablé." }),
  p("trompe-assiette", "Assiette trompe-l'œil", "Mangue, pêche, grain de café", "gateaux", "img/trompe-loeil-assiette.webp", "normal", 21,
    { trompe: true, question: "Mangue, pêche, grain de café ?", reveal: "Trois desserts, zéro fruit.", desc: "Un velours coloré au pistolet, une feuille de menthe, et l'illusion est parfaite jusqu'à la première cuillère." }),
  p("trompe-vitrine", "Vitrine trompe-l'œil", "Poires et pêches en vitrine", "gateaux", "img/vitrine-trompe-loeil.webp", "normal", 22,
    { trompe: true, question: "Des poires en vitrine ?", reveal: "Venez vérifier en boutique.", desc: "Notre vitrine change selon les saisons et les envies du chef. Demandez les nouveautés du jour." })
];

export const ORDER_TYPES = [
  "Gâteau d'anniversaire", "Pièce montée", "Trompe-l'œil", "Korean cake",
  "Plateau gâteaux tunisiens", "Verrines / buffet", "Autre"
];

export const ORDER_STATUSES = [
  { id: "nouvelle", label: "Nouvelle", color: "#C49A4E" },
  { id: "confirmee", label: "Confirmée", color: "#2F6FB0" },
  { id: "preparation", label: "En préparation", color: "#8A5CC2" },
  { id: "prete", label: "Prête", color: "#1F8A5B" },
  { id: "livree", label: "Livrée / retirée", color: "#5B6B60" },
  { id: "annulee", label: "Annulée", color: "#C2413B" }
];
