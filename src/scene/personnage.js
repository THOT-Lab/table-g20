import * as THREE from 'three';
import { teinter, fusionner, nappe, membre, ellipsoide, lisser } from './formes.js';

// Figurines stylisées : on évoque une silhouette et une tenue, jamais un portrait.
// Repère local : assis, +Z vers la table, sol à y = 0.
const PEAU = { clair: '#e9bd9d', mat: '#d3a07a', dore: '#e0b186', hale: '#b57f58', fonce: '#6a4430' };
const CHEVEUX = { noir: '#17151a', brunfonce: '#2c211d', brun: '#46342a', chatain: '#5d4431', gris: '#8f8f90', blanc: '#dcd9d3', blond: '#d9b878', blondclair: '#e2cd9f' };
const VESTES = ['#2a3350', '#2d313d', '#3a3f4e', '#262d42', '#333c56'];

// Profil du torse : y, demi-largeur, demi-profondeur, avancée.
const TORSE = [
  [0.44, 0.185, 0.145, 0.0], [0.56, 0.185, 0.142, 0.005], [0.7, 0.18, 0.128, 0.01], [0.84, 0.195, 0.13, 0.012],
  [0.96, 0.212, 0.128, 0.008], [1.04, 0.205, 0.108, 0.0], [1.09, 0.165, 0.085, -0.004], [1.125, 0.095, 0.066, -0.004], [1.15, 0.062, 0.058, 0.0],
];
function torse(y, k) {
  let i = 0;
  while (i < TORSE.length - 2 && y > TORSE[i + 1][0]) i++;
  const a = TORSE[i], b = TORSE[i + 1], t = THREE.MathUtils.clamp((y - a[0]) / (b[0] - a[0]), 0, 1);
  const m = (j) => a[j] + (b[j] - a[j]) * t;
  return [m(1) * k, m(2) * (0.5 + 0.5 * k), m(3)];
}
const EXPO = 2.35;
function devant(x, y, k, e = 0) {
  const [rx, rz, cz] = torse(y, k);
  const q = Math.min(1, Math.abs(x) / rx);
  return cz + rz * Math.pow(1 - Math.pow(q, EXPO), 1 / EXPO) + e;
}
const volumeTorse = (k, y0, y1, e = 0) => nappe((u, v) => {
  const y = y0 + (y1 - y0) * v, [rx, rz, cz] = torse(y, k), a = u * Math.PI * 2;
  const c = Math.cos(a), s = Math.sin(a), p = 2 / EXPO;
  return [Math.sign(c) * Math.pow(Math.abs(c), p) * (rx + e), y, cz + Math.sign(s) * Math.pow(Math.abs(s), p) * (rz + e)];
}, 36, 26, { fermeU: true, inverse: true });
/** Bande posée sur le devant du torse, entre deux bords x = g(y) et x = d(y). */
const bande = (g, d, y0, y1, k, e) => nappe((u, v) => {
  const y = y0 + (y1 - y0) * v, x = g(y) + (d(y) - g(y)) * u;
  return [x, y, devant(x, y, k, e)];
}, 5, 14);

const TETE = { y: 1.302, rx: 0.079, ry: 0.112, rz: 0.096 };
/** Surface de la tête dans une direction unitaire (x, y, z), avec mâchoire et menton. */
function crane(x, y, z) {
  const bas = lisser(0.05, -0.95, y);
  const avant = lisser(-0.2, 0.7, z);
  return [
    x * TETE.rx * (1 - 0.27 * bas * bas * (0.35 + 0.65 * avant)),
    y * TETE.ry * (1 + 0.03 * bas * avant),
    z * TETE.rz * (z < 0 ? 1.05 - 0.1 * bas : 1 - 0.03 * bas) + 0.007 * bas * avant,
  ];
}
function coque(epaisseur, a = 44, b = 30) {
  const g = new THREE.SphereGeometry(1, a, b), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = crane(x, y, z), e = epaisseur(x, y, z), k = e > 0 ? e : -0.006;
    const extra = e > 0 && epaisseur.chute ? epaisseur.chute(x, y, z) : 0;
    p.setXYZ(i, s[0] + x * k, s[1] + y * k + TETE.y - extra, s[2] + z * k);
  }
  g.computeVertexNormals();
  return g;
}

