import * as THREE from 'three';
import { teinter, fusionner, nappe, membre, ellipsoide } from './formes.js';
import { noyer, moquette, grain, plaques, disque, ecran, sigle, toile } from './textures.js';
import { SIEGES, N, angle } from '../data/sieges.js';
import { asseoir } from './gens.js';

export const R = { tableInt: 5.95, tableExt: 7.0, perso: 7.31, plaque: 6.13, console: 1.55 };
export const surCercle = (th, r, y = 0, v = new THREE.Vector3()) => v.set(-Math.sin(th) * r, y, Math.cos(th) * r);
const SALLE = { x: 15.5, z: 19, h: 7.6 };
const bois = (o) => new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0, ...o });

function tourner(profil, seg, tuile) {
  const g = new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tuile, uv.getY(i));
  return g;
}

function table(groupe) {
  const t = noyer(); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = bois({ map: t, roughness: 0.36, envMapIntensity: 0.9 }), mf = bois({ map: photo('noyer', { rep: [1, 1] }), roughness: 0.5, color: '#ffffff' });
  const h = 0.75, a = R.tableInt, b = R.tableExt;
  const plateau = new THREE.Mesh(tourner([[a, h - 0.05], [a, h - 0.008], [a + 0.012, h], [b - 0.012, h], [b, h - 0.008], [b, h - 0.05]], 220, 10).toNonIndexed(), m);
  plateau.geometry.computeVertexNormals();
  // Tablier intérieur, incliné vers le sol comme sur les photos, et piètement côté invités.
  const tablier = new THREE.Mesh(tourner([[a + 0.02, h - 0.05], [a + 0.02, h - 0.12], [a + 0.07, h - 0.12], [a + 0.3, 0.06], [a + 0.3, 0]], 220, 22), mf);
  const dos = new THREE.Mesh(tourner([[a + 0.46, 0], [a + 0.46, h - 0.05], [b - 0.02, h - 0.05]], 220, 22), mf);
  for (const x of [plateau, tablier, dos]) { x.material.side = THREE.DoubleSide; x.castShadow = x.receiveShadow = true; groupe.add(x); }
  return m;
}

function fauteuil() {
  const cuir = '#cdb999', cuirI = '#c4ae8d', pied = '#b9a78f';
  const p = [];
  // Coque : tour du dossier, plus haute derrière, qui descend en accoudoirs.
  const A = 2.0;
  p.push(teinter(nappe((u, v) => {
    const a = -Math.PI / 2 + (u * 2 - 1) * A, q = Math.abs(u * 2 - 1);
    const haut = 0.63 + 0.33 * (0.5 + 0.5 * Math.cos(Math.min(1, q * 1.12) * Math.PI));
    const bas = 0.37;
    const s = v * 2 * Math.PI, ep = 0.031 * (1 - 0.35 * Math.pow(q, 12));
    const cy = (bas + haut) / 2, dy = (haut - bas) / 2;
    const e = 0.32, ss = Math.sign(Math.sin(s)) * Math.pow(Math.abs(Math.sin(s)), e), cc = Math.sign(Math.cos(s)) * Math.pow(Math.abs(Math.cos(s)), 1);
    const y = cy + dy * ss, evase = 0.052 * ((y - bas) / 0.6);
    const r = 0.318 + evase + ep * cc;
    return [Math.cos(a) * r * 1.02, y, Math.sin(a) * r * 0.98 + 0.02];
  }, 56, 22, { inverse: true }), cuir));
  for (const s of [-1, 1]) p.push(teinter(ellipsoide(Math.cos(-Math.PI / 2 + s * A) * 0.334, 0.49, Math.sin(-Math.PI / 2 + s * A) * 0.323 + 0.02, 0.03, 0.128, 0.03, 12, 12), cuir));
  // Assise
  p.push(teinter(nappe((u, v) => {
    const a = u * Math.PI * 2, e = 0.55, c = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), e), s = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), e);
    const f = v * Math.PI, r = Math.pow(Math.sin(f), 0.35);
    return [c * 0.262 * r, 0.42 - Math.cos(f) * 0.055, s * 0.262 * r + 0.045];
  }, 40, 14, { fermeU: true, inverse: true }), cuirI));
  p.push(teinter(new THREE.CylinderGeometry(0.17, 0.05, 0.05, 20).translate(0, 0.35, 0.02), pied));
  p.push(teinter(new THREE.CylinderGeometry(0.029, 0.034, 0.24, 14).translate(0, 0.24, 0.02), '#8d8478'));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.35, c = Math.cos(a), s = Math.sin(a);
    p.push(teinter(membre([[c * 0.02, 0.135, s * 0.02 + 0.02], [c * 0.16, 0.12, s * 0.16 + 0.02], [c * 0.32, 0.08, s * 0.32 + 0.02]], [0.03, 0.024, 0.017], 6, 8), pied));
    p.push(teinter(new THREE.SphereGeometry(0.031, 10, 8).scale(0.75, 1, 1).rotateY(-a).translate(c * 0.32, 0.031, s * 0.32 + 0.02), '#2a2726'));
  }
  return fusionner(p);
}

