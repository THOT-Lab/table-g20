// Plan de table reconstitué d'après les photos du sommet.
// Ordre : sens horaire vu du dessus, en partant du sud. 37 places.
// `jouable` : l'un des 20 membres du G20 présents ; les autres sont des invités.
const S = (id, drapeau, pays, plaque, dirigeant, fonction, look, jouable = false) =>
  ({ id, drapeau, pays, plaque, dirigeant, fonction, look, jouable });

export const SIEGES = [
  S('nl', 'nl', 'Pays-Bas', 'NETHERLANDS', 'Rob Jetten', 'Premier ministre', { peau: 'clair', cheveux: 'court', teinte: 'brun', cravate: '#2b4a7a' }),
  S('es', 'es', 'Espagne', 'SPAIN', 'Carlos Cuerpo', 'Vice-président du gouvernement par intérim', { peau: 'mat', cheveux: 'court', teinte: 'noir', cravate: '#7a2430' }),
  S('az', 'az', 'Azerbaïdjan', 'AZERBAIJAN', 'Ilham Aliyev', 'Président', { peau: 'clair', cheveux: 'recul', teinte: 'gris', cravate: '#31405f' }),
  S('vn', 'vn', 'Vietnam', 'VIETNAM', 'Tô Lâm', 'Secrétaire général du Parti et président', { peau: 'dore', cheveux: 'court', teinte: 'gris', cravate: '#8c2230' }),
  S('kr', 'kr', 'Corée du Sud', 'REPUBLIC OF KOREA', 'Lee Jae Myung', 'Président', { peau: 'dore', cheveux: 'court', teinte: 'noir', cravate: '#28407c', lunettes: true }, true),
  S('mx', 'mx', 'Mexique', 'MEXICO', 'Claudia Sheinbaum', 'Présidente', { peau: 'mat', cheveux: 'chignon', teinte: 'brun', veste: '#a3172a', femme: true }, true),
  S('br', 'br', 'Brésil', 'BRAZIL', 'Luiz Inácio Lula da Silva', 'Président', { peau: 'mat', cheveux: 'recul', teinte: 'blanc', barbe: 'courte', cravate: '#7d2433', carrure: 1.05 }, true),
  S('jp', 'jp', 'Japon', 'JAPAN', 'Sanae Takaichi', 'Première ministre', { peau: 'dore', cheveux: 'carre', teinte: 'noir', veste: '#3a3f97', femme: true }, true),
  S('gb', 'gb', 'Royaume-Uni', 'UNITED KINGDOM', 'Andy Burnham', 'Premier ministre', { peau: 'clair', cheveux: 'court', teinte: 'brunfonce', lunettes: true, cravate: '#25386b' }, true),
  S('cn', 'cn', 'Chine', 'CHINA', 'Xi Jinping', 'Président', { peau: 'dore', cheveux: 'court', teinte: 'noir', cravate: '#5c3a72', carrure: 1.06 }, true),
  S('us', 'us', 'États-Unis', 'UNITED STATES', 'Donald Trump', 'Président, hôte du sommet', { peau: 'mat', cheveux: 'balaye', teinte: 'blond', cravate: '#c11f2e', veste: '#27345c', carrure: 1.1 }, true),
  S('tr', 'tr', 'Türkiye', 'TÜRKİYE', 'Recep Tayyip Erdoğan', 'Président', { peau: 'mat', cheveux: 'recul', teinte: 'gris', moustache: true, cravate: '#2c4d6e', veste: '#3f4a48' }, true),
  S('de', 'de', 'Allemagne', 'GERMANY', 'Friedrich Merz', 'Chancelier', { peau: 'clair', cheveux: 'recul', teinte: 'gris', lunettes: true, cravate: '#3a5a86' }, true),
  S('fr', 'fr', 'France', 'FRANCE', 'Emmanuel Macron', 'Président', { peau: 'clair', cheveux: 'court', teinte: 'chatain', cravate: '#1c2547', veste: '#222c4a' }, true),
  S('pl', 'pl', 'Pologne', 'POLAND', 'Karol Nawrocki', 'Président', { peau: 'clair', cheveux: 'ras', teinte: 'brun', cravate: '#8d2132' }),
  S('ar', 'ar', 'Argentine', 'ARGENTINA', 'Javier Milei', 'Président', { peau: 'clair', cheveux: 'bataille', teinte: 'brunfonce', favoris: true, cravate: '#4a86b4' }, true),
  S('id', 'id', 'Indonésie', 'INDONESIA', 'Prabowo Subianto', 'Président', { peau: 'hale', cheveux: 'court', teinte: 'noir', coiffe: 'peci', cravate: '#7a2230', carrure: 1.06 }, true),
  S('qa', 'qa', 'Qatar', 'QATAR', 'Mohammed ben Abderrahmane Al Thani', 'Premier ministre', { peau: 'hale', cheveux: 'court', teinte: 'noir', barbe: 'courte', cravate: '#5d2036' }),
  S('am', 'am', 'Arménie', 'ARMENIA', 'Nikol Pashinyan', 'Premier ministre', { peau: 'mat', cheveux: 'chauve', teinte: 'gris', barbe: 'courte', cravate: '#2f4674' }),
  S('ae', 'ae', 'Émirats arabes unis', 'UNITED ARAB EMIRATES', 'Khaled ben Mohamed ben Zayed Al Nahyan', 'Prince héritier d’Abou Dhabi', { peau: 'hale', cheveux: 'court', teinte: 'noir', barbe: 'courte', coiffe: 'ghutra', veste: '#26282c', robe: true }),
  S('ie', 'ie', 'Irlande', 'IRELAND', 'Micheál Martin', 'Taoiseach', { peau: 'clair', cheveux: 'court', teinte: 'gris', cravate: '#2f6b4c' }),
  S('no', 'no', 'Norvège', 'NORWAY', 'Jonas Gahr Støre', 'Premier ministre', { peau: 'clair', cheveux: 'court', teinte: 'gris', cravate: '#7e2532' }),
  S('ng', 'ng', 'Nigeria', 'NIGERIA', 'Bola Tinubu', 'Président', { peau: 'fonce', cheveux: 'ras', teinte: 'gris', coiffe: 'fila', lunettes: true, veste: '#2c3c66', robe: true }),
  S('kz', 'kz', 'Kazakhstan', 'KAZAKHSTAN', 'Kassym-Jomart Tokaïev', 'Président', { peau: 'dore', cheveux: 'recul', teinte: 'gris', lunettes: true, cravate: '#2d6d92' }),
  S('eg', 'eg', 'Égypte', 'EGYPT', 'Abdel Fattah al-Sissi', 'Président', { peau: 'hale', cheveux: 'recul', teinte: 'gris', cravate: '#2d3d62' }),
  S('ru', 'ru', 'Russie', 'RUSSIA', 'Sergueï Lavrov', 'Ministre des Affaires étrangères', { peau: 'clair', cheveux: 'recul', teinte: 'gris', lunettes: true, cravate: '#53304f' }, true),
  S('sa', 'sa', 'Arabie saoudite', 'SAUDI ARABIA', 'Fayçal ben Farhane', 'Ministre des Affaires étrangères', { peau: 'mat', cheveux: 'court', teinte: 'noir', barbe: 'courte', coiffe: 'keffieh', veste: '#3a3027', robe: true }, true),
  S('eu', 'eu', 'Union européenne', 'EUROPEAN UNION', 'Ursula von der Leyen', 'Présidente de la Commission', { peau: 'clair', cheveux: 'carre', teinte: 'blondclair', veste: '#ece8de', femme: true }, true),
  S('in', 'in', 'Inde', 'INDIA', 'Narendra Modi', 'Premier ministre', { peau: 'hale', cheveux: 'recul', teinte: 'blanc', barbe: 'longue', lunettes: true, veste: '#4b4f45', kurta: true }, true),
  S('au', 'au', 'Australie', 'AUSTRALIA', 'Anthony Albanese', 'Premier ministre', { peau: 'clair', cheveux: 'court', teinte: 'gris', lunettes: true, cravate: '#24586a' }, true),
  S('ca', 'ca', 'Canada', 'CANADA', 'Mark Carney', 'Premier ministre', { peau: 'clair', cheveux: 'court', teinte: 'gris', cravate: '#8b2531' }, true),
  S('it', 'it', 'Italie', 'ITALY', 'Giorgia Meloni', 'Présidente du Conseil', { peau: 'clair', cheveux: 'long', teinte: 'blond', veste: '#c9b89c', femme: true }, true),
  S('ua', 'afu', 'Union africaine', 'AFRICAN UNION', 'Évariste Ndayishimiye', 'Président de l’Union africaine', { peau: 'fonce', cheveux: 'ras', teinte: 'noir', cravate: '#2d6a43' }, true),
  S('uz', 'uz', 'Ouzbékistan', 'UZBEKISTAN', 'Shavkat Mirziyoyev', 'Président', { peau: 'dore', cheveux: 'court', teinte: 'gris', cravate: '#28589a' }),
  S('ke', 'ke', 'Kenya', 'KENYA', 'William Ruto', 'Président', { peau: 'fonce', cheveux: 'ras', teinte: 'noir', cravate: '#9b2430' }),
  S('fi', 'fi', 'Finlande', 'FINLAND', 'Alexander Stubb', 'Président', { peau: 'clair', cheveux: 'court', teinte: 'gris', cravate: '#2e5b9b' }),
  S('sg', 'sg', 'Singapour', 'SINGAPORE', 'Lawrence Wong', 'Premier ministre', { peau: 'dore', cheveux: 'court', teinte: 'noir', lunettes: true, cravate: '#a02b38' }),
];

export const N = SIEGES.length;
export const angle = (i) => (i / N) * Math.PI * 2;
export const parId = Object.fromEntries(SIEGES.map((s, i) => [s.id, { ...s, i }]));
export const JOUABLES = SIEGES.filter((s) => s.jouable).map((s) => s.id);