function coiffure(style) {
  // Ligne d'implantation : au-dessus, il y a des cheveux.
  const front = (h) => (x, y, z) => {
    // Azimut depuis le nez : front, golfes, pattes devant l'oreille, contour, nuque.
    const a = Math.atan2(Math.abs(x), z), m = THREE.MathUtils.lerp;
    const s = a < 0.95 ? h - 0.1 * lisser(0.3, 0.95, a) : a < 1.32 ? m(h - 0.1, -0.12, lisser(0.95, 1.32, a)) : a < 1.75 ? m(-0.12, 0.1, lisser(1.4, 1.62, a)) : m(0.1, -0.6, lisser(1.75, 2.3, a));
    return y - s;
  };
  const bord = (d, e, y = 1) => (d <= 0 ? 0 : e * lisser(0, 0.22, d) * (0.45 + 0.55 * lisser(0, 0.62, y)) + 0.0025);
  switch (style) {
    case 'chauve': return null;
    case 'ras': { const f = front(0.56); return (x, y, z) => bord(f(x, y, z), 0.004, y); }
    case 'recul': { const f = front(0.74); return (x, y, z) => bord(f(x, y, z), y > 0.7 ? 0.005 : 0.011, y); }
    case 'balaye': { const f = front(0.5); return (x, y, z) => bord(f(x, y, z), 0.019 + 0.017 * lisser(0.2, 0.9, y) + 0.016 * lisser(0.25, 0.8, z) + 0.002 * Math.sin(z * 26 + x * 7), y); }
    case 'bataille': { const f = front(0.46); return (x, y, z) => bord(f(x, y, z), 0.026 + 0.01 * Math.sin(x * 15 + z * 7) * Math.cos(z * 13 - x * 5) + 0.013 * lisser(0.3, 1, y), y); }
    case 'chignon': { const f = front(0.54); return (x, y, z) => bord(f(x, y, z), 0.009, y); }
    case 'carre': case 'long': {
      const f = front(0.5), L = style === 'long' ? 0.15 : 0.055;
      const h = (x, y, z) => {
        const cote = z < 0.34 && y < 0.3 ? 1 : 0;
        if (cote) return 0.021 + 0.007 * lisser(0.2, -0.5, y);
        return bord(f(x, y, z), 0.02 + 0.006 * lisser(0.3, 1, y), y);
      };
      h.chute = (x, y, z) => (y < 0 && z < 0.36 ? L * lisser(0, -0.75, y) : 0);
      return h;
    }
    default: { const f = front(0.55); return (x, y, z) => bord(f(x, y, z), 0.013 + 0.007 * lisser(0.35, 1, y) + 0.004 * lisser(0.3, 0.7, z), y); }
  }
}