/** Tout ce qui est posé devant chaque convive, fusionné en une seule géométrie. */
function couvert() {
  const h = 0.752, p = [], z = (r) => R.perso - r;
  const boite = (x, y, zz, l, e, L, ry, c) => teinter(new THREE.BoxGeometry(l, e, L).rotateY(ry).translate(x, y, zz), c);
  p.push(boite(0, h + 0.004, 0.62, 0.5, 0.008, 0.34, 0, '#c9bda8'));
  p.push(boite(0.02, h + 0.011, 0.64, 0.21, 0.004, 0.29, 0.06, '#fbfaf6'));
  p.push(boite(0.05, h + 0.0145, 0.645, 0.21, 0.004, 0.29, -0.09, '#ffffff'));
  p.push(teinter(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 8).rotateZ(Math.PI / 2).rotateY(0.9).translate(0.19, h + 0.014, 0.62), '#1a1a1d'));
  p.push(boite(-0.36, h + 0.012, 0.72, 0.19, 0.018, 0.25, 0.1, '#1d1e22'));
  // Tasse et soucoupe
  p.push(teinter(new THREE.LatheGeometry([[0, 0.002], [0.04, 0.003], [0.073, 0.013], [0.074, 0.016], [0.04, 0.007], [0, 0.007]].map((q) => new THREE.Vector2(...q)), 28).translate(0.38, h, 0.52), '#fbfbfa'));
  p.push(teinter(new THREE.LatheGeometry([[0, 0.008], [0.022, 0.009], [0.036, 0.03], [0.041, 0.06], [0.0385, 0.06], [0.033, 0.03], [0, 0.016]].map((q) => new THREE.Vector2(...q)), 24).translate(0.38, h, 0.52), '#fdfdfc'));
  p.push(teinter(new THREE.CylinderGeometry(0.036, 0.036, 0.002, 20).translate(0.38, h + 0.05, 0.52), '#4a2c1c'));
  p.push(teinter(new THREE.TorusGeometry(0.015, 0.0036, 6, 14).translate(0.427, h + 0.034, 0.52), '#fdfdfc'));
  // Micro col de cygne
  p.push(teinter(new THREE.CylinderGeometry(0.045, 0.052, 0.02, 24).translate(-0.17, h + 0.01, 0.93), '#22242a'));
  p.push(teinter(membre([[-0.17, h + 0.02, 0.93], [-0.165, h + 0.2, 0.92], [-0.13, h + 0.3, 0.83], [-0.1, h + 0.32, 0.77]], [0.0045, 0.004, 0.004], 16, 7), '#2a2c33'));
  p.push(teinter(membre([[-0.108, h + 0.317, 0.785], [-0.085, h + 0.322, 0.735]], [0.0095, 0.0085], 2, 9), '#15161a'));
  void z;
  return fusionner(p);
}
function bouteilles() {
  const h = 0.752, prof = [[0, 0], [0.032, 0.002], [0.034, 0.02], [0.034, 0.15], [0.03, 0.18], [0.013, 0.215], [0.0125, 0.25], [0.0145, 0.252], [0.0145, 0.272], [0, 0.273]].map((q) => new THREE.Vector2(...q));
  return fusionner([[0.5, 0.86], [0.585, 0.8]].map(([x, z]) => teinter(new THREE.LatheGeometry(prof, 22).translate(x, h, z), '#ffffff')));
}

