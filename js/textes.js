// Les niveaux : l'histoire des machines à calculer.
export const MACHINES = [
  ['Boulier', 'Antiquité', 'Des billes et des doigts. On s\'en sert encore.'],
  ['Pascaline', '1642', 'Blaise Pascal a 19 ans et veut aider son père à compter les impôts.'],
  ['Métier Jacquard', '1804', 'Des cartes perforées commandent un métier à tisser : la première machine programmable à grand succès.'],
  ['Machine analytique', '1837', 'Charles Babbage la dessine, avec unité de calcul et mémoire. Elle ne sera jamais construite.'],
  ['Tabulatrice', '1890', 'Hollerith compte la population américaine avec des cartes perforées. Son entreprise deviendra IBM.'],
  ['Z3', '1941', 'Konrad Zuse, à Berlin : le premier calculateur programmable en état de marche, fait de relais.'],
  ['Colossus', '1943', 'Bletchley Park : des tubes à vide pour casser les messages de l\'état-major allemand. Gardé secret trente ans.'],
  ['ENIAC', '1945', '18 000 tubes, 30 tonnes, 5 000 additions par seconde.'],
  ['IBM 704', '1954', 'Le premier ordinateur de série à calculer en virgule flottante. FORTRAN est né dessus.'],
  ['CDC 6600', '1964', 'Seymour Cray et une petite équipe battent IBM. 3 mégaflops : on l\'appelle souvent le premier supercalculateur.'],
  ['Cray-1', '1976', 'Des registres vectoriels, 160 mégaflops et un banc tout autour.'],
  ['Cray-2', '1985', '1,9 gigaflop, plongé dans un liquide qui refroidit les circuits.'],
  ['ASCI Red', '1997', 'Le premier à dépasser un téraflop au TOP500.'],
  ['Earth Simulator', '2002', '36 téraflops de vecteurs japonais, cinq fois le deuxième du classement.'],
  ['Roadrunner', '2008', 'Le premier pétaflop, en mariant des Opteron et une variante de la puce de la PlayStation 3.'],
  ['Fugaku', '2020', '442 pétaflops sans un seul GPU, sur des cœurs ARM.'],
  ['Frontier', '2022', 'Le premier exaflop officiel : un milliard de milliards d\'opérations par seconde.'],
  ['El Capitan', '2024', 'Numéro un à partir de novembre 2024, avec des puces qui réunissent CPU et GPU.'],
  ['LineShine', '2026', 'Premier du TOP500 de novembre 2026, à 2 198 pétaflops. Au-delà, tout reste à construire.']
];

export const NATURES = {
  front: 'en cours', retour: 'revient', rappel: 'rappel', sauvage: 'au hasard', manche: 'manche', mission: 'mission'
};

// Une phrase courte après une bonne ou une mauvaise réponse. Rien de trop.
export const JUSTE = ['Juste.', 'Oui.', 'Exact.', 'C\'est ça.', 'Bien vu.'];
export const FAUX = ['Non.', 'Raté.', 'Pas cette fois.', 'Faux.'];
export const SUR_ET_FAUX = ['Sûr, et faux : c\'est la carte la plus utile de la séance.', 'Tu en étais sûr : elle va revenir.', 'Une certitude de moins. Elle revient bientôt.'];
export const CHANCE = ['Au hasard, et juste. Elle reviendra pour de vrai.', 'Bien tombé. À confirmer.'];

export const TYPES_MISSION = { video: 'vidéo', page: 'page à lire', pdf: 'un passage de ton cours', labo: 'labo' };