function tete(l) {
  const peau = PEAU[l.peau], poil = CHEVEUX[l.teinte];
  const p = [];
  const ombre = new THREE.Color(peau).multiplyScalar(0.72).getStyle();
  p.push(teinter(coque(() => 0.0001, 40, 28), peau));
  // Nez, oreilles, bouche : à peine suggérés.
  p.push(teinter(ellipsoide(0, 1.292, 0.098, 0.0115, 0.021, 0.0135, 10, 8).rotateX(0), peau));
  p.push(teinter(ellipsoide(0, 1.281, 0.104, 0.0135, 0.0095, 0.0115, 10, 8), peau));
  for (const s of [-1, 1]) {
    p.push(teinter(ellipsoide(s * 0.079, 1.295, -0.004, 0.009, 0.022, 0.0145, 8, 8), peau));
    p.push(teinter(ellipsoide(s * 0.029, 1.314, 0.0845, 0.0078, 0.0088, 0.0052, 12, 8), '#1b1715'));
    p.push(teinter(ellipsoide(s * 0.029 + 0.0025, 1.3175, 0.0893, 0.0019, 0.0019, 0.0012, 6, 5), '#ffffff'));
    const sourcil = membre([[s * 0.0155, 1.3335, 0.0905], [s * 0.029, 1.3375, 0.0868], [s * 0.043, 1.333, 0.077]], [0.0024, 0.0033, 0.0018], 5, 6);
    p.push(teinter(sourcil, l.teinte === 'blond' || l.teinte === 'blondclair' ? '#a98656' : l.teinte === 'blanc' ? '#b9b4ac' : l.teinte === 'gris' ? '#76706c' : poil));
  }
  p.push(teinter(membre([[-0.021, 1.2465, 0.0835], [0, 1.2445, 0.0895], [0.021, 1.2465, 0.0835]], [0.0012, 0.0034, 0.0012], 6, 6), l.femme ? '#a6484b' : ombre));
  const c = coiffure(l.cheveux);
  if (c && l.coiffe !== 'ghutra' && l.coiffe !== 'keffieh') p.push(teinter(coque(c), poil));
  if (l.cheveux === 'chignon') p.push(teinter(ellipsoide(0, 1.33, -0.125, 0.036, 0.036, 0.034, 14, 10), poil));
  if (l.barbe) {
    const e = l.barbe === 'longue' ? 0.017 : 0.0055;
    const h = (x, y, z) => {
      if (z < -0.02) return 0;
      const bouche = Math.hypot(x / 0.3, (y + 0.52) / 0.09) < 1;
      const haut = THREE.MathUtils.lerp(-0.34, 0.02, lisser(0.35, 0.95, Math.abs(x)));
      return y < haut && !bouche ? 0.002 + e * lisser(haut, haut - 0.3, y) : 0;
    };
    h.chute = (x, y) => (l.barbe === 'longue' ? 0.028 * lisser(-0.55, -0.95, y) : 0);
    p.push(teinter(coque(h, 84, 60), l.barbe === 'longue' ? '#eceae5' : poil));
  }
  if (l.moustache || l.barbe) p.push(teinter(membre([[-0.027, 1.2555, 0.083], [0, 1.262, 0.0945], [0.027, 1.2555, 0.083]], [0.0015, 0.0052, 0.0015], 8, 6), l.barbe === 'longue' ? '#eceae5' : l.moustache ? '#77716c' : poil));
  if (l.favoris) for (const s of [-1, 1]) p.push(teinter(ellipsoide(s * 0.073, 1.268, 0.022, 0.008, 0.032, 0.017, 8, 8), poil));
  if (l.lunettes) {
    const m = '#2a2523';
    for (const s of [-1, 1]) {
      p.push(teinter(new THREE.TorusGeometry(0.0195, 0.0019, 6, 22).scale(1.12, 0.92, 1).translate(s * 0.029, 1.314, 0.0965), m));
      p.push(teinter(membre([[s * 0.051, 1.317, 0.094], [s * 0.078, 1.317, 0.05], [s * 0.084, 1.312, -0.004]], [0.0017, 0.0017], 5, 5), m));
    }
    p.push(teinter(membre([[-0.008, 1.317, 0.0975], [0, 1.319, 0.0995], [0.008, 1.317, 0.0975]], [0.0016, 0.0016], 3, 5), m));
  }
  if (l.coiffe === 'peci') p.push(teinter(new THREE.CylinderGeometry(0.079, 0.087, 0.078, 32, 1).scale(1, 1, 1.18).rotateX(-0.08).translate(0, 1.402, -0.006), '#121214'));
  if (l.coiffe === 'fila') p.push(teinter(new THREE.SphereGeometry(0.093, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.98, 1.12, 1.12).rotateZ(0.12).translate(0, 1.352, -0.008), '#24386e'));
  if (l.coiffe === 'ghutra' || l.coiffe === 'keffieh') {
    const blanc = l.coiffe === 'ghutra' ? '#f6f4ef' : '#d7a6a2';
    const drap = nappe((u, v) => {
      // u : tour de tête en laissant le visage libre ; v : du sommet aux épaules.
      const op = 0.72 * lisser(0.2, 0.4, v), a = Math.PI / 2 + op + u * (Math.PI * 2 - 2 * op), ca = Math.cos(a), sa = Math.sin(a);
      const t = v < 0.45 ? v / 0.45 : 1, bas = Math.max(0, (v - 0.45) / 0.55);
      const phi = t * Math.PI * 0.5, pli = 0.006 * Math.sin(u * 40) * bas;
      const r = Math.sin(phi) * (1 + 0.42 * bas * bas) + pli * 8;
      return [ca * r * 0.094, 1.318 + Math.cos(phi) * 0.112 - bas * 0.225, sa * r * 0.11 * (sa > 0 ? 0.94 : 1.0) - 0.004 - bas * 0.012];
    }, 60, 26);
    const t = teinter(drap, blanc);
    if (l.coiffe === 'keffieh') damier(t);
    p.push(t);
    for (const y of [1.368, 1.381]) p.push(teinter(new THREE.TorusGeometry(0.0895, 0.0062, 8, 40).rotateX(Math.PI / 2).scale(1, 1, 1.15).translate(0, y, -0.004), '#141416'));
  }
  return fusionner(p);
}
/** Motif rouge et blanc du keffieh, peint par sommet. */
function damier(g) {
  const p = g.attributes.position, c = g.attributes.color;
  const r = new THREE.Color('#b5363c'), b = new THREE.Color('#f3efe8');
  for (let i = 0; i < p.count; i += 3) {
    const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, a = Math.atan2(p.getZ(i), p.getX(i));
    const k = (Math.floor(y * 90) + Math.floor(a * 9)) % 2 === 0 ? r : b;
    for (let j = 0; j < 3; j++) c.setXYZ(i + j, k.r, k.g, k.b);
  }
}