function chevalets(groupe) {
  const { texture, col, lig } = plaques(SIEGES.map((s) => s.plaque));
  const mat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4 });
  const L = 0.6, H = 0.135, P = 0.05, geos = [];
  SIEGES.forEach((s, i) => {
    const u0 = (i % col) / col, v1 = 1 - Math.floor(i / col) / lig, u1 = u0 + 1 / col, v0 = v1 - 1 / lig;
    const g = new THREE.BufferGeometry(), x = L / 2;
    // Prisme à deux faces lisibles, vers le convive et vers le centre.
    const pos = [], uv = [], q = (a, b, c, d, f) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); const U = f ? [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]] : Array(6).fill([u0 + 0.004, v0 + 0.006]); uv.push(...U.flat()); };
    q([x, 0, -P], [-x, 0, -P], [-x, H, -0.006], [x, H, -0.006], true);
    q([-x, 0, P], [x, 0, P], [x, H, 0.006], [-x, H, 0.006], true);
    q([x, H, -0.006], [-x, H, -0.006], [-x, H, 0.006], [x, H, 0.006], false);
    q([x, 0, P], [x, 0, -P], [x, H, -0.006], [x, H, 0.006], false);
    q([-x, 0, -P], [-x, 0, P], [-x, H, 0.006], [-x, H, -0.006], false);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const p = surCercle(angle(i), R.plaque, 0.751);
    geos.push(g.rotateY(Math.PI - angle(i)).translate(p.x, p.y, p.z));
  });
  const m = new THREE.Mesh(fusionner(geos), mat); m.castShadow = m.receiveShadow = true; groupe.add(m);
}

function consoleCentrale(groupe, mBois) {
  const m = mBois.clone(); m.side = THREE.FrontSide;
  const N6 = 6, tour = Math.PI / N6;
  const socle = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.05, 0.1, 6, 1).rotateY(tour).translate(0, 0.05, 0), m);
  const corps = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.86, 0.78, 6, 1).rotateY(tour).translate(0, 0.49, 0), m);
  const cou = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.25, 0.1, 64).translate(0, 0.93, 0), new THREE.MeshStandardMaterial({ color: '#241a16', roughness: 0.6 }));
  const plateau = new THREE.Mesh(new THREE.CylinderGeometry(R.console, R.console - 0.02, 0.09, 128).translate(0, 1.02, 0), [m, new THREE.MeshStandardMaterial({ map: disque(), roughness: 0.38, metalness: 0.12 }), m]);
  const e = ecran(), lum = new THREE.MeshBasicMaterial({ map: e.texture, toneMapped: false, color: '#e8e8ee' });
  const cadre = new THREE.MeshStandardMaterial({ color: '#101014', roughness: 0.3 });
  for (let i = 0; i < N6; i++) {
    const a = (i / N6) * Math.PI * 2, g = new THREE.Group(), pente = Math.atan2(1.86 - 1.32, 0.78) * 0.866;
    const apo = ((1.32 + 1.86) / 2) * Math.cos(tour);
    const noir = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.71, 0.03), cadre), im = new THREE.Mesh(new THREE.PlaneGeometry(1.13, 0.64), lum);
    im.position.z = 0.0165; const pan = new THREE.Group(); pan.add(noir, im); pan.rotation.x = -pente; pan.position.set(0, 0.49, apo + 0.018);
    g.add(pan); g.rotation.y = a; groupe.add(g);
  }
  for (const x of [socle, corps, cou, plateau]) { x.castShadow = x.receiveShadow = true; groupe.add(x); }
  return e;
}