function main(s, peau) {
  const p = [ellipsoide(s * 0.128, 0.776, 0.475, 0.03, 0.0155, 0.042, 14, 10)];
  const o = s * -0.014;
  for (let i = 0; i < 4; i++) {
    const x = s * 0.128 + s * (0.0195 - i * 0.0132), L = [0.05, 0.062, 0.066, 0.058][i];
    p.push(membre([[x, 0.78, 0.505], [x + o * 0.3, 0.783, 0.505 + L * 0.55], [x + o * 0.6, 0.769, 0.505 + L]], [0.0078, 0.0076, 0.0052], 6, 7));
    p.push(ellipsoide(x + o * 0.6, 0.769, 0.505 + L, 0.0053, 0.0052, 0.006, 7, 6));
  }
  p.push(membre([[s * 0.106, 0.777, 0.46], [s * 0.09, 0.776, 0.487], [s * 0.084, 0.771, 0.512]], [0.0095, 0.0085, 0.006], 6, 7));
  return p.map((g) => teinter(g, peau));
}

function corps(l, i) {
  const k = l.femme ? 0.9 : (l.carrure || 1);
  const veste = l.veste || VESTES[i % VESTES.length];
  const V = new THREE.Color(veste), hsl = V.getHSL({});
  const revers = V.clone().offsetHSL(0, 0, hsl.l > 0.5 ? -0.05 : 0.028).getStyle();
  const p = [];
  const peau = PEAU[l.peau];
  p.push(teinter(volumeTorse(k, 0.44, l.femme ? 1.13 : 1.12), veste));
  // Cou
  p.push(teinter(membre([[0, 1.1, -0.006], [0, 1.17, 0.0], [0, 1.24, 0.006]], [0.053, l.femme ? 0.043 : 0.05, 0.052], 6, 18), peau));

  if (l.kurta) {
    // Kurta blanche sous un gilet sombre à col droit.
    p.push(teinter(nappe((u, v) => { const a = u * Math.PI * 2, y = 1.105 + v * 0.055; return [Math.cos(a) * (0.064 - v * 0.006), y, Math.sin(a) * (0.064 - v * 0.004)]; }, 28, 3, { fermeU: true, inverse: true }), veste));
    for (let j = 0; j < 5; j++) p.push(teinter(ellipsoide(0, 1.05 - j * 0.075, devant(0, 1.05 - j * 0.075, k, 0.003), 0.006, 0.006, 0.004, 8, 6), '#d8cfb6'));
  } else if (l.robe) {
    const cen = l.coiffe === 'fila' ? veste : '#f2efe8';
    p.push(teinter(bande((y) => -0.03 - 0.02 * lisser(0.6, 1.1, y), (y) => 0.03 + 0.02 * lisser(0.6, 1.1, y), 0.5, 1.12, k, 0.0025), cen));
    if (l.coiffe !== 'fila') for (const s of [-1, 1]) p.push(teinter(bande((y) => s * (0.03 + 0.02 * lisser(0.6, 1.1, y)) - 0.006, (y) => s * (0.03 + 0.02 * lisser(0.6, 1.1, y)) + 0.006, 0.5, 1.12, k, 0.0045), '#b7924a'));
    p.push(teinter(nappe((u, v) => { const a = u * Math.PI * 2; return [Math.cos(a) * 0.06, 1.11 + v * 0.04, Math.sin(a) * 0.06]; }, 28, 2, { fermeU: true, inverse: true }), cen));
  } else {
    const bas = l.femme ? 0.86 : 0.8;
    const w = (y) => 0.058 * k * Math.pow(lisser(bas, 1.13, y), 0.85);
    p.push(teinter(bande((y) => -w(y), w, bas, 1.128, k, 0.003), l.femme ? (veste === '#ece8de' ? '#d9d2c4' : '#f1ece4') : '#f7f6f3'));
    if (!l.femme) {
      p.push(teinter(nappe((u, v) => { const a = u * Math.PI * 2, r = 0.066 - 0.008 * v; return [Math.cos(a) * r, 1.105 + v * 0.05 - 0.012 * Math.max(0, Math.sin(a)) * v, Math.sin(a) * r - 0.002]; }, 30, 3, { fermeU: true, inverse: true }), '#fbfaf7'));
      const c = (y) => 0.0105 + 0.0105 * lisser(1.08, 0.86, y);
      p.push(teinter(bande((y) => -c(y), c, bas + 0.02, 1.095, k, 0.0075), l.cravate));
      p.push(teinter(ellipsoide(0, 1.098, devant(0, 1.095, k, 0.006), 0.0145, 0.0125, 0.0095, 10, 8), l.cravate));
      for (const s of [-1, 1]) p.push(teinter(nappe((u, v) => { const a = Math.PI / 2 - s * (0.16 + u * 1.5); return [Math.cos(a) * (0.0585 + 0.004 * (1 - v)), 1.112 + v * 0.034 - 0.02 * (1 - u) * (1 - v), Math.sin(a) * (0.0605 + 0.005 * (1 - v)) + 0.001]; }, 12, 3, { inverse: s < 0 }), '#fbfaf7'));
    } else {
      for (let j = -4; j <= 4; j++) { const a = Math.PI / 2 + j * 0.2; p.push(teinter(ellipsoide(Math.cos(a) * 0.064, 1.112 - 0.012 * Math.cos(j * 0.35), Math.sin(a) * 0.064 + 0.008, 0.0058, 0.0058, 0.0058, 8, 6), '#efe6d6')); }
    }
    for (const s of [-1, 1]) {
      const L = (y) => 0.046 * k * lisser(bas - 0.02, bas + 0.13, y) * (1 - 0.35 * lisser(1.0, 1.13, y)) + 0.004;
      const g = s < 0 ? (y) => -w(y) - L(y) : (y) => w(y);
      const d = s < 0 ? (y) => -w(y) : (y) => w(y) + L(y);
      p.push(teinter(bande(g, d, bas - 0.02, 1.12, k, 0.0075), revers));
    }
    for (const y of [bas - 0.06, bas - 0.15]) p.push(teinter(ellipsoide(0.012, y, devant(0, y, k, 0.002), 0.007, 0.007, 0.003, 8, 6), new THREE.Color(revers).multiplyScalar(0.6).getStyle()));
    if (!l.femme) p.push(teinter(bande(() => 0.088 * k, () => 0.12 * k, 0.945, 0.957, k, 0.004), '#ffffff'));
    p.push(teinter(ellipsoide(-0.082 * k, 0.99, devant(-0.082 * k, 0.99, k, 0.006), 0.0065, 0.0065, 0.003, 8, 6), '#c9a24b'));
  }

  const manche = l.kurta ? '#f4f1ea' : veste;
  for (const s of [-1, 1]) {
    p.push(teinter(membre([[s * 0.1 * k, 1.03, -0.004], [s * 0.176 * k, 1.012, 0], [s * 0.226 * k, 0.905, 0.035], [s * 0.244 * k, 0.815, 0.125], [s * 0.2, 0.795, 0.27], [s * 0.142, 0.788, 0.415]], [0.05, 0.062, 0.056, 0.053, 0.045, 0.038], 30, 16), manche));
    p.push(teinter(membre([[s * 0.143, 0.788, 0.41], [s * 0.134, 0.784, 0.44]], [0.033, 0.031], 3, 14), l.femme ? manche : '#fbfaf7'));
    p.push(...main(s, peau));
    const pantalon = l.robe ? (l.coiffe === 'fila' ? veste : '#f2efe8') : l.kurta ? '#f0ede6' : l.femme ? '#23242b' : veste;
    p.push(teinter(membre([[s * 0.095, 0.53, 0.02], [s * 0.115, 0.545, 0.3], [s * 0.12, 0.49, 0.46], [s * 0.115, 0.28, 0.47], [s * 0.112, 0.09, 0.45]], [0.098, 0.082, 0.066, 0.056, 0.05], 22, 12), pantalon));
    p.push(teinter(ellipsoide(s * 0.114, 0.045, 0.51, 0.044, 0.042, 0.125, 14, 10), '#141214'));
  }
  return fusionner(p);
}

export function personnage(look, i) {
  return { corps: corps(look, i), tete: tete(look) };
}