const photo = (n, { rep, ratio = 8 } = {}) => {
  const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}photos/salle/${n}.webp`, attente());
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ratio; if (rep) { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(...rep); } return t;
};
const charges = []; const attente = () => { let ok; charges.push(new Promise((f) => { ok = f; })); return ok; };
const plat = (map, o = {}) => new THREE.MeshBasicMaterial({ map, toneMapped: false, ...o });

/** Façade des pupitres : joints verticaux et tablette claire. */
const pupitre = (n) => { const t = toile(1024, 128, (x, w, h) => { x.fillStyle = '#e9e2d6'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(90,70,50,.42)'); g.addColorStop(0.2, 'rgba(90,70,50,.06)'); g.addColorStop(1, 'rgba(90,70,50,.3)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fbf8f2'; x.fillRect(0, 0, w, 7); x.fillStyle = 'rgba(80,62,46,.45)'; for (let i = 0; i < 4; i++) { x.fillRect((i + 0.5) * w / 4, 7, 1.4, h); sigle(x, i * w / 4, 62, 44, { couleur: '#8d7b62', ruban: false }); } }); t.wrapS = THREE.RepeatWrapping; t.repeat.x = n; return t; };

/** Les murs sont les photos officielles de la salle, redressées et raccordées. 1 unité photo = 1 cm. */
function murs(groupe) {
  const creme = new THREE.MeshStandardMaterial({ color: '#e6dcca', roughness: 0.92, emissive: '#e6dcca', emissiveIntensity: 0.16 });
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b3a083', roughness: 1, bumpMap: grain(), bumpScale: 0.4 }));
  sol.material.bumpMap.repeat.set(60, 60); sol.position.y = -0.012; sol.receiveShadow = true; groupe.add(sol);
  const tapis = new THREE.Mesh(new THREE.PlaneGeometry(25, 25).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: moquette(), roughness: 1, color: '#e2ddd6', bumpMap: grain(), bumpScale: 0.25 }));
  tapis.receiveShadow = true; groupe.add(tapis);

  const panneau = (mat, L, H, x, y, z, ry, creux = 0) => {
    const g = new THREE.PlaneGeometry(L, H, creux ? 40 : 1, 1), a = g.attributes.position;
    if (creux) for (let i = 0; i < a.count; i++) a.setZ(i, creux * Math.pow(Math.abs(a.getX(i)) / (L / 2), 2));
    const m = new THREE.Mesh(g, mat); m.position.set(x, y + H / 2, z); m.rotation.y = ry; groupe.add(m); return m;
  };
  const boite = (l, h, L, x, z, ry = 0, y = 0, mat = creme) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, L), mat); m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.receiveShadow = true; groupe.add(m); return m; };

  // Rideaux sur tout le tour.
  const rideau = (L, x, z, ry) => panneau(plat(photo('rideau', { rep: [L / 4.2, 1] }), { color: '#ece9e3' }), L, SALLE.h, x, 0, z, ry);
  rideau(38, 0, -SALLE.z - 0.4, 0); rideau(38, 0, SALLE.z + 0.4, Math.PI); rideau(40, -17.6, 0, Math.PI / 2); rideau(40, SALLE.x + 0.3, 0, -Math.PI / 2);

  // Mur du pays hôte, derrière le siège américain.
  const H = 5.54, y0 = 1.02, X = -15, zc = -0.9, t = 0.5, facade = (n) => new THREE.MeshStandardMaterial({ map: pupitre(n), color: '#efe6d4', roughness: 0.95, emissive: '#d8cab1', emissiveIntensity: 0.1 }), bas = facade(1);
  panneau(plat(photo('hote-1')), 19, H, X, y0, zc + 0.5, Math.PI / 2);
  boite(0.3, y0 + 0.02, 19, X - 0.1, zc + 0.5, 0, 0, facade(3));
  for (const [n, L, s] of [['hote-0', 6.06, 1], ['hote-2', 7.06, -1]]) {
    const zb = zc + (s > 0 ? 10 : -9) + s * (L / 2) * Math.cos(t), x = X + (L / 2) * Math.sin(t);
    panneau(plat(photo(n)), L, H, x, y0, zb, Math.PI / 2 + s * t); boite(0.3, y0 + 0.02, L, x - 0.09, zb, s * t, 0, bas);
  }
  // Tribunes de presse, au nord et au sud.
  const mp = plat(photo('presse'), { transparent: true, alphaTest: 0.02 });
  for (const s of [-1, 1]) {
    panneau(mp, 17, 4.98, 0.6, 1.14, s * 18.1, s < 0 ? 0 : Math.PI, 1.5);
    const g = new THREE.CylinderGeometry(33, 33, 1.17, 60, 1, true, Math.PI - 0.265, 0.53); // devanture courbe
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: pupitre(-3), color: '#efe6d4', roughness: 0.9, side: THREE.DoubleSide, emissive: '#e6dcca', emissiveIntensity: 0.14 })); m.position.set(0.6, 0.585, s * 18.1 + (s < 0 ? 33 : -33)); if (s > 0) m.rotation.y = Math.PI; groupe.add(m);
  }
  // Côté opposé au pays hôte : pupitres, cameramen et piliers.
  // Deux groupes de cameramen, un de chaque côté : personne n'apparaît deux fois.
  for (const [k, z] of [[0, -5.6], [0.5, 6.4]]) { const c = photo('cameras'); c.repeat.x = 0.5; c.offset.x = k; panneau(plat(c, { transparent: true }), 3.5, 2.07, 15.1, -0.1, z, -Math.PI / 2); }
  for (const z of [-7.6, 0, 7.6]) { boite(0.4, 1.0, 7.2, 14.85, z, 0, 0, bas); }
  const mpi = plat(photo('pilier'));
  for (const z of [-11.6, 11.6]) { boite(0.5, SALLE.h, 2.2, 15.4, z); panneau(mpi, 2.2, SALLE.h, 15.13, 0, z, -Math.PI / 2); }

  // Plafond lumineux et bandeau. Une seule face : invisible quand la caméra est au-dessus.
  const dalle = new THREE.Mesh(new THREE.PlaneGeometry(19, 25).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
  dalle.position.y = 6.5; groupe.add(dalle);
  const forme = new THREE.Shape([[-30, -30], [30, -30], [30, 30], [-30, 30]].map((p) => new THREE.Vector2(...p)));
  forme.holes.push(new THREE.Path([[-9.7, -12.7], [-9.7, 12.7], [9.7, 12.7], [9.7, -12.7]].map((p) => new THREE.Vector2(...p))));
  const pl = new THREE.Mesh(new THREE.ShapeGeometry(forme).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#dccdb2', roughness: 1, emissive: '#7a6d58', emissiveIntensity: 0.6 }));
  pl.position.y = SALLE.h - 0.02; groupe.add(pl);
  const joue = new THREE.MeshStandardMaterial({ color: '#b9a583', roughness: 0.9, emissive: '#6d6350', emissiveIntensity: 0.4 });
  for (const [l, L, x, z, ry] of [[19.4, 1.12, 0, -12.7, 0], [19.4, 1.12, 0, 12.7, Math.PI], [25.4, 1.12, -9.7, 0, Math.PI / 2], [25.4, 1.12, 9.7, 0, -Math.PI / 2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, L), joue); m.position.set(x, 7.03, z); m.rotation.y = ry + Math.PI; groupe.add(m);
  }
  const fil = new THREE.MeshBasicMaterial({ color: '#b9babd' });
  for (const [l, L] of [[0.035, 25], [19, 0.035]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, L).rotateX(Math.PI / 2), fil); m.position.y = 6.495; groupe.add(m); }
}

export function construireSalle(scene) {
  const g = new THREE.Group(); scene.add(g);
  murs(g);
  const mBois = table(g); chevalets(g);
  const e = consoleCentrale(g, mBois);

  const o = new THREE.Object3D();
  const semer = (geo, mat, r, ombre = true) => {
    const m = new THREE.InstancedMesh(geo, mat, N);
    for (let i = 0; i < N; i++) { surCercle(angle(i), r, 0, o.position); o.rotation.y = Math.PI - angle(i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }
    m.castShadow = ombre; m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m;
  };
  semer(fauteuil(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), R.perso + 0.02);
  semer(couvert(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), R.perso);
  semer(bouteilles(), new THREE.MeshPhysicalMaterial({ color: '#1b2fb0', roughness: 0.12, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08 }), R.perso);

  // Dirigeants
  const cible = new THREE.CapsuleGeometry(0.34, 0.5, 4, 10).translate(0, 1.02, 0), invisible = new THREE.MeshBasicMaterial({ visible: false });
  const persos = SIEGES.map((s, i) => {
    const P = new THREE.Group(); surCercle(angle(i), R.perso, 0, P.position); P.rotation.y = Math.PI - angle(i); g.add(P);
    const z = new THREE.Mesh(cible, invisible); z.userData.i = i; P.add(z);
    const b = asseoir(s.id, P); charges.push(b.pret);
    return { ...s, i, groupe: P, ...b, gens: b, zone: z, regard: 0, lueur: 0 };
  });
  return { groupe: g, persos, ecran: e, pret: Promise.all(charges) };
}
